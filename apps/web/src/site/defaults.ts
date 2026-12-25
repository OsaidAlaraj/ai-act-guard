// The words and pictures of the public pages, as shipped. The admin can change every one of them
// (apps/web/src/app/expert/(console)/website); what they save is laid over these, so a field added
// here later still shows up. Keys that end in "image" or "logo" hold a picture ("" for none).

import { LINK_MINUTES, SESSION_DAYS } from "../lib/account-constants";
import { HELP_FILE_DAYS, HELP_PRIVACY } from "../lib/help";

const link = (label: string, href: string) => ({ label, href });

export const HOME_DEFAULTS = {
  brand: { name: "Keel", logo: "" },
  nav: {
    links: [
      link("How it works", "#how"),
      link("Customers", "#customers"),
      link("Sample report", "#sample"),
      link("Partners", "#partners"),
      link("FAQ", "#faq"),
      link("Contact", "#contact"),
    ],
    signIn: link("Expert sign in", "/expert/sign-in"),
    cta: link("Check your tool", "/check"),
  },
  hero: {
    show: true,
    title: "Which EU AI Act rules apply to the AI tool you use?",
    text: "Paste a link to the tool. Answer a few plain questions. Get the rules that apply, the page text that shows why, and a to-do list for your team.",
    primary: link("Check this tool", "/check"),
    secondary: link("See a sample report", "#sample"),
    describeLead: "No tool link?",
    describe: link("Describe it in a few words", "/check"),
    note: "No account needed. Indicative assessment, not legal advice.",
    image: "",
    sampleLabel: "Sample result · invented company",
    sampleTitle: "Orchard Reply (sample)",
    sampleRows: [
      {
        label: "Telling people they talk to AI",
        why: "Art. 50: tell users at the start of the chat.",
        verdict: "Applies",
      },
      {
        label: "AI literacy for your staff",
        why: "Art. 4: train the people who use the tool.",
        verdict: "Applies",
      },
      {
        label: "Telling people if it reads emotions",
        why: "Art. 50: we need to know if it does.",
        verdict: "Can’t tell yet",
      },
      { label: "Banned practices", why: "None of the listed uses fits.", verdict: "Doesn’t apply" },
    ],
  },
  facts: {
    show: true,
    items: [
      {
        title: "6 legal checks",
        text: "Banned uses, your role, high-risk, exemptions, transparency, AI literacy. Fixed steps decide, not a model’s opinion.",
      },
      {
        title: "3 readings, cross-checked",
        text: "AI reads your page three times. Where the readings disagree, we suggest nothing.",
      },
      {
        title: "12 rules for when a person should check",
        text: "A written rulebook decides when a case needs an expert. You can ask for one any time.",
      },
      {
        title: "A verdict and a source per rule",
        text: "Applies, Doesn’t apply or Can’t tell yet, with the reason and the provision behind it. No score.",
      },
    ],
  },
  how: {
    show: true,
    title: "From a link to a report you can forward.",
    text: "One question at a time, never a chat. We only ask what can change a verdict.",
    steps: [
      {
        title: "Paste a link",
        text: "Or describe a product that has not launched yet. Pages in any language are read.",
      },
      {
        title: "Confirm short answers",
        text: "We suggest answers from the page, with the quote behind each. You confirm every one.",
      },
      {
        title: "Get your report",
        text: "A verdict per rule with its source, your deadlines, a to-do list and questions for your vendor. One PDF to forward.",
      },
    ],
  },
  customers: {
    show: true,
    title: "Built for the firms the Act reaches.",
    text: "Your role decides which rules apply to you, so the first check settles it.",
    groups: [
      {
        label: "Deployers",
        title: "You use an AI tool someone else built",
        text: "Small and mid-sized EU firms. No compliance team needed.",
        image: "",
        tags: ["Support chatbot", "CV screening", "AI writing tool", "Meeting notes"],
      },
      {
        label: "Providers",
        title: "You build an AI product for the EU",
        text: "Launched or not. Add documents on how it works and who buys it.",
        image: "",
        tags: ["AI start-ups", "Product teams", "Pre-launch"],
      },
    ],
    note: "",
    noteLink: link("Not sure which one you are? Ask us", "#contact"),
  },
  sample: {
    show: true,
    title: "See a finished report.",
    text: "Every rule with its verdict, reason, source and task, the deadlines that apply, and what would change the answer.",
    button: link("Download the sample PDF", "/sample-report.pdf"),
    image: "",
  },
  partners: {
    show: true,
    title: "From report to lawyer.",
    text: "Twelve written rules flag the cases that need an expert. A partner gets the whole file with its sources, and our experts write the answers we test against.",
    cards: [
      {
        title: "Law firms",
        text: "Review escalated cases. Give clients a clear starting point.",
        image: "",
      },
      {
        title: "Compliance advisers",
        text: "Open an engagement with a report that has its sources attached.",
        image: "",
      },
      {
        title: "Associations",
        text: "Give members a plain first check for their AI tools.",
        image: "",
      },
    ],
    button: link("Become a partner", "#contact"),
    talk: link("Partner with us", "#contact"),
    expert: {
      title: "Are you one of our experts?",
      text: "Sign in to the case queue, reference answers and test cases.",
      button: link("Expert sign in", "/expert/sign-in"),
    },
  },
  faq: {
    show: true,
    title: "Quick answers.",
    items: [
      {
        question: "Does it replace a lawyer?",
        answer:
          "No. It is an indicative first answer, not legal advice. Twelve written rules decide when an expert or a lawyer should check, and you can ask for an expert any time.",
      },
      {
        question: "What happens to my answers?",
        answer:
          "Your browser holds them while you answer. When a result is shown, we keep a copy that our experts can read.",
      },
      {
        question: "How do you decide which rules apply?",
        answer:
          "Six fixed legal checks decide, in order. AI only suggests answers, reading your page three times, and you confirm each one.",
      },
      {
        question: "Which AI Act dates do you use?",
        answer: "The post-Omnibus timeline: Article 50 from 2 Aug 2026, Annex III from 2 Dec 2027.",
      },
      {
        question: "When does a lawyer look at my case?",
        answer: "When the stakes are high or facts are missing, or when you ask.",
      },
      {
        question: "Can I check a tool before launch?",
        answer: "Yes. Describe the product and add documents if you have them.",
      },
    ],
  },
  contact: {
    show: true,
    title: "Talk to us.",
    text: "Ask about a pilot, a partnership or anything else. We reply within two working days.",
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
    text: "Keel shows which EU AI Act rules apply to one AI tool, with reasons and sources.",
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
    line: "Indicative assessment, not legal advice.",
    side: "Prototype · invented data only",
  },
};

