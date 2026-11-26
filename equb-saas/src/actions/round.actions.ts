"use server";

import { revalidatePath } from "next/cache";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, rounds } from "@/db/schema";
import { requireSession } from "@/lib/session";
import {
  calculateRoundPot,
  computeRoundSchedule,
  formatEtb,
} from "@/lib/equb-math";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { openRoundSchema } from "@/lib/validators";
import type { ActionResult } from "./equb.actions";
import { randomInt } from "node:crypto";
import { isNull } from "drizzle-orm";
import { priorityRequests } from "@/db/schema";
import {
  confirmPayoutSchema,
  recordPayoutProofSchema,
  runDrawSchema,
} from "@/lib/validators";

export async function openRoundAction(rawInput: {
  equbId: string;
  customDueDateIso?: string;
}): Promise<ActionResult<{ roundId: string; roundNumber: number }>> {
  const session = await requireSession();
  const parsed = openRoundSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false, error: "Invalid round parameters." };
  }

  const { equbId, customDueDateIso } = parsed.data;

  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.id, equbId),
    with: {
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        with: { user: true },
      },
      rounds: {
        orderBy: [desc(rounds.roundNumber)],
        limit: 1,
      },
    },
  });

  if (!equb) {
    return { ok: false, error: "Equb not found." };
  }

  if (
    equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can open a new round." };
  }

  if (equb.status !== "active") {
    return {
      ok: false,
      error: "This Equb is read-only or paused. Renew subscription to continue.",
    };
  }

  if (equb.members.length < 2) {
    return {
      ok: false,
      error: "Add at least 2 active members before opening Round 1.",
    };
  }

  const eligibleMembers = equb.members.filter((m) => !m.hasWon);
  if (eligibleMembers.length === 0) {
    return {
      ok: false,
      error: "Every active member has already won in this Equb cycle.",
    };
  }

  const latestRound = equb.rounds[0];
  if (latestRound && latestRound.status === "open") {
    return {
      ok: false,
      error: `Round #${latestRound.roundNumber} is already open.`,
    };
  }

  const nextRoundNumber = (latestRound?.roundNumber ?? 0) + 1;
  const schedule = computeRoundSchedule({
    drawFrequency: equb.drawFrequency,
    cutoffTimeEat: equb.cutoffTimeEat,
  });

  const dueAt = customDueDateIso ? new Date(customDueDateIso) : schedule.dueAt;
  if (Number.isNaN(dueAt.getTime())) {
    return { ok: false, error: "Invalid due date." };
  }

  const pot = calculateRoundPot({
    contributionAmount: equb.contributionAmount,
    contributionsPerRound: equb.contributionsPerRound,
    activeMemberCount: equb.members.length,
    sebsabiFeeType: equb.sebsabiFeeType,
    sebsabiFeeValue: equb.sebsabiFeeValue,
  });

  const [created] = await db
    .insert(rounds)
    .values({
      equbId,
      roundNumber: nextRoundNumber,
      startsAt: schedule.startsAt,
      dueAt,
      status: "open",
      grossPotAmount: pot.grossPot,
      sebsabiFeeAmount: pot.sebsabiFee,
      totalPenaltyAmount: 0,
      netPayoutAmount: pot.netPayout,
    })
    .returning();

  // Notify Telegram members who have started the bot
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
  const dueStr = dueAt.toLocaleString("en-US", {
    timeZone: "Africa/Addis_Ababa",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  await Promise.allSettled(
    equb.members
      .filter((m) => m.user?.botStarted)
      .map((m) =>
        sendTelegramMessage({
          chatId: m.user!.telegramId,
          text:
            `🔔 <b>${equb.name} — Round #${nextRoundNumber} is Open!</b>\n\n` +
            `Amount: <b>${formatEtb(equb.contributionAmount)}</b>` +
            `${equb.contributionsPerRound > 1 ? ` × ${equb.contributionsPerRound} installments` : ""}\n` +
            `Due: <b>${dueStr} EAT</b>\n` +
            `Est. Net Pot: <b>${formatEtb(pot.netPayout)}</b>`,
          inlineKeyboard: appUrl
            ? [
                [
                  {
                    text: "Submit Payment Receipt",
                    web_app: { url: `${appUrl}/equb/${equbId}/pay` },
                  },
                ],
              ]
            : undefined,
        })
      )
  );

  revalidatePath(`/equb/${equbId}`);
  revalidatePath(`/equb/${equbId}/manage`);
  revalidatePath(`/equb/${equbId}/pay`);

  return {
    ok: true,
    data: { roundId: created.id, roundNumber: created.roundNumber },
  };
}

function memberDisplayName(m: {
  offlineName: string | null;
  user: { firstName: string; lastName: string | null } | null;
}): string {
  if (m.user) {
    return [m.user.firstName, m.user.lastName].filter(Boolean).join(" ");
  }
  return m.offlineName ?? "Offline Member";
}

export async function runDrawAction(rawInput: {
  equbId: string;
  roundId: string;
  mode: "random_draw" | "manual_draw";
  manualWinnerMemberId?: string;
  guarantorName?: string;
  guarantorPhone?: string;
  guarantorMemberId?: string;
}): Promise<ActionResult<{ winnerMemberId: string; winnerName: string }>> {
  const session = await requireSession();
  const parsed = runDrawSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid draw input.",
    };
  }

  const {
    equbId,
    roundId,
    mode,
    manualWinnerMemberId,
    guarantorName,
    guarantorPhone,
    guarantorMemberId,
  } = parsed.data;

  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.id, equbId),
    with: {
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        with: { user: true },
      },
    },
  });

  if (!equb || equb.status !== "active") {
    return { ok: false, error: "This Equb is read-only or paused." };
  }
  if (
    equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can run the Eta draw." };
  }

  const eligible = equb.members.filter((m) => !m.hasWon);
  if (eligible.length === 0) {
    return { ok: false, error: "No eligible members remaining in this cycle." };
  }

  let selectedWinner: (typeof eligible)[number] | undefined;
  if (mode === "manual_draw") {
    selectedWinner = eligible.find((m) => m.id === manualWinnerMemberId);
    if (!selectedWinner) {
      return {
        ok: false,
        error: "Select an eligible member who has not won yet.",
      };
    }
  } else {
    selectedWinner = eligible[randomInt(0, eligible.length)];
  }

  const validGuarantor =
    guarantorMemberId &&
    guarantorMemberId !== selectedWinner.id &&
    equb.members.some((m) => m.id === guarantorMemberId)
      ? guarantorMemberId
      : null;

  const now = new Date();
  let roundNumber = 0;
  let netPayoutAmount = 0;

  // Atomic lock prevents double-click draws
  const txResult = await db.transaction(async (tx) => {
    const existingRound = await tx.query.rounds.findFirst({
      where: and(
        eq(rounds.id, roundId),
        eq(rounds.equbId, equbId),
        eq(rounds.status, "open"),
        isNull(rounds.winnerMemberId)
      ),
    });

    if (!existingRound) {
      return { ok: false as const, error: "This round was already drawn." };
    }

    roundNumber = existingRound.roundNumber;
    netPayoutAmount = existingRound.netPayoutAmount;

    const updated = await tx
      .update(rounds)
      .set({
        winnerMemberId: selectedWinner.id,
        selectionMethod: mode,
        drawnAt: now,
        status: "drawn",
        guarantorName: guarantorName?.trim() || null,
        guarantorPhone: guarantorPhone?.trim() || null,
        guarantorMemberId: validGuarantor,
      })
      .where(
        and(
          eq(rounds.id, roundId),
          eq(rounds.status, "open"),
          isNull(rounds.winnerMemberId)
        )
      )
      .returning({ id: rounds.id });

    if (updated.length === 0) {
      return { ok: false as const, error: "This round was already drawn." };
    }

    await tx
      .update(equbMembers)
      .set({
        hasWon: true,
        wonRoundNumber: existingRound.roundNumber,
      })
      .where(eq(equbMembers.id, selectedWinner.id));

    // Auto-decline any pending priority requests for this round
    await tx
      .update(priorityRequests)
      .set({
        status: "declined",
        sebsabiNote: "Round was decided by the scheduled Eta draw.",
        reviewedByUserId: session.userId,
        reviewedAt: now,
      })
      .where(
        and(
          eq(priorityRequests.roundId, roundId),
          eq(priorityRequests.status, "pending")
        )
      );

    return { ok: true as const };
  });

  if (!txResult.ok) {
    return txResult;
  }

  const winnerName = memberDisplayName(selectedWinner);
  const methodLabel =
    mode === "manual_draw" ? "In-Person Draw" : "Digital Eta Draw";
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  await Promise.allSettled(
    equb.members
      .filter((m) => m.user?.botStarted)
      .map((m) =>
        sendTelegramMessage({
          chatId: m.user!.telegramId,
          text:
            `🏆 <b>${equb.name} — Round #${roundNumber} Winner!</b>\n\n` +
            `Winner: <b>${winnerName}</b>\n` +
            `Net Payout: <b>${formatEtb(netPayoutAmount)}</b>\n` +
            `Method: ${methodLabel}`,
          inlineKeyboard: appUrl
            ? [
                [
                  {
                    text: "View Live Board",
                    web_app: { url: `${appUrl}/equb/${equbId}` },
                  },
                ],
              ]
            : undefined,
        })
      )
  );

  revalidatePath(`/equb/${equbId}`);
  revalidatePath(`/equb/${equbId}/manage`);
  revalidatePath(`/equb/${equbId}/pay`);

  return {
    ok: true,
    data: { winnerMemberId: selectedWinner.id, winnerName },
  };
}

