// Templates (T-053): a copyable, fillable text for a to-do where one helps. Fixed wording, written
// from the knowledge base and filled only with the company and tool names; no model writes or
// rewords any of it. Each says what to fill in. They restate what a provision asks for; they do
// not claim that using them satisfies it, and a lawyer has not reviewed them.
import type { FullRuleId } from "./full/rules";
import type { Role } from "./legal-test";

export type TemplateId =
  | "ai-notice"
  | "emotion-notice"
  | "content-label"
  | "literacy-plan"
  | "oversight-procedure"
  | "log-policy"
  | "incident-log"
  | "workers-notice"
  | "explanation-reply"
  | "risk-file"
  | "data-record"
  | "tech-doc-outline"
  | "instructions-for-use"
  | "qms-outline"
  | "rights-assessment"
  | "vendor-request"
  | "monitoring-plan"
  | "representative-mandate";

export interface Template {
  readonly id: TemplateId;
  readonly title: string;
  /** What the reader does with it, in one line. */
  readonly use: string;
  /** Knowledge-base provisions the text is written from. */
  readonly provisionIds: readonly string[];
  /** Plain text. `[Company]` and `[Tool]` are filled when known; other `[brackets]` are for the reader. */
  readonly body: string;
}

const DRAFT =
  "Draft, not legal advice. Filling this in does not show that a duty is met. No lawyer has reviewed it. Fill in the [brackets] and have a lawyer read it before you rely on it.";

const t = (template: Omit<Template, "body"> & { body: string }): Template => ({
  ...template,
  body: `${DRAFT}\n\n${template.body.trim()}`,
});

