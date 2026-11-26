"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Copy, ExternalLink, Plus } from "lucide-react";
import {
  createEqubAction,
  updateEqubStatusAction,
} from "@/actions/equb.actions";
import {
  formatEtb,
  formatFrequencyLabel,
  formatLatePenaltyRule,
  formatSebsabiFeeRule,
  type Frequency,
  type LatePenaltyType,
  type PenaltyDestination,
  type SebsabiFeeType,
} from "@/lib/equb-math";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface AdminEqubRow {
  id: string;
  name: string;
  inviteCode: string;
  contributionAmount: number;
  contributionFrequency: Frequency;
  drawFrequency: Frequency;
  contributionsPerRound: number;
  sebsabiFeeType: SebsabiFeeType;
  sebsabiFeeValue: number;
  latePenaltyType: LatePenaltyType;
  latePenaltyAmount: number;
  lateGraceHours: number;
  penaltyDestination: PenaltyDestination;
  status: "active" | "read_only" | "paused" | "completed";
  subscriptionExpiresAt: Date | null;
  managerName: string;
  managerTelegramId: string;
  memberCount: number;
}

export function AdminWorkspaceManager({
  equbs,
  botUsername,
}: {
  equbs: AdminEqubRow[];
  botUsername: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Form state
  const [name, setName] = useState("");
  const [managerTelegramId, setManagerTelegramId] = useState("");
  const [managerDisplayName, setManagerDisplayName] = useState("");
  const [includeManagerAsMember, setIncludeManagerAsMember] = useState(true);
  const [contributionAmount, setContributionAmount] = useState("1000");
  const [contributionFrequency, setContributionFrequency] =
    useState<Frequency>("weekly");
  const [drawFrequency, setDrawFrequency] = useState<Frequency>("weekly");
  const [contributionsPerRound, setContributionsPerRound] = useState("1");
  const [cutoffTimeEat, setCutoffTimeEat] = useState("18:00");
  const [paymentInstructions, setPaymentInstructions] = useState("");
  const [sebsabiFeeType, setSebsabiFeeType] =
    useState<SebsabiFeeType>("none");
  const [sebsabiFeeInput, setSebsabiFeeInput] = useState("0");
  const [latePenaltyType, setLatePenaltyType] =
    useState<LatePenaltyType>("none");
  const [latePenaltyAmount, setLatePenaltyAmount] = useState("0");
  const [lateGraceHours, setLateGraceHours] = useState("0");
  const [penaltyDestination, setPenaltyDestination] =
    useState<PenaltyDestination>("winner");
  const [subscriptionDays, setSubscriptionDays] = useState("30");

  function handleFrequencyChange(nextContrib: Frequency, nextDraw: Frequency) {
    setContributionFrequency(nextContrib);
    setDrawFrequency(nextDraw);
    if (nextContrib === "daily" && nextDraw === "weekly") {
      setContributionsPerRound("7");
    } else if (nextContrib === "daily" && nextDraw === "monthly") {
      setContributionsPerRound("30");
    } else if (nextContrib === nextDraw) {
      setContributionsPerRound("1");
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await createEqubAction({
        name,
        managerTelegramId,
        managerDisplayName,
        includeManagerAsMember,
        contributionAmount: Number(contributionAmount),
        contributionFrequency,
        drawFrequency,
        contributionsPerRound: Number(contributionsPerRound),
        cutoffTimeEat,
        paymentInstructions,
        sebsabiFeeType,
        sebsabiFeeInput: Number(sebsabiFeeInput),
        latePenaltyType,
        latePenaltyAmount: Number(latePenaltyAmount),
        lateGraceHours: Number(lateGraceHours),
        penaltyDestination,
        subscriptionDays: Number(subscriptionDays),
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success("Equb workspace created!");
      setName("");
      setManagerTelegramId("");
      setManagerDisplayName("");
      setPaymentInstructions("");
      router.refresh();
    });
  }

  function copyInviteLink(equbId: string, inviteCode: string) {
    const link = botUsername
      ? `https://t.me/${botUsername}?start=join_${inviteCode}`
      : `${window.location.origin}/join/${inviteCode}`;
    navigator.clipboard.writeText(link);
    setCopiedId(equbId);
    toast.success("Invite link copied!");
    setTimeout(() => setCopiedId(null), 2000);
  }

  function handleStatusChange(
    equbId: string,
    status: "active" | "read_only" | "paused" | "completed",
    extendDays?: number
  ) {
    startTransition(async () => {
      const res = await updateEqubStatusAction({ equbId, status, extendDays });
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        extendDays ? `Extended by ${extendDays} days` : `Status set to ${status}`
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Plus className="h-5 w-5" /> Provision New Equb Workspace
          </CardTitle>
          <CardDescription>
            Create an isolated workspace and assign its Sebsabi by Telegram ID.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="equb-name">Equb Name</Label>
                <Input
                  id="equb-name"
                  placeholder="e.g. Bole Merchants Equb"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sub-days">Subscription Length (Days)</Label>
                <Input
                  id="sub-days"
                  type="number"
                  min={1}
                  value={subscriptionDays}
                  onChange={(e) => setSubscriptionDays(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="tg-id">Sebsabi Telegram ID</Label>
                <Input
                  id="tg-id"
                  placeholder="e.g. 123456789"
                  value={managerTelegramId}
                  onChange={(e) => setManagerTelegramId(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="tg-name">Sebsabi Display Name</Label>
                <Input
                  id="tg-name"
                  placeholder="e.g. Ato Dawit"
                  value={managerDisplayName}
                  onChange={(e) => setManagerDisplayName(e.target.value)}
                  required
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={includeManagerAsMember}
                onChange={(e) => setIncludeManagerAsMember(e.target.checked)}
                className="h-4 w-4 rounded border-input"
              />
              <span>Also add Sebsabi as a participating member slot</span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="amount">Contribution per Installment (ETB)</Label>
                <Input
                  id="amount"
                  type="number"
                  min={10}
                  value={contributionAmount}
                  onChange={(e) => setContributionAmount(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cutoff">Cutoff Time (EAT 24h)</Label>
                <Input
                  id="cutoff"
                  type="time"
                  value={cutoffTimeEat}
                  onChange={(e) => setCutoffTimeEat(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Payment Schedule</Label>
                <Select
                  value={contributionFrequency}
                  onValueChange={(val) =>
                    handleFrequencyChange(val as Frequency, drawFrequency)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Biweekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Draw (Eta) Schedule</Label>
                <Select
                  value={drawFrequency}
                  onValueChange={(val) =>
                    handleFrequencyChange(contributionFrequency, val as Frequency)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="biweekly">Biweekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="installments">Installments / Round</Label>
                <Input
                  id="installments"
                  type="number"
                  min={1}
                  max={31}
                  value={contributionsPerRound}
                  onChange={(e) => setContributionsPerRound(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Sebsabi Cut Type</Label>
                <Select
                  value={sebsabiFeeType}
                  onValueChange={(val) => setSebsabiFeeType(val as SebsabiFeeType)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Fee</SelectItem>
                    <SelectItem value="fixed">Fixed ETB / Round</SelectItem>
                    <SelectItem value="percent">Percentage (%) of Pot</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {sebsabiFeeType !== "none" && (
                <div className="space-y-1.5">
                  <Label htmlFor="fee-val">
                    {sebsabiFeeType === "fixed"
                      ? "Fee Amount (ETB)"
                      : "Fee Percent (e.g. 2.5)"}
                  </Label>
                  <Input
                    id="fee-val"
                    type="number"
                    step={sebsabiFeeType === "percent" ? "0.1" : "1"}
                    min={0}
                    value={sebsabiFeeInput}
                    onChange={(e) => setSebsabiFeeInput(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label>Late Penalty (Qitat)</Label>
                <Select
                  value={latePenaltyType}
                  onValueChange={(val) =>
                    setLatePenaltyType(val as LatePenaltyType)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No Penalty</SelectItem>
                    <SelectItem value="fixed">Fixed Fine</SelectItem>
                    <SelectItem value="daily">Per Day Late</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {latePenaltyType !== "none" && (
                <>
                  <div className="space-y-1.5">
                    <Label htmlFor="pen-amt">Fine (ETB)</Label>
                    <Input
                      id="pen-amt"
                      type="number"
                      min={0}
                      value={latePenaltyAmount}
                      onChange={(e) => setLatePenaltyAmount(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="grace-hrs">Grace Hours</Label>
                    <Input
                      id="grace-hrs"
                      type="number"
                      min={0}
                      value={lateGraceHours}
                      onChange={(e) => setLateGraceHours(e.target.value)}
                    />
                  </div>
                </>
              )}
            </div>

            {latePenaltyType !== "none" && (
              <div className="space-y-1.5">
                <Label>Penalty Destination</Label>
                <Select
                  value={penaltyDestination}
                  onValueChange={(val) =>
                    setPenaltyDestination(val as PenaltyDestination)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="winner">Added to Round Winner</SelectItem>
                    <SelectItem value="reserve">Group Reserve</SelectItem>
                    <SelectItem value="sebsabi">Paid to Sebsabi</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="pay-inst">Payment Instructions (Telebirr / CBE)</Label>
              <Textarea
                id="pay-inst"
                rows={3}
                placeholder="CBE: 1000123456789 (Dawit T.) | Telebirr: 0911223344"
                value={paymentInstructions}
                onChange={(e) => setPaymentInstructions(e.target.value)}
                required
              />
            </div>

            <Button type="submit" disabled={isPending} className="w-full">
              {isPending ? "Creating Workspace..." : "Create Equb Workspace"}
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        <h2 className="text-base font-semibold">
          Active Workspaces ({equbs.length})
        </h2>

        {equbs.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-sm text-muted-foreground">
              No Equb workspaces created yet.
            </CardContent>
          </Card>
        ) : (
          equbs.map((equb) => (
            <Card key={equb.id}>
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{equb.name}</CardTitle>
                    <CardDescription>
                      Sebsabi: {equb.managerName} (TG: {equb.managerTelegramId}) ·{" "}
                      {equb.memberCount} members
                    </CardDescription>
                  </div>
                  <Badge
                    variant={equb.status === "active" ? "default" : "secondary"}
                  >
                    {equb.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div className="grid gap-1">
                  <p>
                    <strong className="text-foreground">Plan:</strong>{" "}
                    {formatEtb(equb.contributionAmount)} · Pay{" "}
                    {formatFrequencyLabel(equb.contributionFrequency)} / Draw{" "}
                    {formatFrequencyLabel(equb.drawFrequency)} (
                    {equb.contributionsPerRound}x/round)
                  </p>
                  <p>
                    <strong className="text-foreground">Sebsabi Fee:</strong>{" "}
                    {formatSebsabiFeeRule(
                      equb.sebsabiFeeType,
                      equb.sebsabiFeeValue
                    )}
                  </p>
                  <p>
                    <strong className="text-foreground">Late Penalty:</strong>{" "}
                    {formatLatePenaltyRule(
                      equb.latePenaltyType,
                      equb.latePenaltyAmount,
                      equb.lateGraceHours,
                      equb.penaltyDestination
                    )}
                  </p>
                  {equb.subscriptionExpiresAt && (
                    <p>
                      <strong className="text-foreground">Expires:</strong>{" "}
                      {new Date(equb.subscriptionExpiresAt).toLocaleDateString(
                        "en-US"
                      )}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyInviteLink(equb.id, equb.inviteCode)}
                  >
                    {copiedId === equb.id ? (
                      <Check className="mr-1.5 h-3.5 w-3.5" />
                    ) : (
                      <Copy className="mr-1.5 h-3.5 w-3.5" />
                    )}
                    Copy Invite
                  </Button>

                  <Button
  render={<Link href={`/join/${equb.inviteCode}`} />}
  nativeButton={false}
  size="sm"
  variant="outline"
>
  <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
  Preview Rules
</Button>

                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={isPending}
                    onClick={() => handleStatusChange(equb.id, "active", 30)}
                  >
                    +30 Days
                  </Button>

                  {equb.status === "active" ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={isPending}
                      onClick={() => handleStatusChange(equb.id, "read_only")}
                    >
                      Set Read-Only
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      disabled={isPending}
                      onClick={() => handleStatusChange(equb.id, "active")}
                    >
                      Activate
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}