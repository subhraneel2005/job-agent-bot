import { CheckIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { BrandTag } from "@/components/brand-tag";
import { FaqSection } from "@/components/faq-section";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { plans } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pricing — Job Agent",
  description:
    "Two plans: bring your own OpenCode subscription for ₹99, or let Job Agent run the model for ₹199.",
};

export default function PricingPage() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />

      <main className="flex-1">
        <section className="mx-auto w-full max-w-4xl px-4 pt-16 pb-10 text-center sm:px-6 sm:pt-24">
          <p className="text-xs font-medium tracking-[0.22em] text-muted-foreground uppercase">
            Pricing
          </p>
          <h1 className="mx-auto mt-4 max-w-2xl text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.02] font-bold tracking-[-0.04em] text-balance">
            Two plans. One agent.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base text-muted-foreground">
            Bring your own OpenCode subscription, or let us run the model. Gmail, Google Meet,
            Google Calendar, and GitHub connect on both.
          </p>
        </section>

        <section className="mx-auto w-full max-w-6xl px-4 pb-0 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={cn(
                  "flex flex-col rounded-lg border p-6",
                  plan.highlighted
                    ? "border-primary bg-card ring-1 ring-primary"
                    : "bg-card ring-1 ring-foreground/10"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={plan.highlighted ? "default" : "secondary"}>{plan.badge}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {plan.emailsPerDay} emails/day
                  </span>
                </div>

                <h2 className="mt-5 text-lg font-semibold">{plan.name}</h2>
                <p className="mt-1 min-h-10 text-sm text-muted-foreground">{plan.description}</p>

                <div className="mt-6 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight">₹{plan.price}</span>
                  <span className="text-sm text-muted-foreground">/month</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">+ GST</p>

                <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                  {plan.features.map((feature) => (
                    <li key={feature.text} className="flex gap-2">
                      <CheckIcon
                        className="mt-1 size-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1.5">
                        {feature.brands?.map((brand) => (
                          <BrandTag key={brand.name} name={brand.name} label={brand.label} />
                        ))}
                        {feature.brands?.length ? (
                          <span aria-hidden="true" className="text-muted-foreground">
                            ·
                          </span>
                        ) : null}
                        <span>{feature.text}</span>
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/chat"
                  className={cn(
                    buttonVariants({
                      variant: plan.highlighted ? "default" : "outline",
                      size: "lg",
                    }),
                    "mt-8 h-10 w-full"
                  )}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </section>

        <FaqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
