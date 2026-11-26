import type {
  frequencyValues,
  latePenaltyTypeValues,
  penaltyDestinationValues,
  sebsabiFeeTypeValues,
} from "@/db/schema";

export type Frequency = (typeof frequencyValues)[number];
export type SebsabiFeeType = (typeof sebsabiFeeTypeValues)[number];
export type LatePenaltyType = (typeof latePenaltyTypeValues)[number];
export type PenaltyDestination = (typeof penaltyDestinationValues)[number];

export function formatEtb(amount: number): string {
  return `${Math.round(amount).toLocaleString("en-US")} ETB`;
}

export function calculateRoundPot(params: {
  contributionAmount: number;
  contributionsPerRound: number;
  activeMemberCount: number;
  sebsabiFeeType: SebsabiFeeType;
  sebsabiFeeValue: number;
  totalPenaltyAmount?: number;
  penaltyDestination?: PenaltyDestination;
}) {
  const {
    contributionAmount,
    contributionsPerRound,
    activeMemberCount,
    sebsabiFeeType,
    sebsabiFeeValue,
    totalPenaltyAmount = 0,
    penaltyDestination = "winner",
  } = params;

  const grossPot =
    contributionAmount * contributionsPerRound * activeMemberCount;

  let sebsabiFee = 0;
  if (sebsabiFeeType === "fixed") {
    sebsabiFee = Math.min(sebsabiFeeValue, grossPot);
  } else if (sebsabiFeeType === "percent") {
    // sebsabiFeeValue is in basis points (e.g. 200 = 2.00%, 250 = 2.50%)
    sebsabiFee = Math.floor((grossPot * sebsabiFeeValue) / 10000);
  }

  const winnerPenaltyBonus =
    penaltyDestination === "winner" ? totalPenaltyAmount : 0;

  const netPayout = Math.max(0, grossPot - sebsabiFee + winnerPenaltyBonus);

  return {
    grossPot,
    sebsabiFee,
    winnerPenaltyBonus,
    netPayout,
  };
}

export function calculateLatePenalty(params: {
  dueAt: Date;
  paidAt: Date;
  latePenaltyType: LatePenaltyType;
  latePenaltyAmount: number;
  lateGraceHours: number;
}): number {
  const { dueAt, paidAt, latePenaltyType, latePenaltyAmount, lateGraceHours } =
    params;

  if (latePenaltyType === "none" || latePenaltyAmount <= 0) return 0;

  const graceDeadlineMs = dueAt.getTime() + lateGraceHours * 60 * 60 * 1000;
  const overdueMs = paidAt.getTime() - graceDeadlineMs;
  if (overdueMs <= 0) return 0;

  if (latePenaltyType === "fixed") {
    return latePenaltyAmount;
  }

  const daysLate = Math.ceil(overdueMs / (24 * 60 * 60 * 1000));
  return daysLate * latePenaltyAmount;
}

export function formatFrequencyLabel(freq: Frequency): string {
  switch (freq) {
    case "daily":
      return "Daily";
    case "weekly":
      return "Weekly";
    case "biweekly":
      return "Every 2 Weeks";
    case "monthly":
      return "Monthly";
  }
}

export function formatSebsabiFeeRule(
  type: SebsabiFeeType,
  value: number
): string {
  if (type === "none" || value <= 0) return "No Sebsabi fee (0 ETB)";
  if (type === "fixed") return `${formatEtb(value)} fixed per round`;
  return `${(value / 100).toFixed(value % 100 === 0 ? 0 : 2)}% of the round pot`;
}

export function formatLatePenaltyRule(
  type: LatePenaltyType,
  amount: number,
  graceHours: number,
  destination: PenaltyDestination
): string {
  if (type === "none" || amount <= 0) return "No late penalty";

  const rate =
    type === "fixed"
      ? `${formatEtb(amount)} flat fine`
      : `${formatEtb(amount)} per day late`;
  const grace = graceHours > 0 ? ` (after ${graceHours}h grace)` : "";
  const destMap: Record<PenaltyDestination, string> = {
    winner: "added to round winner",
    reserve: "held in group reserve",
    sebsabi: "paid to Sebsabi",
  };

  return `${rate}${grace} — ${destMap[destination]}`;
}

