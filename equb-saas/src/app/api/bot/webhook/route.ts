import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { equbs, users } from "@/db/schema";
import { sendTelegramMessage } from "@/lib/telegram-bot";

interface TelegramUpdate {
  message?: {
    chat: { id: number; type: string };
    from?: {
      id: number;
      first_name: string;
      last_name?: string;
      username?: string;
      language_code?: string;
    };
    text?: string;
  };
}

export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  const headerSecret = request.headers.get("x-telegram-bot-api-secret-token");

  if (!secret || headerSecret !== secret) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let update: TelegramUpdate;
  try {
    update = await request.json();
  } catch {
    return NextResponse.json({ ok: true });
  }

  const message = update.message;
  const from = message?.from;
  const text = message?.text?.trim() ?? "";

  if (!message || !from || message.chat.type !== "private") {
    return NextResponse.json({ ok: true });
  }

  if (text.startsWith("/start")) {
    const telegramId = String(from.id);
    const isSuperAdmin =
      Boolean(process.env.SUPER_ADMIN_TELEGRAM_ID) &&
      telegramId === process.env.SUPER_ADMIN_TELEGRAM_ID;
    const now = new Date();

    // Mark botStarted = true so payment reminders can DM this user
    await db
      .insert(users)
      .values({
        telegramId,
        firstName: from.first_name,
        lastName: from.last_name ?? null,
        username: from.username ?? null,
        language: from.language_code === "en" ? "en" : "am",
        botStarted: true,
        systemRole: isSuperAdmin ? "super_admin" : "user",
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: users.telegramId,
        set: {
          firstName: from.first_name,
          lastName: from.last_name ?? null,
          username: from.username ?? null,
          botStarted: true,
          updatedAt: now,
        },
      });

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/$/, "");
    const payload = text.split(" ")[1] ?? "";

    if (payload.startsWith("join_")) {
      const inviteCode = payload.slice("join_".length);
      const equb = await db.query.equbs.findFirst({
        where: eq(equbs.inviteCode, inviteCode),
        columns: { name: true, contributionAmount: true },
      });

      if (equb) {
        await sendTelegramMessage({
          chatId: message.chat.id,
          text:
            `👋 Welcome, <b>${from.first_name}</b>!\n\n` +
            `You were invited to join <b>${equb.name}</b> (${equb.contributionAmount.toLocaleString()} ETB).\n\n` +
            `Tap the button below to review the Equb rules and join.`,
          inlineKeyboard: [
            [
              {
                text: "Review Rules & Join Equb",
                web_app: { url: `${appUrl}/join/${inviteCode}` },
              },
            ],
          ],
        });
        return NextResponse.json({ ok: true });
      }
    }

    await sendTelegramMessage({
      chatId: message.chat.id,
      text:
        `👋 Welcome, <b>${from.first_name}</b>!\n\n` +
        `Open the app below to view your Equbs, upload payment receipts, and track weekly draws.`,
      inlineKeyboard: [
        [
          {
            text: "Open My Equbs",
            web_app: { url: appUrl },
          },
        ],
      ],
    });
  }

  return NextResponse.json({ ok: true });
}