// The configured model. Page readings and expert summaries each have their own call budget, so
// anonymous readings cannot use up the expert's.
import type { ModelPort } from "@aag/engine";
import { configFromEnv, createModelGateway } from "@aag/gateway";
import { callCap, createCallBudget } from "./read-page";

const models = new Map<string, ModelPort>();

/** Undefined until a model is set up, or when its settings are wrong. */
export function configuredModel(use: "reading" | "summary" = "reading"): ModelPort | undefined {
  const held = models.get(use);
  if (held || !process.env.AAG_MODEL_PROVIDER) return held;
  try {
    const cap = callCap(process.env.AAG_MODEL_CALL_CAP);
    const model = createCallBudget(createModelGateway(configFromEnv(process.env)), cap);
    models.set(use, model);
    return model;
  } catch (error) {
    console.error("The model settings are not usable:", (error as Error).message);
    return undefined;
  }
}
