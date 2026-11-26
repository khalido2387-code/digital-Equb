import "server-only";

interface InlineKeyboardButton {
  text: string;
  web_app?: { url: string };
  url?: string;
  callback_data?: string;
}

interface SendMessageOptions {
  chatId: string | number;
  text: string;
  parseMode?: "HTML" | "MarkdownV2";
  inlineKeyboard?: InlineKeyboardButton[][];
}

export async function sendTelegramMessage({
  chatId,
  text,
  parseMode = "HTML",
  inlineKeyboard,
}: SendMessageOptions): Promise<boolean> {
  const token = process.env.BOT_TOKEN;
  if (!token) {
    console.error("[telegram-bot] BOT_TOKEN is not configured.");
    return false;
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: parseMode,
        ...(inlineKeyboard
          ? { reply_markup: { inline_keyboard: inlineKeyboard } }
          : {}),
      }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("[telegram-bot] sendMessage failed:", errorText);
      return false;
    }
    return true;
  } catch (err) {
    console.error("[telegram-bot] Network error:", err);
    return false;
  }
}