export const TEMPLATES: Readonly<Record<TemplateId, Template>> = {
  "ai-notice": t({
    id: "ai-notice",
    title: "Notice that people are talking to an AI",
    use: "Show it where a person first comes into contact with the tool, before or at the first message or call.",
    provisionIds: ["AIA-Art50-1", "AIA-Art50-5"],
    body: `
--- Text to publish (copy only this part) ---
"You are talking to an AI system, not a person. [Tool] is run by [Company]."
--- End of text to publish ---

Where and when it is shown:
- Place: [chat window / voice greeting / form / app screen]
- Shown: at the latest at the first interaction, before the person answers anything.
- Language: [languages the tool speaks]. The notice is in the same language as the conversation.

Checks before it goes live:
- It is visible without scrolling and not hidden in terms and conditions.
- It can be read by a screen reader, and has enough contrast.
- If it is obvious to a reasonably well-informed, observant and circumspect person that this is an AI system, write down why: [reason].
- Who keeps this text up to date: [name, role].`,
  }),
  "emotion-notice": t({
    id: "emotion-notice",
    title: "Notice that a tool reads emotions or sorts people into groups",
    use: "Give it to the people the tool is used on, at the latest when they first meet it.",
    provisionIds: ["AIA-Art50-3", "AIA-Art50-5"],
    body: `
--- Text to publish (copy only this part) ---
"[Company] uses [Tool] on [where: interviews / the shop floor / the website]. It is an AI system that [reads emotions from your face, voice or body / sorts people into groups by their biometric data]. We use the result to [purpose]. Your personal data is handled as described in [privacy notice link]. Contact: [email or phone]."
--- End of text to publish ---

Before it goes live:
- Shown to every person exposed to the tool, in a clear and distinguishable way, at the latest at first exposure.
- Written in plain words and accessible (for example, readable aloud by a screen reader).
- A lawyer has checked that the use is allowed at all: reading emotions at work or in education is banned in most cases.
- The data protection lead has read it: [name].`,
  }),
  "content-label": t({
    id: "content-label",
    title: "Label for AI-generated or AI-altered content",
    use: "Put it next to the image, audio, video or published text it covers.",
    provisionIds: ["AIA-Art50-4", "AIA-Art50-5"],
    body: `
--- Text to publish (pick one wording and copy only that) ---
- Image, audio or video: "This [image / audio / video] was generated or altered by AI."
- Text published to inform the public on matters of public interest: "This text was generated or altered by AI."
- Obviously creative, satirical or fictional work: a short mention that AI-generated or AI-altered content is part of it, placed where it does not get in the way of enjoying the work: "[wording]".

--- End of text to publish ---

Where it appears: [page / caption / start of the video / spoken at the start of the audio].
When: at the latest when the person first sees or hears the content.

For AI-generated text only, the label is not needed if a person has reviewed it or an editor controls it and a named person or organisation holds editorial responsibility. Who holds it: [name, role]. Where the review is recorded: [place].`,
  }),
  "literacy-plan": t({
    id: "literacy-plan",
    title: "AI literacy plan",
    use: "Keep it with your records and update it when the tools or the people change.",
    provisionIds: ["AIA-Art4", "EC-AILQA-2026"],
    body: `
Company: [Company]. Plan owner: [name, role]. Date: [date]. Next review: [date].

1. Which AI tools we use, and who works with them
   - [Tool]: used by [team / roles] for [purpose].
   - Others who deal with it for us (contractors, agencies): [list].

2. What each group needs to know, given what they already know and where the tool is used
   - Everyone who uses the tool: what it is, what it can and cannot do, when to check its output, when to stop and ask.
   - People who watch over the tool or act on its output: [more depth: its limits, bias, how to override it].
   - Managers: [who decides on use, what the law asks of us].
   - The people the tool is used on: [who they are, what could go wrong for them].

3. How we train them
   - [Short briefing / self-study / workshop / vendor training]: when [date], who [names or roles].
   - New joiners: within [period] of starting.

4. How we keep a record
   - Attendance or completion: [where kept].
   - Questions people raised and our answers: [where kept].

Note: the Act asks for measures that support literacy, fitted to the people and the context. No pass mark, course or diploma is required by the text. It does not ask us to reach a set level for any one person.`,
  }),
  "oversight-procedure": t({
    id: "oversight-procedure",
    title: "Human oversight procedure",
    use: "Agree it with the people who watch the tool, then keep it with the instructions for use.",
    provisionIds: ["AIA-Art14", "AIA-Art26"],
    body: `
Tool: [Tool]. Purpose it is used for: [intended purpose as in the instructions for use]. Owner: [name, role].

Part A is for the provider of the tool (Article 14: the controls it is built with). Part B is for the business that uses it (Article 26: the people it assigns). A business that is both fills in both. Delete the part that is not yours.

PART A. Provider: how the tool lets a person oversee it
   - Which oversight measures are built into the tool before it is placed on the market: [list]
   - Which measures we identified for the deployer to put in place, and where the instructions for use say so: [list]
   - How the tool lets the person understand its capacities and limits, notice odd behaviour, read its output, override it and stop it: [list]
   - If the tool is a remote biometric identification system listed in Annex III point 1(a): how it makes sure no action or decision follows a match until at least two natural persons with the needed competence have verified and confirmed it (the Act has an exception for law enforcement, migration, border control and asylum; ask a lawyer): [description]

PART B. Deployer: who watches, and what they can do

1. Who watches over it
   - Named people: [names, roles]. Cover when they are away: [name].
   - Why they can do it: training [what and when], authority to override [yes: describe], time and support [describe].

2. What they must be able to do (check each against the provider's instructions for use)
   - Understand what the tool can and cannot do, and see when it behaves oddly.
   - Stay aware that people tend to trust the output too much (automation bias).
   - Read the output correctly: [how the tool shows reasons or confidence].
   - Decide not to use the tool in a case, or disregard, override or reverse its output.
   - Stop the tool, or bring it to a safe halt: [how, who may do it].

3. What we do in each case
   - A person looks at: [every decision / a sample of [number] / cases the tool marks low-confidence].
   - Where a decision affects a person, the person who decides is: [role]. The tool's output is one input.
   - We record: [override, stop, anything odd] in [place].

4. When something looks wrong
   - If we think the tool may present a risk: stop using it, tell the provider or distributor and the market surveillance authority without undue delay. Contact: [names].
   - If it is a serious incident: see the incident log.

Review: every [period] or after any incident. Last reviewed: [date].`,
  }),
  "log-policy": t({
    id: "log-policy",
    title: "Logs and records: what we keep, where and for how long",
    use: "Fill it in with your IT lead, so you know what exists before someone asks for it.",
    provisionIds: ["AIA-Art12", "AIA-Art18", "AIA-Art26"],
    body: `
Tool: [Tool]. Owner: [name, role]. Date: [date].

1. Logs the tool generates automatically
   - What is recorded: [events, dates and times of use, inputs, outputs, the people who checked results].
   - Who holds them: [we do / the vendor does / both]. How we get at them: [portal / export / request to the vendor].
   - Under our control: [yes / no / partly]. For those under our control we keep them for at least six months, or longer where the purpose of the tool or other law asks for it: [period].

2. Documents we keep
   - Instructions for use, the written declaration the Act requires and the papers the vendor gave us: [place].
   - If we are the provider: the technical documentation, the quality system papers and the written declaration the Act requires, kept at the disposal of the authorities for 10 years after the tool is placed on the market or put into service: [place, owner].

3. Who may open them and when: [roles]. Deleted after: [period], by: [role].

4. If an authority asks: [role] collects what is asked within [number] working days and tells [role].`,
  }),
  "incident-log": t({
    id: "incident-log",
    title: "Serious incident log entry",
    use: "Use one entry per event. Start it the day you hear of the event, even if it is incomplete.",
    provisionIds: ["AIA-Art73", "AIA-Art26", "AIA-Art20"],
    body: `
Entry no.: [number]. Tool: [Tool]. Company: [Company]. Entered by: [name, role].

1. When and who
   - Date and time we became aware: [date, time].
   - Where it happened (country, site): [place].
   - Who told us, and how: [name, channel].

2. What happened
   - Description in plain words: [what the tool did, what the people affected experienced].
   - Harm: [what happened to the people affected, or to property or the environment, in plain words]. Does it look like a widespread infringement: [yes / no / not sure].
   - Tool output or log reference: [reference].

3. Who we told, and when
   - For a deployer, in this order: the provider first [date]; then the importer or distributor [date]; then the market surveillance authorities [name, date].
   - If we could not reach the provider: the Article 73 reporting route applies to us as it does to a provider (ask a lawyer how): [what we did].

4. Deadlines: ask a lawyer at once whether this is a serious incident and which time limit applies. The Act sets, for the provider and where it applies the deployer, a report immediately and in any case within a limit counted from becoming aware of the incident: [limit a lawyer confirmed], and shorter limits for some cases, such as the death of a person or a widespread infringement. A first, incomplete report is allowed, followed by a full one.

5. What we did next
   - Investigation: [who, findings]. We did not change the tool in a way that could affect the investigation before telling the authority: [confirm].
   - Corrective action: [what, who, date]. Withdrawn, disabled or recalled: [yes / no].
   - Closed on: [date], by: [name].`,
  }),
  "workers-notice": t({
    id: "workers-notice",
    title: "Notice to workers and their representatives before a tool is used at work",
    use: "Send it before first use, to the affected workers and to their representatives.",
    provisionIds: ["AIA-Art26"],
    body: `
To: [affected workers / works council / trade union representative].
From: [Company], [name, role]. Date: [date].

Before [date of first use] we will start to use an AI system, [Tool], at work. It is a high-risk AI system under the EU AI Act.

- What it is for: [purpose].
- Who it will be used on or for: [roles, teams, locations].
- What it does with the people it is used on: [what it reads, ranks or recommends].
- Who looks at its output and makes the decision: [role].
- What you can do if you disagree with a decision, or want an explanation: [route, contact].
- Where to ask questions: [name, email or phone].

Workers' representatives are invited to talk to us about this: [proposed date or route].`,
  }),
  "explanation-reply": t({
    id: "explanation-reply",
    title: "Reply to a person who asks for an explanation of a decision",
    use: "Fill it in from your own records when a person who was affected asks.",
    provisionIds: ["AIA-Art86"],
    body: `
To: [name of person]. From: [Company], [name, role]. Date: [date]. Reference: [reference].

You asked us to explain the decision we took about you on [date of decision]. This is our explanation.

- The decision: [what was decided].
- The role of the AI system in it: [Tool] was used to [what it did: rank, rate, recommend, sort]. The decision itself was taken by [role / the tool with a person's review].
- The main elements of the decision: [the main factors that led to the result, in plain words].
- What the tool did not do: [anything it did not look at].
- What you can do next: [ask for a person to look again, complain to our contact, complain to the market surveillance authority]. Contact: [name, email].

Check before sending: only the decision-maker's own facts are included; no trade secret or someone else's personal data is revealed; a lawyer has read it if the decision was about [recruitment, credit, insurance, benefits].`,
  }),
  "risk-file": t({
    id: "risk-file",
    title: "Risk management file",
    use: "Start the file now and review it on a fixed schedule through the tool's life.",
    provisionIds: ["AIA-Art9"],
    body: `
Tool: [Tool]. Intended purpose: [purpose]. Owner: [name, role]. Version: [version]. Date: [date].

1. Risks to health, safety or fundamental rights that the tool can pose when used as intended, or misused in a way that can be foreseen
   | Risk | Who could be harmed | How likely | How severe | Source |
   | [risk] | [group] | [low / medium / high] | [low / medium / high] | [analysis, test, report] |

2. Risks that may appear once the tool is in use (from monitoring data): [how we collect them].
3. Measures we adopted for each risk: [design change, testing, limit on use, information to the person who uses the tool, training].
4. The risk that remains after the measures, and why it is acceptable in our view: [text].
5. Testing: what we tested, against which metrics and thresholds, when: [list].
6. Whether the tool is likely to affect people under 18 or other vulnerable groups: [yes / no, what we did].
7. Review: every [period] and after any incident or change. Last review: [date], by [name].`,
  }),
  "data-record": t({
    id: "data-record",
    title: "Data governance record",
    use: "One record per data set used to train, validate or test the tool.",
    provisionIds: ["AIA-Art10"],
    body: `
Data set: [name]. Used for: [training / validation / testing]. Owner: [name, role]. Date: [date].

1. Origin and purpose: [where it came from; for personal data, the original purpose it was collected for].
2. How it was collected and prepared: [annotation, labelling, cleaning, enrichment, aggregation].
3. What we assumed it measures and represents: [assumptions].
4. How much of it there is and whether it is suitable: [size, availability, the persons or groups it concerns, the setting where the tool is used].
5. Bias: what we examined for [possible bias that affects health, safety or fundamental rights, or leads to discrimination]; what we found: [result]; what we did: [measure].
6. Gaps and how we address them: [gaps].
7. Special categories of personal data used to detect and correct bias, if any: [none / describe]. A lawyer must check the conditions first.`,
  }),
  "tech-doc-outline": t({
    id: "tech-doc-outline",
    title: "Technical documentation outline",
    use: "Use it as the table of contents for the file; the headings follow Annex IV.",
    provisionIds: ["AIA-Art11", "AIA-AnnexIV"],
    body: `
Tool: [Tool]. Version: [version]. Owner: [name, role]. Date: [date]. Kept for 10 years after the tool is placed on the market or put into service.

1. General description: intended purpose, who provides it, versions, hardware and software it runs with, how it is placed on the market, user interface and instructions for use.
2. Detailed description of the elements and of the development process: methods and steps, design choices and assumptions, system architecture, computational resources, data requirements, human oversight measures, pre-determined changes, validation and testing (with the logs and the reports dated and signed).
3. Monitoring, functioning and control: capabilities and limitations, accuracy for the groups of people the tool is used on, foreseeable unintended outcomes and risks, input data specification.
4. Why the performance metrics are appropriate: [text].
5. The risk management system: [link to the risk file].
6. Changes made through the life of the tool: [change log].
7. The standards applied, and where none were applied, the solutions used: [list].
8. The written declaration the Act requires: [copy].
9. The post-market monitoring plan: [link to the monitoring plan].

Small and medium-sized businesses and start-ups may give the elements of Annex IV in a simplified way, using the simplified form the Commission sets. Check what that allows with a lawyer first.`,
  }),
  "instructions-for-use": t({
    id: "instructions-for-use",
    title: "Instructions for use for the businesses that run the tool",
    use: "Write it for the person who has not met your team. Check each heading is answered.",
    provisionIds: ["AIA-Art13"],
    body: `
Tool: [Tool], version [version]. Provider: [Company], [address, email, phone]. Authorised representative in the EU, if any: [name, address].

1. Intended purpose: [what it is for and for whom, and what it is not for].
2. Level of accuracy, robustness and cybersecurity it was tested at, with the metrics, and what can lower them: [figures and conditions].
3. Known or foreseeable circumstances that may lead to risks to health, safety or fundamental rights: [list].
4. What the tool can explain about its output, if relevant: [what is shown].
5. Performance for specific persons or groups, where relevant: [results].
6. What the data the tool takes in must look like: [specifications].
7. Information that helps you read the output.
8. Changes we have planned in advance, and when they happen: [list].
9. Human oversight measures, including technical measures that help people read the output: [list].
10. What computing and hardware it needs, how long it is expected to last, and the maintenance it needs: [list].
11. How to collect, store and read the logs: [description].`,
  }),
  "qms-outline": t({
    id: "qms-outline",
    title: "Quality management system outline",
    use: "Write the policy and procedure behind each heading; this page is the table of contents.",
    provisionIds: ["AIA-Art17"],
    body: `
Company: [Company]. Tool: [Tool]. Owner: [name, role]. Date: [date]. Written as policies, procedures and instructions.

1. Strategy for keeping to the Act, including how changes to the tool are handled: [text].
2. Design, design control and design verification: [procedure].
3. Development, quality control and quality assurance: [procedure].
4. Examination, test and validation: before, during and after development, and how often: [procedure].
5. Technical specifications and standards applied, and what is done where none apply: [list].
6. Data management: acquisition, collection, analysis, labelling, storage, filtering, retention (link to the data records): [procedure].
7. Risk management (link to the risk file).
8. Post-market monitoring (link to the monitoring plan).
9. Reporting a serious incident (link to the incident log).
10. Communication with authorities and others: [who talks to whom].
11. Keeping all documents and information: [procedure].
12. Resource management, including supply security.
13. Who is accountable for what: [roles].`,
  }),
  "rights-assessment": t({
    id: "rights-assessment",
    title: "Fundamental rights impact assessment",
    use: "Fill it in before the first use. Keep it, and update it when the facts change.",
    provisionIds: ["AIA-Art27"],
    body: `
Deployer: [Company]. Tool: [Tool]. Provider: [name]. Prepared by: [name, role]. Date: [date].

1. The processes where the tool is used, as intended by the provider: [description].
2. How long and how often it will be used: [period, frequency].
3. The people and groups likely to be affected by its use here: [categories].
4. The specific risks of harm to them, taking into account the provider's instructions for use: [risks].
5. How human oversight works, following the instructions for use: [description, link to the oversight procedure].
6. What we do if those risks happen, including internal governance and a way to complain: [measures, contact].
7. Data protection: where a data protection impact assessment was done for the same use, we refer to it here: [reference].
8. Who we notified, and when: [market surveillance authority, date of notification].

Check with a lawyer whether you must do this assessment, and for which uses. The Act asks for the filled-out template under Article 27(5) (a form the AI Office develops) when you notify: this outline is not that form.`,
  }),
  "vendor-request": t({
    id: "vendor-request",
    title: "Email to your vendor asking for the papers the Act points to",
    use: "Copy it, add the questions from your vendor checklist and send it yourself. The app sends nothing.",
    provisionIds: ["AIA-Art13", "AIA-Art26"],
    body: `
Subject: Questions about [Tool] and the EU AI Act

Hello [vendor contact],

[Company] uses [Tool] for [purpose]. We are working out what the EU AI Act asks of us and of you. Could you send us, by [date]:

1. The instructions for use for [Tool], including your name and contact details and its intended purpose.
2. [The documents or answers you still need: see your vendor checklist.]
3. The name and address of your authorised representative in the EU, if you are outside the EU.
4. A contact for reporting a risk or a serious incident.

If you have not yet prepared any of this, please tell us when you expect to.

Thank you,
[name], [role], [Company]`,
  }),
  "monitoring-plan": t({
    id: "monitoring-plan",
    title: "Post-market monitoring plan",
    use: "It belongs in the technical documentation. The Commission is to publish a template for it; use that when it exists.",
    provisionIds: ["AIA-Art72"],
    body: `
Tool: [Tool]. Version: [version]. Owner: [name, role]. Date: [date].

1. What we collect about how the tool performs once it is in use: [metrics, complaints, deployer reports, logs, other sources].
2. How often and by whom it is analysed: [schedule, role].
3. What we compare it against: [thresholds from the risk file].
4. How the data tells us the tool still keeps to the requirements for high-risk tools: [description].
5. Whether we need to look at how it works with other AI systems: [yes / no, how].
6. What we do when we find a problem: [corrective action route, link to the incident log].
7. How deployers pass what they see back to us: [channel].
8. Review: every [period]. Last review: [date].`,
  }),
  "representative-mandate": t({
    id: "representative-mandate",
    title: "Outline of the written mandate for an authorised representative",
    use: "Give it to the lawyer or firm that will act for you in the EU; they will draft the real mandate.",
    provisionIds: ["AIA-Art22", "AIA-Art54"],
    body: `
Between [Company] (the provider, established in [country]) and [representative name, address in the EU] (the authorised representative). Tool or model: [Tool]. Date: [date].

The provider appoints the representative by this written mandate before the tool or model is made available in the Union. The provider enables the representative to perform the tasks below, and the representative performs them.

Tasks, as the Act sets them out for your case (check the exact list for your tool or model in the provision):
1. Verify that the written declaration the Act requires and the technical documentation have been drawn up, and that the procedure the Act sets has been carried out by the provider.
2. Keep at the disposal of the authorities, for the period the Act sets, the provider's contact details, a copy of the written declaration and the technical documentation.
3. Give an authority, on a reasoned request, the information and documentation needed to show how the tool stands against the requirements, including access to the logs.
4. Cooperate with the authorities on any action they take about the tool.
5. Handle registration obligations as the Act sets them.

Also: the representative must end the mandate if it considers or has reason to consider that the provider acts contrary to its duties, and must then tell the authority (for a general-purpose AI model, the AI Office). A copy of the mandate is given to the authority on request (for a model, to the AI Office), in an official EU language it names.
Fee, term and liability: [for the lawyer].`,
  }),
};