export function computeRoundDueDate(
  startsAt: Date,
  drawFrequency: Frequency,
  cutoffTimeEat: string
): Date {
  const [hoursStr, minsStr] = cutoffTimeEat.split(":");
  const hours = Number(hoursStr) || 18;
  const mins = Number(minsStr) || 0;

  const daysToAdd: Record<Frequency, number> = {
    daily: 1,
    weekly: 7,
    biweekly: 14,
    monthly: 30,
  };

  // Shift to EAT (UTC+3), advance days, set cutoff time, shift back to UTC
  const eatOffsetMs = 3 * 60 * 60 * 1000;
  const targetEat = new Date(
    startsAt.getTime() + eatOffsetMs + daysToAdd[drawFrequency] * 86_400_000
  );
  targetEat.setUTCHours(hours, mins, 0, 0);
  return new Date(targetEat.getTime() - eatOffsetMs);
}

export function computeInstallmentDueDate(params: {
  roundStartsAt: Date;
  roundDueAt: Date;
  contributionsPerRound: number;
  installmentNumber: number;
  cutoffTimeEat: string;
}): Date {
  const {
    roundStartsAt,
    roundDueAt,
    contributionsPerRound,
    installmentNumber,
    cutoffTimeEat,
  } = params;

  if (contributionsPerRound <= 1 || installmentNumber >= contributionsPerRound) {
    return roundDueAt;
  }

  const [hoursStr, minsStr] = cutoffTimeEat.split(":");
  const hours = Number(hoursStr) || 18;
  const mins = Number(minsStr) || 0;

  const totalSpanMs = Math.max(
    86_400_000,
    roundDueAt.getTime() - roundStartsAt.getTime()
  );
  const stepMs = totalSpanMs / contributionsPerRound;

  const eatOffsetMs = 3 * 60 * 60 * 1000;
  const targetEat = new Date(
    roundStartsAt.getTime() + stepMs * installmentNumber + eatOffsetMs
  );
  targetEat.setUTCHours(hours, mins, 0, 0);
  return new Date(targetEat.getTime() - eatOffsetMs);
}

const EAT_OFFSET_MS = 3 * 60 * 60 * 1000;

function addFrequencyDays(freq: Frequency): number {
  switch (freq) {
    case "daily":
      return 1;
    case "weekly":
      return 7;
    case "biweekly":
      return 14;
    case "monthly":
      return 30;
  }
}

/**
 * Applies HH:MM (EAT, UTC+3) to a given UTC Date on the same EAT calendar day.
 */
function applyCutoffEat(baseDate: Date, cutoffTimeEat: string): Date {
  const [hoursStr, minutesStr] = cutoffTimeEat.split(":");
  const hours = Number(hoursStr) || 18;
  const minutes = Number(minutesStr) || 0;

  const eatDate = new Date(baseDate.getTime() + EAT_OFFSET_MS);
  const year = eatDate.getUTCFullYear();
  const month = eatDate.getUTCMonth();
  const day = eatDate.getUTCDate();

  const utcMs = Date.UTC(year, month, day, hours, minutes, 0, 0) - EAT_OFFSET_MS;
  return new Date(utcMs);
}

export function computeRoundSchedule(params: {
  drawFrequency: Frequency;
  cutoffTimeEat: string;
  startsAt?: Date;
}) {
  const startsAt = params.startsAt ?? new Date();
  const durationDays = addFrequencyDays(params.drawFrequency);
  // For daily draw, due is today's cutoff (or tomorrow if cutoff already passed)
  let rawDue = new Date(
    startsAt.getTime() + (durationDays - (durationDays === 1 ? 1 : 0)) * 86_400_000
  );
  let dueAt = applyCutoffEat(rawDue, params.cutoffTimeEat);

  if (dueAt.getTime() <= startsAt.getTime()) {
    rawDue = new Date(rawDue.getTime() + 86_400_000);
    dueAt = applyCutoffEat(rawDue, params.cutoffTimeEat);
  }

  return { startsAt, dueAt };
}

/**
 * Returns the exact due timestamp for installment 1..N inside a round.
 */
export function getInstallmentDueAt(params: {
  roundStartsAt: Date;
  roundDueAt: Date;
  contributionFrequency: Frequency;
  contributionsPerRound: number;
  cutoffTimeEat: string;
  installmentNumber: number;
}): Date {
  const {
    roundStartsAt,
    roundDueAt,
    contributionFrequency,
    contributionsPerRound,
    cutoffTimeEat,
    installmentNumber,
  } = params;

  if (contributionsPerRound <= 1 || installmentNumber >= contributionsPerRound) {
    return roundDueAt;
  }

  const stepDays = addFrequencyDays(contributionFrequency);
  const offsetDays = (installmentNumber - 1) * stepDays;
  const target = new Date(roundStartsAt.getTime() + offsetDays * 86_400_000);
  const due = applyCutoffEat(target, cutoffTimeEat);

  return due.getTime() > roundDueAt.getTime() ? roundDueAt : due;
}