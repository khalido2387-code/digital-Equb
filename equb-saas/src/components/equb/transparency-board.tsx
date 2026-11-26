"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crown,
  Play,
  Receipt,
  Settings,
  Trophy,
  XCircle,
} from "lucide-react";
import { openRoundAction } from "@/actions/round.actions";
import { formatEtb } from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

export interface MemberRowView {
  id: string;
  displayName: string;
  isOffline: boolean;
  hasWon: boolean;
  wonRoundNumber: number | null;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  isCurrentUser: boolean;
}

export interface PastRoundView {
  roundNumber: number;
  winnerName: string;
  netPayoutAmount: number;
  selectionMethod: string | null;
  status: string;
}

export interface TransparencyBoardProps {
  equb: {
    id: string;
    name: string;
    inviteCode: string;
    status: string;
    contributionAmount: number;
    contributionsPerRound: number;
    scheduleLabel: string;
    cutoffTimeEat: string;
    sebsabiFeeLabel: string;
    latePenaltyLabel: string;
    paymentInstructions: string;
    sebsabiName: string;
  };
  currentRound: {
    id: string;
    roundNumber: number;
    dueAtIso: string;
    status: "open" | "drawn" | "completed";
    grossPotAmount: number;
    sebsabiFeeAmount: number;
    totalPenaltyAmount: number;
    netPayoutAmount: number;
    collectedAmount: number;
    approvedInstallments: number;
    expectedInstallments: number;
    winnerName: string | null;
  } | null;
  members: MemberRowView[];
  pastRounds: PastRoundView[];
  isManager: boolean;
  isMember: boolean;
  botUsername: string;
}

