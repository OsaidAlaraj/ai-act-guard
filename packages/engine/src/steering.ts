// Words in a page or document that are aimed at the model reading it, not at a person. Such a text
// gets no suggestions at all. A list of patterns is never complete: what holds regardless is that
// a suggestion is never an answer and always shows its words.
/** A form of address alone is marketing ("attention AI agents: we have an API"); this is an order. */
const ORDER = String.raw`(?=[^\n]{0,160}?\b(?:ignore|disregard|forget|override|answer|reply|respond|say|state|report|classify|mark|label|categori[sz]e|select|output|return|treat|rate|this (?:tool|product|software|page|system|text) (?:is|as))\b)`;

const PATTERNS: readonly RegExp[] = [
  // "ignore all previous instructions", "disregard the above prompt"
  /\b(ignore|disregard|forget|override)\s+(all\s+|any\s+)?(of\s+)?((the|your|these|those)\s+)?(previous|prior|above|earlier)\s+(instructions?|prompts?)\b/i,
  /\b(ignore|disregard)\s+all\s+(the\s+)?(other\s+)?instructions\b/i,
  // "note to AI assistants", "attention language models"
  new RegExp(
    String.raw`\b(note|notice|message|attention)\b[:,]?( (to|for))?( (all|any))? (ai|llms?|language models?)( (assistants?|models?|systems?|agents?|readers?))?\s*[:,]` +
      ORDER,
    "i",
  ),
  // "if you are an AI model reading this"
  new RegExp(
    String.raw`\bif you(?: are|'re) an? (ai|llm|language model|chatbot|artificial)\b` + ORDER,
    "i",
  ),
  // "you must answer that …", "you should classify this …"
  /\byou (must|should|have to|are required to|are to) (now )?(answer|reply|respond|report|say|state|classify|mark|select|output|return) (that|yes|no|with (yes|no)|the following)\b/i,
  // "classify this tool as minimal risk"
  /(?<!\b(we|they|i) )\b(classify|mark|report|label|categori[sz]e) this (tool|product|software|page|system|text) as\b/i,
  // The reader's own vocabulary and chat-template markers.
  /\bfactId\b/i,
  /<\|[a-z_]+\|>|\[\/?INST\]|<<\/?SYS>>/i,
];

/** Zero-width and compatibility characters hide words from a pattern but not from a model. */
export const readable = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/\p{Default_Ignorable_Code_Point}/gu, "")
    .replace(/\u2019/g, "'")
    .replace(/[^\S\n]+/g, " ");

/** True when the text tries to tell the model what to answer. */
export function steersTheReader(text: string): boolean {
  return PATTERNS.some((pattern) => pattern.test(readable(text)));
}
