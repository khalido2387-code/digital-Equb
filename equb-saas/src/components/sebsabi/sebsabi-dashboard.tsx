"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  ArrowLeft,
  Banknote,
  Check,
  CheckCircle2,
  Copy,
  Dices,
  ExternalLink,
  HandHeart,
  ImagePlus,
  Loader2,
  Play,
  Send,
  ShieldAlert,
  Trophy,
  UserPlus,
  X,
} from "lucide-react";
import {
  markCashPaidAction,
  reviewPaymentAction,
} from "@/actions/payment.actions";
import {
  openRoundAction,
  recordPayoutProofAction,
  runDrawAction,
} from "@/actions/round.actions";
import { reviewPriorityRequestAction } from "@/actions/priority.actions";
import { addOfflineMemberAction } from "@/actions/member.actions";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface PendingPaymentView {
  id: string;
  memberName: string;
  installmentNumber: number;
  paymentMethod: string;
  baseAmount: number;
  penaltyAmount: number;
  referenceNumber: string | null;
  receiptUrl: string | null;
  submittedAtIso: string;
}

export interface ManageMemberView {
  id: string;
  displayName: string;
  phone: string | null;
  isOffline: boolean;
  hasWon: boolean;
  wonRoundNumber: number | null;
  approvedInstallments: number;
  pendingInstallments: number;
  nextUnpaidInstallment: number | null;
}

export interface PriorityRequestView {
  id: string;
  memberName: string;
  reason: string;
  status: "pending" | "approved" | "declined";
  sebsabiNote: string | null;
  createdAtIso: string;
}

export interface SebsabiDashboardProps {
  equb: {
    id: string;
    name: string;
    inviteCode: string;
    status: string;
    contributionAmount: number;
    contributionsPerRound: number;
  };
  currentRound: {
    id: string;
    roundNumber: number;
    status: "open" | "drawn" | "completed";
    grossPotAmount: number;
    sebsabiFeeAmount: number;
    totalPenaltyAmount: number;
    netPayoutAmount: number;
    winnerMemberId: string | null;
    winnerName: string | null;
    selectionMethod: string | null;
    guarantorName: string | null;
    guarantorPhone: string | null;
    payoutReference: string | null;
    payoutReceiptUrl: string | null;
    payoutSentAtIso: string | null;
    winnerConfirmedAtIso: string | null;
  } | null;
  pendingPayments: PendingPaymentView[];
  members: ManageMemberView[];
  priorityRequests: PriorityRequestView[];
  botUsername: string;
}

