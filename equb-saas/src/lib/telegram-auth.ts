import { createHmac, timingSafeEqual } from "node:crypto";

export interface TelegramWebAppUser {
  id: number;
  first_name: string;
  last_name?: string;
  username?: string;
  language_code?: string;
  is_premium?: boolean;
  photo_url?: string;
}

export interface VerifiedTelegramInitData {
  user: TelegramWebAppUser;
  authDate: number;
  queryId?: string;
  startParam?: string;
}

export type TelegramVerifyResult =
  | { ok: true; data: VerifiedTelegramInitData }
  | { ok: false; error: string };

const DEFAULT_MAX_AGE_SECONDS = 3600; // 1 hour
const CLOCK_SKEW_TOLERANCE_SECONDS = 60;

/**
 * Verifies raw `window.Telegram.WebApp.initData` on the server.
 * Never call this in client components and never expose BOT_TOKEN to the browser.
 */
export function verifyTelegramInitData(
  rawInitData: string,
  botToken: string = process.env.BOT_TOKEN ?? "",
  maxAgeSeconds: number = DEFAULT_MAX_AGE_SECONDS
): TelegramVerifyResult {
  if (!botToken) {
    return { ok: false, error: "Server misconfiguration: BOT_TOKEN is missing." };
  }

  if (!rawInitData || typeof rawInitData !== "string") {
    return { ok: false, error: "Missing Telegram initData." };
  }

  // URLSearchParams decodes each value once without mutating JSON key order
  const params = new URLSearchParams(rawInitData);
  const receivedHash = params.get("hash");

  if (!receivedHash || !/^[0-9a-f]{64}$/i.test(receivedHash)) {
    return { ok: false, error: "Invalid or missing signature hash." };
  }

  // 1. Verify auth_date freshness before trusting payload
  const authDateRaw = params.get("auth_date");
  const authDate = authDateRaw ? Number(authDateRaw) : NaN;
  const nowSeconds = Math.floor(Date.now() / 1000);

  if (!Number.isInteger(authDate) || authDate <= 0) {
    return { ok: false, error: "Invalid auth_date." };
  }
  if (nowSeconds - authDate > maxAgeSeconds) {
    return { ok: false, error: "Telegram session expired. Please reopen the Mini App." };
  }
  if (authDate - nowSeconds > CLOCK_SKEW_TOLERANCE_SECONDS) {
    return { ok: false, error: "auth_date is unexpectedly in the future." };
  }

  // 2. Build alphabetically sorted data_check_string excluding `hash`
  params.delete("hash");
  const dataCheckString = Array.from(params.entries())
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, value]) => `${key}=${value}`)
    .join("\n");

  // 3. Derive secret key and compute expected HMAC-SHA256 digest
  const secretKey = createHmac("sha256", "WebAppData").update(botToken).digest();
  const computedDigest = createHmac("sha256", secretKey)
    .update(dataCheckString)
    .digest();
  const receivedDigest = Buffer.from(receivedHash, "hex");

  // 4. Constant-time comparison
  if (
    computedDigest.length !== receivedDigest.length ||
    !timingSafeEqual(computedDigest, receivedDigest)
  ) {
    return { ok: false, error: "Telegram signature verification failed." };
  }

  // 5. Parse Telegram user payload
  const rawUser = params.get("user");
  if (!rawUser) {
    return { ok: false, error: "Missing user object in initData." };
  }

  let parsedUser: unknown;
  try {
    parsedUser = JSON.parse(rawUser);
  } catch {
    return { ok: false, error: "Malformed user JSON in initData." };
  }

  if (
    !parsedUser ||
    typeof parsedUser !== "object" ||
    typeof (parsedUser as TelegramWebAppUser).id !== "number" ||
    typeof (parsedUser as TelegramWebAppUser).first_name !== "string"
  ) {
    return { ok: false, error: "Invalid Telegram user payload." };
  }

  return {
    ok: true,
    data: {
      user: parsedUser as TelegramWebAppUser,
      authDate,
      queryId: params.get("query_id") ?? undefined,
      startParam: params.get("start_param") ?? undefined,
    },
  };
}

/**
 * Local-only helper so you can build UI in a regular browser outside Telegram.
 * Permanently disabled in production builds.
 */
export function getDevMockTelegramUser(): TelegramWebAppUser | null {
  if (process.env.NODE_ENV !== "development") return null;
  const mockId = process.env.DEV_MOCK_TELEGRAM_ID;
  if (!mockId) return null;

  return {
    id: Number(mockId),
    first_name: process.env.DEV_MOCK_FIRST_NAME ?? "Dev Sebsabi",
    username: process.env.DEV_MOCK_USERNAME ?? "dev_sebsabi",
    language_code: "am",
  };
}