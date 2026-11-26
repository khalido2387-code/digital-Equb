import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, payments, rounds } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { calculateLatePenalty, getInstallmentDueAt } from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import { PayForm, type InstallmentOption } from "@/components/equb/pay-form";

export default async function PayEqubPage({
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

  const [equb, membership, openRound] = await Promise.all([
    db.query.equbs.findFirst({ where: eq(equbs.id, id) }),
    db.query.equbMembers.findFirst({
      where: and(
        eq(equbMembers.equbId, id),
        eq(equbMembers.userId, user.id),
        eq(equbMembers.memberStatus, "active")
      ),
    }),
    db.query.rounds.findFirst({
      where: and(eq(rounds.equbId, id), eq(rounds.status, "open")),
      orderBy: [desc(rounds.roundNumber)],
    }),
  ]);

  if (!equb || !membership) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">Membership Required</p>
        <p className="text-sm text-muted-foreground">
          You must be an active member of this Equb to submit payments.
        </p>
        <Button render={<Link href="/" />} nativeButton={false} variant="outline">
          Back to My Equbs
        </Button>
      </main>
    );
  }

  if (!openRound || equb.status !== "active") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">No Open Round</p>
        <p className="text-sm text-muted-foreground">
          Wait for your Sebsabi to open the next round before uploading a receipt.
        </p>
        <Button
          render={<Link href={`/equb/${equb.id}`} />}
          nativeButton={false}
          variant="outline"
        >
          Back to Board
        </Button>
      </main>
    );
  }

  const myPayments = await db.query.payments.findMany({
    where: and(
      eq(payments.roundId, openRound.id),
      eq(payments.memberId, membership.id)
    ),
    orderBy: [desc(payments.submittedAt)],
  });

  const now = new Date();
  const installments: InstallmentOption[] = Array.from(
    { length: equb.contributionsPerRound },
    (_, idx) => {
      const num = idx + 1;
      const matching = myPayments.filter((p) => p.installmentNumber === num);
      const active = matching.find((p) => p.status !== "rejected");
      const latestRejected = matching.find((p) => p.status === "rejected");

      const dueAt = getInstallmentDueAt({
        roundStartsAt: openRound.startsAt,
        roundDueAt: openRound.dueAt,
        contributionFrequency: equb.contributionFrequency,
        contributionsPerRound: equb.contributionsPerRound,
        cutoffTimeEat: equb.cutoffTimeEat,
        installmentNumber: num,
      });

      const estimatedPenalty = calculateLatePenalty({
        dueAt,
        paidAt: now,
        latePenaltyType: equb.latePenaltyType,
        latePenaltyAmount: equb.latePenaltyAmount,
        lateGraceHours: equb.lateGraceHours,
      });

      return {
        number: num,
        dueAtIso: dueAt.toISOString(),
        status: active
          ? active.status
          : latestRejected
            ? "rejected"
            : "open",
        rejectionReason: latestRejected?.rejectionReason ?? null,
        estimatedPenalty,
      };
    }
  );

  return (
    <PayForm
      equbId={equb.id}
      equbName={equb.name}
      roundId={openRound.id}
      roundNumber={openRound.roundNumber}
      baseAmount={equb.contributionAmount}
      paymentInstructions={equb.paymentInstructions}
      installments={installments}
    />
  );
}