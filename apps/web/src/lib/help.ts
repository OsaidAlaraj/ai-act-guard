// Help cases: the words the customer sees. Draft text, for lawyer review (T-047, O5). Nothing here
// names a lawyer, a price or a promise; the person who replies is "an expert on our team".
import type { HelpStatus } from "@aag/db";

/** Days a file stays available after Delivered. The store holds the same number (tested). */
export const HELP_FILE_DAYS = 90;
/** The one choice that is not one of the report's to-dos. */
export const HELP_OTHER = "Something else";
/** Largest file in whole megabytes, for the words that say it. */
export const HELP_FILE_MB = 4;

export const STATUS_LABEL: Record<HelpStatus, string> = {
  new: "New",
  accepted: "Accepted",
  "in-progress": "In progress",
  delivered: "Delivered",
};

export const STATUS_SAYS: Record<HelpStatus, string> = {
  new: "Sent. Nobody has picked it up yet.",
  accepted: "An expert has picked up your request. This does not make you their client.",
  "in-progress": "An expert is working on a reply.",
  delivered:
    "The expert has finished replying. It does not mean the rule is met or the to-do is done.",
};

export const HELP_COPY = {
  button: "Get help",
  title: "Get help",
  choose: "What do you need help with?",
  note: "Anything we should know? (optional)",
  noteRequired: "What do you need? (required)",
  file: "Attach a file (optional)",
  fileHint: `PDF or Word (.docx), up to ${HELP_FILE_MB} MB.`,
  send: "Send request",
  sending: "Sending…",
  sent: "Your request was sent. This is a request only; an expert has not accepted it yet.",
  failed: "The request could not be sent. Try again in a moment.",
  fileRefused: "The file was not added. Use a PDF or Word file.",
  fileTooLarge: `The file was not added. It is larger than ${HELP_FILE_MB} MB.`,
  fileActive: "The file was not added. It is protected or contains something we do not accept.",
  fileUnreadable: "The file was not added. We could not read it.",
  fileFull: "The file was not added. This request holds as many files as it can.",
  signedOut:
    "To follow a request you need an account. Save this report to your account, then open it from your dashboard and choose “Get help”.",
  tooMany:
    "You have as many open requests as we can hold. You can start another when one is delivered or withdrawn.",
  terms:
    "Draft terms, for lawyer review. This is a request only. Sending it does not order anything, form a contract or make you a client of Keel or of any lawyer. A person from our expert team may reply, ask a question or decline, and we promise no reply time, so do not wait for us if you have a deadline. Keel's report is an indicative assessment, not legal advice. Replies here are general information, not legal advice; before you act, ask a lawyer you have engaged yourself. Our experts can see your company and tool name, a copy of this report, your messages and your files. During the prototype, use invented details only.",
  thread:
    "Replies are written by a person on our expert team. General information, not legal advice.",
  yourMessage: "Your message",
  sendMessage: "Send message",
  yourReply: "Your reply",
  sendReply: "Send reply",
  withdraw: "Withdraw this request",
  withdrawNote: "This deletes the request, every message and every file. It cannot be undone.",
  /** Shown to staff above a customer's files: they are checked for the usual hazards, not scanned. */
  filesNotScanned:
    "Files from customers are not scanned for viruses. Open them in a protected viewer, not in your own editor.",
  filesRemoved: `The files on this request are no longer available. Files are kept for ${HELP_FILE_DAYS} days after delivery.`,
  empty: "You have no help requests yet. Open a saved report and choose “Get help” on a to-do.",
} as const;

/** For the privacy page: what is kept for a help request. Draft, for lawyer review. */
export const HELP_PRIVACY = `Draft, for lawyer review. If you ask for help on a to-do, we keep your request, a copy of the report as it was when you asked, your messages and any PDF or Word files, and our experts' replies and files with the name of the expert's account, in our database in the European Union. You and the signed-in experts on our team can see them. The help request does not show them your email address; they can see it if you gave it to us another way, such as when asking for an expert from your result. The copy stays with the request even if you delete the saved report; withdrawing the request deletes it. You can delete a file you uploaded at any time. Files can no longer be opened ${HELP_FILE_DAYS} days after a request is marked Delivered, and are deleted the next time our system clears old files; files on a request that is not Delivered, and all messages, stay until you withdraw the request or delete your account. Deleting your account deletes your requests, messages and files. When there is a reply we email you a link through Brevo, which gets your email address and that link, not the reply. We do not scan files for viruses. Please do not send real, personal or confidential information during the prototype.`;