export async function recordPayoutProofAction(rawInput: {
  roundId: string;
  payoutReference: string;
  payoutReceiptUrl?: string;
  guarantorName?: string;
  guarantorPhone?: string;
  guarantorMemberId?: string;
}): Promise<ActionResult<null>> {
  const session = await requireSession();
  const parsed = recordPayoutProofSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payout details.",
    };
  }

  const {
    roundId,
    payoutReference,
    payoutReceiptUrl,
    guarantorName,
    guarantorPhone,
    guarantorMemberId,
  } = parsed.data;

  const round = await db.query.rounds.findFirst({
    where: eq(rounds.id, roundId),
    with: {
      equb: true,
      winner: { with: { user: true } },
    },
  });

  if (!round) {
    return { ok: false, error: "Round not found." };
  }
  if (
    round.equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can record payout proof." };
  }
  if (round.status === "open" || !round.winnerMemberId) {
    return { ok: false, error: "Draw a winner before recording payout proof." };
  }

  const now = new Date();
  // If winner is an offline cash member (no Telegram user), complete immediately
  const isOfflineWinner = !round.winner?.userId;

  await db
    .update(rounds)
    .set({
      payoutReference: payoutReference.trim().toUpperCase(),
      payoutReceiptUrl: payoutReceiptUrl || null,
      payoutSentAt: now,
      ...(guarantorName !== undefined
        ? { guarantorName: guarantorName.trim() || null }
        : {}),
      ...(guarantorPhone !== undefined
        ? { guarantorPhone: guarantorPhone.trim() || null }
        : {}),
      ...(guarantorMemberId !== undefined
        ? { guarantorMemberId: guarantorMemberId || null }
        : {}),
      ...(isOfflineWinner
        ? { status: "completed", winnerConfirmedAt: now }
        : {}),
    })
    .where(eq(rounds.id, roundId));

  if (round.winner?.user?.botStarted) {
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
    await sendTelegramMessage({
      chatId: round.winner.user.telegramId,
      text:
        `💸 <b>Payout Sent — Please Confirm!</b>\n\n` +
        `Equb: <b>${round.equb.name}</b> (Round #${round.roundNumber})\n` +
        `Net Payout: <b>${formatEtb(round.netPayoutAmount)}</b>\n` +
        `Reference: <code>${payoutReference.trim().toUpperCase()}</code>\n\n` +
        `Open the app and tap <b>"I Received the Payout"</b> once the funds arrive.`,
      inlineKeyboard: appUrl
        ? [
            [
              {
                text: "Confirm Payout Received",
                web_app: { url: `${appUrl}/equb/${round.equbId}` },
              },
            ],
          ]
        : undefined,
    });
  }

  revalidatePath(`/equb/${round.equbId}`);
  revalidatePath(`/equb/${round.equbId}/manage`);

  return { ok: true, data: null };
}

