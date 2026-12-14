// The one configured model, behind one call budget for the whole server.
import type { ModelPort } from "@aag/engine";
import { configFromEnv, createModelGateway } from "@aag/gateway";
import { callCap, createCallBudget } from "./read-page";

let model: ModelPort | undefined;

/** Undefined until a model is set up. */
export function configuredModel(): ModelPort | undefined {
  if (model || !process.env.AAG_MODEL_PROVIDER) return model;
  const cap = callCap(process.env.AAG_MODEL_CALL_CAP);
  model = createCallBudget(createModelGateway(configFromEnv(process.env)), cap);
  return model;
}