export const PRIVACY_DEFAULTS = {
  title: "Privacy and policy",
  updated: "Draft of 25 December 2026",
  status: "Draft. A lawyer will review this text before the service is opened to real customers.",
  intro:
    "Keel helps a firm see which EU AI Act rules apply to one AI tool. This page says what we keep and why. It describes the prototype as it works today.",
  sections: [
    {
      heading: "Who is responsible",
      text: "[Company name and address to be added before launch.]\n\nQuestions about this page, or about your data, go to the contact address on the front page.",
    },
    {
      heading: "What we keep",
      text: "- Your answers and the result, when a result is shown. We keep a record of it so our experts can check and improve the tool. It holds the company and tool names you typed, the link you gave, your answers and the verdicts.\n- Messages sent through the contact form: your name, email, the kind of organisation and your message.\n- If you ask for an expert from your result: your email address, kept with your case.\n- If you save a report: your email address and the reports you save, so you can open them again from your account. Nothing is shown until you open the sign-in link we send to that address.\n- If you ask for help on a to-do: your request, a copy of the report as it was, your messages and files, and our experts' replies and files (see “Help requests” below).\n- For our own staff: an email address, a password stored as a hash, and a sign-in session.\n- A short-lived record of how many requests a visitor makes, to stop abuse. It is held in memory and is not linked to your answers.",
    },
    {
      heading: "What we do not do",
      text: "We do not use advertising or tracking cookies, and we do not sell data. The only cookies are sign-in cookies: one for our staff, and one for you if you open your saved reports.",
    },
    {
      heading: "AI providers",
      text: "To suggest answers, text from the page, file or description you give us, and your answers, may be sent to Google (Gemini). That text is treated as information to read, never as instructions. During the prototype, please use invented company names and public pages only.",
    },
    {
      heading: "Emails we send",
      text: "We send the sign-in link, and a notice when an expert replies to a help request, through Brevo, an email service based in the European Union. It gets your email address and the link, not your answers and not the reply. You can delete your account, every saved report and every help request from the saved-reports page.",
    },
    {
      heading: "How long we keep it",
      text: `Assessment records are kept while the service runs and the log holds at most 5,000. Saved reports and your email stay until you delete them or your account; a sign-in link works once for ${LINK_MINUTES} minutes and a sign-in lasts ${SESSION_DAYS} days. Help requests: messages stay until you withdraw the request or delete your account, and files can no longer be opened ${HELP_FILE_DAYS} days after a request is delivered. Contact messages are kept until we delete them. Ask us to remove yours at any time.`,
    },
    {
      heading: "Help requests",
      text: HELP_PRIVACY,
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
      text: "Results are indicative and AI-generated: AI suggests answers, fixed rules decide. They are not legal advice.",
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
