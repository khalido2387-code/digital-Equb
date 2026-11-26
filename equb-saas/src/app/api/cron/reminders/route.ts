import { NextResponse } from "next/server";
import { and, eq, lt } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, payments, rounds } from "@/db/schema";
import {
  calculateLatePenalty,
  formatEtb,
  getInstallmentDueAt,
} from "@/lib/equb-math";
import { getDictionary } from "@/lib/i18n";
import { sendTelegramMessage } from "@/lib/telegram-bot";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");

  // 1. Auto-switch expired active workspaces to read_only
  const expiredEqubs = await db
    .update(equbs)
    .set({
      status: "read_only",
      updatedAt: now,
    })
    .where(
      and(eq(equbs.status, "active"), lt(equbs.subscriptionExpiresAt, now))
    )
    .returning({ id: equbs.id });

  // 2. Load all remaining active Equbs with open rounds & active members
  const activeEqubs = await db.query.equbs.findMany({
    where: eq(equbs.status, "active"),
    with: {
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        with: { user: true },
      },
      rounds: {
        where: eq(rounds.status, "open"),
      },
    },
  });

  let remindersSent = 0;
  let remindersFailed = 0;

  for (const equb of activeEqubs) {
    const openRound = equb.rounds[0];
    if (!openRound) continue;

    const roundPayments = await db.query.payments.findMany({
      where: and(
        eq(payments.equbId, equb.id),
        eq(payments.roundId, openRound.id)
      ),
      columns: {
        memberId: true,
        installmentNumber: true,
        status: true,
      },
    });

    // Window: 4h ahead for daily schedules, 24h ahead for weekly/biweekly/monthly
    const leadHours = equb.contributionFrequency === "daily" ? 4 : 24;
    const leadMs = leadHours * 60 * 60 * 1000;
    const maxOverdueMs =
      (equb.contributionFrequency === "daily" ? 24 : 72) * 60 * 60 * 1000;

    for (const member of equb.members) {
      if (!member.user || !member.user.botStarted) continue;

      const coveredInstallments = new Set(
        roundPayments
          .filter(
            (p) => p.memberId === member.id && p.status !== "rejected"
          )
          .map((p) => p.installmentNumber)
      );

      // Find the member's earliest unpaid installment
      let nextInstallment: number | null = null;
      for (let i = 1; i <= equb.contributionsPerRound; i++) {
        if (!coveredInstallments.has(i)) {
          nextInstallment = i;
          break;
        }
      }
      if (nextInstallment === null) continue;

      const dueAt = getInstallmentDueAt({
        roundStartsAt: openRound.startsAt,
        roundDueAt: openRound.dueAt,
        contributionFrequency: equb.contributionFrequency,
        contributionsPerRound: equb.contributionsPerRound,
        cutoffTimeEat: equb.cutoffTimeEat,
        installmentNumber: nextInstallment,
      });

      const msUntilDue = dueAt.getTime() - now.getTime();
      const isWithinLeadWindow = msUntilDue > 0 && msUntilDue <= leadMs;
      const isRecentlyOverdue = msUntilDue <= 0 && Math.abs(msUntilDue) <= maxOverdueMs;

      if (!isWithinLeadWindow && !isRecentlyOverdue) continue;

      const t = getDictionary(member.user.language);
      const installmentLabel =
        equb.contributionsPerRound > 1
          ? ` (#${nextInstallment}/${equb.contributionsPerRound})`
          : "";
      const dueEat = dueAt.toLocaleString("en-US", {
        timeZone: "Africa/Addis_Ababa",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      let text: string;
      if (isWithinLeadWindow) {
        text = t.reminderDueBody({
          equbName: equb.name,
          roundNumber: openRound.roundNumber,
          installmentLabel,
          amount: formatEtb(equb.contributionAmount),
          dueEat,
        });
      } else {
        const penalty = calculateLatePenalty({
          dueAt,
          paidAt: now,
          latePenaltyType: equb.latePenaltyType,
          latePenaltyAmount: equb.latePenaltyAmount,
          lateGraceHours: equb.lateGraceHours,
        });
        const penaltyNote =
          penalty > 0
            ? member.user.language === "am"
              ? ` (የዘገየ ቅጣት: ${formatEtb(penalty)})`
              : ` (Current late penalty: ${formatEtb(penalty)})`
            : "";

        text = t.reminderOverdueBody({
          equbName: equb.name,
          roundNumber: openRound.roundNumber,
          installmentLabel,
          amount: formatEtb(equb.contributionAmount),
          penaltyNote,
        });
      }

      const ok = await sendTelegramMessage({
        chatId: member.user.telegramId,
        text,
        inlineKeyboard: appUrl
          ? [
              [
                {
                  text: t.reminderCta,
                  web_app: { url: `${appUrl}/equb/${equb.id}/pay` },
                },
              ],
            ]
          : undefined,
      });

      if (ok) {
        remindersSent += 1;
      } else {
        remindersFailed += 1;
      }
    }
  }

  return NextResponse.json({
    ok: true,
    checkedAt: now.toISOString(),
    expiredEqubsLocked: expiredEqubs.length,
    activeEqubsChecked: activeEqubs.length,
    remindersSent,
    remindersFailed,
  });
}