export async function confirmPayoutReceivedAction(rawInput: {
  roundId: string;
}): Promise<ActionResult<null>> {
  const session = await requireSession();
  const parsed = confirmPayoutSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false, error: "Invalid round ID." };
  }

  const round = await db.query.rounds.findFirst({
    where: eq(rounds.id, parsed.data.roundId),
    with: {
      equb: { with: { manager: true } },
      winner: { with: { user: true } },
    },
  });

  if (!round || !round.winner) {
    return { ok: false, error: "Round winner not found." };
  }
  if (round.winner.userId !== session.userId) {
    return {
      ok: false,
      error: "Only the round winner can confirm receipt of the payout.",
    };
  }
  if (!round.payoutSentAt) {
    return {
      ok: false,
      error: "Waiting for the Sebsabi to upload payout proof first.",
    };
  }
  if (round.status === "completed") {
    return { ok: true, data: null };
  }

  await db
    .update(rounds)
    .set({
      winnerConfirmedAt: new Date(),
      status: "completed",
    })
    .where(eq(rounds.id, round.id));

  if (round.equb.manager?.botStarted) {
    const winnerName = memberDisplayName(round.winner);
    await sendTelegramMessage({
      chatId: round.equb.manager.telegramId,
      text:
        `✅ <b>Payout Confirmed & Round Closed</b>\n` +
        `<b>${winnerName}</b> confirmed receiving <b>${formatEtb(round.netPayoutAmount)}</b> for <b>${round.equb.name}</b> (Round #${round.roundNumber}).`,
    });
  }

  revalidatePath(`/equb/${round.equbId}`);
  revalidatePath(`/equb/${round.equbId}/manage`);

  return { ok: true, data: null };
}