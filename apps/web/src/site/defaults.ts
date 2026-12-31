// The words and pictures of the public pages, as shipped. The admin can change every one of them
// (apps/web/src/app/expert/(console)/website); what they save is laid over these, so a field added
// here later still shows up. Keys that end in "image" or "logo" hold a picture ("" for none).

import { PRODUCT_NAME } from "../lib/brand";
import { NORMAL_SIZES } from "./text-size";
import { ESCALATION_RULES } from "@aag/engine";
import { LINK_MINUTES, SESSION_DAYS } from "../lib/account-constants";
import { HELP_FILE_DAYS, HELP_PRIVACY } from "../lib/help";

const link = (label: string, href: string) => ({ label, href });

export const HOME_DEFAULTS = {
  brand: { name: `${PRODUCT_NAME}`, logo: "" },
  nav: {
    links: [
      link("How it works", "#how"),
      link("Customers", "#customers"),
      link("Sample report", "#sample"),
      link("Partners", "#partners"),
      link("FAQ", "#faq"),
      link("Contact", "#contact"),
    ],
    signIn: link("Sign in", "/account"),
    cta: link("Check your tool", "/check"),
  },
  /** How large each sizable text is shown: small, normal or large (see text-size.ts). */
  sizes: NORMAL_SIZES,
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
        label: "Labelling text published for the public",
        why: "Art. 50: we need to know if you publish it.",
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
        title: `${ESCALATION_RULES.length} rules for when a person should check`,
        text: "A written rulebook decides when a case needs an expert. Talking to one is paid.",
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
        text: "Small and mid-sized EU firms. No legal team needed.",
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
    /** Examples of tools people can check, drifting past on the front page. Examples, not customers. */
    strip: [
      "ChatGPT",
      "Intercom",
      "HubSpot",
      "Zendesk",
      "Notion AI",
      "Copilot",
      "Gemini",
      "Grammarly",
    ],
  },
  gets: {
    show: true,
    title: "What you get.",
    text: "A verdict and a source for every rule, and what to do next.",
    cards: [
      { title: "A verdict per rule", text: "Applies, Doesn’t apply or Can’t tell yet. No score." },
      { title: "Your deadlines", text: "The dates that matter for this tool." },
      { title: "Questions for your vendor", text: "What to ask before you rely on the tool." },
    ],
  },
  stories: {
    show: true,
    title: "The people behind it.",
    people: [
      {
        name: "Osaid Alaraj",
        role: "Software engineer",
        quote:
          "Builds the product, from the first question to the final report. A backend engineer who works in Java, Spring Boot and Python, has built partner APIs and data pipelines, and likes explaining the technical side in plain words.",
        figure: "Behind the code",
        figureText: "MSc",
        image: "",
      },
      {
        name: "Mike Nimród",
        role: "Lead IT & data protection lawyer",
        quote:
          "Leads the legal side. An IT and data protection lawyer who works across the AI Act, GDPR and Data Act, lectures and researches on AI regulation, and turns dense law into clear decisions.",
        figure: "Behind the law",
        figureText: "PhD",
        image: "",
      },
    ],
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
    text: `${ESCALATION_RULES.length} written rules flag the cases that need an expert. A partner gets the whole file with its sources, and our experts write the answers we test against.`,
    cards: [
      {
        title: "Law firms",
        text: "Review escalated cases. Give clients a clear starting point.",
        image: "",
      },
      {
        title: "AI Act advisers",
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
  pricing: {
    show: true,
    title: "What it costs.",
    text: "The check is free. Any contact with an expert or a lawyer is paid.",
    plans: [
      {
        name: "The check",
        price: "Free",
        text: "Your role, a verdict per rule with its source, a to-do list and the PDF report.",
        features: ["Your role", "A verdict and source per rule", "To-do list", "PDF report"],
        button: link("Check your tool", "/check"),
      },
      {
        name: "Talking to an expert or a lawyer",
        price: "Paid",
        text: "An expert or a lawyer looks at your case with you. Write to us first: we tell you the price and who it is, and nothing starts until you agree.",
        features: ["A person reads your case", "Help on any to-do", "Price agreed before we start"],
        button: link("Ask for a consultation", "#contact"),
      },
      {
        name: "Enterprise",
        price: "Ask for a quote",
        text: "For larger firms with many AI tools. Tell us what you need and we send a quote.",
        features: ["All your tools in one place", "Onboarding for your team"],
        button: link("Ask for a quote", "#contact"),
      },
    ],
  },
  faq: {
    show: true,
    title: "Quick answers.",
    items: [
      {
        question: "Does it replace a lawyer?",
        answer: `No. It is an indicative first answer, not legal advice. ${ESCALATION_RULES.length} written rules decide when an expert or a lawyer should check, and you can ask for an expert any time, as a paid service.`,
      },
      {
        question: "What happens to my answers?",
        answer:
          "Your browser holds them while you answer. When a result is shown, we keep a copy that our experts can read, unless you untick that on the page before.",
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
        question: "When does an expert look at my case?",
        answer:
          "When the stakes are high or facts are missing, we recommend an expert check. Your case goes to our experts\u2019 queue only if you send it. Talking to an expert or a lawyer is paid.",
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
      "A firm asking for a paid consultation",
      "A large company asking for a quote",
      "A law firm",
      "An AI Act adviser",
      "Something else",
    ],
    messageLabel: "Message",
    button: "Send message",
    privacy:
      "We keep your message so we can reply. Please do not send personal data you do not need to.",
    thanks: "Thank you. We have your message and will reply within two working days.",
  },
  footer: {
    text: `${PRODUCT_NAME} shows which EU AI Act rules apply to one AI tool, with reasons and sources.`,
    columns: [
      {
        title: "Product",
        links: [
          link("How it works", "#how"),
          link("Sample report", "#sample"),
          link("Pricing", "#pricing"),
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
      {
        title: "Legal",
        links: [link("Privacy and policy", "/privacy"), link("Terms of use", "/terms")],
      },
    ],
    line: "Indicative assessment, not legal advice.",
    side: "Prototype · invented data only",
  },
};

export const PRIVACY_DEFAULTS = {
  title: "Privacy and policy",
  updated: "Last updated 29 December 2026",
  status: "",
  intro: `${PRODUCT_NAME} helps a firm see which EU AI Act rules apply to one AI tool. This page says what we keep and why. It describes the prototype as it works today.`,
  // Filled by the owner in the website editor; shown on the privacy and terms pages once named.
  company: { name: "", address: "", contact: "" },
  sections: [
    {
      heading: "Who is responsible",
      text: `The company that runs ${PRODUCT_NAME} decides how your data is used.`,
    },
    {
      heading: "What we keep",
      text: "- When a result is shown, unless you untick the box before it: the company and tool names you typed, the link, your answers, the verdicts, why a review was suggested, and short sentences quoted from the page, file or description you gave. Our experts can read them. We also keep the date and how often the result was shown.\n- If you send a result to an expert, it goes into their queue, and later changes to your answers follow it. If you ask for an expert, we keep your email address with that case, with the experts\u2019 notes and any AI-written summary.\n- Messages sent through the contact form: your name, email, what you say you are and your message.\n- If you ask for help on a to-do: your request, a copy of the report as it was, your messages and files, and our experts\u2019 replies and files (see \u201cHelp requests\u201d below).\n- If you save a report: your email address and the reports you save, so you can open them again from your account. Nothing is shown until you open the sign-in link we send to that address.\n- For our own staff: name, email, a password stored as a hash, sign-in sessions with IP address and browser type, and a record of who changed a public page or added a picture, and when.\n- To stop abuse we count requests by IP address in the server\u2019s memory.",
    },
    {
      heading: "In your browser",
      text: "Your answers are held in this browser tab\u2019s storage while you work. We set no advertising or tracking cookies. The only cookies are sign-in cookies: one for our staff, and one for you if you open your saved reports.",
    },
    {
      heading: "AI providers",
      text: "To suggest answers, the tool name, your description, text from your file and text from web pages are sent to an outside AI provider (currently Google Gemini). That text is treated as information to read, never as instructions. If an expert asks for an AI summary of a case, your answers and the quoted sentences are sent too. An expert may also have AI tidy a note they wrote about a case. During the prototype, please use invented company names and public pages only.",
    },
    {
      heading: "Automated processing",
      text: "AI suggests answers and you confirm them. Fixed rules then produce the result. It is indicative, not legal advice.",
    },
    {
      heading: "Why we use it",
      text: "To run the check, to keep records that improve the tool and stop abuse, and to answer messages.",
    },
    {
      heading: "Who receives it and where",
      text: "Our hosting, database and AI providers work for us. We send sign-in links through Brevo, an email service based in the European Union: it gets your email address and the link, not your answers. We also send a notice when an expert replies to a help request; it does not contain the reply. If you turn on change notices, we send those through it too. When a contact form message arrives, we may send ourselves a notice through it; the notice does not contain your message, name or address. The database is intended to be hosted in the European Union. Some providers, including our AI provider, may handle data outside the European Union.",
    },
    {
      heading: "Email notices about changes",
      text: "If you save reports, you can ask us to email you when a change in our legal content touches one of them. The box is not ticked unless you tick it, and our legal basis is your consent. We use your email address for these notices and keep the date you agreed, which wording you agreed to, and a record of which changes we have told you about or had already shown you. A notice says how many saved reports are touched; it does not contain your answers or the report. You can turn notices off on your account page or with the link in any notice, and we then stop sending them and delete the date and the wording version. The code in your turn-off link and the record of changes stay until you delete your account.",
    },
    {
      heading: "How long we keep it",
      text: `Assessment records (at most 5,000), expert cases (at most 500) and contact messages (at most 2,000) have no automatic deletion today. The record of who changed a public page has no automatic deletion either. Saved reports and your email stay until you delete them or your account; a sign-in link works once for ${LINK_MINUTES} minutes and a sign-in lasts ${SESSION_DAYS} days. Help requests: messages stay until you withdraw the request or delete your account, and files can no longer be opened ${HELP_FILE_DAYS} days after a request is delivered. Ask us to remove yours.`,
    },
    {
      heading: "Help requests",
      text: HELP_PRIVACY,
    },
    {
      heading: "Your rights",
      text: "You may ask to see, correct, delete or restrict your data, object to our use of it, or get a copy to take elsewhere. Write to us through the contact form. You may complain to the data protection authority where you live or work.",
    },
    {
      heading: "Do you have to give it?",
      text: "No. Without an email address we cannot reply to you or contact you about a case.",
    },
    {
      heading: "Not legal advice",
      text: "Results are indicative and AI-generated: AI suggests answers, fixed rules decide. They are not legal advice.",
    },
  ],
};

export const TERMS_DEFAULTS = {
  title: "Terms of use",
  updated: "Last updated 25 December 2026",
  status: "",
  intro: `These terms cover the prototype of ${PRODUCT_NAME} as it works today.`,
  sections: [
    {
      heading: "What the service does",
      text: "It asks questions about one AI tool and gives an indicative view of which EU AI Act rules may apply, with reasons, sources and a to-do list. Each result is Applies, Doesn\u2019t apply or Can\u2019t tell yet. There is no score.",
    },
    {
      heading: "Not legal advice",
      text: "Results are indicative and AI-generated: AI suggests answers, fixed rules decide. They are not legal advice. Ask a lawyer before you rely on a result.",
    },
    {
      heading: "What you give us",
      text: "During the prototype, use invented company names and public pages only. Do not enter personal data or anything confidential, and do not add a file you have no right to share.",
    },
    {
      heading: "Copies for our experts",
      text: "When a result is shown, we keep a copy that our experts can read, unless you untick that on the page before. It goes into their queue only if you send it.",
    },
    {
      heading: "Availability",
      text: "This is a prototype. It may change, be unavailable or stop, and saved records may be removed.",
    },
    {
      heading: "Your data",
      text: "The privacy page says what we keep and why.",
    },
    {
      heading: "Contact",
      text: "Questions about these terms go through the contact form on the front page.",
    },
  ],
};

export type HomeDoc = typeof HOME_DEFAULTS;
export type PrivacyDoc = typeof PRIVACY_DEFAULTS;

export const PAGES = {
  home: HOME_DEFAULTS,
  privacy: PRIVACY_DEFAULTS,
  terms: TERMS_DEFAULTS,
} as const;
export type PageKey = keyof typeof PAGES;
export const PAGE_KEYS = Object.keys(PAGES) as PageKey[];
export const PAGE_TITLES: Readonly<Record<PageKey, string>> = {
  home: "Front page",
  privacy: "Privacy and policy",
  terms: "Terms of use",
};