export function SebsabiDashboard({
  equb,
  currentRound,
  pendingPayments,
  members,
  priorityRequests,
  botUsername,
}: SebsabiDashboardProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copiedInvite, setCopiedInvite] = useState(false);

  // Reject receipt inline state
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [waiveCashPenalty, setWaiveCashPenalty] = useState(false);

  // Draw state
  const [drawMode, setDrawMode] = useState<"random_draw" | "manual_draw">(
    "random_draw"
  );
  const [manualWinnerId, setManualWinnerId] = useState("");
  const [guarantorName, setGuarantorName] = useState(
    currentRound?.guarantorName ?? ""
  );
  const [guarantorPhone, setGuarantorPhone] = useState(
    currentRound?.guarantorPhone ?? ""
  );

  // Payout proof state
  const [payoutRef, setPayoutRef] = useState(
    currentRound?.payoutReference ?? ""
  );
  const [payoutReceiptUrl, setPayoutReceiptUrl] = useState(
    currentRound?.payoutReceiptUrl ?? ""
  );
  const [uploadingPayout, setUploadingPayout] = useState(false);

  // Priority note state
  const [priorityNotes, setPriorityNotes] = useState<Record<string, string>>(
    {}
  );

  // Offline member form state
  const [offlineName, setOfflineName] = useState("");
  const [offlinePhone, setOfflinePhone] = useState("");

  const eligibleMembers = members.filter((m) => !m.hasWon);
  const pendingPriority = priorityRequests.filter((r) => r.status === "pending");
  const isReadOnly = equb.status !== "active";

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

  function handleReviewPayment(
    paymentId: string,
    decision: "approved" | "rejected"
  ) {
    startTransition(async () => {
      const res = await reviewPaymentAction({
        paymentId,
        decision,
        rejectionReason: decision === "rejected" ? rejectReason : undefined,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        decision === "approved" ? "Payment approved!" : "Payment rejected."
      );
      setRejectingId(null);
      setRejectReason("");
      router.refresh();
    });
  }

  function handleMarkCash(memberId: string, installmentNumber: number) {
    if (!currentRound) return;
    startTransition(async () => {
      const res = await markCashPaidAction({
        equbId: equb.id,
        roundId: currentRound.id,
        memberId,
        installmentNumber,
        waivePenalty: waiveCashPenalty,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Cash payment recorded!");
      router.refresh();
    });
  }

  function handleRunDraw() {
    if (!currentRound) return;
    startTransition(async () => {
      const res = await runDrawAction({
        equbId: equb.id,
        roundId: currentRound.id,
        mode: drawMode,
        manualWinnerMemberId:
          drawMode === "manual_draw" ? manualWinnerId : undefined,
        guarantorName,
        guarantorPhone,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`Winner selected: ${res.data.winnerName}!`);
      router.refresh();
    });
  }

  async function handlePayoutFileChange(
    e: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPayout(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error ?? "Upload failed.");
        return;
      }
      setPayoutReceiptUrl(data.url);
      toast.success("Payout screenshot attached!");
    } catch {
      toast.error("Failed to upload payout receipt.");
    } finally {
      setUploadingPayout(false);
    }
  }

  function handleRecordPayout(e: React.FormEvent) {
    e.preventDefault();
    if (!currentRound) return;

    startTransition(async () => {
      const res = await recordPayoutProofAction({
        roundId: currentRound.id,
        payoutReference: payoutRef,
        payoutReceiptUrl: payoutReceiptUrl || undefined,
        guarantorName,
        guarantorPhone,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success("Payout proof saved and winner notified!");
      router.refresh();
    });
  }

  function handlePriorityDecision(
    requestId: string,
    decision: "approved" | "declined"
  ) {
    startTransition(async () => {
      const res = await reviewPriorityRequestAction({
        requestId,
        decision,
        sebsabiNote: priorityNotes[requestId] ?? "",
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        decision === "approved"
          ? "Priority turn approved & round awarded!"
          : "Priority request declined."
      );
      router.refresh();
    });
  }

  function handleAddOfflineMember(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await addOfflineMemberAction({
        equbId: equb.id,
        offlineName,
        offlinePhone,
      });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(`${offlineName} added as offline cash member!`);
      setOfflineName("");
      setOfflinePhone("");
      router.refresh();
    });
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 p-4 pb-16">
      {/* Header */}
      <header className="flex items-center justify-between gap-2">
        <Button
          render={<Link href={`/equb/${equb.id}`} />}
          nativeButton={false}
          variant="ghost"
          size="sm"
          className="-ml-2"
        >
          <ArrowLeft className="mr-1 h-4 w-4" /> Live Board
        </Button>

        <Button size="sm" variant="outline" onClick={copyInviteLink}>
          {copiedInvite ? (
            <Check className="mr-1.5 h-3.5 w-3.5" />
          ) : (
            <Copy className="mr-1.5 h-3.5 w-3.5" />
          )}
          Copy Invite
        </Button>
      </header>

      <section className="space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Sebsabi Dashboard</h1>
          <Badge variant={equb.status === "active" ? "default" : "secondary"}>
            {currentRound
              ? `Round #${currentRound.roundNumber} · ${currentRound.status}`
              : "No Round"}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          {equb.name} · {members.length} active members ·{" "}
          {eligibleMembers.length} left to win
        </p>
      </section>

      {isReadOnly && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-300">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            This Equb is in <strong>{equb.status}</strong> mode. Contact your
            platform admin to renew the subscription.
          </span>
        </div>
      )}

      <Tabs defaultValue="queue" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="queue" className="text-xs">
            Queue{pendingPayments.length > 0 ? ` (${pendingPayments.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="draw" className="text-xs">
            Draw
          </TabsTrigger>
          <TabsTrigger value="priority" className="text-xs">
            Priority{pendingPriority.length > 0 ? ` (${pendingPriority.length})` : ""}
          </TabsTrigger>
          <TabsTrigger value="members" className="text-xs">
            Members
          </TabsTrigger>
        </TabsList>

        {/* ================================================================ */}
        {/* TAB 1: PENDING RECEIPTS + QUICK CASH CHECK-IN                    */}
        {/* ================================================================ */}
        <TabsContent value="queue" className="space-y-4 pt-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Pending Receipts ({pendingPayments.length})
              </CardTitle>
              <CardDescription>
                Verify Telebirr/CBE reference numbers before approving.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingPayments.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  All caught up! No pending receipts waiting for review.
                </p>
              ) : (
                pendingPayments.map((p) => (
                  <div
                    key={p.id}
                    className="space-y-3 rounded-lg border bg-muted/30 p-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold">{p.memberName}</p>
                        <p className="text-xs text-muted-foreground">
                          {p.paymentMethod.toUpperCase()}
                          {equb.contributionsPerRound > 1
                            ? ` · Installment #${p.installmentNumber}`
                            : ""}{" "}
                          · Ref:{" "}
                          <code className="rounded bg-background px-1 py-0.5 text-foreground">
                            {p.referenceNumber ?? "—"}
                          </code>
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-primary">
                          {formatEtb(p.baseAmount + p.penaltyAmount)}
                        </p>
                        {p.penaltyAmount > 0 && (
                          <p className="text-[10px] text-amber-400">
                            +{formatEtb(p.penaltyAmount)} Qitat
                          </p>
                        )}
                      </div>
                    </div>

                    {p.receiptUrl && (
                      <a
                        href={p.receiptUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block overflow-hidden rounded-md border bg-background"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.receiptUrl}
                          alt={`Receipt from ${p.memberName}`}
                          className="max-h-56 w-full object-contain"
                        />
                        <span className="flex items-center justify-center gap-1 border-t py-1 text-[11px] text-muted-foreground">
                          <ExternalLink className="h-3 w-3" /> Open full image
                        </span>
                      </a>
                    )}

                    {rejectingId === p.id ? (
                      <div className="space-y-2">
                        <Input
                          placeholder="Reason (e.g. Wrong amount / Ref not found)"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                        />
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={isPending || isReadOnly}
                            onClick={() => handleReviewPayment(p.id, "rejected")}
                            className="flex-1"
                          >
                            Confirm Reject
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setRejectingId(null);
                              setRejectReason("");
                            }}
                          >
                            Cancel
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          disabled={isPending || isReadOnly}
                          onClick={() => handleReviewPayment(p.id, "approved")}
                          className="flex-1"
                        >
                          <Check className="mr-1.5 h-3.5 w-3.5" />
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isPending || isReadOnly}
                          onClick={() => setRejectingId(p.id)}
                        >
                          <X className="mr-1 h-3.5 w-3.5" />
                          Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          {/* 1-Tap Cash Check-In */}
          {currentRound && currentRound.status === "open" && (
            <Card>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="flex items-center gap-1.5 text-base">
                      <Banknote className="h-4 w-4 text-primary" />
                      Quick Cash Check-In
                    </CardTitle>
                    <CardDescription>
                      1-tap record for cash or offline members.
                    </CardDescription>
                  </div>
                </div>
                <label className="flex items-center gap-2 pt-2 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={waiveCashPenalty}
                    onChange={(e) => setWaiveCashPenalty(e.target.checked)}
                    className="h-3.5 w-3.5 rounded border-input"
                  />
                  <span>Waive late penalty (Qitat) for cash check-ins</span>
                </label>
              </CardHeader>
              <CardContent className="divide-y divide-border/60 p-0">
                {members
                  .filter((m) => m.nextUnpaidInstallment !== null)
                  .map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between gap-2 px-4 py-2.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">
                          {m.displayName}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {equb.contributionsPerRound > 1
                            ? `Installment #${m.nextUnpaidInstallment} of ${equb.contributionsPerRound}`
                            : formatEtb(equb.contributionAmount)}
                          {m.isOffline ? " · Offline" : ""}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="secondary"
                        disabled={isPending || isReadOnly}
                        onClick={() =>
                          handleMarkCash(m.id, m.nextUnpaidInstallment!)
                        }
                      >
                        Mark Paid
                      </Button>
                    </div>
                  ))}
                {members.every((m) => m.nextUnpaidInstallment === null) && (
                  <p className="p-4 text-center text-xs text-emerald-400">
                    Every member has paid or has a pending receipt for this round!
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================================================================ */}
        {/* TAB 2: ROUND CONTROL, ETA DRAW & PAYOUT PROOF                    */}
        {/* ================================================================ */}
        <TabsContent value="draw" className="space-y-4 pt-3">
          {!currentRound || currentRound.status === "completed" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-base">
                  {currentRound
                    ? `Round #${currentRound.roundNumber} Completed`
                    : "Start Round #1"}
                </CardTitle>
                <CardDescription>
                  {eligibleMembers.length > 0
                    ? `${eligibleMembers.length} eligible members remaining. Open the next round to notify all members.`
                    : "All members have won! This Equb cycle is complete."}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button
                  className="w-full"
                  disabled={
                    isPending ||
                    isReadOnly ||
                    members.length < 2 ||
                    eligibleMembers.length === 0
                  }
                  onClick={handleOpenRound}
                >
                  <Play className="mr-2 h-4 w-4" />
                  {isPending
                    ? "Opening Round..."
                    : `Open Round #${(currentRound?.roundNumber ?? 0) + 1}`}
                </Button>
              </CardContent>
            </Card>
          ) : currentRound.status === "open" ? (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Dices className="h-4 w-4 text-primary" />
                  Round #{currentRound.roundNumber} — Select Winner (Eta)
                </CardTitle>
                <CardDescription>
                  Net Payout: <strong>{formatEtb(currentRound.netPayoutAmount)}</strong>{" "}
                  (Gross {formatEtb(currentRound.grossPotAmount)} − Fee{" "}
                  {formatEtb(currentRound.sebsabiFeeAmount)})
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setDrawMode("random_draw")}
                    className={`rounded-md border p-2.5 text-left text-xs transition ${
                      drawMode === "random_draw"
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    <p className="font-semibold">Digital Random Draw</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Fair draw among {eligibleMembers.length} eligible
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawMode("manual_draw")}
                    className={`rounded-md border p-2.5 text-left text-xs transition ${
                      drawMode === "manual_draw"
                        ? "border-primary bg-primary/15 text-primary"
                        : "border-border text-muted-foreground"
                    }`}
                  >
                    <p className="font-semibold">In-Person Draw</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      Pick the paper-draw winner
                    </p>
                  </button>
                </div>

                {drawMode === "manual_draw" && (
                  <div className="space-y-1.5">
                    <Label>Choose Winner</Label>
                    <Select
                      value={manualWinnerId}
                      onValueChange={(val) => setManualWinnerId(val ?? "")}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select eligible member..." />
                      </SelectTrigger>
                      <SelectContent>
                        {eligibleMembers.map((m) => (
                          <SelectItem key={m.id} value={m.id}>
                            {m.displayName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Separator />

                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground">
                    Optional Guarantor (Was)
                  </p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Input
                      placeholder="Guarantor Name"
                      value={guarantorName}
                      onChange={(e) => setGuarantorName(e.target.value)}
                    />
                    <Input
                      placeholder="Guarantor Phone"
                      value={guarantorPhone}
                      onChange={(e) => setGuarantorPhone(e.target.value)}
                    />
                  </div>
                </div>

                <Button
                  className="w-full"
                  disabled={
                    isPending ||
                    isReadOnly ||
                    (drawMode === "manual_draw" && !manualWinnerId)
                  }
                  onClick={handleRunDraw}
                >
                  <Trophy className="mr-2 h-4 w-4" />
                  {isPending
                    ? "Running Draw..."
                    : drawMode === "random_draw"
                      ? "Run Fair Digital Eta Draw"
                      : "Confirm Manual Winner"}
                </Button>
              </CardContent>
            </Card>
          ) : (
            /* Round is DRAWN -> Upload Payout Proof */
            <Card className="border-amber-500/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  Winner: {currentRound.winnerName}
                </CardTitle>
                <CardDescription>
                  Send <strong>{formatEtb(currentRound.netPayoutAmount)}</strong>{" "}
                  and upload transfer proof below so the winner can confirm.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {currentRound.payoutSentAtIso ? (
                  <div className="space-y-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs">
                    <p className="flex items-center gap-1.5 font-semibold text-emerald-400">
                      <CheckCircle2 className="h-4 w-4" />
                      Payout Proof Recorded (Ref: {currentRound.payoutReference})
                    </p>
                    <p className="text-muted-foreground">
                      Waiting for <strong>{currentRound.winnerName}</strong> to
                      tap &quot;I Received the Payout&quot; on the board.
                    </p>
                  </div>
                ) : null}

                <form onSubmit={handleRecordPayout} className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="payout-ref">
                      Payout Reference Number (or CASH)
                    </Label>
                    <Input
                      id="payout-ref"
                      placeholder="e.g. FT26331XYZ or CASH"
                      value={payoutRef}
                      onChange={(e) => setPayoutRef(e.target.value)}
                      required
                    />
                  </div>

                  <div className="grid gap-2 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor="g-name">Guarantor (Was) Name</Label>
                      <Input
                        id="g-name"
                        placeholder="Optional"
                        value={guarantorName}
                        onChange={(e) => setGuarantorName(e.target.value)}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="g-phone">Guarantor Phone</Label>
                      <Input
                        id="g-phone"
                        placeholder="Optional"
                        value={guarantorPhone}
                        onChange={(e) => setGuarantorPhone(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="payout-file">
                      Payout Screenshot (Optional)
                    </Label>
                    <label
                      htmlFor="payout-file"
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed p-3 text-xs text-muted-foreground hover:bg-muted/40"
                    >
                      {uploadingPayout ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Uploading...
                        </>
                      ) : payoutReceiptUrl ? (
                        <span className="text-primary">
                          Screenshot attached · Tap to replace
                        </span>
                      ) : (
                        <>
                          <ImagePlus className="h-4 w-4" />
                          Attach Telebirr / CBE payout receipt
                        </>
                      )}
                    </label>
                    <input
                      id="payout-file"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handlePayoutFileChange}
                      className="hidden"
                    />
                  </div>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isPending || uploadingPayout || isReadOnly}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    {isPending
                      ? "Saving..."
                      : currentRound.payoutSentAtIso
                        ? "Update Payout Proof"
                        : "Save Payout Proof & Notify Winner"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ================================================================ */}
        {/* TAB 3: PRIVATE PRIORITY REQUESTS INBOX                           */}
        {/* ================================================================ */}
        <TabsContent value="priority" className="space-y-4 pt-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <HandHeart className="h-4 w-4 text-primary" />
                Private Priority Requests
              </CardTitle>
              <CardDescription>
                Only you can see member reasons. Approving awards this round and
                skips the random draw.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {priorityRequests.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No priority turn requests for the current round.
                </p>
              ) : (
                priorityRequests.map((req) => (
                  <div
                    key={req.id}
                    className="space-y-2.5 rounded-lg border bg-muted/30 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold">{req.memberName}</p>
                      <Badge
                        variant={
                          req.status === "approved"
                            ? "default"
                            : req.status === "declined"
                              ? "secondary"
                              : "outline"
                        }
                      >
                        {req.status}
                      </Badge>
                    </div>
                    <p className="rounded-md bg-background/70 p-2.5 text-xs leading-relaxed">
                      &ldquo;{req.reason}&rdquo;
                    </p>

                    {req.status === "pending" &&
                      currentRound?.status === "open" && (
                        <div className="space-y-2 pt-1">
                          <Input
                            placeholder="Optional private note to member..."
                            value={priorityNotes[req.id] ?? ""}
                            onChange={(e) =>
                              setPriorityNotes((prev) => ({
                                ...prev,
                                [req.id]: e.target.value,
                              }))
                            }
                          />
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              disabled={isPending || isReadOnly}
                              onClick={() =>
                                handlePriorityDecision(req.id, "approved")
                              }
                              className="flex-1"
                            >
                              Approve &amp; Award Round
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={isPending || isReadOnly}
                              onClick={() =>
                                handlePriorityDecision(req.id, "declined")
                              }
                            >
                              Decline
                            </Button>
                          </div>
                        </div>
                      )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ================================================================ */}
        {/* TAB 4: ROSTER & OFFLINE CASH MEMBERS                             */}
        {/* ================================================================ */}
        <TabsContent value="members" className="space-y-4 pt-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <UserPlus className="h-4 w-4 text-primary" />
                Add Offline Cash Member
              </CardTitle>
              <CardDescription>
                For members who don&apos;t use Telegram. They are included in
                draws and Quick Cash Check-In.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleAddOfflineMember} className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    placeholder="Full Name (e.g. W/ro Almaz)"
                    value={offlineName}
                    onChange={(e) => setOfflineName(e.target.value)}
                    required
                  />
                  <Input
                    placeholder="Phone (Optional)"
                    value={offlinePhone}
                    onChange={(e) => setOfflinePhone(e.target.value)}
                  />
                </div>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isPending || isReadOnly}
                  className="w-full"
                >
                  Add Offline Member
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-base">
                Member Roster ({members.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="divide-y divide-border/60 p-0">
              {members.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between px-4 py-2.5 text-sm"
                >
                  <div>
                    <p className="font-medium">
                      {m.displayName}{" "}
                      {m.isOffline && (
                        <Badge variant="outline" className="ml-1 text-[10px]">
                          Offline
                        </Badge>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {m.phone ?? (m.isOffline ? "No phone" : "Telegram member")}
                    </p>
                  </div>
                  <Badge variant={m.hasWon ? "secondary" : "outline"}>
                    {m.hasWon ? `Won #${m.wonRoundNumber}` : "Eligible"}
                  </Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </main>
  );
}