// The single model gateway (requirements D7, adr-001). The only package allowed to import
// model SDKs (enforced by .dependency-cruiser.cjs). Implements the engine's ModelPort.
import type { ModelPort, ModelRequest, ModelResponse } from "@aag/engine";
import { anthropic } from "@ai-sdk/anthropic";
import { mistral } from "@ai-sdk/mistral";
import { createOpenAI, openai } from "@ai-sdk/openai";
import { NoObjectGeneratedError, Output, generateText, jsonSchema, type LanguageModel } from "ai";
import { Ajv } from "ajv";

// The AI SDK's jsonSchema() describes the schema to the model but does not validate the reply,
// so the gateway validates every response itself (untrusted-input rule).
const ajv = new Ajv({ allErrors: true, strict: false });

export class ModelResponseInvalidError extends Error {
  constructor(purpose: string, details: string) {
    super(`Model response for "${purpose}" does not match its schema: ${details}`);
    this.name = "ModelResponseInvalidError";
  }
}

export const PROVIDERS = ["anthropic", "openai", "mistral", "azure", "gemini", "ollama"] as const;
export type Provider = (typeof PROVIDERS)[number];

export interface GatewayConfig {
  readonly provider: Provider;
  /** Pinned model id, e.g. "claude-sonnet-5-5". Pinning keeps verdicts stable (D13). */
  readonly modelId: string;
  /** Where the model listens. Only the "ollama", "azure" and "gemini" providers read it. */
  readonly baseUrl?: string;
  /** Only the "azure" and "gemini" providers: the other SDKs read their own key from the environment. */
  readonly apiKey?: string;
  /** How often the SDK resends a failed request (its default is 2). */
  readonly maxRetries?: number;
}

/** Ollama on this computer, through its OpenAI-compatible API. */
const OLLAMA_URL = "http://localhost:11434/v1";

/** Google's Gemini API through its OpenAI-compatible route; it has a free tier. */
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

/** The resource's OpenAI-compatible route, whatever path the portal's endpoint ends in. */
function azureUrl(endpoint: string): string {
  const url = URL.canParse(endpoint) ? new URL(endpoint) : undefined;
  if (url?.protocol !== "https:") {
    throw new Error("AZURE_OPENAI_ENDPOINT must be an https address");
  }
  return `${url.origin}/openai/v1`;
}

/**
 * Reads the gateway config from the environment (AAG_MODEL_PROVIDER, AAG_MODEL_ID). Azure also
 * needs AZURE_OPENAI_ENDPOINT and AZURE_OPENAI_API_KEY, and takes AZURE_OPENAI_DEPLOYMENT when no
 * model id is given.
 */
export function configFromEnv(env: Readonly<Record<string, string | undefined>>): GatewayConfig {
  const provider = env.AAG_MODEL_PROVIDER;
  const modelId =
    env.AAG_MODEL_ID || (provider === "azure" ? env.AZURE_OPENAI_DEPLOYMENT : undefined);
  if (!provider || !isProvider(provider)) {
    throw new Error(
      `AAG_MODEL_PROVIDER must be one of ${PROVIDERS.join(", ")}; got "${provider ?? ""}"`,
    );
  }
  if (!modelId) {
    throw new Error("AAG_MODEL_ID must name a pinned model id");
  }
  // An Ollama name without a tag means ":latest", which moves when the model is pulled again.
  if (provider === "ollama" && (!/^.+:[^:/]+$/.test(modelId) || modelId.endsWith(":latest"))) {
    throw new Error("AAG_MODEL_ID for ollama must include a tag, such as qwen2.5:7b");
  }
  if (provider === "azure") {
    const apiKey = env.AZURE_OPENAI_API_KEY;
    if (!apiKey) throw new Error("AZURE_OPENAI_API_KEY is not set");
    return { provider, modelId, apiKey, baseUrl: azureUrl(env.AZURE_OPENAI_ENDPOINT ?? "") };
  }
  if (provider === "gemini") {
    const apiKey = env.GEMINI_API_KEY;
    if (!apiKey) throw new Error("GEMINI_API_KEY is not set");
    return { provider, modelId, apiKey, baseUrl: GEMINI_URL };
  }
  return provider === "ollama" && env.OLLAMA_BASE_URL
    ? { provider, modelId, baseUrl: env.OLLAMA_BASE_URL }
    : { provider, modelId };
}

export function isProvider(value: string): value is Provider {
  return (PROVIDERS as readonly string[]).includes(value);
}

