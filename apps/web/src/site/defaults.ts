// The words and pictures of the public pages, as shipped. The admin can change every one of them
// (apps/web/src/app/expert/(console)/website); what they save is laid over these, so a field added
// here later still shows up. Keys that end in "image" or "logo" hold a picture ("" for none).

const link = (label: string, href: string) => ({ label, href });

export const HOME_DEFAULTS = {
  brand: { name: "AI Act Guard", logo: "" },
  nav: {
    links: [
      link("How it works", "#how"),
      link("Customers", "#customers"),
      link("Partners", "#partners"),
      link("Sample report", "#sample"),
      link("FAQ", "#faq"),
      link("Contact", "#contact"),
    ],
    signIn: link("Expert sign in", "/expert/sign-in"),
    cta: link("Check your tool", "/check"),
  },
  hero: {
    show: true,
    kicker: "EU AI Act, one tool at a time",
    title: "Know which AI Act rules apply to your tool.",
    text: "Answer a few questions. Get a plain verdict for each rule, the reason, the source and what to do next, with a lawyer on the hard cases.",
    primary: link("Check your tool", "/check"),
    secondary: link("Expert sign in", "/expert/sign-in"),
    note: "Usually under 30 minutes. No account needed.",
    image: "",
    sampleLabel: "Sample result · invented company",
    sampleTitle: "Orchard Reply (sample)",
    sampleRows: [
      {
        label: "Telling people they talk to AI",
        why: "Art. 50: say so at the start of the chat.",
        verdict: "Applies",
      },
      {
        label: "AI literacy for your staff",
        why: "Art. 4: train the people who use the tool.",
        verdict: "Applies",
      },
      {
        label: "Rules for hiring tools",
        why: "We need to know if it ranks candidates.",
        verdict: "Can’t tell yet",
      },
      { label: "Banned practices", why: "None of the listed uses fits.", verdict: "Doesn’t apply" },
    ],
  },
  facts: {
    show: true,
    items: [
      {
        title: "Cited, not recalled",
        text: "Every rule comes from a versioned legal knowledge base.",
      },
      { title: "3 verdicts, no score", text: "Applies, Doesn’t apply or Can’t tell yet." },
      { title: "Tasks with owners", text: "Who, what, by when and how much work." },
      { title: "Lawyers on hard cases", text: "A written rulebook decides who looks." },
    ],
  },
  how: {
    show: true,
    kicker: "How it works",
    title: "Three steps, one question at a time.",
    text: "No chat. Short steps, each with a suggested answer you can change.",
    steps: [
      {
        title: "Tell us about the tool",
        text: "Paste a link, or describe a product that has not launched yet.",
      },
      {
        title: "Answer short questions",
        text: "We read the page and suggest answers. You confirm each one.",
      },
      {
        title: "Get your result",
        text: "Verdicts with reasons and sources, a to-do list and a PDF you can forward.",
      },
    ],
  },
  customers: {
    show: true,
    kicker: "Customers",
    title: "For firms that use or build AI.",
    text: "Your role decides which rules reach you, so it is the first thing we work out.",
    groups: [
      {
        label: "Deployers",
        title: "You use a tool someone else built",
        text: "Small and mid-sized EU firms with no compliance team.",
        image: "",
        tags: ["Support chatbot", "CV screening", "AI writing tool", "Meeting notes"],
      },
      {
        label: "Providers",
        title: "You build an AI product for the EU",
        text: "Launched or not. Add documents about how it works and who it is sold to.",
        image: "",
        tags: ["AI start-ups", "Product teams", "Pre-launch"],
      },
    ],
    note: "Sample customer types only. Pilot firms join in the next phase.",
    noteLink: link("Want to be one? Contact us", "#contact"),
  },
  sample: {
    show: true,
    kicker: "Sample report",
    title: "A report you can forward.",
    text: "To a lawyer, a vendor or your management. Each rule with its verdict, reason, source and a task.",
    button: link("Download sample PDF", "/sample-report.pdf"),
    note: "Invented company, made by the tool itself.",
    image: "",
  },
  partners: {
    show: true,
    kicker: "Partners",
    title: "Lawyers make it sharper.",
    text: "Hard cases go to a human expert. Experts also write the reference answers the tool is tested against.",
    cards: [
      {
        title: "Law firms",
        text: "Review escalated cases and give your clients a clear starting point.",
        image: "",
      },
      {
        title: "Compliance advisers",
        text: "Use the report as the first page of an engagement, with sources attached.",
        image: "",
      },
      {
        title: "Associations",
        text: "Offer members a plain first check for their AI tools.",
        image: "",
      },
    ],
    button: link("Become a partner", "#contact"),
    expert: {
      title: "Are you one of our experts?",
      text: "Sign in to the case queue, reference answers and test cases.",
      button: link("Expert sign in", "/expert/sign-in"),
    },
  },
  faq: {
    show: true,
    kicker: "FAQ",
    title: "Questions people ask.",
    items: [
      {
        question: "Can I rely on this instead of a lawyer?",
        answer:
          "No. Every result is an indicative assessment written by AI, and says so. It gives you a clear starting point and a lawyer can take it from there.",
      },
      {
        question: "What happens to my answers?",
        answer:
          "Your answers stay in your browser while you work. When a result is shown we keep a record of it so our experts can learn from it. Read the privacy policy for the details.",
      },
      {
        question: "How do you decide which rules apply?",
        answer:
          "The rules are fixed steps written from the AI Act and kept in a versioned knowledge base. A model may suggest answers from your page, but only you confirm them, and it never decides a verdict.",
      },
      {
        question: "Which AI Act dates do you use?",
        answer:
          "The timeline after the 2026 Omnibus change: transparency duties (Article 50) since 2 August 2026, and the high-risk rules for Annex III uses from 2 December 2027.",
      },
      {
        question: "When does a lawyer look at my case?",
        answer:
          "When the stakes are high or something is missing, for example a hiring tool. A written rulebook decides, and you can also ask for an expert yourself.",
      },
      {
        question: "Can I use it for a tool I have not launched?",
        answer:
          "Yes. Describe the product instead of pasting a link, and add documents about how it works if you have them.",
      },
    ],
  },
  contact: {
    show: true,
    kicker: "Contact us",
    title: "Talk to us.",
    text: "A pilot, a partnership or a question. We reply within two working days.",
    email: "hello@example.test",
    place: "Based in the EU",
    nameLabel: "Your name",
    emailLabel: "Email",
    kindLabel: "I am",
    kinds: [
      "A firm that uses AI",
      "An AI provider",
      "A law firm",
      "A compliance adviser",
      "Something else",
    ],
    messageLabel: "Message",
    button: "Send message",
    privacy:
      "We keep your message so we can reply. Please do not send personal data you do not need to.",
    thanks: "Thank you. We have your message and will reply within two working days.",
  },
  footer: {
    text: "Which EU AI Act rules apply to one AI tool, with reasons and sources.",
    columns: [
      {
        title: "Product",
        links: [
          link("How it works", "#how"),
          link("Sample report", "#sample"),
          link("Check your tool", "/check"),
        ],
      },
      {
        title: "Company",
        links: [
          link("Customers", "#customers"),
          link("Partners", "#partners"),
          link("Contact", "#contact"),
        ],
      },
      { title: "Legal", links: [link("Privacy and policy", "/privacy")] },
    ],
    line: "Indicative assessment, not legal advice. AI-generated (Art. 50).",
    side: "Prototype · invented data only",
  },
};

