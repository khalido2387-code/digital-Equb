import Link from "next/link";
import { desc } from "drizzle-orm";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { db } from "@/db";
import { equbs } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { Button } from "@/components/ui/button";
import {
  AdminWorkspaceManager,
  type AdminEqubRow,
} from "@/components/sebsabi/admin-workspace-manager";

export default async function AdminPage() {
  const user = await getCurrentUser();

  if (!user || user.systemRole !== "super_admin") {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
        <p className="text-base font-semibold">Super-Admin Access Required</p>
        <p className="text-sm text-muted-foreground">
          Your Telegram ID is not authorized to access platform provisioning.
        </p>
        <Button render={<Link href="/" />} nativeButton={false} variant="outline">
  Back to My Equbs
</Button>
      </main>
    );
  }

  const rows = await db.query.equbs.findMany({
    orderBy: [desc(equbs.createdAt)],
    with: {
      manager: true,
      members: {
        columns: { id: true, memberStatus: true },
      },
    },
  });

  const formatted: AdminEqubRow[] = rows.map((e) => ({
    id: e.id,
    name: e.name,
    inviteCode: e.inviteCode,
    contributionAmount: e.contributionAmount,
    contributionFrequency: e.contributionFrequency,
    drawFrequency: e.drawFrequency,
    contributionsPerRound: e.contributionsPerRound,
    sebsabiFeeType: e.sebsabiFeeType,
    sebsabiFeeValue: e.sebsabiFeeValue,
    latePenaltyType: e.latePenaltyType,
    latePenaltyAmount: e.latePenaltyAmount,
    lateGraceHours: e.lateGraceHours,
    penaltyDestination: e.penaltyDestination,
    status: e.status,
    subscriptionExpiresAt: e.subscriptionExpiresAt,
    managerName: [e.manager.firstName, e.manager.lastName]
      .filter(Boolean)
      .join(" "),
    managerTelegramId: e.manager.telegramId,
    memberCount: e.members.filter((m) => m.memberStatus === "active").length,
  }));

  return (
    <main className="mx-auto max-w-2xl space-y-6 p-4 pb-12">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-bold">Super-Admin Console</h1>
        </div>
        <Button render={<Link href="/" />} nativeButton={false} variant="ghost" size="sm">
  <ArrowLeft className="mr-1.5 h-4 w-4" /> Home
</Button>
      </div>

      <AdminWorkspaceManager
        equbs={formatted}
        botUsername={process.env.NEXT_PUBLIC_BOT_USERNAME ?? ""}
      />
    </main>
  );
}