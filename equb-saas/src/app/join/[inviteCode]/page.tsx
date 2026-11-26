import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import {
  formatEtb,
  formatFrequencyLabel,
  formatLatePenaltyRule,
  formatSebsabiFeeRule,
} from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import { JoinRulesCard } from "@/components/equb/join-rules-card";

export default async function JoinEqubPage({
  params,
}: {
  params: Promise<{ inviteCode: string }>;
}) {
  const { inviteCode } = await params;
  const user = await getCurrentUser();

  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.inviteCode, inviteCode),
    with: {
      manager: true,
      members: {
        columns: { id: true, userId: true, memberStatus: true },
      },
    },
  });

  if (!equb) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-lg font-semibold">Invite Link Not Found</h1>
        <p className="text-sm text-muted-foreground">
          Ask your Sebsabi for a valid Telegram Equb invite link.
        </p>
        <Button render={<Link href="/" />} nativeButton={false} variant="outline">
  Go to My Equbs
</Button>
      </main>
    );
  }

  const activeMembers = equb.members.filter((m) => m.memberStatus === "active");
  const alreadyMember = user
    ? Boolean(
        await db.query.equbMembers.findFirst({
          where: and(
            eq(equbMembers.equbId, equb.id),
            eq(equbMembers.userId, user.id),
            eq(equbMembers.memberStatus, "active")
          ),
        })
      )
    : false;

  const sebsabiName = [equb.manager.firstName, equb.manager.lastName]
    .filter(Boolean)
    .join(" ");

  const scheduleLabel =
    equb.contributionsPerRound > 1
      ? `Pay ${formatFrequencyLabel(equb.contributionFrequency)} (${equb.contributionsPerRound}x) · Draw ${formatFrequencyLabel(equb.drawFrequency)}`
      : `Pay & Draw ${formatFrequencyLabel(equb.drawFrequency)}`;

  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center p-4">
      <JoinRulesCard
        equbId={equb.id}
        inviteCode={equb.inviteCode}
        equbName={equb.name}
        sebsabiName={sebsabiName}
        activeMembers={activeMembers.length}
        amountLabel={`${formatEtb(equb.contributionAmount)} per installment`}
        scheduleLabel={scheduleLabel}
        cutoffTimeEat={equb.cutoffTimeEat}
        sebsabiFeeLabel={formatSebsabiFeeRule(
          equb.sebsabiFeeType,
          equb.sebsabiFeeValue
        )}
        latePenaltyLabel={formatLatePenaltyRule(
          equb.latePenaltyType,
          equb.latePenaltyAmount,
          equb.lateGraceHours,
          equb.penaltyDestination
        )}
        paymentInstructions={equb.paymentInstructions}
        alreadyMember={alreadyMember}
        isActive={equb.status === "active"}
      />
    </main>
  );
}