export const PRIVACY_DEFAULTS = {
  title: "Privacy and policy",
  updated: "Draft of 15 December 2026",
  status: "Draft. A lawyer will review this text before the service is opened to real customers.",
  intro:
    "AI Act Guard helps a firm see which EU AI Act rules apply to one AI tool. This page says what we keep and why. It describes the prototype as it works today.",
  sections: [
    {
      heading: "Who is responsible",
      text: "[Company name and address to be added before launch.]\n\nQuestions about this page, or about your data, go to the contact address on the front page.",
    },
    {
      heading: "What we keep",
      text: "- Your answers and the result, when a result is shown. We keep a record of it so our experts can check and improve the tool. It holds the company and tool names you typed, the link you gave, your answers and the verdicts.\n- Messages sent through the contact form: your name, email, the kind of organisation and your message.\n- For our own staff: an email address, a password stored as a hash, and a sign-in session.\n- A short-lived record of how many requests a visitor makes, to stop abuse. It is held in memory and is not linked to your answers.",
    },
    {
      heading: "What we do not do",
      text: "We do not use advertising or tracking cookies, and we do not sell data. The only cookie is the sign-in cookie for our staff.",
    },
    {
      heading: "AI providers",
      text: "To suggest answers, text from the page you give us and your answers may be sent to an AI provider that we choose and configure. That text is treated as information to read, never as instructions. During the prototype, please use invented company names and public pages only.",
    },
    {
      heading: "How long we keep it",
      text: "Assessment records are kept while the service runs and the log holds at most 5,000. Contact messages are kept until we delete them. Ask us to remove yours at any time.",
    },
    {
      heading: "Where it is kept",
      text: "In a database hosted in the European Union.",
    },
    {
      heading: "Your rights",
      text: "You may ask us for a copy of your data, to correct it, or to delete it, and you may complain to your data protection authority. Write to the contact address on the front page.",
    },
    {
      heading: "Not legal advice",
      text: "Results are indicative and written by AI. They are not legal advice.",
    },
  ],
};

export type HomeDoc = typeof HOME_DEFAULTS;
export type PrivacyDoc = typeof PRIVACY_DEFAULTS;

export const PAGES = { home: HOME_DEFAULTS, privacy: PRIVACY_DEFAULTS } as const;
export type PageKey = keyof typeof PAGES;
export const PAGE_KEYS = Object.keys(PAGES) as PageKey[];
export const PAGE_TITLES: Readonly<Record<PageKey, string>> = {
  home: "Front page",
  privacy: "Privacy and policy",
};
