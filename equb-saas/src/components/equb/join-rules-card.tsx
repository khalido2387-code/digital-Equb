"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  AlertTriangle,
  Calendar,
  Clock,
  ShieldCheck,
  Users,
  Wallet,
} from "lucide-react";
import { joinEqubAction } from "@/actions/member.actions";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

interface JoinRulesCardProps {
  equbId: string;
  inviteCode: string;
  equbName: string;
  sebsabiName: string;
  activeMembers: number;
  amountLabel: string;
  scheduleLabel: string;
  cutoffTimeEat: string;
  sebsabiFeeLabel: string;
  latePenaltyLabel: string;
  paymentInstructions: string;
  alreadyMember: boolean;
  isActive: boolean;
}

export function JoinRulesCard(props: JoinRulesCardProps) {
  const router = useRouter();
  const [agreed, setAgreed] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleJoin() {
    if (!agreed) {
      toast.error("Please read and accept the Equb rules first.");
      return;
    }

    startTransition(async () => {
      const res = await joinEqubAction({
        inviteCode: props.inviteCode,
        agreedToRules: true,
      });

      if (!res.ok) {
        toast.error(res.error);
        return;
      }

      toast.success(`Welcome to ${props.equbName}!`);
      router.push(`/equb/${res.data.equbId}`);
    });
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-xl">{props.equbName}</CardTitle>
        <CardDescription>
          Managed by Sebsabi <strong>{props.sebsabiName}</strong> ·{" "}
          {props.activeMembers} active members
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4 text-sm">
        <div className="space-y-3 rounded-lg border bg-muted/40 p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Equb Rules &amp; Terms
          </p>

          <div className="flex items-start gap-2.5">
            <Wallet className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">{props.amountLabel}</p>
              <p className="text-xs text-muted-foreground">
                Strictly 1 member = 1 full slot
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">{props.scheduleLabel}</p>
              <p className="text-xs text-muted-foreground">
                Payment cutoff: {props.cutoffTimeEat} EAT
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Users className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Sebsabi Cut</p>
              <p className="text-xs text-muted-foreground">
                {props.sebsabiFeeLabel}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div>
              <p className="font-medium">Late Penalty (Qitat)</p>
              <p className="text-xs text-muted-foreground">
                {props.latePenaltyLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-1 rounded-lg border p-3.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Direct Payment Account
          </p>
          <p className="whitespace-pre-wrap text-sm">
            {props.paymentInstructions}
          </p>
        </div>

        <div className="flex items-start gap-2.5 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <p className="leading-relaxed">
            <strong>Non-Custodial Notice:</strong> This app is a digital ledger
            and notification tool only. It never collects or holds Equb money.
            All transfers go directly to the Sebsabi&apos;s bank or Telebirr
            account.
          </p>
        </div>

        <Separator />

        {props.alreadyMember ? (
          <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
            <ShieldCheck className="h-4 w-4" />
            You are already a member of this Equb.
          </div>
        ) : !props.isActive ? (
          <p className="text-sm text-destructive">
            This Equb is currently paused or read-only and is not accepting new
            members.
          </p>
        ) : (
          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(e) => setAgreed(e.target.checked)}
              className="mt-1 h-4 w-4 rounded border-input"
            />
            <span>
              I have read and agree to the contribution schedule, Sebsabi cut,
              late penalty (Qitat) rules, and non-custodial terms above.
            </span>
          </label>
        )}
      </CardContent>

      <CardFooter>
        {props.alreadyMember ? (
          <Button
            className="w-full"
            onClick={() => router.push(`/equb/${props.equbId}`)}
          >
            Open Transparency Board
          </Button>
        ) : (
          <Button
            className="w-full"
            disabled={!agreed || !props.isActive || isPending}
            onClick={handleJoin}
          >
            {isPending ? "Joining Equb..." : "I Agree & Join Equb"}
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}