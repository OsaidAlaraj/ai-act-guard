import { Assessment } from "../components/Assessment";

export default function HomePage() {
  return (
    <div className="page">
      <header className="brand">AI Act Guard</header>
      <main>
        <Assessment />
      </main>
      <footer className="foot">
        <span>AI-generated indicative assessment. Not legal advice.</span>
        <span>No account required</span>
      </footer>
    </div>
  );
}
