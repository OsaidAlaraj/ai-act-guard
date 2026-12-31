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
  brand: {
    name: `${PRODUCT_NAME}`,
    logo: "",
    tagline: "EU AI Act clarity for the AI you use and build.",
    positioning:
      "Brightline turns the complexity of the EU AI Act into clear, tool-specific assessments, helping businesses understand their obligations and take the right next steps.",
    description:
      "Understand which EU AI Act rules apply to your AI tools, why they matter and what your organisation needs to do next.",
    /** The bar above the header: a short tag and one sentence, linking to the changelog. */
    announcementTag: "New",
    announcement: "Expert reviews are initiated only when you choose.",
  },
  nav: {
    links: [
      link("How it works", "#how"),
      link("Customers", "#customers"),
      link("Sample report", "#sample"),
      link("Partners", "#partners"),
      link("FAQ", "#faq"),
      link("Contact", "#contact"),
    ],
    news: link("What\u2019s new", "/changelog"),
    signIn: link("Sign in", "/account"),
    cta: link("Check your tool", "/check"),
  },
  /** How large each sizable text is shown: small, normal or large (see text-size.ts). */
  sizes: NORMAL_SIZES,
  hero: {
    show: true,
    title: "Know exactly which EU AI Act rules apply to your AI tools.",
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
        title: "6 Focused legal checks",
        text: "From prohibited AI practices and your role to high-risk classification, exemptions, transparency and AI literacy. A structured legal framework determines the assessment, not an AI model\u2019s opinion.",
      },
      {
        title: "3 Independent readings, cross-checked",
        text: "AI reads your product information three times. If the readings disagree, Brightline withholds a suggestion rather than presenting uncertainty as a conclusion.",
      },
      {
        title: `${ESCALATION_RULES.length} Expert escalation rules`,
        text: "A defined rulebook identifies situations that may require human expertise. You decide whether to take the next step. Expert consultations are paid.",
      },
    ],
  },
  how: {
    show: true,
    title: "Your AI tool in. A clear regulatory picture out.",
    text: "Understanding your responsibilities shouldn\u2019t require hours of legal research. Brightline takes you through a focused assessment, asking only the questions that can change the outcome.",
    steps: [
      {
        title: "Start with your AI tool",
        text: "Enter its website or describe a product you\u2019re preparing to launch. Brightline reviews the available product information, regardless of the page\u2019s language.",
      },
      {
        title: "Verify the information",
        text: "Get suggested answers based on the product information, with the supporting quotations right in front of you. Review and confirm every answer before it enters your assessment.",
      },
      {
        title: "Get your report",
        text: "See which rules apply, why they apply and what comes next. Your report brings together legal references, relevant deadlines, practical actions and questions to ask your vendor.",
      },
    ],
    button: link("Check your tool", "/check"),
  },
  customers: {
    show: true,
    title: "Whether you use AI or build it, know where you stand.",
    text: "The EU AI Act creates different responsibilities depending on your role. Brightline helps you understand the rules relevant to your organisation, starting with the distinction that matters most.",
    groups: [
      {
        label: "Deployers",
        title: "You use AI. Make sure you understand your responsibilities.",
        text: "Using AI developed by someone else doesn\u2019t mean you can overlook your obligations. Brightline helps small and mid-sized businesses assess the AI tools they rely on, understand their responsibilities and identify what requires attention, without needing an in-house legal team to get started.",
        image: "",
        tags: ["Support chatbot", "CV screening", "AI writing tool", "Meeting notes"],
      },
      {
        label: "Providers",
        title: "You build AI. Understand your regulatory responsibilities.",
        text: "Developing an AI product for the EU market comes with responsibilities that need to be understood from the beginning. Assess your product before or after launch. Provide information about its intended purpose, how it works and who will use it to build a clearer picture of the applicable requirements.",
        image: "",
        tags: ["AI start-ups", "Product teams", "Pre-launch"],
      },
    ],
    compare: {
      title: "One AI system. Two roles. Two different sets of responsibilities.",
      text: "The organisation that develops an AI system and the organisation that uses it don\u2019t necessarily face the same obligations. See how the distinction changes the assessment.",
    },
    note: "",
    noteLink: link("Not sure which role applies to you? Talk to us.", "#contact"),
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
    title: "Everything you need to understand your position and move forward.",
    text: "An assessment should give you more than a conclusion. It should show you the reasoning, the obligations and the actions that follow.",
    cards: [
      {
        title: "A verdict for every rule",
        text: "Know whether each provision applies, doesn\u2019t apply or needs further information. Every finding comes with its reasoning and legal source, so you can understand how the assessment was reached.",
      },
      {
        title: "Your relevant deadlines",
        text: "Know which dates matter for your AI tool. Understand when relevant obligations apply and what deserves your attention.",
      },
      {
        title: "Questions for your vendor",
        text: "Know what to ask before relying on an AI tool. Get focused questions that help you obtain the information and documentation your organisation needs.",
      },
    ],
    more: [
      {
        title: "A practical action list",
        text: "Turn regulatory findings into clear next steps. Understand what you should address, what information is missing and where further review may be needed.",
      },
      {
        title: "One report. Everything in context.",
        text: "Your findings, sources, deadlines and next steps, organised into a single PDF you can keep, share and use as a starting point for further discussions.",
      },
    ],
  },
  stories: {
    show: true,
    eyebrow: "The people behind Brightline.",
    title: "Technology builds the tools. Legal expertise makes sense of the rules.",
    text: "Brightline brings software engineering and legal expertise together around one challenge: making the EU AI Act understandable and actionable for the organisations it affects.",
    people: [
      {
        name: "Osaid Alaraj",
        role: "Software engineer",
        quote:
          "Builds Brightline from the first assessment question to the final report. A software engineer with experience in Java, Spring Boot and Python, including partner APIs and data pipelines. Focused on turning complex technical systems into products that are reliable, practical and easy to understand.",
        figure: "Behind the engineering.",
        figureText: "MSc",
        image: "",
      },
      {
        name: "Mike Nimród",
        role: "Lead IT & data protection lawyer",
        quote:
          "Leads the legal side of Brightline. An IT and data protection lawyer working across the EU AI Act, GDPR and Data Act. Through legal practice, teaching and research, he focuses on making complex regulatory requirements understandable and applicable.",
        figure: "Behind the legal framework.",
        figureText: "PhD",
        image: "",
      },
    ],
  },
  sample: {
    show: true,
    eyebrow: "Transparency you can see.",
    title: "See the reasoning behind every finding.",
    text: "A regulatory assessment is only as useful as the reasoning behind it. Explore how Brightline connects individual findings to legal sources, explains its conclusions and turns them into practical next steps.",
    button: link("Download the sample PDF", "/sample-report.pdf"),
    image: "",
  },
  partners: {
    show: true,
    eyebrow: "Professional expertise. A stronger starting point.",
    title: "Bring clarity to more businesses navigating the EU AI Act.",
    text: "Brightline connects structured AI Act assessments with professional expertise. We work with legal professionals, specialist advisers and industry organisations to help businesses move from uncertainty towards informed decisions.",
    cards: [
      {
        label: "Law firms",
        title: "Give clients a better starting point for legal review.",
        text: "Receive structured assessments with relevant findings and supporting legal sources already organised. Spend less time establishing the initial context and more time addressing the legal questions that matter.",
        button: link("Become a partner", "#contact"),
        image: "",
      },
      {
        label: "AI Act advisers",
        title: "Turn initial assessments into meaningful engagements.",
        text: "Start with a clearer picture of the client\u2019s AI tool, relevant findings and outstanding questions. Give your expertise a structured foundation and your clients a more informed starting point.",
        button: link("Become a partner", "#contact"),
        image: "",
      },
      {
        label: "Associations",
        title: "Help your members understand their AI responsibilities.",
        text: "Give your network access to a practical starting point for assessing the AI tools they use or develop. Make regulatory awareness more accessible to the businesses you represent.",
        button: link("Explore a partnership", "#contact"),
        image: "",
      },
    ],
    button: link("Become a partner", "#contact"),
    talk: link("Partner with us", "#contact"),
    expert: {
      title: "Part of the Brightline expert network?",
      text: "Access the case queue, reference answers and test scenarios through your expert account.",
      button: link("Expert sign in", "/expert/sign-in"),
    },
  },
  pricing: {
    show: true,
    eyebrow: "Clear pricing. No unexpected commitments.",
    title: "Start with understanding. Bring in expertise when it matters.",
    text: "Get your initial assessment without paying for a consultation. When a situation requires professional attention, you decide whether to proceed, with the price agreed upfront.",
    plans: [
      {
        name: "The check",
        price: "Free",
        text: "A structured assessment to help you understand which EU AI Act rules may apply to one AI tool and what your organisation should consider next.",
        features: [
          "Your role and assessment",
          "A verdict for every rule",
          "Supporting legal sources and reasoning",
          "Relevant deadlines",
          "A practical to-do list",
          "Downloadable PDF report",
        ],
        note: "",
        button: link("Check your tool", "/check"),
      },
      {
        name: "Expert or legal consultation",
        price: "Paid",
        text: "Some questions deserve an expert answer. Get a professional review of your case and guidance on the issues that require closer attention.",
        features: [
          "An expert or lawyer reviews your case",
          "Guidance on your outstanding actions",
          "Help addressing questions from your assessment",
          "Expert identity and price communicated in advance",
        ],
        note: "No surprises. Nothing starts until you agree.",
        button: link("Ask for a consultation", "#contact"),
      },
      {
        name: "Enterprise",
        price: "Ask for a quote",
        text: "For organisations managing multiple AI tools that need a broader and more coordinated assessment process.",
        features: [
          "All your AI tools in one place",
          "Onboarding for your team",
          "An approach tailored to your organisation",
        ],
        note: "",
        button: link("Request a quote", "#contact"),
      },
    ],
  },
  faq: {
    show: true,
    title: "Everything you need to know before getting started.",
    text: "Straight answers about the assessment, the methodology and what happens after you receive your report.",
    items: [
      {
        question: "Does Brightline replace a lawyer?",
        answer:
          "No. Brightline provides an indicative assessment to help you understand which EU AI Act provisions may apply to an AI tool and why. It is not legal advice and does not replace professional legal judgement. When your case requires closer examination, you can request a separate paid consultation with an expert or lawyer.",
      },
      {
        question: "What happens to my answers?",
        answer:
          "Your answers are used to prepare your assessment and report. For details about how information is processed, stored and retained, please consult our Privacy Policy.",
      },
      {
        question: "How do you decide which rules apply?",
        answer:
          "Brightline combines information from your AI tool\u2019s product page with your confirmed answers. AI reads the available information three times, while structured legal decision rules determine the assessment. You can review the supporting quotations behind suggested answers and confirm each one. Where readings disagree, Brightline does not provide a suggestion.",
      },
      {
        question: "Which EU AI Act dates do you use?",
        answer:
          "Different provisions of the EU AI Act have different application dates. Brightline considers the relevant timetable when preparing your assessment and identifies the deadlines associated with your findings.",
      },
      {
        question: "When does an expert look at my case?",
        answer: `Brightline uses ${ESCALATION_RULES.length} written escalation rules to identify situations that may require human review. Your case is not referred automatically. You choose whether to request an expert consultation, and the price is communicated before anything begins.`,
      },
      {
        question: "Can I check an AI tool before it launches?",
        answer:
          "Yes. You can describe a product that hasn\u2019t launched yet and provide additional documents explaining its intended purpose, functionality and expected users. You don\u2019t need to wait until launch to start understanding its potential regulatory responsibilities.",
      },
    ],
  },
  contact: {
    show: true,
    eyebrow: "Let\u2019s start a conversation.",
    title: "Have a question? Let\u2019s get to the point.",
    text: "Whether you\u2019re considering a pilot, exploring a partnership, interested in expert collaboration or simply want to understand how Brightline works, we\u2019d like to hear from you.",
    statement:
      "Tell us what you\u2019re looking for. Our team aims to respond within two working days.",
    email: "hello@example.test",
    place: "Based in the EU",
    nameLabel: "Your name",
    namePlaceholder: "Enter your name",
    emailLabel: "Email",
    emailPlaceholder: "Your work email address",
    kindLabel: "I am",
    kinds: [
      "A firm that uses AI",
      "An organisation developing AI",
      "A firm asking for a paid consultation",
      "A large company asking for a quote",
      "A law firm or legal adviser",
      "An AI Act adviser",
      "An association",
      "Other",
    ],
    messageLabel: "Message",
    messagePlaceholder: "Tell us what you\u2019d like to discuss.",
    websiteLabel: "Website",
    websitePlaceholder: "https://yourwebsite.com",
    button: "Send message",
    privacy:
      "We\u2019ll use your message to respond to your enquiry. Please don\u2019t include personal or sensitive information that isn\u2019t necessary.",
    thanks: "Message received. Thank you for getting in touch. We\u2019ll be in contact soon.",
    error: "We couldn\u2019t send your message. Please try again.",
    validation: "Please complete all required fields.",
  },
  footer: {
    text: "Understand your AI Act responsibilities. Know why the rules apply. Take the next step with confidence.",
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
          link("What\u2019s new", "/changelog"),
        ],
      },
      {
        title: "Legal",
        links: [
          link("Privacy and policy", "/privacy"),
          link("Terms of use", "/terms"),
          link("Legal disclaimer", "/terms"),
        ],
      },
    ],
    line: "Indicative assessment, not legal advice.",
    side: "Prototype \u00b7 Invented data only",
    closing: `${PRODUCT_NAME} \u2014 Clarity for every AI tool.`,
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
