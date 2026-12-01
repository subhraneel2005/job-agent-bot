import type { BrandName } from "@/lib/brands";

export type PlanFeature = {
  text: string;
  brands?: BrandName[];
};

export type Plan = {
  id: string;
  badge: string;
  name: string;
  price: number;
  tagline: string;
  description: string;
  emailsPerDay: number;
  features: PlanFeature[];
  cta: string;
  highlighted?: boolean;
};

export const plans: Plan[] = [
  {
    id: "byo",
    badge: "Bring your own",
    name: "Connect your OpenCode",
    price: 99,
    tagline: "For people already on OpenCode Go or Pro.",
    description:
      "Plug in your own OpenCode subscription and keep using the models you already pay for.",
    emailsPerDay: 25,
    features: [
      { text: "Use your own OpenCode Go or Pro subscription" },
      { brands: ["deepseek"], text: "DeepSeek V4.1 Flash plus any model your plan allows" },
      { brands: ["gmail"], text: "Gmail connected — the agent writes and sends as you" },
      {
        brands: ["meet", "calendar"],
        text: "Google Meet and Calendar — books interviews for you",
      },
      { brands: ["github"], text: "GitHub connected — the agent reads your repos" },
      { text: "Up to 25 outreach emails per day" },
      { text: "Unlimited job discovery, drafts, and reply tracking" },
    ],
    cta: "Start with ₹99",
  },
  {
    id: "managed",
    badge: "Fully managed",
    name: "We run the model",
    price: 199,
    tagline: "Nothing to connect. Nothing to configure.",
    description:
      "Inference runs on our OpenCode Go plan with DeepSeek V4.1 Flash. You just connect Gmail.",
    emailsPerDay: 100,
    features: [
      { text: "No OpenCode account or API key needed" },
      { brands: ["deepseek"], text: "DeepSeek V4.1 Flash, always available" },
      { brands: ["gmail"], text: "Gmail connected — the agent writes and sends as you" },
      {
        brands: ["meet", "calendar"],
        text: "Google Meet and Calendar — books interviews for you",
      },
      { brands: ["github"], text: "GitHub connected — the agent reads your repos" },
      { text: "Up to 100 outreach emails per day" },
      { text: "Priority processing during discovery runs" },
    ],
    cta: "Get fully managed",
    highlighted: true,
  },
];
