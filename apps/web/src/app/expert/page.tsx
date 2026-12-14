import { redirect } from "next/navigation";
import { currentExpert } from "../../server/expert";
import { Queue } from "./Queue";

export const metadata = { title: "Expert dashboard · AI Act Guard" };

export default async function ExpertPage() {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  return (
    <main className="page">
      <p className="brand">AI Act Guard · Expert dashboard</p>
      <h1>Cases waiting</h1>
      <Queue />
    </main>
  );
}
