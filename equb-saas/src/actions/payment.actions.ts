"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, payments, rounds } from "@/db/schema";
import { requireSession } from "@/lib/session";
import {
  calculateLatePenalty,
  calculateRoundPot,
  formatEtb,
  getInstallmentDueAt,
} from "@/lib/equb-math";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import {
  markCashPaidSchema,
  reviewPaymentSchema,
  submitPaymentSchema,
} from "@/lib/validators";
import type { ActionResult } from "./equb.actions";

function extractSqliteErrorMessage(err: unknown): string {
  if (!err || typeof err !== "object") return "";
  const e = err as { message?: string; cause?: { message?: string } };
  return `${e.message ?? ""} ${e.cause?.message ?? ""}`;
}

async function syncRoundTotals(equbId: string, roundId: string) {
  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.id, equbId),
    with: {
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        columns: { id: true },
      },
    },
  });
  if (!equb) return;

  const approvedPayments = await db.query.payments.findMany({
    where: and(
      eq(payments.roundId, roundId),
      eq(payments.status, "approved")
    ),
    columns: { penaltyAmount: true },
  });

  const totalPenaltyAmount = approvedPayments.reduce(
    (sum, p) => sum + p.penaltyAmount,
    0
  );

  const pot = calculateRoundPot({
    contributionAmount: equb.contributionAmount,
    contributionsPerRound: equb.contributionsPerRound,
    activeMemberCount: equb.members.length,
    sebsabiFeeType: equb.sebsabiFeeType,
    sebsabiFeeValue: equb.sebsabiFeeValue,
    totalPenaltyAmount,
    penaltyDestination: equb.penaltyDestination,
  });

  await db
    .update(rounds)
    .set({
      grossPotAmount: pot.grossPot,
      sebsabiFeeAmount: pot.sebsabiFee,
      totalPenaltyAmount,
      netPayoutAmount: pot.netPayout,
    })
    .where(eq(rounds.id, roundId));
}

export async function submitPaymentAction(rawInput: {
  equbId: string;
  roundId: string;
  installmentNumber: number;
  paymentMethod: "telebirr" | "cbe" | "bank_transfer";
  referenceNumber: string;
  receiptUrl?: string;
}): Promise<ActionResult<{ paymentId: string; penaltyAmount: number }>> {
  const session = await requireSession();
  const parsed = submitPaymentSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payment details.",
    };
  }

  const { equbId, roundId, installmentNumber, paymentMethod, receiptUrl } =
    parsed.data;
  const normalizedRef = parsed.data.referenceNumber.trim().toUpperCase();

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
    return { ok: false, error: "This Equb is not accepting payments right now." };
  }
  if (!round || round.status !== "open") {
    return { ok: false, error: "This round is no longer open for payments." };
  }
  if (!member) {
    return { ok: false, error: "You are not an active member of this Equb." };
  }
  if (installmentNumber < 1 || installmentNumber > equb.contributionsPerRound) {
    return { ok: false, error: "Invalid installment number for this round." };
  }

  const now = new Date();
  const installmentDueAt = getInstallmentDueAt({
    roundStartsAt: round.startsAt,
    roundDueAt: round.dueAt,
    contributionFrequency: equb.contributionFrequency,
    contributionsPerRound: equb.contributionsPerRound,
    cutoffTimeEat: equb.cutoffTimeEat,
    installmentNumber,
  });

  const penaltyAmount = calculateLatePenalty({
    dueAt: installmentDueAt,
    paidAt: now,
    latePenaltyType: equb.latePenaltyType,
    latePenaltyAmount: equb.latePenaltyAmount,
    lateGraceHours: equb.lateGraceHours,
  });

  try {
    const [created] = await db
      .insert(payments)
      .values({
        equbId,
        roundId,
        memberId: member.id,
        installmentNumber,
        installmentDueAt,
        paymentMethod,
        baseAmount: equb.contributionAmount,
        penaltyAmount,
        referenceNumber: normalizedRef,
        receiptUrl: receiptUrl || null,
        status: "pending",
        submittedAt: now,
      })
      .returning();

    // Notify Sebsabi immediately via Telegram Bot
    if (equb.manager?.botStarted) {
      const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
      const memberName =
        [member.user?.firstName, member.user?.lastName]
          .filter(Boolean)
          .join(" ") || "Member";

      await sendTelegramMessage({
        chatId: equb.manager.telegramId,
        text:
          `🧾 <b>New Receipt Pending Approval</b>\n` +
          `Equb: <b>${equb.name}</b> (Round #${round.roundNumber})\n` +
          `Member: <b>${memberName}</b>\n` +
          `Amount: <b>${formatEtb(equb.contributionAmount + penaltyAmount)}</b>` +
          `${penaltyAmount > 0 ? ` (includes ${formatEtb(penaltyAmount)} Qitat)` : ""}\n` +
          `Method: <b>${paymentMethod.toUpperCase()}</b> · Ref: <code>${normalizedRef}</code>`,
        inlineKeyboard: appUrl
          ? [
              [
                {
                  text: "Review & Approve Receipt",
                  web_app: { url: `${appUrl}/equb/${equbId}/manage` },
                },
              ],
            ]
          : undefined,
      });
    }

    revalidatePath(`/equb/${equbId}`);
    revalidatePath(`/equb/${equbId}/pay`);
    revalidatePath(`/equb/${equbId}/manage`);

    return { ok: true, data: { paymentId: created.id, penaltyAmount } };
  } catch (err) {
    const msg = extractSqliteErrorMessage(err);
    if (msg.includes("payments_equb_ref_uidx") || msg.includes("reference_number")) {
      return {
        ok: false,
        error:
          "This transaction reference number was already submitted in this Equb.",
      };
    }
    if (msg.includes("payments_active_installment_uidx")) {
      return {
        ok: false,
        error: "You already have a pending or approved payment for this installment.",
      };
    }
    console.error("[submitPaymentAction] Insert failed:", err);
    return { ok: false, error: "Could not submit payment. Please try again." };
  }
}

