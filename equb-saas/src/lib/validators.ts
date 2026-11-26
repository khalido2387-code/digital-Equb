import { z } from "zod";
import {
  equbStatusValues,
  frequencyValues,
  latePenaltyTypeValues,
  penaltyDestinationValues,
  sebsabiFeeTypeValues,
} from "@/db/schema";

export const createEqubSchema = z.object({
  name: z.string().trim().min(2, "Equb name is required").max(80),
  managerTelegramId: z
    .string()
    .trim()
    .regex(/^\d{5,20}$/, "Enter a valid numeric Telegram ID"),
  managerDisplayName: z.string().trim().min(1, "Sebsabi name is required").max(60),
  includeManagerAsMember: z.boolean().default(false),

  contributionAmount: z.coerce
    .number()
    .int()
    .min(10, "Minimum contribution is 10 ETB")
    .max(10_000_000),
  contributionFrequency: z.enum(frequencyValues),
  drawFrequency: z.enum(frequencyValues),
  contributionsPerRound: z.coerce.number().int().min(1).max(31),
  cutoffTimeEat: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use 24h HH:MM format (e.g. 18:00)"),
  paymentInstructions: z
    .string()
    .trim()
    .min(5, "Include Telebirr or CBE account details")
    .max(400),

  sebsabiFeeType: z.enum(sebsabiFeeTypeValues),
  // User enters ETB if fixed, or percent like 2.5 if percent (converted to bps in action)
  sebsabiFeeInput: z.coerce.number().min(0).max(1_000_000),

  latePenaltyType: z.enum(latePenaltyTypeValues),
  latePenaltyAmount: z.coerce.number().int().min(0).max(1_000_000),
  lateGraceHours: z.coerce.number().int().min(0).max(168),
  penaltyDestination: z.enum(penaltyDestinationValues),

  subscriptionDays: z.coerce.number().int().min(1).max(3650).default(30),
});

export type CreateEqubInput = z.input<typeof createEqubSchema>;

export const updateEqubStatusSchema = z.object({
  equbId: z.string().min(1),
  status: z.enum(equbStatusValues),
  extendDays: z.coerce.number().int().min(0).max(3650).optional(),
});

export const joinEqubSchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
  agreedToRules: z.literal(true, {
    error: "You must agree to the Equb rules before joining.",
  }),
});

export const addOfflineMemberSchema = z.object({
  equbId: z.string().min(1),
  offlineName: z.string().trim().min(2, "Member name is required").max(80),
  offlinePhone: z.string().trim().max(25).optional(),
});

// Add paymentMethodValues to the top import from "@/db/schema"

export const openRoundSchema = z.object({
  equbId: z.string().min(1),
  customDueDateIso: z.string().datetime().optional(),
});

export const submitPaymentSchema = z.object({
  equbId: z.string().min(1),
  roundId: z.string().min(1),
  installmentNumber: z.coerce.number().int().min(1).max(31).default(1),
  paymentMethod: z.enum(["telebirr", "cbe", "bank_transfer"]),
  referenceNumber: z
    .string()
    .trim()
    .min(4, "Enter a valid Telebirr or CBE transaction reference")
    .max(64),
  receiptUrl: z.string().url().optional().or(z.literal("")),
});

export const reviewPaymentSchema = z.object({
  paymentId: z.string().min(1),
  decision: z.enum(["approved", "rejected"]),
  rejectionReason: z.string().trim().max(240).optional(),
});

export const markCashPaidSchema = z.object({
  equbId: z.string().min(1),
  roundId: z.string().min(1),
  memberId: z.string().min(1),
  installmentNumber: z.coerce.number().int().min(1).max(31).default(1),
  waivePenalty: z.boolean().default(false),
});

export const runDrawSchema = z.object({
  equbId: z.string().min(1),
  roundId: z.string().min(1),
  mode: z.enum(["random_draw", "manual_draw"]),
  manualWinnerMemberId: z.string().optional(),
  guarantorName: z.string().trim().max(80).optional(),
  guarantorPhone: z.string().trim().max(25).optional(),
  guarantorMemberId: z.string().optional(),
});

export const recordPayoutProofSchema = z.object({
  roundId: z.string().min(1),
  payoutReference: z
    .string()
    .trim()
    .min(3, "Enter the Telebirr/CBE reference or 'CASH'")
    .max(64),
  payoutReceiptUrl: z
    .string()
    .url("Invalid receipt URL")
    .optional()
    .or(z.literal("")),
  guarantorName: z.string().trim().max(80).optional(),
  guarantorPhone: z.string().trim().max(25).optional(),
  guarantorMemberId: z.string().optional(),
});

export const confirmPayoutSchema = z.object({
  roundId: z.string().min(1),
});

export const submitPriorityRequestSchema = z.object({
  equbId: z.string().min(1),
  roundId: z.string().min(1),
  reason: z
    .string()
    .trim()
    .min(10, "Briefly explain your urgent need (at least 10 characters)")
    .max(500),
});

export const reviewPriorityRequestSchema = z.object({
  requestId: z.string().min(1),
  decision: z.enum(["approved", "declined"]),
  sebsabiNote: z.string().trim().max(240).optional(),
});