import { afterEach, describe, expect, it, vi } from 'vitest'
import { OllamaLocalProvider } from '../../src/core/ai/ollama-local'

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('OllamaLocalProvider', () => {
  it('detects and labels the configured local model', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          new Response(
            JSON.stringify({ models: [{ name: 'gemma4:e2b', model: 'gemma4:e2b' }] }),
            { status: 200 },
          ),
        ),
    )
    const provider = new OllamaLocalProvider('http://127.0.0.1:11434', 'gemma4:e2b')
    await expect(provider.getLocalModelStatus()).resolves.toBe('available')
  })

  it('returns explicit ollama_local provenance', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            model: 'gemma4:e2b',
            response: 'Grounded local response',
            done: true,
          }),
          { status: 200 },
        ),
      ),
    )
    const provider = new OllamaLocalProvider('http://127.0.0.1:11434', 'gemma4:e2b')
    const result = await provider.generateLocalOnly({ prompt: 'test' })
    expect(result.origin).toBe('ollama_local')
    expect(result.rawInferenceSource).toBe('ollama:gemma4:e2b')
  })
})