export async function reviewPaymentAction(rawInput: {
  paymentId: string;
  decision: "approved" | "rejected";
  rejectionReason?: string;
}): Promise<ActionResult<null>> {
  const session = await requireSession();
  const parsed = reviewPaymentSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false, error: "Invalid review request." };
  }

  const { paymentId, decision, rejectionReason } = parsed.data;
  if (decision === "rejected" && !rejectionReason?.trim()) {
    return { ok: false, error: "Please enter a brief reason when rejecting." };
  }

  const payment = await db.query.payments.findFirst({
    where: eq(payments.id, paymentId),
    with: {
      equb: true,
      round: true,
      member: { with: { user: true } },
    },
  });

  if (!payment) {
    return { ok: false, error: "Payment record not found." };
  }

  if (
    payment.equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can review payments." };
  }

  if (payment.equb.status !== "active") {
    return { ok: false, error: "This Equb is read-only or paused." };
  }

  if (payment.status !== "pending") {
    return { ok: false, error: `This payment was already ${payment.status}.` };
  }

  await db
    .update(payments)
    .set({
      status: decision,
      rejectionReason: decision === "rejected" ? rejectionReason!.trim() : null,
      reviewedByUserId: session.userId,
      reviewedAt: new Date(),
    })
    .where(eq(payments.id, paymentId));

  if (decision === "approved") {
    await syncRoundTotals(payment.equbId, payment.roundId);
  }

  // Notify member via Telegram Bot
  if (payment.member.user?.botStarted) {
    const totalStr = formatEtb(payment.baseAmount + payment.penaltyAmount);
    await sendTelegramMessage({
      chatId: payment.member.user.telegramId,
      text:
        decision === "approved"
          ? `✅ <b>Payment Approved!</b>\n` +
            `<b>${payment.equb.name}</b> · Round #${payment.round.roundNumber}\n` +
            `Amount: <b>${totalStr}</b> has been verified by the Sebsabi.`
          : `❌ <b>Payment Rejected</b>\n` +
            `<b>${payment.equb.name}</b> · Round #${payment.round.roundNumber}\n` +
            `Reason: ${rejectionReason!.trim()}\n\n` +
            `Please re-upload the correct receipt in the app.`,
    });
  }

  revalidatePath(`/equb/${payment.equbId}`);
  revalidatePath(`/equb/${payment.equbId}/pay`);
  revalidatePath(`/equb/${payment.equbId}/manage`);

  return { ok: true, data: null };
}

