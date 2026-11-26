"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { equbMembers, equbs, users } from "@/db/schema";
import { requireSession } from "@/lib/session";
import { sendTelegramMessage } from "@/lib/telegram-bot";
import { addOfflineMemberSchema, joinEqubSchema } from "@/lib/validators";
import type { ActionResult } from "./equb.actions";

export async function joinEqubAction(rawInput: {
  inviteCode: string;
  agreedToRules: boolean;
}): Promise<ActionResult<{ equbId: string; alreadyMember: boolean }>> {
  const session = await requireSession();
  const parsed = joinEqubSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Please agree to the rules.",
    };
  }

  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.inviteCode, parsed.data.inviteCode),
    with: { manager: true },
  });

  if (!equb) {
    return { ok: false, error: "Invalid or expired Equb invite link." };
  }

  if (equb.status !== "active") {
    return {
      ok: false,
      error: "This Equb is not accepting new members right now.",
    };
  }

  const existing = await db.query.equbMembers.findFirst({
    where: and(
      eq(equbMembers.equbId, equb.id),
      eq(equbMembers.userId, session.userId)
    ),
  });

  if (existing) {
    if (existing.memberStatus === "removed") {
      return {
        ok: false,
        error: "Your membership in this Equb was removed by the Sebsabi.",
      };
    }
    return { ok: true, data: { equbId: equb.id, alreadyMember: true } };
  }

  await db.insert(equbMembers).values({
    equbId: equb.id,
    userId: session.userId,
    agreedToRulesAt: new Date(),
  });

  // Notify Sebsabi if they have started the bot
  const joiningUser = await db.query.users.findFirst({
    where: eq(users.id, session.userId),
  });

  if (equb.manager?.botStarted && joiningUser) {
    const fullName = [joiningUser.firstName, joiningUser.lastName]
      .filter(Boolean)
      .join(" ");
    await sendTelegramMessage({
      chatId: equb.manager.telegramId,
      text:
        `✅ <b>New Member Joined</b>\n` +
        `<b>${fullName}</b> agreed to the rules and joined <b>${equb.name}</b>.`,
    });
  }

  revalidatePath("/");
  revalidatePath(`/equb/${equb.id}`);
  revalidatePath(`/equb/${equb.id}/manage`);

  return { ok: true, data: { equbId: equb.id, alreadyMember: false } };
}

export async function addOfflineMemberAction(rawInput: {
  equbId: string;
  offlineName: string;
  offlinePhone?: string;
}): Promise<ActionResult<{ memberId: string }>> {
  const session = await requireSession();
  const parsed = addOfflineMemberSchema.safeParse(rawInput);

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid member details.",
    };
  }

  const { equbId, offlineName, offlinePhone } = parsed.data;
  const equb = await db.query.equbs.findFirst({
    where: eq(equbs.id, equbId),
  });

  if (!equb) {
    return { ok: false, error: "Equb not found." };
  }

  if (
    equb.managerId !== session.userId &&
    session.systemRole !== "super_admin"
  ) {
    return { ok: false, error: "Only the Sebsabi can add offline members." };
  }

  if (equb.status !== "active") {
    return {
      ok: false,
      error: "This Equb is paused or read-only. Renew subscription to edit.",
    };
  }

  const [created] = await db
    .insert(equbMembers)
    .values({
      equbId,
      userId: null,
      offlineName,
      offlinePhone: offlinePhone?.trim() || null,
      agreedToRulesAt: new Date(),
    })
    .returning();

  revalidatePath(`/equb/${equbId}`);
  revalidatePath(`/equb/${equbId}/manage`);

  return { ok: true, data: { memberId: created.id } };
}