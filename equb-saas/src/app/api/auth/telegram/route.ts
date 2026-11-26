import { NextResponse } from "next/server";
import { db } from "@/db";
import { users } from "@/db/schema";
import {
  getDevMockTelegramUser,
  verifyTelegramInitData,
  type TelegramWebAppUser,
} from "@/lib/telegram-auth";
import { createSessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  let body: { initData?: string } = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const rawInitData = typeof body.initData === "string" ? body.initData : "";

  let tgUser: TelegramWebAppUser | null = null;
  let startParam: string | undefined;

  if (rawInitData) {
    const result = verifyTelegramInitData(rawInitData);
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 401 });
    }
    tgUser = result.data.user;
    startParam = result.data.startParam;
  } else {
    // Only works when NODE_ENV === "development" and DEV_MOCK_TELEGRAM_ID is set
    tgUser = getDevMockTelegramUser();
    if (!tgUser) {
      return NextResponse.json(
        { error: "Please open this app from Telegram." },
        { status: 401 }
      );
    }
  }

  const telegramId = String(tgUser.id);
  const isSuperAdmin =
    Boolean(process.env.SUPER_ADMIN_TELEGRAM_ID) &&
    telegramId === process.env.SUPER_ADMIN_TELEGRAM_ID;

  const language = tgUser.language_code === "en" ? "en" : "am";
  const now = new Date();

  const [user] = await db
    .insert(users)
    .values({
      telegramId,
      firstName: tgUser.first_name,
      lastName: tgUser.last_name ?? null,
      username: tgUser.username ?? null,
      language,
      systemRole: isSuperAdmin ? "super_admin" : "user",
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: users.telegramId,
      set: {
        firstName: tgUser.first_name,
        lastName: tgUser.last_name ?? null,
        username: tgUser.username ?? null,
        ...(isSuperAdmin ? { systemRole: "super_admin" } : {}),
        updatedAt: now,
      },
    })
    .returning();

  await createSessionCookie({
    userId: user.id,
    telegramId: user.telegramId,
    systemRole: user.systemRole,
  });

  return NextResponse.json({
    user: {
      id: user.id,
      telegramId: user.telegramId,
      firstName: user.firstName,
      lastName: user.lastName,
      username: user.username,
      language: user.language,
      systemRole: user.systemRole,
    },
    startParam: startParam ?? null,
  });
}