const NONE_PROHIBITED =
  "A banned practice: there is nothing to fill in. The step is to stop and have a lawyer look before the tool is offered or used.";

export type TemplatePlan = { readonly use: readonly TemplateId[] } | { readonly none: string };

/**
 * The templates offered for a rule to someone in this role. A provider (or a business that is both)
 * is not offered the vendor request: it asks a customer's vendor, and a provider is that vendor.
 */
export function templatesFor(ruleId: FullRuleId, role: Role | "unknown"): readonly TemplateId[] {
  const plan = RULE_TEMPLATES[ruleId];
  if (!("use" in plan)) return [];
  return role === "provider" || role === "both"
    ? plan.use.filter((id) => id !== "vendor-request")
    : plan.use;
}

/** One entry for every rule: templates to offer, or the reason none helps. A new rule must add one. */
export const RULE_TEMPLATES: Readonly<Record<FullRuleId, TemplatePlan>> = {
  "2-scope": { none: "A finding about the tool, not a to-do: nothing to fill in." },
  "5-1-a": { none: NONE_PROHIBITED },
  "5-1-b": { none: NONE_PROHIBITED },
  "5-1-ba": { none: NONE_PROHIBITED },
  "5-1-bb": { none: NONE_PROHIBITED },
  "5-1-c": { none: NONE_PROHIBITED },
  "5-1-d": { none: NONE_PROHIBITED },
  "5-1-e": { none: NONE_PROHIBITED },
  "5-1-f": { none: NONE_PROHIBITED },
  "5-1-g": { none: NONE_PROHIBITED },
  "5-1-h": { none: NONE_PROHIBITED },
  "25-1": {
    none: "A decision for management and a lawyer, recorded in your own minutes: no standard text.",
  },
  "6-2": { use: ["vendor-request"] },
  "6-3": { use: ["vendor-request"] },
  "6-4": {
    none: "The assessment is a reasoned text a lawyer checks; the Act sets no form for it.",
  },
  "50-1": { use: ["ai-notice"] },
  "50-2": {
    none: "An engineering change to how the tool marks what it generates: nothing to fill in.",
  },
  "50-3": { use: ["emotion-notice"] },
  "50-4a": { use: ["content-label"] },
  "50-4b": { use: ["content-label"] },
  Art4: { use: ["literacy-plan"] },
  Art9: { use: ["risk-file"] },
  Art10: { use: ["data-record"] },
  Art11: { use: ["tech-doc-outline"] },
  Art12: { use: ["log-policy"] },
  Art13: { use: ["instructions-for-use"] },
  Art14: { use: ["oversight-procedure"] },
  Art15: {
    none: "The figures come from your own tests: there is nothing to fill in until you have them.",
  },
  Art16: {
    none: "A list of duties each covered by its own rule above: nothing separate to fill in.",
  },
  Art17: { use: ["qms-outline"] },
  "25-4": { use: ["vendor-request"] },
  Art18: { use: ["log-policy"] },
  Art20: { use: ["incident-log"] },
  Art43: {
    none: "The procedure and the written declaration follow forms set by the Act that a lawyer completes with you.",
  },
  Art72: { use: ["monitoring-plan"] },
  Art73: { use: ["incident-log"] },
  Art53: {
    none: "Technical and legal documents for the model, drawn up with engineers and a lawyer: no standard text.",
  },
  Art55: {
    none: "Evaluation, testing and security work for a model with systemic risk: no standard text.",
  },
  Art22: { use: ["representative-mandate"] },
  Art23: { use: ["vendor-request"] },
  Art24: { use: ["vendor-request"] },
  Art54: { use: ["representative-mandate"] },
  Art60: {
    none: "The testing plan goes to the market surveillance authority for approval, and the people tested give informed consent: a lawyer drafts it with you.",
  },
  "49-1": {
    none: "A form in the EU database: the information is listed in the provision, there is nothing to draft.",
  },
  "49-3": {
    none: "A form in the EU database: the information is listed in the provision, there is nothing to draft.",
  },
  Art26: { use: ["oversight-procedure", "workers-notice", "log-policy", "incident-log"] },
  Art86: { use: ["explanation-reply"] },
  Art27: { use: ["rights-assessment"] },
};

