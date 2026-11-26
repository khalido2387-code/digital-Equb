"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Languages } from "lucide-react";
import { setLanguageAction } from "@/actions/user.actions";
import { Button } from "@/components/ui/button";

export function LanguageToggle({
  currentLanguage,
}: {
  currentLanguage: "am" | "en";
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const nextLanguage = currentLanguage === "am" ? "en" : "am";

  function handleToggle() {
    startTransition(async () => {
      const res = await setLanguageAction(nextLanguage);
      if (!res.ok) {
        toast.error(res.error);
        return;
      }
      toast.success(
        nextLanguage === "am" ? "ቋንቋ ወደ አማርኛ ተቀይሯል" : "Language switched to English"
      );
      router.refresh();
    });
  }

  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={isPending}
      onClick={handleToggle}
      className="gap-1.5 text-xs"
    >
      <Languages className="h-3.5 w-3.5" />
      {currentLanguage === "am" ? "EN" : "አማ"}
    </Button>
  );
}