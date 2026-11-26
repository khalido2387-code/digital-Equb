"use client";

import { useState } from "react";
import {
  Check,
  CheckCircle2,
  Clock,
  Lock,
  RotateCcw,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import type { Lang } from "@/lib/landing-config";

interface DemoReceipt {
  id: string;
  name: string;
  method: "TELEBIRR" | "CBE";
  ref: string;
  amount: number;
  penalty: number;
  approved: boolean;
}

const INITIAL_RECEIPTS: DemoReceipt[] = [
  {
    id: "r1",
    name: "Dawit Tesfaye",
    method: "TELEBIRR",
    ref: "TB9K2814M0",
    amount: 10000,
    penalty: 0,
    approved: false,
  },
  {
    id: "r2",
    name: "Selamawit Bekele",
    method: "CBE",
    ref: "FT26330X812",
    amount: 10000,
    penalty: 200,
    approved: false,
  },
];

export function InteractiveTmaDemo({ lang }: { lang: Lang }) {
  const [tab, setTab] = useState<"queue" | "board" | "rules">("queue");
  const [receipts, setReceipts] = useState<DemoReceipt[]>(INITIAL_RECEIPTS);

  const approvedExtras = receipts.filter((r) => r.approved).length;
  const totalMembers = 30;
  const paidMembers = 28 + approvedExtras;
  const collectedEtb = paidMembers * 10000;
  const grossPot = totalMembers * 10000;
  const sebsabiFee = 6000; // 2%
  const netPayout = grossPot - sebsabiFee;
  const progressPct = Math.round((paidMembers / totalMembers) * 100);
  const pendingCount = receipts.length - approvedExtras;

  function approveReceipt(id: string) {
    setReceipts((prev) =>
      prev.map((r) => (r.id === id ? { ...r, approved: true } : r))
    );
  }

  function resetDemo() {
    setReceipts(INITIAL_RECEIPTS);
  }

  return (
    <div className="relative mx-auto w-full max-w-[390px]">
      {/* Subtle architectural edge glow — restrained emerald, never neon purple */}
      <div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[30px] bg-gradient-to-b from-emerald-400/25 via-white/[0.06] to-transparent blur-[1px]"
      />

      <div className="relative overflow-hidden rounded-[28px] border border-white/10 bg-[#0B0E14] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.9)]">
        {/* Telegram Mini App Native Header Bar */}
        <div className="flex items-center justify-between border-b border-white/[0.07] bg-[#0F131B] px-4 py-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            <div className="leading-tight">
              <p className="text-xs font-semibold text-zinc-100">
                Bole Merchants Equb
              </p>
              <p className="font-mono text-[10px] text-zinc-400">
                Telegram Mini App · Round #4
              </p>
            </div>
          </div>
          {approvedExtras > 0 ? (
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[10px] font-medium text-zinc-300 transition hover:bg-white/[0.08]"
            >
              <RotateCcw className="h-3 w-3" />
              {lang === "am" ? "ዳግም ሞክር" : "Reset"}
            </button>
          ) : (
            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] text-emerald-400">
              {lang === "am" ? "ቀጥታ ሙከራ" : "INTERACTIVE"}
            </span>
          )}
        </div>

        {/* Live Pot Summary Strip */}
        <div className="border-b border-white/[0.07] bg-gradient-to-b from-emerald-500/[0.06] to-transparent px-4 py-3.5">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="text-[11px] text-zinc-400">
                {lang === "am" ? "የተሰበሰበ ገንዘብ" : "Verified Round Pot"}
              </p>
              <p className="font-mono text-2xl font-bold tracking-tight text-white tabular-nums">
                {collectedEtb.toLocaleString("en-US")}{" "}
                <span className="text-xs font-medium text-zinc-400">
                  / {grossPot.toLocaleString("en-US")} ETB
                </span>
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-emerald-400 tabular-nums">
              {paidMembers}/{totalMembers} ({progressPct}%)
            </span>
          </div>

          <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border border-white/[0.06] bg-black/30 p-2 text-center font-mono text-[10px]">
            <div>
              <p className="text-zinc-500">GROSS</p>
              <p className="font-semibold text-zinc-200 tabular-nums">300,000</p>
            </div>
            <div>
              <p className="text-zinc-500">SEBSABI 2%</p>
              <p className="font-semibold text-zinc-300 tabular-nums">
                -{sebsabiFee.toLocaleString("en-US")}
              </p>
            </div>
            <div>
              <p className="text-zinc-500">NET PAYOUT</p>
              <p className="font-semibold text-emerald-400 tabular-nums">
                {netPayout.toLocaleString("en-US")}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Tab Switcher */}
        <div className="grid grid-cols-3 border-b border-white/[0.07] bg-[#0D1017] p-1.5 text-xs">
          <button
            type="button"
            onClick={() => setTab("queue")}
            className={`rounded-md py-1.5 font-medium transition ${
              tab === "queue"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {lang === "am" ? "ደረሰኞች" : "Queue"}
            {pendingCount > 0 && (
              <span className="ml-1.5 rounded bg-amber-500/20 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
                {pendingCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab("board")}
            className={`rounded-md py-1.5 font-medium transition ${
              tab === "board"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {lang === "am" ? "ሰሌዳ" : "Live Board"}
          </button>
          <button
            type="button"
            onClick={() => setTab("rules")}
            className={`rounded-md py-1.5 font-medium transition ${
              tab === "rules"
                ? "bg-white/10 text-white"
                : "text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {lang === "am" ? "ደንቦች" : "Rules"}
          </button>
        </div>

        {/* Tab Viewport */}
        <div className="min-h-[246px] p-3.5">
          {tab === "queue" && (
            <div className="space-y-2.5">
              <p className="text-[11px] text-zinc-400">
                {lang === "am"
                  ? "ለመሞከር ከታች ያለውን 'አጽድቅ' ቁልፍ ይጫኑ 👇"
                  : "Tap Approve below to test live verification:"}
              </p>

              {receipts.map((r) => (
                <div
                  key={r.id}
                  className={`rounded-xl border p-3 transition ${
                    r.approved
                      ? "border-emerald-500/25 bg-emerald-500/[0.06]"
                      : "border-white/[0.08] bg-white/[0.025]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold text-zinc-100">
                        {r.name}
                      </p>
                      <p className="mt-0.5 font-mono text-[10px] text-zinc-400">
                        {r.method} ·{" "}
                        <span className="text-zinc-200">{r.ref}</span>
                      </p>
                    </div>
                    <div className="text-right font-mono">
                      <p className="text-xs font-semibold text-white tabular-nums">
                        {(r.amount + r.penalty).toLocaleString("en-US")} ETB
                      </p>
                      {r.penalty > 0 && (
                        <p className="text-[10px] text-amber-400">
                          +{r.penalty} Qitat
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    {r.approved ? (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {lang === "am"
                          ? "ጸድቋል · በቴሌግራም ተልኳል"
                          : "Approved · Member notified via Bot"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => approveReceipt(r.id)}
                        className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 active:scale-[0.99]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        {lang === "am" ? "ደረሰኙን አጽድቅ" : "Approve Receipt"}
                      </button>
                    )}
                  </div>
                </div>
              ))}

              {pendingCount === 0 && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] text-emerald-300">
                  <Trophy className="h-4 w-4 shrink-0" />
                  <span>
                    {lang === "am"
                      ? "30/30 ተከፍሏል! ለዙር #4 ዕጣ ዝግጁ ነው።"
                      : "30/30 verified! Round #4 is ready for the Eta draw."}
                  </span>
                </div>
              )}
            </div>
          )}

          {tab === "board" && (
            <div className="divide-y divide-white/[0.06] text-xs">
              {[
                {
                  name: "Ato Kebede M.",
                  meta: "Offline Cash · Eligible",
                  status: "paid" as const,
                },
                {
                  name: "Hanna Girma",
                  meta: "Won Round #2",
                  status: "paid" as const,
                },
                {
                  name: "Dawit Tesfaye",
                  meta: "Eligible for draw",
                  status: receipts[0].approved ? ("paid" as const) : ("pending" as const),
                },
                {
                  name: "Selamawit Bekele",
                  meta: "Eligible for draw",
                  status: receipts[1].approved ? ("paid" as const) : ("pending" as const),
                },
              ].map((m) => (
                <div
                  key={m.name}
                  className="flex items-center justify-between py-2.5"
                >
                  <div>
                    <p className="font-medium text-zinc-100">{m.name}</p>
                    <p className="text-[11px] text-zinc-500">{m.meta}</p>
                  </div>
                  {m.status === "paid" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-medium text-emerald-400">
                      <CheckCircle2 className="h-3 w-3" /> Paid
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                      <Clock className="h-3 w-3" /> Pending
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}

          {tab === "rules" && (
            <div className="space-y-2.5 text-xs">
              <div className="rounded-lg border border-white/[0.07] bg-white/[0.02] p-3 space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Schedule</span>
                  <span className="font-mono text-zinc-100">
                    Weekly · 18:00 EAT
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Sebsabi Cut</span>
                  <span className="font-mono text-zinc-100">2% / round</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Late Qitat</span>
                  <span className="font-mono text-amber-300">
                    200 ETB / day
                  </span>
                </div>
              </div>
              <div className="flex items-start gap-2 rounded-lg border border-emerald-500/20 bg-emerald-500/[0.05] p-2.5 text-[11px] text-zinc-300">
                <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>
                  Non-custodial ledger. All transfers go directly to Sebsabi
                  CBE/Telebirr. Accepted by 30/30 members before joining.
                </span>
              </div>
              <div className="flex items-center gap-1.5 pt-1 text-[11px] text-zinc-400">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                <span>Verified via Telegram cryptographic initData</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}