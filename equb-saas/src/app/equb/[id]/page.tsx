import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, payments, rounds, priorityRequests } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import {
  formatFrequencyLabel,
  formatLatePenaltyRule,
  formatSebsabiFeeRule,
} from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import { MemberRoundActions } from "@/components/equb/member-round-actions";
import {
  TransparencyBoard,
  type MemberRowView,
  type PastRoundView,
} from "@/components/equb/transparency-board";

function resolveMemberName(m: {
  offlineName: string | null;
  user: { firstName: string; lastName: string | null } | null;
}): string {
  if (m.user) {
    return [m.user.firstName, m.user.lastName].filter(Boolean).join(" ");
  }
  return m.offlineName ?? "Offline Member";
}

export default async function EqubBoardPage({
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
      manager: true,
      members: {
        where: eq(equbMembers.memberStatus, "active"),
        with: { user: true },
      },
      rounds: {
        orderBy: [desc(rounds.roundNumber)],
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
  const myMembership = equb.members.find((m) => m.userId === user.id);

  // Strict multi-tenant isolation: block non-members
  if (!isManager && !myMembership) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">Private Equb Workspace</p>
        <p className="text-sm text-muted-foreground">
          Only invited members of this Equb can view the live ledger.
        </p>
        <Button render={<Link href="/" />} nativeButton={false} variant="outline">
          Back to My Equbs
        </Button>
      </main>
    );
  }

  const latestRound = equb.rounds[0] ?? null;
  const roundPayments = latestRound
    ? await db.query.payments.findMany({
        where: and(
          eq(payments.equbId, equb.id),
          eq(payments.roundId, latestRound.id)
        ),
      })
    : [];

    const myPriorityRequest =
  latestRound && myMembership
    ? await db.query.priorityRequests.findFirst({
        where: and(
          eq(priorityRequests.roundId, latestRound.id),
          eq(priorityRequests.memberId, myMembership.id)
        ),
        columns: { status: true, sebsabiNote: true },
      })
    : null;

  const paymentsByMember = new Map<
    string,
    { approved: number; pending: number; rejected: number }
  >();

  let approvedInstallments = 0;
  let collectedAmount = 0;

  for (const p of roundPayments) {
    const entry = paymentsByMember.get(p.memberId) ?? {
      approved: 0,
      pending: 0,
      rejected: 0,
    };
    if (p.status === "approved") {
      entry.approved += 1;
      approvedInstallments += 1;
      collectedAmount += p.baseAmount;
    } else if (p.status === "pending") {
      entry.pending += 1;
    } else {
      entry.rejected += 1;
    }
    paymentsByMember.set(p.memberId, entry);
  }

  const memberViews: MemberRowView[] = equb.members.map((m) => {
    const counts = paymentsByMember.get(m.id) ?? {
      approved: 0,
      pending: 0,
      rejected: 0,
    };
    return {
      id: m.id,
      displayName: resolveMemberName(m),
      isOffline: !m.userId,
      hasWon: m.hasWon,
      wonRoundNumber: m.wonRoundNumber,
      approvedCount: counts.approved,
      pendingCount: counts.pending,
      rejectedCount: counts.rejected,
      isCurrentUser: m.userId === user.id,
    };
  });

  const pastRounds: PastRoundView[] = equb.rounds
    .filter((r) => r.winner)
    .map((r) => ({
      roundNumber: r.roundNumber,
      winnerName: resolveMemberName(r.winner!),
      netPayoutAmount: r.netPayoutAmount,
      selectionMethod: r.selectionMethod,
      status: r.status,
    }));

  const scheduleLabel =
    equb.contributionsPerRound > 1
      ? `Pay ${formatFrequencyLabel(equb.contributionFrequency)} (${equb.contributionsPerRound}x) · Draw ${formatFrequencyLabel(equb.drawFrequency)}`
      : `${formatFrequencyLabel(equb.drawFrequency)}`;

  const sebsabiName = [equb.manager.firstName, equb.manager.lastName]
    .filter(Boolean)
    .join(" ");

  return (
    <>
    <TransparencyBoard
      equb={{
        id: equb.id,
        name: equb.name,
        inviteCode: equb.inviteCode,
        status: equb.status,
        contributionAmount: equb.contributionAmount,
        contributionsPerRound: equb.contributionsPerRound,
        scheduleLabel,
        cutoffTimeEat: equb.cutoffTimeEat,
        sebsabiFeeLabel: formatSebsabiFeeRule(
          equb.sebsabiFeeType,
          equb.sebsabiFeeValue
        ),
        latePenaltyLabel: formatLatePenaltyRule(
          equb.latePenaltyType,
          equb.latePenaltyAmount,
          equb.lateGraceHours,
          equb.penaltyDestination
        ),
        paymentInstructions: equb.paymentInstructions,
        sebsabiName,
      }}
      currentRound={
        latestRound
          ? {
              id: latestRound.id,
              roundNumber: latestRound.roundNumber,
              dueAtIso: latestRound.dueAt.toISOString(),
              status: latestRound.status,
              grossPotAmount: latestRound.grossPotAmount,
              sebsabiFeeAmount: latestRound.sebsabiFeeAmount,
              totalPenaltyAmount: latestRound.totalPenaltyAmount,
              netPayoutAmount: latestRound.netPayoutAmount,
              collectedAmount,
              approvedInstallments,
              expectedInstallments:
                equb.members.length * equb.contributionsPerRound,
              winnerName: latestRound.winner
                ? resolveMemberName(latestRound.winner)
                : null,
            }
          : null
      }
      members={memberViews}
      pastRounds={pastRounds}
      isManager={isManager}
      isMember={Boolean(myMembership)}
      botUsername={process.env.NEXT_PUBLIC_BOT_USERNAME ?? ""}
    />
    <MemberRoundActions
      equbId={equb.id}
      botUsername={process.env.NEXT_PUBLIC_BOT_USERNAME ?? ""}
      botStarted={user.botStarted}
      isActiveMember={Boolean(myMembership)}
      memberHasWon={Boolean(myMembership?.hasWon)}
      currentRound={
        latestRound
          ? {
              id: latestRound.id,
              roundNumber: latestRound.roundNumber,
              status: latestRound.status,
              netPayoutAmount: latestRound.netPayoutAmount,
              isCurrentUserWinner:
                Boolean(myMembership) &&
                latestRound.winnerMemberId === myMembership?.id,
              payoutReference: latestRound.payoutReference,
              payoutReceiptUrl: latestRound.payoutReceiptUrl,
              payoutSent: Boolean(latestRound.payoutSentAt),
              winnerConfirmed: Boolean(latestRound.winnerConfirmedAt),
            }
          : null
      }
      myPriorityRequest={myPriorityRequest ?? null}
    />
    </>
  );
}