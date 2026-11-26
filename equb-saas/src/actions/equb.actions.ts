"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, users } from "@/db/schema";
import { requireSession } from "@/lib/session";
import {
  createEqubSchema,
  updateEqubStatusSchema,
  type CreateEqubInput,
} from "@/lib/validators";

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export async function createEqubAction(
  rawInput: CreateEqubInput
): Promise<ActionResult<{ equbId: string; inviteCode: string }>> {
  const session = await requireSession();
  if (session.systemRole !== "super_admin") {
    return { ok: false, error: "Forbidden: Super-Admin access required." };
  }

  const parsed = createEqubSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid Equb details.",
    };
  }

  const v = parsed.data;

  // Convert Sebsabi fee to integer ETB (fixed) or basis points (percent)
  let sebsabiFeeValue = 0;
  if (v.sebsabiFeeType === "fixed") {
    sebsabiFeeValue = Math.round(v.sebsabiFeeInput);
  } else if (v.sebsabiFeeType === "percent") {
    if (v.sebsabiFeeInput > 50) {
      return { ok: false, error: "Sebsabi percentage fee cannot exceed 50%." };
    }
    sebsabiFeeValue = Math.round(v.sebsabiFeeInput * 100);
  }

  // Upsert Sebsabi user placeholder so you can provision before they open the bot
  await db
    .insert(users)
    .values({
      telegramId: v.managerTelegramId,
      firstName: v.managerDisplayName,
      language: "am",
    })
    .onConflictDoNothing({ target: users.telegramId });

  const manager = await db.query.users.findFirst({
    where: eq(users.telegramId, v.managerTelegramId),
  });

  if (!manager) {
    return { ok: false, error: "Failed to resolve Sebsabi user account." };
  }

  const inviteCode = randomBytes(4).toString("hex");
  const subscriptionExpiresAt = new Date(
    Date.now() + v.subscriptionDays * 24 * 60 * 60 * 1000
  );

  const [created] = await db
    .insert(equbs)
    .values({
      name: v.name,
      managerId: manager.id,
      inviteCode,
      contributionAmount: v.contributionAmount,
      contributionFrequency: v.contributionFrequency,
      drawFrequency: v.drawFrequency,
      contributionsPerRound: v.contributionsPerRound,
      cutoffTimeEat: v.cutoffTimeEat,
      paymentInstructions: v.paymentInstructions,
      sebsabiFeeType: v.sebsabiFeeType,
      sebsabiFeeValue,
      latePenaltyType: v.latePenaltyType,
      latePenaltyAmount:
        v.latePenaltyType === "none" ? 0 : v.latePenaltyAmount,
      lateGraceHours: v.latePenaltyType === "none" ? 0 : v.lateGraceHours,
      penaltyDestination: v.penaltyDestination,
      status: "active",
      subscriptionExpiresAt,
    })
    .returning();

  if (v.includeManagerAsMember) {
    await db.insert(equbMembers).values({
      equbId: created.id,
      userId: manager.id,
      agreedToRulesAt: new Date(),
    });
  }

  revalidatePath("/admin");
  revalidatePath("/");

  return {
    ok: true,
    data: { equbId: created.id, inviteCode: created.inviteCode },
  };
}

export async function updateEqubStatusAction(rawInput: {
  equbId: string;
  status: "active" | "read_only" | "paused" | "completed";
  extendDays?: number;
}): Promise<ActionResult<null>> {
  const session = await requireSession();
  if (session.systemRole !== "super_admin") {
    return { ok: false, error: "Forbidden: Super-Admin access required." };
  }

  const parsed = updateEqubStatusSchema.safeParse(rawInput);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid status update.",
    };
  }

  const { equbId, status, extendDays } = parsed.data;
  const existing = await db.query.equbs.findFirst({
    where: eq(equbs.id, equbId),
  });
  if (!existing) {
    return { ok: false, error: "Equb workspace not found." };
  }

  const now = new Date();
  let nextExpiry = existing.subscriptionExpiresAt;
  if (extendDays && extendDays > 0) {
    const baseTime =
      existing.subscriptionExpiresAt && existing.subscriptionExpiresAt > now
        ? existing.subscriptionExpiresAt.getTime()
        : now.getTime();
    nextExpiry = new Date(baseTime + extendDays * 24 * 60 * 60 * 1000);
  }

  await db
    .update(equbs)
    .set({
      status,
      subscriptionExpiresAt: nextExpiry,
      updatedAt: now,
    })
    .where(eq(equbs.id, equbId));

  revalidatePath("/admin");
  revalidatePath(`/equb/${equbId}`);
  revalidatePath("/");

  return { ok: true, data: null };
}