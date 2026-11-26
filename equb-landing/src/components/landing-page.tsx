"use client";

import { useState } from "react";
import {
  ArrowUpRight,
  Banknote,
  CalendarClock,
  Check,
  ChevronDown,
  HandHeart,
  Languages,
  Lock,
  Phone,
  Send,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import {
  COPY,
  SITE_CONFIG,
  buildTelegramSalesLink,
  type Lang,
} from "@/lib/landing-config";
import { InteractiveTmaDemo } from "./interactive-tma-demo";
import { PriceSplitCalculator } from "./price-split-calculator";

export function LandingPage() {
  const [lang, setLang] = useState<Lang>("en");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const t = COPY[lang];

  const pilotSalesUrl = buildTelegramSalesLink(
    lang === "am"
      ? `ሰላም! ለዕቁቤ የ${SITE_CONFIG.brandName} 1 ወር ነፃ ሙከራ መጀመር እፈልጋለሁ።`
      : `Hi! I want to start the 1-month free pilot of ${SITE_CONFIG.brandName} for my Equb.`
  );

  const starterSalesUrl = buildTelegramSalesLink(
    `Hi! I want to launch a Standard Equb pilot (up to 30 members) on ${SITE_CONFIG.brandName}.`
  );

  const businessSalesUrl = buildTelegramSalesLink(
    `Hi! I run a commercial/merchant Equb and want the Business pilot on ${SITE_CONFIG.brandName}.`
  );

  return (
    <div className="relative overflow-x-clip">
      {/* ================================================================== */}
      {/* STICKY NAVIGATION                                                  */}
      {/* ================================================================== */}
      <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-[#06080C]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <a href="#" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-400/30 bg-emerald-500/15 font-mono text-sm font-bold text-emerald-400">
              S
            </span>
            <span className="text-base font-bold tracking-tight text-white">
              {SITE_CONFIG.brandName}
            </span>
          </a>

          <nav className="hidden items-center gap-7 text-sm text-zinc-400 md:flex">
            <a href="#features" className="transition hover:text-white">
              {t.nav.product}
            </a>
            <a href="#compare" className="transition hover:text-white">
              {t.nav.compare}
            </a>
            <a href="#pricing" className="transition hover:text-white">
              {t.nav.pricing}
            </a>
            <a href="#faq" className="transition hover:text-white">
              {t.nav.faq}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLang(lang === "en" ? "am" : "en")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-white/20 hover:text-white"
            >
              <Languages className="h-3.5 w-3.5 text-emerald-400" />
              {lang === "en" ? "አማርኛ" : "English"}
            </button>

            <a
              href={pilotSalesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 sm:text-sm"
            >
              {t.nav.cta}
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* ================================================================== */}
      {/* HERO SECTION (EDITORIAL SPLIT + LIVE INTERACTIVE DEMO)             */}
      {/* ================================================================== */}
      <section className="relative border-b border-white/[0.06] bg-editorial-grid">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-[520px] bg-[radial-gradient(ellipse_60%_45%_at_50%_0%,rgba(16,185,129,0.12),transparent)]"
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:py-24">
          {/* Left Copy Column */}
          <div className="space-y-7 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/25 bg-emerald-500/[0.08] px-3 py-1 text-xs font-medium text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {t.hero.eyebrow}
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[56px] lg:leading-[1.06]">
              {t.hero.h1Line1}
              <span className="block text-zinc-400">{t.hero.h1Line2}</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-zinc-400 sm:text-lg">
              {t.hero.sub}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <a
                href={pilotSalesUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-zinc-950 shadow-[0_0_40px_-10px_rgba(16,185,129,0.7)] transition hover:bg-emerald-400"
              >
                <Send className="h-4 w-4" />
                {t.hero.primaryCta}
              </a>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.03] px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:border-white/25 hover:bg-white/[0.06]"
              >
                {t.hero.secondaryCta}
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-zinc-400">
              {t.hero.trustPoints.map((pt) => (
                <span key={pt} className="inline-flex items-center gap-1.5">
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  {pt}
                </span>
              ))}
            </div>
          </div>

          {/* Right Interactive Product Column */}
          <div className="lg:col-span-5">
            <InteractiveTmaDemo lang={lang} />
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* NON-CUSTODIAL COMPARISON MATRIX                                    */}
      {/* ================================================================== */}
      <section id="compare" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
            {t.compare.eyebrow}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t.compare.title}
          </h2>
          <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
            {t.compare.sub}
          </p>
        </div>

        <div className="mt-10 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0B0E14]">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-zinc-500">
                <th className="px-5 py-4 font-medium">{t.compare.colFeature}</th>
                <th className="px-5 py-4 font-medium">
                  {t.compare.colNotebook}
                </th>
                <th className="px-5 py-4 font-medium">
                  {t.compare.colCustodial}
                </th>
                <th className="bg-emerald-500/[0.07] px-5 py-4 font-semibold text-emerald-400">
                  {t.compare.colUs}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {t.compare.rows.map((row) => (
                <tr key={row.label} className="transition hover:bg-white/[0.015]">
                  <td className="px-5 py-4 font-medium text-zinc-200">
                    {row.label}
                  </td>
                  <td className="px-5 py-4 text-zinc-500">{row.notebook}</td>
                  <td className="px-5 py-4 text-zinc-500">{row.custodial}</td>
                  <td className="bg-emerald-500/[0.05] px-5 py-4 font-medium text-emerald-300">
                    {row.us}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* ================================================================== */}
      {/* ASYMMETRIC BENTO GRID (PRODUCT ARTIFACTS, NO BORING ICON CARDS)    */}
      {/* ================================================================== */}
      <section
        id="features"
        className="border-y border-white/[0.06] bg-[#080B10] py-20"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
              {t.bento.eyebrow}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.bento.title}
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              {t.bento.sub}
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-6">
            {/* Card 1: Anti-Duplicate Receipt Lock (Wide) */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6 md:col-span-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <ShieldCheck className="h-4 w-4" />
                  Anti-Fraud Ledger
                </div>
                <h3 className="text-lg font-bold text-white">
                  {t.bento.c1Title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {t.bento.c1Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-white/[0.07] bg-black/40 p-3.5 font-mono text-xs">
                <div className="flex items-center justify-between text-zinc-400">
                  <span>REF: FT26330X812</span>
                  <span className="text-emerald-400">VERIFIED #2</span>
                </div>
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-300">
                  <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                  <span>Blocked: Reference already submitted in this Equb</span>
                </div>
              </div>
            </div>

            {/* Card 2: Daily Pay / Weekly Draw Split (Wide) */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6 md:col-span-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-400">
                  <CalendarClock className="h-4 w-4" />
                  Flexible Schedules
                </div>
                <h3 className="text-lg font-bold text-white">
                  {t.bento.c2Title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {t.bento.c2Desc}
                </p>
              </div>
              <div className="mt-6 rounded-xl border border-white/[0.07] bg-black/40 p-3.5">
                <div className="flex items-center justify-between text-[11px] text-zinc-400">
                  <span>Daily Installments (7x / round)</span>
                  <span className="font-mono text-emerald-400">
                    Draw: Sunday 18:00 EAT
                  </span>
                </div>
                <div className="mt-2.5 grid grid-cols-7 gap-1.5 font-mono text-[10px]">
                  {["M", "T", "W", "T", "F", "S", "S"].map((day, idx) => (
                    <div
                      key={`${day}-${idx}`}
                      className={`rounded-md border py-1.5 text-center ${
                        idx < 5
                          ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                          : idx === 5
                            ? "border-amber-500/40 bg-amber-500/15 text-amber-300"
                            : "border-white/10 bg-white/[0.03] text-zinc-500"
                      }`}
                    >
                      {day}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Card 3: Private Priority Requests */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6 md:col-span-2">
              <div className="space-y-2">
                <HandHeart className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  {t.bento.c3Title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {t.bento.c3Desc}
                </p>
              </div>
              <div className="mt-5 rounded-lg border border-white/[0.07] bg-black/40 p-3 text-[11px] text-zinc-400">
                <p className="font-mono text-[10px] text-emerald-400">
                  SEBSABI-ONLY DM
                </p>
                <p className="mt-1 italic text-zinc-300">
                  &ldquo;Urgent shop inventory invoice due Friday...&rdquo;
                </p>
              </div>
            </div>

            {/* Card 4: Pre-Join Rules & Qitat Gate */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6 md:col-span-2">
              <div className="space-y-2">
                <Lock className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  {t.bento.c4Title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {t.bento.c4Desc}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/[0.06] px-3 py-2.5 font-mono text-[11px] text-emerald-300">
                <span>agreed_to_rules_at</span>
                <span>SIGNED ✓</span>
              </div>
            </div>

            {/* Card 5: Offline Cash Check-In */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6 md:col-span-2">
              <div className="space-y-2">
                <Banknote className="h-5 w-5 text-emerald-400" />
                <h3 className="text-base font-bold text-white">
                  {t.bento.c5Title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-400">
                  {t.bento.c5Desc}
                </p>
              </div>
              <div className="mt-5 flex items-center justify-between rounded-lg border border-white/[0.07] bg-black/40 px-3 py-2 text-xs">
                <span className="text-zinc-200">W/ro Almaz (Offline)</span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 font-mono text-[10px] text-emerald-300">
                  CASH PAID
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* HOW IT WORKS                                                       */}
      {/* ================================================================== */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
            {t.workflow.eyebrow}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t.workflow.title}
          </h2>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {t.workflow.steps.map((s) => (
            <div
              key={s.num}
              className="rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-6"
            >
              <span className="font-mono text-xs font-semibold text-emerald-400">
                STEP {s.num}
              </span>
              <h3 className="mt-3 text-lg font-bold text-white">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">
                {s.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* ================================================================== */}
      {/* PRICING + PER-MEMBER CALCULATOR                                    */}
      {/* ================================================================== */}
      <section
        id="pricing"
        className="border-y border-white/[0.06] bg-[#080B10] py-20"
      >
        <div className="mx-auto max-w-5xl space-y-10 px-4 sm:px-6">
          <div className="max-w-2xl space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
              {t.pricing.eyebrow}
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {t.pricing.title}
            </h2>
            <p className="text-sm leading-relaxed text-zinc-400 sm:text-base">
              {t.pricing.sub}
            </p>
          </div>

          <PriceSplitCalculator lang={lang} />

          <div className="grid gap-6 md:grid-cols-2">
            {/* Standard Tier */}
            <div className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#0B0E14] p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-white">
                    {t.pricing.starterName}
                  </h3>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-xs text-zinc-300">
                    {t.pricing.starterTag}
                  </span>
                </div>
                <p className="mt-2 text-sm text-zinc-400">
                  {t.pricing.starterDesc}
                </p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold text-white tabular-nums">
                    {SITE_CONFIG.starterMonthlyEtb.toLocaleString("en-US")}
                  </span>
                  <span className="text-sm text-zinc-400">ETB / month</span>
                </div>
                <p className="mt-1 font-mono text-xs text-emerald-400">
                  {t.pricing.pilotBadge}
                </p>

                <ul className="mt-6 space-y-3 text-sm text-zinc-300">
                  {t.pricing.starterFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={starterSalesUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 py-3 text-sm font-semibold text-white transition hover:border-white/30 hover:bg-white/10"
              >
                {t.pricing.ctaStarter}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>

            {/* Business / Merchant Tier */}
            <div className="relative flex flex-col justify-between rounded-2xl border border-emerald-500/40 bg-gradient-to-b from-emerald-500/[0.08] to-[#0B0E14] p-7">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-white">
                    {t.pricing.businessName}
                  </h3>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                    {t.pricing.businessTag}
                  </span>
                </div>
                <p className="mt-2 text-sm text-zinc-300">
                  {t.pricing.businessDesc}
                </p>

                <div className="mt-6 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold text-white tabular-nums">
                    {SITE_CONFIG.businessMonthlyEtb.toLocaleString("en-US")}
                  </span>
                  <span className="text-sm text-zinc-400">ETB / month</span>
                </div>
                <p className="mt-1 font-mono text-xs text-emerald-400">
                  {t.pricing.pilotBadge}
                </p>

                <ul className="mt-6 space-y-3 text-sm text-zinc-200">
                  {t.pricing.businessFeatures.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href={businessSalesUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
              >
                {t.pricing.ctaBusiness}
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* OBJECTION-HANDLING FAQ                                             */}
      {/* ================================================================== */}
      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <div className="space-y-3">
          <p className="font-mono text-xs font-semibold uppercase tracking-widest text-emerald-400">
            {t.faq.eyebrow}
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-white">
            {t.faq.title}
          </h2>
        </div>

        <div className="mt-8 divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-[#0B0E14]">
          {t.faq.items.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-white sm:text-base"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      isOpen ? "rotate-180 text-emerald-400" : ""
                    }`}
                  />
                </button>
                {isOpen && (
                  <p className="mt-3 text-sm leading-relaxed text-zinc-400">
                    {item.a}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================================================================== */}
      {/* FINAL CONVERSION CTA                                               */}
      {/* ================================================================== */}
      <section className="mx-auto max-w-5xl px-4 pb-20 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-emerald-500/25 bg-gradient-to-b from-emerald-500/[0.1] to-[#0B0E14] px-6 py-14 text-center sm:px-12">
          <h2 className="mx-auto max-w-xl text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {t.finalCta.title}
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {t.finalCta.sub}
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href={pilotSalesUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-7 py-3.5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400"
            >
              <Send className="h-4 w-4" />
              {t.finalCta.primary}
            </a>
            <a
              href={`tel:${SITE_CONFIG.salesPhone.replace(/\s+/g, "")}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-6 py-3.5 text-sm font-semibold text-zinc-200 transition hover:bg-white/[0.08]"
            >
              <Phone className="h-4 w-4 text-emerald-400" />
              {t.finalCta.secondary}: {SITE_CONFIG.salesPhone}
            </a>
          </div>
        </div>
      </section>

      {/* ================================================================== */}
      {/* FOOTER                                                             */}
      {/* ================================================================== */}
      <footer className="border-t border-white/[0.06] py-10">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 text-xs text-zinc-500 sm:flex-row sm:items-center sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-zinc-300">
              {SITE_CONFIG.brandName}
            </span>
            <span>·</span>
            <span>Addis Ababa, Ethiopia</span>
          </div>
          <p className="max-w-lg sm:text-right">{t.footer.disclaimer}</p>
        </div>
      </footer>
    </div>
  );
}