/** Maps the config to the provider's language model. No network call happens here. */
export function resolveLanguageModel(config: GatewayConfig): LanguageModel {
  switch (config.provider) {
    case "anthropic":
      return anthropic(config.modelId);
    case "openai":
      return openai(config.modelId);
    case "mistral":
      return mistral(config.modelId);
    case "azure":
      // Never fall back to api.openai.com or OPENAI_API_KEY: an empty setting must fail.
      return createOpenAI({
        name: "azure",
        baseURL: config.baseUrl ?? "",
        apiKey: config.apiKey ?? "",
        headers: { "api-key": config.apiKey ?? "" },
      }).chat(config.modelId);
    case "gemini":
      // Never fall back to api.openai.com or OPENAI_API_KEY: an empty key must fail.
      return createOpenAI({
        name: "gemini",
        baseURL: config.baseUrl ?? GEMINI_URL,
        apiKey: config.apiKey ?? "",
      }).chat(config.modelId);
    case "ollama":
      // Ollama ignores the key, but the client insists on one.
      return createOpenAI({
        name: "ollama",
        baseURL: config.baseUrl ?? OLLAMA_URL,
        apiKey: "ollama",
      }).chat(config.modelId);
  }
}

/** gpt-5 models accept only their default temperature. */
const fixedTemperature = (modelId: string) => /gpt-5/i.test(modelId);

/**
 * Creates the ModelPort the engine uses. Temperature 0 for repeatable verdicts (D13.4), where the
 * model lets it be set.
 */
export function createModelGateway(config: GatewayConfig): ModelPort {
  return createModelGatewayFor(resolveLanguageModel(config), config);
}

/** The ModelPort over any language model; tests pass the AI SDK's mock model here. */
export function createModelGatewayFor(model: LanguageModel, config: GatewayConfig): ModelPort {
  return {
    async complete(request: ModelRequest): Promise<ModelResponse> {
      const result = await generateText({
        model,
        system: request.system,
        prompt: request.prompt,
        ...(fixedTemperature(config.modelId) ? {} : { temperature: 0 }),
        ...(config.maxRetries === undefined ? {} : { maxRetries: config.maxRetries }),
        ...(request.signal ? { abortSignal: request.signal as AbortSignal } : {}),
        output: Output.object({ schema: jsonSchema(request.jsonSchema) }),
      });
      const validate = ajv.compile(request.jsonSchema);
      if (!validate(result.output)) {
        throw new ModelResponseInvalidError(request.purpose, ajv.errorsText(validate.errors));
      }
      return {
        json: result.output,
        model: `${config.provider}:${config.modelId}`,
        usage: {
          inputTokens: result.usage.inputTokens ?? 0,
          outputTokens: result.usage.outputTokens ?? 0,
        },
      };
    },
  };
}

export class CallCapError extends Error {
  constructor(cap: number) {
    super(`Model call cap of ${cap} reached`);
    this.name = "CallCapError";
  }
}

export interface CapOptions {
  /** Most attempts this model may make, resends included. */
  readonly cap: number;
  /** Resends of a request that failed, such as on a rate limit. Each counts toward the cap. */
  readonly retries: number;
  /** Waits before each attempt: the pause, and longer after each failure. */
  readonly pauseMs: number;
  readonly sleep?: (milliseconds: number) => Promise<void>;
}

const RETRY_WAIT_MS = 5_000;

/**
 * A spend cap for test runs. Give the model underneath `maxRetries: 0`, or the SDK resends
 * requests this cannot count.
 */
export function createCappedModel(model: ModelPort, options: CapOptions) {
  const sleep = options.sleep ?? ((ms) => new Promise((done) => setTimeout(done, ms)));
  let used = 0;
  return {
    used: () => used,
    async complete(request: ModelRequest): Promise<ModelResponse> {
      for (let attempt = 0; ; attempt += 1) {
        // A cap that is not a whole number allows no calls, never unlimited ones.
        if (!Number.isSafeInteger(options.cap) || used >= options.cap) {
          throw new CallCapError(options.cap);
        }
        used += 1;
        const wait = options.pauseMs + attempt * RETRY_WAIT_MS;
        if (wait) await sleep(wait);
        try {
          return await model.complete(request);
        } catch (error) {
          // A reply that breaks the schema is a result to record, not something to pay for again.
          const final =
            attempt >= options.retries ||
            (request.signal as AbortSignal | undefined)?.aborted ||
            error instanceof ModelResponseInvalidError ||
            NoObjectGeneratedError.isInstance(error);
          if (final) throw error;
        }
      }
    },
  };
}