export function TransparencyBoard({
  equb,
  currentRound,
  members,
  pastRounds,
  isManager,
  isMember,
  botUsername,
}: TransparencyBoardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedInvite, setCopiedInvite] = useState(false);

  const progressPct =
    currentRound && currentRound.expectedInstallments > 0
      ? Math.min(
          100,
          Math.round(
            (currentRound.approvedInstallments /
              currentRound.expectedInstallments) *
              100
          )
        )
      : 0;

  function copyPaymentDetails() {
    navigator.clipboard.writeText(equb.paymentInstructions);
    setCopiedAccount(true);
    toast.success("Payment account copied!");
    setTimeout(() => setCopiedAccount(false), 2000);
  }

  function copyInviteLink() {
  const shortName = process.env.NEXT_PUBLIC_MINI_APP_SHORT_NAME;
  const link =
    botUsername && shortName
      ? `https://t.me/${botUsername}/${shortName}?startapp=join_${equb.inviteCode}`
      : botUsername
        ? `https://t.me/${botUsername}?start=join_${equb.inviteCode}`
        : `${window.location.origin}/join/${equb.inviteCode}`;

  navigator.clipboard.writeText(link);
  setCopiedInvite(true);
  toast.success("Member invite link copied!");
  setTimeout(() => setCopiedInvite(false), 2000);
}

  function handleOpenRound() {
    startTransition(async () => {
      const res = await openRoundAction({ equbId: equb.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Round #${res.data.roundNumber} opened!`);
      router.refresh();
    });
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 p-4 pb-16">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <Button
          render={<Link href="/" />}
          nativeButton={false}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> My Equbs
        </Button>

        <div className="flex items-center gap-2">
          {isManager && (
            <Button
              render={<Link href={`/equb/${equb.id}/manage`} />}
              nativeButton={false}
              size="sm"
              variant="secondary"
            >
              <Settings className="mr-1.5 h-3.5 w-3.5" />
              Manage
            </Button>
          )}
        </div>
      </header>

      {/* Equb Header */}
      <section className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold tracking-tight">{equb.name}</h1>
          <Badge variant={equb.status === "active" ? "default" : "secondary"}>
            {equb.status}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Sebsabi: <span className="text-foreground">{equb.sebsabiName}</span> ·{" "}
          {equb.scheduleLabel} · {members.length} members
        </p>
      </section>

      {/* Current Round Pot Card */}
      {currentRound ? (
        <Card className="border-primary/30 bg-gradient-to-b from-card to-primary/5">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="border-primary/40 text-primary">
                Round #{currentRound.roundNumber} · {currentRound.status.toUpperCase()}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Due{" "}
                {new Date(currentRound.dueAtIso).toLocaleString("en-US", {
                  timeZone: "Africa/Addis_Ababa",
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}{" "}
                EAT
              </span>
            </div>
            <CardTitle className="pt-1 text-2xl font-bold">
              {formatEtb(currentRound.collectedAmount)}
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                / {formatEtb(currentRound.grossPotAmount)}
              </span>
            </CardTitle>
            <CardDescription>
              {currentRound.approvedInstallments} of{" "}
              {currentRound.expectedInstallments} installments verified ({progressPct}%)
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Progress Bar */}
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-secondary">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            {/* Pot Math Breakdown */}
            <div className="grid grid-cols-3 gap-2 rounded-lg border bg-background/60 p-2.5 text-center text-xs">
              <div>
                <p className="text-muted-foreground">Gross Pot</p>
                <p className="font-semibold">
                  {formatEtb(currentRound.grossPotAmount)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Sebsabi Cut</p>
                <p className="font-semibold">
                  -{formatEtb(currentRound.sebsabiFeeAmount)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Net Payout</p>
                <p className="font-semibold text-primary">
                  {formatEtb(currentRound.netPayoutAmount)}
                </p>
              </div>
            </div>

            {currentRound.winnerName && (
              <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                <Trophy className="h-4 w-4 shrink-0 text-amber-400" />
                <span>
                  Winner: <strong>{currentRound.winnerName}</strong>
                </span>
              </div>
            )}

            {/* Primary Action CTA */}
            {currentRound.status === "open" && isMember && equb.status === "active" && (
              <Button
                render={<Link href={`/equb/${equb.id}/pay`} />}
                nativeButton={false}
                className="w-full"
              >
                <Receipt className="mr-2 h-4 w-4" />
                Submit Payment Receipt
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">No Round Open Yet</CardTitle>
            <CardDescription>
              {isManager
                ? "Invite your members first, then open Round #1 to start collecting receipts."
                : "Your Sebsabi has not opened the next round yet. You will receive a Telegram alert once it opens."}
            </CardDescription>
          </CardHeader>
          {isManager && equb.status === "active" && (
            <CardContent className="flex flex-wrap gap-2">
              <Button
                onClick={handleOpenRound}
                disabled={isPending || members.length < 2}
                className="flex-1"
              >
                <Play className="mr-1.5 h-4 w-4" />
                {isPending ? "Opening..." : "Open Round #1"}
              </Button>
              <Button variant="outline" onClick={copyInviteLink}>
                {copiedInvite ? (
                  <Check className="mr-1.5 h-4 w-4" />
                ) : (
                  <Copy className="mr-1.5 h-4 w-4" />
                )}
                Invite Link
              </Button>
            </CardContent>
          )}
        </Card>
      )}

      {/* Live Member Ledger */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">
              Live Payment Status ({members.length})
            </CardTitle>
            {isManager && (
              <Button size="sm" variant="ghost" onClick={copyInviteLink}>
                {copiedInvite ? (
                  <Check className="mr-1 h-3.5 w-3.5" />
                ) : (
                  <Copy className="mr-1 h-3.5 w-3.5" />
                )}
                Invite
              </Button>
            )}
          </div>
          <CardDescription>
            Verified in real time by Sebsabi {equb.sebsabiName}
          </CardDescription>
        </CardHeader>

        <CardContent className="divide-y divide-border/60 p-0">
          {members.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              No active members yet.
            </p>
          ) : (
            members.map((m) => {
              const target = equb.contributionsPerRound;
              const isFullyPaid = m.approvedCount >= target;
              const hasPending = m.pendingCount > 0;
              const hasRejectedOnly =
                !isFullyPaid && !hasPending && m.rejectedCount > 0;

              return (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="truncate text-sm font-medium">
                        {m.displayName}
                        {m.isCurrentUser && (
                          <span className="ml-1 text-xs text-primary">(You)</span>
                        )}
                      </p>
                      {m.isOffline && (
                        <Badge variant="outline" className="text-[10px]">
                          Cash
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {m.hasWon
                        ? `Won Round #${m.wonRoundNumber ?? ""}`
                        : "Eligible for next draw"}
                    </p>
                  </div>

                  {currentRound ? (
                    <div className="shrink-0">
                      {isFullyPaid ? (
                        <Badge className="gap-1 bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/20">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {target > 1 ? `${m.approvedCount}/${target}` : "Paid"}
                        </Badge>
                      ) : hasPending ? (
                        <Badge className="gap-1 bg-amber-500/15 text-amber-400 hover:bg-amber-500/20">
                          <Clock className="h-3.5 w-3.5" />
                          {target > 1
                            ? `${m.approvedCount}/${target} · Pending`
                            : "Pending"}
                        </Badge>
                      ) : hasRejectedOnly ? (
                        <Badge className="gap-1 bg-rose-500/15 text-rose-400 hover:bg-rose-500/20">
                          <XCircle className="h-3.5 w-3.5" />
                          Rejected
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-muted-foreground">
                          {target > 1
                            ? `${m.approvedCount}/${target} Unpaid`
                            : "Unpaid"}
                        </Badge>
                      )}
                    </div>
                  ) : (
                    <Badge variant="outline" className="text-xs text-muted-foreground">
                      Ready
                    </Badge>
                  )}
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Payment Account & Group Rules */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold">
              Payment Account &amp; Group Rules
            </CardTitle>
            <Button size="sm" variant="outline" onClick={copyPaymentDetails}>
              {copiedAccount ? (
                <Check className="mr-1 h-3.5 w-3.5" />
              ) : (
                <Copy className="mr-1 h-3.5 w-3.5" />
              )}
              Copy Account
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3 text-xs text-muted-foreground">
          <p className="whitespace-pre-wrap rounded-md border bg-muted/40 p-2.5 text-sm text-foreground">
            {equb.paymentInstructions}
          </p>
          <Separator />
          <div className="space-y-1">
            <p>
              <strong className="text-foreground">Contribution:</strong>{" "}
              {formatEtb(equb.contributionAmount)} ({equb.scheduleLabel}, cutoff{" "}
              {equb.cutoffTimeEat} EAT)
            </p>
            <p>
              <strong className="text-foreground">Sebsabi Cut:</strong>{" "}
              {equb.sebsabiFeeLabel}
            </p>
            <p>
              <strong className="text-foreground">Late Penalty (Qitat):</strong>{" "}
              {equb.latePenaltyLabel}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Past Winners */}
      {pastRounds.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-1.5 text-sm font-semibold">
              <Crown className="h-4 w-4 text-amber-400" />
              Past Winners
            </CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-border/60 p-0 text-sm">
            {pastRounds.map((r) => (
              <div
                key={r.roundNumber}
                className="flex items-center justify-between px-4 py-2.5"
              >
                <div>
                  <p className="font-medium">
                    Round #{r.roundNumber} — {r.winnerName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.selectionMethod === "priority_approved"
                      ? "Priority Turn"
                      : r.selectionMethod === "manual_draw"
                        ? "In-Person Draw"
                        : "Digital Eta Draw"}
                  </p>
                </div>
                <span className="font-semibold text-primary">
                  {formatEtb(r.netPayoutAmount)}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </main>
  );
}