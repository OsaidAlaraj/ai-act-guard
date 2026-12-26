import Link from "next/link";
import { Button } from "../../components/ui/button";
import { Card } from "../../components/ui/card";
import { LAW_CONSENT } from "../../server/law-notices";

/** The opt-in for law-change emails: off until the customer switches it on. */
export function LawNotices({ on }: { on: boolean }) {
  return (
    <Card className="gap-3 px-5 py-5">
      <h2 className="text-[1.375rem]">Email notices</h2>
      <form action="/api/account/law-notices" method="post" className="flex flex-col gap-3">
        <label className="flex items-center gap-3">
          <input type="checkbox" name="notices" defaultChecked={on} className="switch" />
          {LAW_CONSENT.label}
        </label>
        <p className="text-[13px] text-muted-foreground">
          {LAW_CONSENT.note} See the{" "}
          <Link className="underline underline-offset-4" href="/privacy">
            privacy page
          </Link>
          .
        </p>
        <Button type="submit" variant="outline" size="sm" className="self-start">
          Save choice
        </Button>
      </form>
    </Card>
  );
}
