import * as ort from 'onnxruntime-web/wasm';
import createPhonemizer from '@diffusionstudio/piper-wasm';
import phonemeDataUrl from '@diffusionstudio/piper-wasm/build/piper_phonemize.data?url';
import phonemeWasmUrl from '@diffusionstudio/piper-wasm/build/piper_phonemize.wasm?url';
import simdWasmUrl from '../node_modules/onnxruntime-web/dist/ort-wasm-simd.wasm?url';
import basicWasmUrl from '../node_modules/onnxruntime-web/dist/ort-wasm.wasm?url';
import type { Language } from './locales';

// Medium Piper voices balance clear pronunciation with a manageable download (~63 MB per language).
const modelPaths: Record<Language, string> = {
  de: 'de/de_DE/thorsten/medium/de_DE-thorsten-medium',
  en: 'en/en_US/hfc_female/medium/en_US-hfc_female-medium',
};
// Pin the weights and their configuration to the same published revision.
const modelBase = 'https://huggingface.co/rhasspy/piper-voices/resolve/890beba2eedb4aa016bdea94cd4f8b0b47dfd359/';
const worker = self as unknown as {
  onmessage: ((event: MessageEvent<VoiceRequest>) => void) | null;
  postMessage: (message: unknown, transfer?: Transferable[]) => void;
};

export type VoiceRequest = { type: 'load'; language: Language } | { type: 'speak'; id: number; text: string };
export type VoiceResponse = { type: 'ready' } | { type: 'error'; message: string } |
  { type: 'audio'; id: number; samples: Float32Array<ArrayBuffer>; sampleRate: number } |
  { type: 'speech-error'; id: number; message: string };

interface ModelConfig {
  audio: { sample_rate: number };
  espeak: { voice: string };
  inference: { noise_scale: number; length_scale: number; noise_w: number };
  num_speakers: number;
}

// Store model weights for subsequent visits; inference and personal words stay on-device.
async function loadAsset(url: string, cacheModel = false): Promise<ArrayBuffer> {
  const cache = cacheModel && typeof caches !== 'undefined' ? await caches.open('typebird-piper-v1').catch(() => undefined) : undefined;
  const cached = await cache?.match(url).catch(() => undefined);
  if (cached) return cached.arrayBuffer();
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Voice download failed (${response.status})`);
  const bytes = await response.arrayBuffer();
  if (cache) void cache.put(url, new Response(bytes)).catch(() => {});
  return bytes;
}

async function loadVoice(language: Language) {
  const url = modelBase + modelPaths[language] + '.onnx';
  // A single WASM thread also works on ordinary static hosts without isolation headers.
  ort.env.wasm.numThreads = 1;
  ort.env.wasm.wasmPaths = {
    'ort-wasm-simd.wasm': new URL(simdWasmUrl, self.location.href).href,
    'ort-wasm.wasm': new URL(basicWasmUrl, self.location.href).href,
  };
  const [weights, configBytes, phonemeData, phonemeWasm] = await Promise.all([
    loadAsset(url, true), loadAsset(url + '.json', true), loadAsset(phonemeDataUrl), loadAsset(phonemeWasmUrl),
  ]);
  const config: ModelConfig = JSON.parse(new TextDecoder().decode(configBytes));
  const session = await ort.InferenceSession.create(weights, { executionProviders: ['wasm'] });

  return async (text: string) => {
    // Run a fresh phonemizer for each phrase, reusing the downloaded dictionary and WASM bytes.
    let ids: number[] = [];
    const phonemizer = await createPhonemizer({
      print: (line) => { ids = JSON.parse(line).phoneme_ids; },
      printErr: (line) => console.warn(line),
      locateFile: (file) => file.endsWith('.wasm') ? phonemeWasmUrl : phonemeDataUrl,
      getPreloadedPackage: () => phonemeData,
      wasmBinary: phonemeWasm,
    });
    phonemizer.callMain(['-l', config.espeak.voice, '--input', JSON.stringify([{ text }]), '--espeak_data', '/espeak-ng-data']);
    if (!ids.length) throw new Error('No phonemes returned');
    const feeds: Record<string, ort.Tensor> = {
      input: new ort.Tensor('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]),
      input_lengths: new ort.Tensor('int64', BigInt64Array.of(BigInt(ids.length)), [1]),
      scales: new ort.Tensor('float32', [config.inference.noise_scale, config.inference.length_scale * 1.18, config.inference.noise_w], [3]),
    };
    if (config.num_speakers > 1) feeds.sid = new ort.Tensor('int64', BigInt64Array.of(0n), [1]);
    const result = await session.run(feeds);
    const output = result.output.data as Float32Array;
    // Piper can leave a long quiet tail on single letters. Keep a short natural pause.
    let end = output.length;
    while (end > 0 && Math.abs(output[end - 1]) < .003) end--;
    const pause = Math.round(config.audio.sample_rate * .14);
    return { samples: new Float32Array(output.slice(0, Math.min(output.length, end + pause))), sampleRate: config.audio.sample_rate };
  };
}

// Inference stays serial in this worker, so typing and animations stay responsive.
let synthesize: Awaited<ReturnType<typeof loadVoice>> | undefined;
let queue = Promise.resolve();
worker.onmessage = ({ data }) => {
  queue = queue.then(async () => {
    if (data.type === 'load') {
      synthesize = await loadVoice(data.language);
      worker.postMessage({ type: 'ready' } satisfies VoiceResponse);
    } else {
      if (!synthesize) throw new Error('Voice is unavailable');
      const audio = await synthesize(data.text);
      worker.postMessage({ type: 'audio', id: data.id, ...audio } satisfies VoiceResponse, [audio.samples.buffer]);
    }
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    worker.postMessage(data.type === 'load' ? { type: 'error', message } : { type: 'speech-error', id: data.id, message });
  });
};
