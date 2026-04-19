import Anthropic from '@anthropic-ai/sdk';
import type { SupportedMime } from './extractor';

export interface VisionProviderInput {
  base64: string;
  mediaType: SupportedMime;
  systemPrompt: string;
  userPrompt: string;
  signal?: AbortSignal;
}

export interface VisionProviderOutput {
  text: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
  };
  model: string;
}

export type VisionProvider = (input: VisionProviderInput) => Promise<VisionProviderOutput>;

/**
 * Ollama local provider — default. Cost: zero. Privacy: stays on the box.
 * Requires Ollama running on OLLAMA_BASE_URL (default http://localhost:11434)
 * with a vision-capable model (default gemma3:12b).
 */
export function createOllamaProvider(opts: { baseUrl?: string; model?: string } = {}): VisionProvider {
  const baseUrl = (opts.baseUrl ?? process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434').replace(/\/$/, '');
  const model = opts.model ?? process.env.OLLAMA_VISION_MODEL ?? 'gemma3:12b';

  return async ({ base64, systemPrompt, userPrompt, signal }) => {
    const combined = `${systemPrompt}\n\n${userPrompt}`;
    const res = await fetch(`${baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal,
      body: JSON.stringify({
        model,
        prompt: combined,
        images: [base64],
        stream: false,
        format: 'json',
        options: { temperature: 0.1 },
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama returned ${res.status}: ${await res.text().catch(() => '')}`);
    }
    const body = (await res.json()) as {
      response: string;
      prompt_eval_count?: number;
      eval_count?: number;
    };
    return {
      text: body.response,
      usage:
        body.prompt_eval_count !== undefined && body.eval_count !== undefined
          ? { inputTokens: body.prompt_eval_count, outputTokens: body.eval_count }
          : undefined,
      model,
    };
  };
}

/**
 * Anthropic Claude Vision provider. Requires ANTHROPIC_API_KEY + credit balance.
 * Switch to this via VISION_PROVIDER=anthropic once budget is available.
 */
export function createAnthropicProvider(opts: { apiKey?: string; model?: string; maxTokens?: number } = {}): VisionProvider {
  const apiKey = opts.apiKey ?? process.env.ANTHROPIC_API_KEY;
  const model = opts.model ?? 'claude-sonnet-4-5';
  const maxTokens = opts.maxTokens ?? 8192;

  return async ({ base64, mediaType, systemPrompt, userPrompt, signal }) => {
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is required for anthropic provider');
    const client = new Anthropic({ apiKey });
    const response = await client.messages.create(
      {
        model,
        max_tokens: maxTokens,
        system: systemPrompt,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'image', source: { type: 'base64', media_type: mediaType, data: base64 } },
              { type: 'text', text: userPrompt },
            ],
          },
        ],
      },
      signal ? { signal } : undefined
    );
    const textBlock = response.content.find(b => b.type === 'text');
    if (!textBlock || textBlock.type !== 'text') {
      throw new Error('no text content in Anthropic response');
    }
    return {
      text: textBlock.text,
      usage: response.usage
        ? { inputTokens: response.usage.input_tokens, outputTokens: response.usage.output_tokens }
        : undefined,
      model,
    };
  };
}

/**
 * Factory: picks provider based on VISION_PROVIDER env (default: ollama).
 * Fails fast at construction time if env is unsupported — no silent fallback.
 */
export function createVisionProviderFromEnv(): VisionProvider {
  const kind = (process.env.VISION_PROVIDER ?? 'ollama').toLowerCase();
  if (kind === 'ollama') return createOllamaProvider();
  if (kind === 'anthropic') return createAnthropicProvider();
  throw new Error(`VISION_PROVIDER must be 'ollama' or 'anthropic', got '${kind}'`);
}