export async function markCashPaidAction(rawInput: {
  equbId: string;
  roundId: string;
  memberId: string;
  installmentNumber?: number;
  waivePenalty?: boolean;
}): Promise<ActionResult<{ paymentId: string }>> {
  const session = await requireSession();
  const parsed = markCashPaidSchema.safeParse(rawInput);

  if (!parsed.success) {
    return { ok: false, error: "Invalid cash payment details." };
  }

  const { equbId, roundId, memberId, installmentNumber, waivePenalty } =
    parsed.data;

  const [equb, round, member] = await Promise.all([
    db.query.equbs.findFirst({ where: eq(equbs.id, equbId) }),
    db.query.rounds.findFirst({
      where: and(eq(rounds.id, roundId), eq(rounds.equbId, equbId)),
    }),
    db.query.equbMembers.findFirst({
      where: and(
        eq(equbMembers.id, memberId),
        eq(equbMembers.equbId, equbId),
        eq(equbMembers.memberStatus, "active")
      ),
      with: { user: true },
    }),
  ]);

  if (!equb || equb.status !== "active") {
    return { ok: false, error: "This Equb is read-only or paused." };
  }
  if (
    equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can mark cash payments." };
  }
  if (!round || round.status !== "open") {
    return { ok: false, error: "Round is not open." };
  }
  if (!member) {
    return { ok: false, error: "Active member not found." };
  }

  const now = new Date();
  const installmentDueAt = getInstallmentDueAt({
    roundStartsAt: round.startsAt,
    roundDueAt: round.dueAt,
    contributionFrequency: equb.contributionFrequency,
    contributionsPerRound: equb.contributionsPerRound,
    cutoffTimeEat: equb.cutoffTimeEat,
    installmentNumber,
  });

  const penaltyAmount = waivePenalty
    ? 0
    : calculateLatePenalty({
        dueAt: installmentDueAt,
        paidAt: now,
        latePenaltyType: equb.latePenaltyType,
        latePenaltyAmount: equb.latePenaltyAmount,
        lateGraceHours: equb.lateGraceHours,
      });

  try {
    const [created] = await db
      .insert(payments)
      .values({
        equbId,
        roundId,
        memberId,
        installmentNumber,
        installmentDueAt,
        paymentMethod: "cash",
        baseAmount: equb.contributionAmount,
        penaltyAmount,
        referenceNumber: null,
        receiptUrl: null,
        status: "approved",
        reviewedByUserId: session.userId,
        submittedAt: now,
        reviewedAt: now,
      })
      .returning();

    await syncRoundTotals(equbId, roundId);

    if (member.user?.botStarted) {
      await sendTelegramMessage({
        chatId: member.user.telegramId,
        text:
          `💵 <b>Cash Payment Recorded</b>\n` +
          `<b>${equb.name}</b> · Round #${round.roundNumber}\n` +
          `Amount: <b>${formatEtb(equb.contributionAmount + penaltyAmount)}</b> marked paid by your Sebsabi.`,
      });
    }

    revalidatePath(`/equb/${equbId}`);
    revalidatePath(`/equb/${equbId}/pay`);
    revalidatePath(`/equb/${equbId}/manage`);

    return { ok: true, data: { paymentId: created.id } };
  } catch (err) {
    const msg = extractSqliteErrorMessage(err);
    if (msg.includes("payments_active_installment_uidx")) {
      return {
        ok: false,
        error: "This member already has a pending or approved payment for this installment.",
      };
    }
    console.error("[markCashPaidAction] Failed:", err);
    return { ok: false, error: "Failed to record cash payment." };
  }
}