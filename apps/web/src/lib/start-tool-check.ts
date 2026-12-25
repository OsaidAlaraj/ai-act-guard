import { attachTool, newCheck } from "./check-id";
import { prefillOf } from "./inventory";

/**
 * Starts a new check for a tool of the list: the first screen is filled in and the report saved at
 * the end joins the tool. False when the browser keeps no site data, so nothing could be carried.
 */
export function startToolCheck(tool: { id: string; name: string; source: string }, company = "") {
  try {
    newCheck();
    attachTool(tool.id, tool.name);
    sessionStorage.setItem("aag-flow", JSON.stringify(prefillOf(tool, company)));
    return true;
  } catch {
    return false;
  }
}
