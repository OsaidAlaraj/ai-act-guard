import { Logo } from "../components/Logo";
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="page">
      <p className="brand">
        <Link href="/" className="brand-home" aria-label="Keel, front page">
          <Logo />
          Keel
        </Link>
      </p>
      <div className="lost">
        <h1>This page does not exist</h1>
        <p className="muted">The address may be wrong, or the case is no longer there.</p>
        <p>
          <Link href="/check">Check an AI tool</Link> · <Link href="/">Back to the front page</Link>
        </p>
      </div>
    </main>
  );
}
