import { ArrowRightIcon, CalendarClockIcon, MailIcon, RadarIcon } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { BrandTag } from "@/components/brand-tag";
import { FaqSection } from "@/components/faq-section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { buttonVariants } from "@/components/ui/button";
import { brandAssets } from "@/lib/brands";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Job Agent — your job search, running itself",
  description:
    "Job Agent finds recently funded startups, writes outreach in your voice, sends it from your Gmail, and books the meeting.",
};

const features = [
  {
    icon: RadarIcon,
    title: "Finds funded startups",
    body: "Scans funding news, YC, Hacker News, and career pages for roles that just opened.",
  },
  {
    icon: MailIcon,
    title: "Sends from your Gmail",
    body: "Drafts in your voice, sends the outreach, and tracks every reply in one place.",
  },
  {
    icon: CalendarClockIcon,
    title: "Books the meeting",
    body: "Finds a slot in your Google Calendar and sends the invite before you ask.",
  },
];

const connectors = [
  { name: "linkedin", rotate: "-rotate-6" },
  { name: "gmail", rotate: "rotate-3" },
  { name: "meet", rotate: "-rotate-2" },
  { name: "calendar", rotate: "rotate-4" },
  { name: "github", rotate: "-rotate-5" },
] as const;

export default function LandingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto flex w-full max-w-4xl flex-col items-center px-4 pt-16 pb-14 text-center sm:px-6 sm:pt-24">
          <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
            AI job agent
          </p>
          <h1 className="mt-5 text-[clamp(2.25rem,4.5vw,3.5rem)] leading-[1.04] font-bold tracking-[-0.04em] text-balance">
            Job search
            <br />
            on autopilot
          </h1>

          <div className="mt-9 flex w-full flex-col items-center">
            <div className="relative flex flex-wrap items-center justify-center gap-1.5 sm:gap-4">
              <span
                aria-hidden="true"
                className="absolute inset-x-2 top-1/2 hidden h-px -translate-y-1/2 bg-foreground/20 sm:block"
              />
              {connectors.map((connector) => {
                const brand = brandAssets[connector.name];
                return (
                  <div
                    key={connector.name}
                    aria-hidden="true"
                    className={cn(
                      "relative rounded-[1.1rem] bg-white p-1.5 shadow-lg ring-1 ring-foreground/10 sm:p-2",
                      connector.rotate
                    )}
                  >
                    <Image
                      src={brand.src}
                      alt=""
                      width={brand.width}
                      height={brand.height}
                      sizes="(min-width: 1024px) 88px, (min-width: 640px) 72px, 48px"
                      unoptimized={brand.src.endsWith(".svg")}
                      className="size-12 rounded-[0.7rem] object-contain sm:size-18 lg:size-22"
                    />
                  </div>
                );
              })}
            </div>

            <span aria-hidden="true" className="h-7 w-px bg-foreground/20" />

            <div
              aria-hidden="true"
              className="rounded-[1.25rem] bg-white p-2 shadow-xl ring-1 ring-foreground/10 sm:p-2.5"
            >
              <Image
                src="/logo.png"
                alt=""
                width={1254}
                height={1254}
                sizes="(min-width: 1024px) 112px, (min-width: 640px) 96px, 64px"
                className="size-16 rounded-[0.9rem] object-contain sm:size-24 lg:size-28"
              />
            </div>
          </div>

          <p className="mt-8 max-w-lg text-base text-muted-foreground sm:text-lg">
            Finds recently funded startups, writes outreach in your voice, sends it from your
            Gmail, and books the meeting. You just show up.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/chat"
              className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 text-sm")}
            >
              Open Job Agent
              <ArrowRightIcon />
            </Link>
            <Link
              href="/pricing"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-11 px-5 text-sm"
              )}
            >
              See pricing
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <span>From ₹99/month ·</span>
            <BrandTag name="gmail" label="Gmail" size="badge" />
            <span>and</span>
            <BrandTag name="meet" label="Google Meet" size="badge" />
            <span>included</span>
          </div>
        </section>

        <section className="border-y">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="space-y-2 text-center">
                <feature.icon
                  className="mx-auto size-5 text-muted-foreground"
                  aria-hidden="true"
                />
                <h2 className="text-sm font-semibold">{feature.title}</h2>
                <p className="text-sm text-muted-foreground">{feature.body}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <div className="rounded-lg border p-8 text-center sm:p-10">
            <h2 className="mx-auto max-w-xl text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
              Stop scrolling job boards. Start booking interviews.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-muted-foreground">
              Tell it the role you want once. It runs the search, the outreach, and the follow-up
              while you keep working.
            </p>
            <Link
              href="/chat"
              className={cn(buttonVariants({ size: "lg" }), "mt-6 h-10 px-4")}
            >
              Open Job Agent
              <ArrowRightIcon />
            </Link>
          </div>
        </section>

        <FaqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
