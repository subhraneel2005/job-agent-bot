export type Faq = {
  question: string;
  answer: string;
};

export const faqs: Faq[] = [
  {
    question: "Do I need an OpenCode account?",
    answer:
      "Only on the ₹99 plan. The ₹199 plan runs on our OpenCode Go subscription, so there is nothing to connect or configure.",
  },
  {
    question: "Is Gmail included?",
    answer:
      "Yes. Both plans connect your own Gmail, so the agent writes and sends outreach as you. You can disconnect it at any time.",
  },
  {
    question: "Can I connect Google Meet and Google Calendar?",
    answer:
      "Yes. The agent checks your calendar for availability and books interviews through Google Meet on both plans.",
  },
  {
    question: "Can I connect GitHub?",
    answer:
      "Yes. Connect GitHub and the agent can read your repositories so outreach and applications are grounded in your actual work.",
  },
  {
    question: "Which model does the ₹199 plan use?",
    answer:
      "DeepSeek V4.1 Flash, running on our OpenCode Go plan. The ₹99 plan uses the models your own OpenCode Go or Pro subscription allows.",
  },
  {
    question: "Can I cancel or change plans?",
    answer:
      "Anytime, from your account. There is no annual lock-in and no cancellation fee.",
  },
];
