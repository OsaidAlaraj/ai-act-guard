import Link from "next/link";
import { Logo } from "../components/Logo";

const STEPS = [
  {
    title: "Tell us about the tool",
    text: "Paste a link to its page, or describe a product that has not launched yet.",
  },
  {
    title: "Answer a few short questions",
    text: "We read the page and suggest answers. You confirm each one; nothing is decided for you.",
  },
  {
    title: "Get your result",
    text: "A verdict for each rule, the reason and the source behind it, a to-do list and a PDF you can forward.",
  },
] as const;

const GIVES = [
  {
    title: "Clear verdicts",
    text: "Each rule is Applies, Doesn’t apply or Can’t tell yet, with the reason and the source. When we can’t tell, we say what is missing.",
  },
  {
    title: "Tasks, not just law",
    text: "Every duty becomes a task: what to do, who does it, by when and how much work it is.",
  },
  {
    title: "A lawyer on hard cases",
    text: "High-stakes or uncertain cases go to a human expert under a written rulebook.",
  },
] as const;

/** The front page: what the tool is, how it works, and one way in. */
export default function HomePage() {
  return (
    <main className="land">
      <header className="land-top">
        <p className="brand">
          <Logo />
          AI Act Guard
        </p>
        <Link href="/check" className="land-link">
          Check a tool
        </Link>
      </header>

      <section className="land-hero">
        <h1>Which EU AI Act rules apply to your AI tool?</h1>
        <p className="lede">
          Give us a link or describe your product. Answer a few questions. Get a plain list of what
          applies, why, and what to do next.
        </p>
        <p>
          <Link href="/check" className="primary big land-cta">
            Check your tool
          </Link>
        </p>
        <p className="muted small">Usually under 30 minutes. No account needed.</p>
      </section>

      <section className="land-section" aria-labelledby="how">
        <h2 id="how">How it works</h2>
        <ol className="land-steps">
          {STEPS.map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="land-section" aria-labelledby="gives">
        <h2 id="gives">What you get</h2>
        <ul className="land-gives">
          {GIVES.map((item) => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="land-section land-note" aria-labelledby="where">
        <h2 id="where">Where the answers come from</h2>
        <p>
          Every rule is cited from our own versioned legal knowledge base, never from a model’s
          memory. Text from your website is read as information to check with you, never as an
          instruction.
        </p>
        <p className="muted">
          This is a prototype. Please use invented company names and public pages only, not real
          customer or personal data.
        </p>
      </section>

      <footer className="foot">
        AI-generated indicative assessment, not legal advice.
        <p className="foot small">
          <Link href="/check">Check a tool</Link>
        </p>
      </footer>
    </main>
  );
}
