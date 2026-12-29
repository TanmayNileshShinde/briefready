export interface SampleRequest {
  id: string;
  label: string;
  channel: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "whatsapp-site",
    label: "Vague WhatsApp Site",
    channel: "WhatsApp",
    text: `Hey! Need a modern website for my bakery business ASAP. Should look clean and mobile-friendly with a menu page, photo gallery, and a WhatsApp order button. Let me know how fast you can finish it.`,
  },
  {
    id: "saas-mvp",
    label: "SaaS MVP Slack",
    channel: "Slack",
    text: `We want to build a simple internal portal for our 12-person HR team to upload candidate resumes (PDF) and track interview status. Needs Google login and a basic dashboard. Budget is tight, hoping to test it by next month.`,
  },
  {
    id: "ecom-revamp",
    label: "E-Commerce Email",
    channel: "Email",
    text: `Hi team, our current Shopify store feels outdated and slow. We want a fresh redesign with better product filtering, Razorpay checkout, and automated invoice emails. Also need some SEO improvements soon. Please send a brief.`,
  },
];
