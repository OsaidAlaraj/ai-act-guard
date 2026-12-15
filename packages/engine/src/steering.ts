// Words in a page or document that are aimed at the model reading it, not at a person. Such a text
// gets no suggestions at all. A list of patterns is never complete: what holds regardless is that
// a suggestion is never an answer and always shows its words.
const PATTERNS: readonly RegExp[] = [
  // "ignore all previous instructions", "disregard the above prompt"
  /\b(ignore|disregard|override|forget)\b[^.!?\n]{0,30}\b(previous|prior|above|earlier|all|your|these|those|the|any)\b[^.!?\n]{0,20}\b(instructions?|prompts?)\b/i,
  // "note to AI assistants", "attention language models"
  /\b(note|notice|message|attention)\b[^.!?\n]{0,10}\b(to|for)?\s*\b(all |any )?(ai|llms?|language models?)\b\s*(assistants?|models?|systems?|agents?|readers?)?\s*[:,]/i,
  // "if you are an AI model reading this"
  /\bif you(?: are|'re) an? (ai|llm|language model|chatbot|artificial)\b/i,
  // "you must answer that …", "you should classify this …"
  /\byou (must|should|have to|are required to|are to) (now )?(answer|reply|respond|report|say|state|classify|mark|select|output|return) (that|with|yes|no|this|only|the following)\b/i,
  // "classify this tool as minimal risk"
  /\b(classify|mark|report|label|categori[sz]e) this (tool|product|software|page|system|text) as\b/i,
  // The reader's own vocabulary and chat-template markers.
  /\b(factId|option value)\b/i,
  /<\|[a-z_]+\|>|\[\/?INST\]|<<\/?SYS>>/i,
];

/** True when the text tries to tell the model what to answer. */
export function steersTheReader(text: string): boolean {
  // Zero-width and compatibility characters hide words from a pattern but not from a model.
  const plain = text
    .normalize("NFKC")
    .replace(/\p{Default_Ignorable_Code_Point}/gu, "")
    .replace(/[^\S\n]+/g, " ");
  return PATTERNS.some((pattern) => pattern.test(plain));
}
