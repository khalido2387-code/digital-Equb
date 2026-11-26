"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { BellRing, CheckCircle2, HandHeart, Trophy } from "lucide-react";
import { submitPriorityRequestAction } from "@/actions/priority.actions";
import { confirmPayoutReceivedAction } from "@/actions/round.actions";
import { formatEtb } from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface MemberRoundActionsProps {
  equbId: string;
  botUsername: string;
  botStarted: boolean;
  isActiveMember: boolean;
  memberHasWon: boolean;
  currentRound: {
    id: string;
    roundNumber: number;
    status: "open" | "drawn" | "completed";
    netPayoutAmount: number;
    isCurrentUserWinner: boolean;
    payoutReference: string | null;
    payoutReceiptUrl: string | null;
    payoutSent: boolean;
    winnerConfirmed: boolean;
  } | null;
  myPriorityRequest: {
    status: "pending" | "approved" | "declined";
    sebsabiNote: string | null;
  } | null;
}

export function MemberRoundActions({
  equbId,
  botUsername,
  botStarted,
  isActiveMember,
  memberHasWon,
  currentRound,
  myPriorityRequest,
}: MemberRoundActionsProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [showPriorityForm, setShowPriorityForm] = useState(false);
  const [reason, setReason] = useState("");

  function handlePrioritySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!currentRound) return;

    startTransition(async () => {
      const res = await submitPriorityRequestAction({
        equbId,
        roundId: currentRound.id,
        reason,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Private priority request sent to your Sebsabi.");
      setShowPriorityForm(false);
      setReason("");
      router.refresh();
    });
  }

  function handleConfirmPayout() {
    if (!currentRound) return;
    startTransition(async () => {
      const res = await confirmPayoutReceivedAction({ roundId: currentRound.id });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Payout confirmed! Round is now closed.");
      router.refresh();
    });
  }

  const showReminderBanner = !botStarted && Boolean(botUsername);
  const showWinnerConfirm =
    currentRound &&
    currentRound.status === "drawn" &&
    currentRound.isCurrentUserWinner;
  const showPrioritySection =
    isActiveMember &&
    !memberHasWon &&
    currentRound &&
    currentRound.status === "open";

  if (!showReminderBanner && !showWinnerConfirm && !showPrioritySection) {
    return null;
  }

  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 pb-12">
      {/* 1. Enable Free Telegram Bot Reminders */}
      {showReminderBanner && (
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="flex items-center justify-between gap-3 py-3.5">
            <div className="flex items-start gap-2.5">
              <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <div className="text-xs">
                <p className="font-semibold text-foreground">
                  Enable Telegram Reminders
                </p>
                <p className="text-muted-foreground">
                  Press Start in the bot once to receive due-date &amp; winner alerts.
                </p>
              </div>
            </div>
            <Button
              render={
                <a
                  href={`https://t.me/${botUsername}?start=notify`}
                  target="_blank"
                  rel="noreferrer"
                />
              }
              nativeButton={false}
              size="sm"
              variant="secondary"
            >
              Enable
            </Button>
          </CardContent>
        </Card>
      )}

      {/* 2. Winner Payout Confirmation */}
      {showWinnerConfirm && (
        <Card className="border-emerald-500/40 bg-emerald-500/10">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-base text-emerald-300">
              <Trophy className="h-4 w-4" />
              You Won Round #{currentRound.roundNumber}!
            </CardTitle>
            <CardDescription>
              Net Payout:{" "}
              <strong className="text-foreground">
                {formatEtb(currentRound.netPayoutAmount)}
              </strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            {currentRound.payoutSent ? (
              <>
                <p>
                  Your Sebsabi sent the payout (Ref:{" "}
                  <code className="rounded bg-background px-1.5 py-0.5 text-foreground">
                    {currentRound.payoutReference}
                  </code>
                  ). Once the money is in your account, confirm below.
                </p>
                {currentRound.payoutReceiptUrl && (
                  <a
                    href={currentRound.payoutReceiptUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-block text-primary underline"
                  >
                    View Sebsabi&apos;s payout screenshot
                  </a>
                )}
                <Button
                  className="w-full"
                  disabled={isPending}
                  onClick={handleConfirmPayout}
                >
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  {isPending ? "Confirming..." : "I Received the Payout"}
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground">
                Waiting for your Sebsabi to transfer the pot and upload payout
                proof.
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* 3. Private Priority Turn Request */}
      {showPrioritySection && (
        <Card>
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2 text-sm font-semibold">
                <HandHeart className="h-4 w-4 text-primary" />
                Need This Round Urgently?
              </CardTitle>
              {myPriorityRequest && (
                <Badge variant="outline">{myPriorityRequest.status}</Badge>
              )}
            </div>
            <CardDescription className="text-xs">
              Send a private priority request directly to the Sebsabi. Other
              members will never see your reason.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {myPriorityRequest ? (
              <div className="rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
                {myPriorityRequest.status === "pending"
                  ? "Your private priority request is pending Sebsabi review."
                  : myPriorityRequest.status === "declined"
                    ? `Request declined.${myPriorityRequest.sebsabiNote ? ` Sebsabi note: ${myPriorityRequest.sebsabiNote}` : ""}`
                    : "Approved!"}
              </div>
            ) : showPriorityForm ? (
              <form onSubmit={handlePrioritySubmit} className="space-y-3">
                <Textarea
                  rows={3}
                  placeholder="Briefly explain your emergency or urgent need (private to Sebsabi)..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  required
                />
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isPending}
                    className="flex-1"
                  >
                    {isPending ? "Sending..." : "Send Private Request"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setShowPriorityForm(false)}
                  >
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => setShowPriorityForm(true)}
              >
                Request Priority Turn
              </Button>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}