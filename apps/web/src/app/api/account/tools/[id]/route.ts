import { customerStore } from "@aag/db";
import { isToolId } from "../../../../../lib/inventory";
import { database } from "../../../../../server/expert";
import { toolCaller, toolRequest } from "../../../../../server/tools";

type Context = { params: Promise<{ id: string }> };

/** Renames a tool, or changes its link or description. Another customer's tool is "not found". */
export async function PATCH(request: Request, { params }: Context) {
  const got = await toolRequest(request);
  if ("refuse" in got) return got.refuse;
  const { id } = await params;
  if (!isToolId(id)) return new Response(null, { status: 404 });
  const done = await customerStore(await database()).renameTool(
    got.customer.id,
    id,
    got.input.name,
    got.input.source,
  );
  return new Response(null, { status: done ? 204 : 404 });
}

/** Removes a tool from the list. Its saved reports stay. */
export async function DELETE(request: Request, { params }: Context) {
  const got = await toolCaller(request);
  if ("refuse" in got) return got.refuse;
  const { id } = await params;
  if (!isToolId(id)) return new Response(null, { status: 404 });
  const done = await customerStore(await database()).removeTool(got.customer.id, id);
  return new Response(null, { status: done ? 204 : 404 });
}
