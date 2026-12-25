// What each rule asks of the customer as a to-do: who does it, the task, a rough effort word.
// Split out of report.ts so the fix guidance can read the same words without a cycle (T-053).
import type { FullAssessmentResult } from "./full/assessment";
import type { FullRuleId } from "./full/rules";

/** Who does what, as a concrete task. Typed by rule id, so no rule ships without one. */
export const TASKS: Readonly<
  Record<FullRuleId, readonly [who: string, task: string, effort: string]>
> = {
  "2-scope": [
    "Management",
    "Write down that the AI Act reaches this tool, and keep this report with it.",
    "under an hour",
  ],
  "5-1-a": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it. Ask a lawyer whether the prohibition applies.",
    "days",
  ],
  "5-1-b": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-ba": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-bb": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-c": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-d": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-e": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-f": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-g": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "5-1-h": [
    "Management and a lawyer",
    "Do not place it on the market, put it into service or use it until a lawyer has checked.",
    "days",
  ],
  "25-1": [
    "Management and a lawyer",
    "Decide whether you keep the change that makes you the provider, and record the decision.",
    "days",
  ],
  "6-2": [
    "Product owner",
    "Record the tool as high-risk in your list of AI tools, with the intended purpose.",
    "a day",
  ],
  "6-3": [
    "Product owner and a lawyer",
    "Check that the tool meets a listed condition and poses no significant risk of harm, and record why.",
    "days",
  ],
  "6-4": ["Product owner", "Write the exception assessment and register the tool.", "days"],
  "50-1": [
    "Product and design",
    "Add a clear “you are talking to AI” notice at first contact.",
    "a few days",
  ],
  "50-2": [
    "Engineering",
    "Mark generated content so that it is machine-readable and detectable.",
    "weeks",
  ],
  "50-3": [
    "Operations",
    "Add a notice telling people the tool is reading emotions or sorting them.",
    "a few days",
  ],
  "50-4a": ["Communications", "Label deep fake content where people see it.", "a few days"],
  "50-4b": [
    "Communications",
    "Label it, or have it go through human review or editorial control, with a person or organisation holding editorial responsibility.",
    "a few days",
  ],
  Art4: [
    "HR or team leads",
    "Take measures to support the AI literacy of staff and others who operate or use the tool for you.",
    "a few days",
  ],
  Art9: [
    "Engineering and quality",
    "Set up a risk management file and review it on a schedule.",
    "weeks",
  ],
  Art10: [
    "Data team",
    "Govern the data sets so they are relevant and representative, and examine and reduce bias (testing data only, where no model is trained).",
    "weeks",
  ],
  Art11: ["Engineering", "Write the technical documentation.", "weeks"],
  Art12: ["Engineering", "Build automatic event logging into the tool.", "weeks"],
  Art13: ["Product", "Write instructions for use for the businesses that run the tool.", "days"],
  Art14: [
    "Product and design",
    "Design the controls a person uses to watch, override and stop the tool.",
    "weeks",
  ],
  Art15: [
    "Engineering",
    "Design, build and test for accuracy, robustness and security, and state the accuracy figures.",
    "weeks",
  ],
  Art16: [
    "Management and quality",
    "Put in place the quality system and the other provider duties in Article 16.",
    "months",
  ],
  Art26: [
    "Operations and HR",
    "Follow the instructions for use; give trained people oversight; check the input data you control; monitor it and report risks and incidents; keep the logs you control for at least six months; if you are the employer, inform workers and their representatives before use at work; if it may present a risk, tell the provider or distributor and the authority and stop using it; tell people who are subject to its decisions.",
    "weeks",
  ],
  Art27: [
    "Management and data protection",
    "Assess the impact on fundamental rights before first use, and notify the authority of the result.",
    "weeks",
  ],
  Art86: [
    "HR",
    "On request, explain the tool’s role and the main elements of a decision with legal or similarly significant effect that the person sees as harming their health, safety or fundamental rights.",
    "days",
  ],
  Art17: [
    "Management and quality",
    "Write down a quality management system: policies and procedures for design, testing, data, risk, monitoring after sale, incident reporting, records and who is accountable.",
    "months",
  ],
  Art18: [
    "Quality and engineering",
    "Keep the technical documentation, quality papers and EU declaration for 10 years, and the logs the tool generates for at least six months.",
    "weeks",
  ],
  Art20: [
    "Quality and management",
    "Set up how you correct, withdraw or recall the tool, tell distributors and deployers, and answer an authority’s requests for documents and logs.",
    "weeks",
  ],
  "25-4": [
    "Product owner and a lawyer",
    "Agree in writing with each supplier of a model, tool, service or component what information, technical access and help you need.",
    "weeks",
  ],
  Art43: [
    "Product owner and a lawyer",
    "Put the tool through the assessment procedure, draw up the EU declaration and apply the marking, before it is placed on the market.",
    "months",
  ],
  Art72: [
    "Engineering and quality",
    "Set up post-market monitoring and write its plan as part of the technical documentation.",
    "weeks",
  ],
  Art73: [
    "Management and quality",
    "Agree who reports a serious incident to the authority, and how you find out within what time it must be reported (the Act sets a limit from the day you become aware, shorter in some cases: ask a lawyer which applies).",
    "days",
  ],
  Art53: [
    "Engineering and a lawyer",
    "Keep the model’s technical documentation, give downstream builders the information they need, set a copyright policy, and publish the training-content summary.",
    "months",
  ],
  Art55: [
    "Engineering, security and a lawyer",
    "Evaluate the model including adversarial testing, assess and reduce systemic risks, report serious incidents to the AI Office, secure the model, and notify the Commission.",
    "months",
  ],
  Art22: [
    "Management and a lawyer",
    "Appoint, by written mandate, an authorised representative in the EU before the tool is made available there.",
    "weeks",
  ],
  Art23: [
    "Product owner and a lawyer",
    "Before placing the tool on the EU market, check the provider’s assessment, documentation, marking, written declaration and authorised representative; put your name and address on it and keep the papers for 10 years.",
    "weeks",
  ],
  Art24: [
    "Operations and a lawyer",
    "Before making the tool available, check its marking, the written declaration and the instructions for use; set up how you pass on risks and withdraw or recall a tool.",
    "weeks",
  ],
  Art54: [
    "Management and a lawyer",
    "Appoint, by written mandate, an authorised representative in the EU before the model is placed on the EU market.",
    "weeks",
  ],
  Art60: [
    "Product owner and a lawyer",
    "Before any real-world test: write the testing plan, get the authority’s agreement, register the test, and collect the informed consent of the people tested.",
    "months",
  ],
  "49-1": ["Product owner", "Register yourself and the tool in the EU database.", "a day"],
  "49-3": ["Operations", "Register your use of the tool in the EU database.", "a day"],
};

/** A deployer does not document the exception; it asks the provider for it (Article 6(4)). */
export function tasksFor(ruleId: FullRuleId, role: FullAssessmentResult["role"]) {
  if (ruleId === "6-3" && role === "deployer") {
    return [
      "Operations",
      "Ask the provider for its documented Article 6(3) assessment.",
      "under an hour",
    ] as const;
  }
  if (ruleId === "6-3" && role !== "provider") {
    return [
      "Product owner",
      "Find out who the provider is and get their documented Article 6(3) assessment; if that is you, write it.",
      "under an hour",
    ] as const;
  }
  return TASKS[ruleId];
}
