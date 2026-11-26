"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, ne } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, priorityRequests, rounds } from "@/db/schema";
import { requireSession } from "@/lib/session";
import { formatEtb } from "@/lib/equb-math";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import {
  reviewPriorityRequestSchema,
  submitPriorityRequestSchema,
} from "@/lib/validators";
import type { ActionResult } from "./equb.actions";

function extractSqliteError(err: unknown): string {
  if (!err || typeof err !== "object") return "";
  const e = err as { message?: string; cause?: { message?: string } };
  return `${e.message ?? ""} ${e.cause?.message ?? ""}`;
}

export async function submitPriorityRequestAction(rawInput: {
  equbId: string;
  roundId: string;
  reason: string;
}): Promise<ActionResult<{ requestId: string }>> {
  const session = await requireSession();
  const parsed = submitPriorityRequestSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid priority request.",
    };
  }

  const { equbId, roundId, reason } = parsed.data;

  const [equb, round, member] = await Promise.all([
    db.query.equbs.findFirst({
      where: eq(equbs.id, equbId),
      with: { manager: true },
    }),
    db.query.rounds.findFirst({
      where: and(eq(rounds.id, roundId), eq(rounds.equbId, equbId)),
    }),
    db.query.equbMembers.findFirst({
      where: and(
        eq(equbMembers.equbId, equbId),
        eq(equbMembers.userId, session.userId),
        eq(equbMembers.memberStatus, "active")
      ),
      with: { user: true },
    }),
  ]);

  if (!equb || equb.status !== "active") {
    return { ok: false, error: "This Equb is not active." };
  }
  if (!round || round.status !== "open") {
    return { ok: false, error: "Priority requests are only open before the draw." };
  }
  if (!member) {
    return { ok: false, error: "You are not an active member of this Equb." };
  }
  if (member.hasWon) {
    return {
      ok: false,
      error: "You already received your payout in an earlier round.",
    };
  }

  try {
    const [created] = await db
      .insert(priorityRequests)
      .values({
        equbId,
        roundId,
        memberId: member.id,
        reason,
        status: "pending",
      })
      .returning();

    // Send PRIVATE Telegram DM only to the Sebsabi
    if (equb.manager?.botStarted) {
      const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
      const memberName =
        [member.user?.firstName, member.user?.lastName]
          .filter(Boolean)
          .join(" ") || "Member";

      await sendTelegramMessage({
        chatId: equb.manager.telegramId,
        text:
          `📩 <b>Private Priority Turn Request</b>\n` +
          `Equb: <b>${equb.name}</b> (Round #${round.roundNumber})\n` +
          `From: <b>${memberName}</b>\n\n` +
          `<i>"${reason}"</i>\n\n` +
          `Only you can see this message. Review it in your Sebsabi Dashboard.`,
        inlineKeyboard: appUrl
          ? [
              [
                {
                  text: "Review Priority Request",
                  web_app: { url: `${appUrl}/equb/${equbId}/manage` },
                },
              ],
            ]
          : undefined,
      });
    }

    revalidatePath(`/equb/${equbId}`);
    revalidatePath(`/equb/${equbId}/manage`);

    return { ok: true, data: { requestId: created.id } };
  } catch (err) {
    const msg = extractSqliteError(err);
    if (msg.includes("priority_requests_round_member_uidx")) {
      return {
        ok: false,
        error: "You already submitted a priority request for this round.",
      };
    }
    console.error("[submitPriorityRequestAction] Failed:", err);
    return { ok: false, error: "Could not submit priority request." };
  }
}

