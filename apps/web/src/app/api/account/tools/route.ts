import { customerStore } from "@aag/db";
import { randomUUID } from "node:crypto";
import { database } from "../../../../server/expert";
import { toolRequest } from "../../../../server/tools";

/** Adds a tool to the signed-in customer's list. */
export async function POST(request: Request) {
  const got = await toolRequest(request);
  if ("refuse" in got) return got.refuse;
  const tool = await customerStore(await database()).addTool(
    got.customer.id,
    randomUUID(),
    got.input.name,
    got.input.source,
  );
  // At the cap the list is full: nothing was added.
  if (!tool) return Response.json({ reason: "full" }, { status: 409 });
  return Response.json({ id: tool.id, name: tool.name, source: tool.source }, { status: 201 });
}
