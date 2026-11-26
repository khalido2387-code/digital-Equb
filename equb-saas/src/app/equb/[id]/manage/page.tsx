import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import {
  equbMembers,
  equbs,
  payments,
  priorityRequests,
  rounds,
} from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import {
  SebsabiDashboard,
  type ManageMemberView,
  type PendingPaymentView,
  type PriorityRequestView,
} from "@/components/sebsabi/sebsabi-dashboard";

function memberName(m: {
  offlineName: string | null;
  user: { firstName: string; lastName: string | null } | null;
}): string {
  if (m.user) {
    return [m.user.firstName, m.user.lastName].filter(Boolean).join(" ");
  }
  return m.offlineName ?? "Offline Member";
}

export default async function ManageEqubPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center p-6 text-sm text-muted-foreground">
        Verifying Telegram session...
      </main>
    );
  }

  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.id, id),
    with: {
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        with: { user: true },
      },
      rounds: {
        orderBy: [desc(rounds.roundNumber)],
        limit: 1,
        with: {
          winner: { with: { user: true } },
        },
      },
    },
  });

  if (!equb) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">Equb Not Found</p>
        <Button render={<Link href="/" />} nativeButton={false} variant="outline">
          Back to My Equbs
        </Button>
      </main>
    );
  }

  const isManager =
    equb.managerId === user.id || user.systemRole === "super_admin";

  if (!isManager) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">Sebsabi Access Only</p>
        <p className="text-sm text-muted-foreground">
          Only the manager of this Equb can access the Sebsabi Dashboard.
        </p>
        <Button
          render={<Link href={`/equb/${equb.id}`} />}
          nativeButton={false}
          variant="outline"
        >
          Go to Live Board
        </Button>
      </main>
    );
  }

  const currentRound = equb.rounds[0] ?? null;

  const [roundPayments, roundPriorities] = currentRound
    ? await Promise.all([
        db.query.payments.findMany({
          where: and(
            eq(payments.equbId, equb.id),
            eq(payments.roundId, currentRound.id)
          ),
          orderBy: [desc(payments.submittedAt)],
          with: { member: { with: { user: true } } },
        }),
        db.query.priorityRequests.findMany({
          where: and(
            eq(priorityRequests.equbId, equb.id),
            eq(priorityRequests.roundId, currentRound.id)
          ),
          orderBy: [desc(priorityRequests.createdAt)],
          with: { member: { with: { user: true } } },
        }),
      ])
    : [[], []];

  const pendingPayments: PendingPaymentView[] = roundPayments
    .filter((p) => p.status === "pending")
    .map((p) => ({
      id: p.id,
      memberName: memberName(p.member),
      installmentNumber: p.installmentNumber,
      paymentMethod: p.paymentMethod,
      baseAmount: p.baseAmount,
      penaltyAmount: p.penaltyAmount,
      referenceNumber: p.referenceNumber,
      receiptUrl: p.receiptUrl,
      submittedAtIso: p.submittedAt.toISOString(),
    }));

  const memberViews: ManageMemberView[] = equb.members.map((m) => {
    const mPayments = roundPayments.filter(
      (p) => p.memberId === m.id && p.status !== "rejected"
    );
    const takenInstallments = new Set(mPayments.map((p) => p.installmentNumber));
    let nextUnpaidInstallment: number | null = null;
    for (let i = 1; i <= equb.contributionsPerRound; i++) {
      if (!takenInstallments.has(i)) {
        nextUnpaidInstallment = i;
        break;
      }
    }

    return {
      id: m.id,
      displayName: memberName(m),
      phone: m.user?.phone ?? m.offlinePhone,
      isOffline: !m.userId,
      hasWon: m.hasWon,
      wonRoundNumber: m.wonRoundNumber,
      approvedInstallments: mPayments.filter((p) => p.status === "approved")
        .length,
      pendingInstallments: mPayments.filter((p) => p.status === "pending")
        .length,
      nextUnpaidInstallment,
    };
  });

  const priorityViews: PriorityRequestView[] = roundPriorities.map((r) => ({
    id: r.id,
    memberName: memberName(r.member),
    reason: r.reason,
    status: r.status,
    sebsabiNote: r.sebsabiNote,
    createdAtIso: r.createdAt.toISOString(),
  }));

  return (
    <SebsabiDashboard
      equb={{
        id: equb.id,
        name: equb.name,
        inviteCode: equb.inviteCode,
        status: equb.status,
        contributionAmount: equb.contributionAmount,
        contributionsPerRound: equb.contributionsPerRound,
      }}
      currentRound={
        currentRound
          ? {
              id: currentRound.id,
              roundNumber: currentRound.roundNumber,
              status: currentRound.status,
              grossPotAmount: currentRound.grossPotAmount,
              sebsabiFeeAmount: currentRound.sebsabiFeeAmount,
              totalPenaltyAmount: currentRound.totalPenaltyAmount,
              netPayoutAmount: currentRound.netPayoutAmount,
              winnerMemberId: currentRound.winnerMemberId,
              winnerName: currentRound.winner
                ? memberName(currentRound.winner)
                : null,
              selectionMethod: currentRound.selectionMethod,
              guarantorName: currentRound.guarantorName,
              guarantorPhone: currentRound.guarantorPhone,
              payoutReference: currentRound.payoutReference,
              payoutReceiptUrl: currentRound.payoutReceiptUrl,
              payoutSentAtIso: currentRound.payoutSentAt
                ? currentRound.payoutSentAt.toISOString()
                : null,
              winnerConfirmedAtIso: currentRound.winnerConfirmedAt
                ? currentRound.winnerConfirmedAt.toISOString()
                : null,
            }
          : null
      }
      pendingPayments={pendingPayments}
      members={memberViews}
      priorityRequests={priorityViews}
      botUsername={process.env.NEXT_PUBLIC_BOT_USERNAME ?? ""}
    />
  );
}