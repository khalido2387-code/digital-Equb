"use client";

import { useState } from "react";
import { COPY, SITE_CONFIG, type Lang } from "@/lib/landing-config";

export function PriceSplitCalculator({ lang }: { lang: Lang }) {
  const [members, setMembers] = useState(30);
  const t = COPY[lang].pricing;

  const monthlyCost =
    members > 30
      ? SITE_CONFIG.businessMonthlyEtb
      : SITE_CONFIG.starterMonthlyEtb;
  const perMember = Math.ceil(monthlyCost / members);

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex-1 space-y-3">
          <p className="text-sm font-semibold text-white">{t.calcTitle}</p>
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>{t.calcMembersLabel}</span>
            <span className="font-mono text-sm font-semibold text-white tabular-nums">
              {members} {lang === "am" ? "አባላት" : "members"}
            </span>
          </div>
          <input
            type="range"
            min={10}
            max={80}
            step={2}
            value={members}
            onChange={(e) => setMembers(Number(e.target.value))}
            aria-label={t.calcMembersLabel}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-emerald-400"
          />
          <p className="text-xs text-zinc-500">{t.calcNote}</p>
        </div>

        <div className="shrink-0 rounded-xl border border-emerald-500/25 bg-emerald-500/[0.06] px-6 py-4 text-center sm:min-w-[200px]">
          <p className="font-mono text-3xl font-bold text-emerald-400 tabular-nums">
            {perMember} ETB
          </p>
          <p className="mt-1 text-xs text-zinc-300">{t.calcPerMember}</p>
          <p className="mt-1 font-mono text-[11px] text-zinc-500 tabular-nums">
            ({monthlyCost.toLocaleString("en-US")} ETB / {members})
          </p>
        </div>
      </div>
    </div>
  );
}