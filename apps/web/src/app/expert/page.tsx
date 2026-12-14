import { redirect } from "next/navigation";
import { currentExpert } from "../../server/expert";
import { Head } from "./Head";
import { Queue } from "./Queue";

export const metadata = { title: "Expert dashboard · AI Act Guard" };

export default async function ExpertPage() {
  if (!(await currentExpert())) redirect("/expert/sign-in");
  return (
    <main className="page expert">
      <Head />
      <h1>Cases waiting</h1>
      <Queue />
    </main>
  );
}