export async function reviewPriorityRequestAction(rawInput: {
  requestId: string;
  decision: "approved" | "declined";
  sebsabiNote?: string;
}): Promise<ActionResult<null>> {
  const session = await requireSession();
  const parsed = reviewPriorityRequestSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false, error: "Invalid review request." };
  }

  const { requestId, decision, sebsabiNote } = parsed.data;
  const note = sebsabiNote?.trim() || null;

  const req = await db.query.priorityRequests.findFirst({
    where: eq(priorityRequests.id, requestId),
    with: {
      equb: {
        with: {
          members: {
            where: eq(equbMembers.memberStatus, "active"),
            with: { user: true },
          },
        },
      },
      round: true,
      member: { with: { user: true } },
    },
  });

  if (!req) {
    return { ok: false, error: "Priority request not found." };
  }
  if (
    req.equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can review priority requests." };
  }
  if (req.equb.status !== "active") {
    return { ok: false, error: "This Equb is read-only or paused." };
  }
  if (req.status !== "pending") {
    return { ok: false, error: `This request was already ${req.status}.` };
  }

  const now = new Date();

  if (decision === "declined") {
    await db
      .update(priorityRequests)
      .set({
        status: "declined",
        sebsabiNote: note,
        reviewedByUserId: session.userId,
        reviewedAt: now,
      })
      .where(eq(priorityRequests.id, requestId));

    if (req.member.user?.botStarted) {
      await sendTelegramMessage({
        chatId: req.member.user.telegramId,
        text:
          `ℹ️ <b>Priority Request Declined</b>\n` +
          `<b>${req.equb.name}</b> · Round #${req.round.roundNumber}\n` +
          `${note ? `Sebsabi note: ${note}\n` : ""}` +
          `The round will continue with the normal Eta draw.`,
      });
    }

    revalidatePath(`/equb/${req.equbId}`);
    revalidatePath(`/equb/${req.equbId}/manage`);
    return { ok: true, data: null };
  }

  // Approve & atomically award the open round to the requesting member
  if (req.member.hasWon) {
    return { ok: false, error: "This member has already won an earlier round." };
  }

  const txResult = await db.transaction(async (tx) => {
    const updatedRound = await tx
      .update(rounds)
      .set({
        winnerMemberId: req.memberId,
        selectionMethod: "priority_approved",
        drawnAt: now,
        status: "drawn",
      })
      .where(
        and(
          eq(rounds.id, req.roundId),
          eq(rounds.status, "open"),
          isNull(rounds.winnerMemberId)
        )
      )
      .returning({ id: rounds.id });

    if (updatedRound.length === 0) {
      return { ok: false as const, error: "This round already has a winner." };
    }

    await tx
      .update(equbMembers)
      .set({
        hasWon: true,
        wonRoundNumber: req.round.roundNumber,
      })
      .where(eq(equbMembers.id, req.memberId));

    await tx
      .update(priorityRequests)
      .set({
        status: "approved",
        sebsabiNote: note,
        reviewedByUserId: session.userId,
        reviewedAt: now,
      })
      .where(eq(priorityRequests.id, requestId));

    // Decline any other pending priority requests in the same round
    await tx
      .update(priorityRequests)
      .set({
        status: "declined",
        sebsabiNote: "Another member was granted priority for this round.",
        reviewedByUserId: session.userId,
        reviewedAt: now,
      })
      .where(
        and(
          eq(priorityRequests.roundId, req.roundId),
          eq(priorityRequests.status, "pending"),
          ne(priorityRequests.id, requestId)
        )
      );

    return { ok: true as const };
  });

  if (!txResult.ok) {
    return txResult;
  }

  const winnerName = req.member.user
    ? [req.member.user.firstName, req.member.user.lastName]
        .filter(Boolean)
        .join(" ")
    : req.member.offlineName ?? "Member";

  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  // Notify group without exposing the member's private personal reason
  await Promise.allSettled(
    req.equb.members
      .filter((m) => m.user?.botStarted)
      .map((m) =>
        sendTelegramMessage({
          chatId: m.user!.telegramId,
          text:
            `🤝 <b>${req.equb.name} — Round #${req.round.roundNumber} Awarded by Priority</b>\n\n` +
            `Recipient: <b>${winnerName}</b>\n` +
            `Net Payout: <b>${formatEtb(req.round.netPayoutAmount)}</b>\n` +
            `Method: Sebsabi-Approved Priority Turn`,
          inlineKeyboard: appUrl
            ? [
                [
                  {
                    text: "View Live Board",
                    web_app: { url: `${appUrl}/equb/${req.equbId}` },
                  },
                ],
              ]
            : undefined,
        })
      )
  );

  revalidatePath(`/equb/${req.equbId}`);
  revalidatePath(`/equb/${req.equbId}/manage`);
  revalidatePath(`/equb/${req.equbId}/pay`);

  return { ok: true, data: null };
}