export interface TemplateGaps {
  readonly missing: string[];
  readonly stale: string[];
  readonly unknownTemplates: string[];
  readonly unused: string[];
  readonly unreasoned: string[];
}

/**
 * What the producer's rule ids and this table disagree on. A rule with no entry, an entry for a
 * rule that is gone, a template that does not exist, a template nothing uses, and an exclusion
 * with no real reason all show up here, so a rename cannot pass in silence.
 */
export function templateGaps(
  ruleIds: readonly string[],
  plans: Readonly<Record<string, TemplatePlan>>,
  templates: Readonly<Record<string, Template>>,
): TemplateGaps {
  const used = new Set(Object.values(plans).flatMap((p) => ("use" in p ? p.use : [])));
  return {
    missing: ruleIds.filter((id) => !(id in plans)),
    stale: Object.keys(plans).filter((id) => !ruleIds.includes(id)),
    unknownTemplates: [...used].filter((id) => !(id in templates)),
    unused: Object.keys(templates).filter((id) => !used.has(id as TemplateId)),
    unreasoned: Object.entries(plans)
      .filter(([, p]) => "none" in p && p.none.trim().length < 20)
      .map(([id]) => id),
  };
}

/** The template with the company and tool filled in where known; the rest stays in brackets. */
export function fillTemplate(
  id: TemplateId,
  names: { readonly company: string; readonly tool: string },
): string {
  const company = names.company.trim();
  const tool = names.tool.trim();
  // A replacer function, so a name that contains `$&` or similar is put in as it is.
  // One pass, so a name that itself reads "[Tool]" is not filled a second time.
  return TEMPLATES[id].body.replace(/\[(Company|Tool)\]/g, (found, key: string) =>
    key === "Company" ? company || found : tool || found,
  );
}
