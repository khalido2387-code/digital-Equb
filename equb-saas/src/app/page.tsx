import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { ArrowRight, Crown, ShieldCheck, Users } from "lucide-react";
import { db } from "@/db";
import { equbMembers, equbs } from "@/db/schema";
import { getCurrentUser } from "@/lib/session";
import { formatEtb, formatFrequencyLabel } from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getDictionary } from "@/lib/i18n";
import { LanguageToggle } from "@/components/shared/language-toggle";

export default async function HomePage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <main className="mx-auto flex min-h-dvh max-w-md items-center justify-center p-6 text-sm text-muted-foreground">
        Signing in with Telegram...
      </main>
    );
  }

  const t = getDictionary(user.language);

  const [managedEqubs, memberships] = await Promise.all([
    db.query.equbs.findMany({
      where: eq(equbs.managerId, user.id),
      orderBy: [desc(equbs.createdAt)],
      with: {
        members: { columns: { id: true, memberStatus: true } },
      },
    }),
    db.query.equbMembers.findMany({
      where: and(
        eq(equbMembers.userId, user.id),
        eq(equbMembers.memberStatus, "active")
      ),
      with: {
        equb: {
          with: {
            members: { columns: { id: true, memberStatus: true } },
          },
        },
      },
    }),
  ]);

  const managedIds = new Set(managedEqubs.map((e) => e.id));
  const memberOnlyEqubs = memberships.filter((m) => !managedIds.has(m.equbId));

  return (
    <main className="mx-auto max-w-lg space-y-6 p-4 pb-12">
      <header className="flex items-center justify-between gap-2">
  <div>
    <p className="text-xs text-muted-foreground">{t.welcomeBack}</p>
    <h1 className="text-xl font-bold">{user.firstName}</h1>
  </div>
  <div className="flex items-center gap-2">
    <LanguageToggle currentLanguage={user.language} />
    {user.systemRole === "super_admin" && (
      <Button
        render={<Link href="/admin" />}
        nativeButton={false}
        size="sm"
        variant="outline"
      >
        <ShieldCheck className="mr-1.5 h-4 w-4" />
        {t.admin}
      </Button>
    )}
  </div>
</header>

      {managedEqubs.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-1.5 text-sm font-semibold">
            <Crown className="h-4 w-4 text-amber-500" />
            <span>Equbs You Manage (Sebsabi)</span>
          </div>

          {managedEqubs.map((equb) => {
            const count = equb.members.filter(
              (m) => m.memberStatus === "active"
            ).length;
            return (
              <Card key={equb.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{equb.name}</CardTitle>
                      <CardDescription>
                        {formatEtb(equb.contributionAmount)} ·{" "}
                        {formatFrequencyLabel(equb.contributionFrequency)} ·{" "}
                        {count} members
                      </CardDescription>
                    </div>
                    <Badge
                      variant={equb.status === "active" ? "default" : "secondary"}
                    >
                      {equb.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex gap-2">
                  <Button render={<Link href={`/equb/${equb.id}/manage`} />} nativeButton={false} size="sm" className="flex-1">
  Sebsabi Dashboard
</Button>
                  <Button render={<Link href={`/equb/${equb.id}`} />} nativeButton={false} size="sm" variant="outline">
  Board <ArrowRight className="ml-1 h-3.5 w-3.5" />
</Button>
                </CardContent>
              </Card>
            );
          })}
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center gap-1.5 text-sm font-semibold">
          <Users className="h-4 w-4 text-primary" />
          <span>My Equb Memberships</span>
        </div>

        {memberOnlyEqubs.length === 0 && managedEqubs.length === 0 ? (
          <Card>
            <CardContent className="space-y-2 py-8 text-center">
              <p className="text-sm font-medium">No Equbs joined yet</p>
              <p className="text-xs text-muted-foreground">
                Open an invite link from your Sebsabi to review the rules and
                join your group.
              </p>
            </CardContent>
          </Card>
        ) : memberOnlyEqubs.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            You are only managing Equbs listed above.
          </p>
        ) : (
          memberOnlyEqubs.map(({ equb, hasWon }) => {
            const count = equb.members.filter(
              (m) => m.memberStatus === "active"
            ).length;
            return (
              <Card key={equb.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">{equb.name}</CardTitle>
                      <CardDescription>
                        {formatEtb(equb.contributionAmount)} ·{" "}
                        {formatFrequencyLabel(equb.contributionFrequency)} ·{" "}
                        {count} members
                      </CardDescription>
                    </div>
                    <Badge variant={hasWon ? "secondary" : "outline"}>
                      {hasWon ? "Won" : "Active"}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex gap-2">
                  <Button render={<Link href={`/equb/${equb.id}`} />} nativeButton={false} size="sm" className="flex-1">
  Open Board <ArrowRight className="ml-1 h-3.5 w-3.5" />
</Button>
                  <Button render={<Link href={`/equb/${equb.id}/pay`} />} nativeButton={false} size="sm" variant="outline">
  Pay
</Button>
                </CardContent>
              </Card>
            );
          })
        )}
      </section>
    </main>
  );
}