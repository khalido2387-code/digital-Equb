"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { languageValues, users } from "@/db/schema";
import { requireSession } from "@/lib/session";
import type { ActionResult } from "./equb.actions";

const setLanguageSchema = z.object({
  language: z.enum(languageValues),
});

export async function setLanguageAction(
  language: "am" | "en"
): Promise<ActionResult<{ language: "am" | "en" }>> {
  const session = await requireSession();
  const parsed = setLanguageSchema.safeParse({ language });

  if (!parsed.success) {
    return { ok: false, error: "Unsupported language." };
  }

  await db
    .update(users)
    .set({
      language: parsed.data.language,
      updatedAt: new Date(),
    })
    .where(eq(users.id, session.userId));

  revalidatePath("/", "layout");

  return { ok: true, data: { language: parsed.data.language } };
}