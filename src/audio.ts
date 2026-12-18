import type { Language } from './locales';
import { letterName, wordPrompt } from './speech-text';
import type { VoiceRequest, VoiceResponse } from './voice.worker';

export type VoiceStatus = 'idle' | 'loading' | 'ready' | 'fallback';
type VoiceClip = Extract<VoiceResponse, { type: 'audio' }>;
const wordPause = 600;
const spellingPause = 250;

// A single lazy worker keeps the selected language's model warm between dictionaries.
class VoiceModel {
  status: VoiceStatus = 'idle';
  ready = Promise.resolve(false);
  private language?: Language;
  private worker?: Worker;
  private finishLoad?: (ready: boolean) => void;
  private loadTimer?: ReturnType<typeof setTimeout>;
  private requests = new Map<number, (clip?: VoiceClip) => void>();
  private clips = new Map<string, VoiceClip>();
  private nextId = 0;

  constructor(private readonly onStatus: (status: VoiceStatus) => void) {}

  private setStatus(status: VoiceStatus) {
    this.status = status;
    this.onStatus(status);
  }

  private dispose() {
    clearTimeout(this.loadTimer);
    this.worker?.terminate();
    this.worker = undefined;
    this.finishLoad?.(false);
    this.finishLoad = undefined;
    for (const resolve of this.requests.values()) resolve();
    this.requests.clear();
    this.clips.clear();
  }

  private fail(message: string) {
    console.warn('Typebird voice:', message);
    this.dispose();
    this.setStatus('fallback');
  }

  prepare(language: Language) {
    if (this.language === language && this.worker) return;
    this.dispose();
    this.language = language;
    this.ready = new Promise((resolve) => { this.finishLoad = resolve; });
    this.setStatus('loading');
    try {
      const worker = new Worker(new URL('./voice.worker.ts', import.meta.url), { type: 'module' });
      this.worker = worker;
      this.loadTimer = setTimeout(() => this.fail('Voice download timed out'), 90_000);
      worker.onerror = (event) => {
        if (this.worker === worker) this.fail(event.message || 'Voice worker failed');
      };
      worker.onmessage = ({ data }: MessageEvent<VoiceResponse>) => {
        if (this.worker !== worker) return;
        if (data.type === 'ready') {
          clearTimeout(this.loadTimer);
          this.setStatus('ready');
          this.finishLoad?.(true);
          this.finishLoad = undefined;
        } else if (data.type === 'error') {
          this.fail(data.message);
        } else {
          if (data.type === 'speech-error') console.warn('Typebird voice:', data.message);
          this.requests.get(data.id)?.(data.type === 'audio' ? data : undefined);
        }
      };
      worker.postMessage({ type: 'load', language } satisfies VoiceRequest);
    } catch (error) {
      this.fail(String(error));
    }
  }

  async clip(text: string): Promise<VoiceClip | undefined> {
    const cached = this.clips.get(text);
    if (cached) return cached;
    if (!this.worker || this.status !== 'ready') return;
    const id = ++this.nextId;
    return new Promise((resolve) => {
      const timer = setTimeout(() => this.fail('Voice synthesis timed out'), 15_000);
      this.requests.set(id, (clip) => {
        clearTimeout(timer);
        this.requests.delete(id);
        // Repeated letters and the word's second reading are instant after synthesis.
        if (clip) {
          if (this.clips.size >= 128) this.clips.delete(this.clips.keys().next().value!);
          this.clips.set(text, clip);
        }
        resolve(clip);
      });
      this.worker!.postMessage({ type: 'speak', id, text } satisfies VoiceRequest);
    });
  }
}

// Speech and musical feedback share a user-activated audio context.
export class GameAudio {
  private context?: AudioContext;
  private model: VoiceModel;
  private language: Language = 'de';
  private controller = new AbortController();
  private tones = new Set<OscillatorNode>();
  private queue = Promise.resolve();
  private enabled = true;

  constructor(onStatus: (status: VoiceStatus) => void) {
    this.model = new VoiceModel(onStatus);
  }

  get status() { return this.model.status; }
  get hasSystemVoice() { return !!this.browserVoice(); }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (!enabled) this.stop();
  }

  begin(language: Language) {
    this.stop();
    this.language = language;
    if (!this.enabled) return;
    try {
      this.context ??= new AudioContext();
      void this.context.resume().catch(() => {});
    } catch { /* Speech can still work if Web Audio is unavailable. */ }
    this.model.prepare(language);
    // Ask the browser to make its fallback voices available while Piper downloads.
    window.speechSynthesis?.getVoices();
  }

  stop() {
    this.controller.abort();
    for (const tone of this.tones) {
      try { tone.stop(); } catch { /* The note may have just ended. */ }
    }
    this.tones.clear();
    this.controller = new AbortController();
    this.queue = Promise.resolve();
  }

  private note(frequency: number, offset: number, duration: number, volume: number) {
    const context = this.context;
    if (!this.enabled || !context || context.state !== 'running') return;
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain).connect(context.destination);
    this.tones.add(oscillator);
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
    oscillator.onended = () => {
      this.tones.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
  }

  // A quiet pluck for a correct key and two mellow descending notes for a retry.
  key(key: string, correct?: boolean) {
    if (!this.enabled) return;
    if (correct === false) {
      this.note(440, 0, .13, .035);
      this.note(392, .065, .17, .026);
    } else {
      this.note(659.25, 0, .14, .04);
      this.note(1318.5, 0, .06, .009);
    }
    this.enqueue(`${letterName(key, this.language)}.`);
  }

  prompt(word: string) {
    this.stop();
    // Key names queue behind the complete opening prompt, keeping speech intelligible.
    void this.enqueue(wordPrompt(word, this.language));
  }

  complete(word: string): Promise<void> {
    // The bird's cheer is a brief ascending major arpeggio at a low volume.
    this.note(523.25, 0, .28, .045);
    this.note(659.25, .1, .28, .04);
    this.note(783.99, .2, .38, .035);
    const signal = this.controller.signal;
    const reading = this.enqueue(wordPrompt(word, this.language));
    // Let the completed word settle before the next word appears and speaks.
    return this.enabled ? reading.then(() => this.pause(wordPause, signal)) : reading;
  }

  private enqueue(text: string | ReturnType<typeof wordPrompt>): Promise<void> {
    if (!this.enabled) return Promise.resolve();
    const signal = this.controller.signal;
    this.queue = this.queue.then(async () => {
      if (typeof text === 'string') {
        await this.speak(text, signal);
        return;
      }
      await this.speak(text[0], signal);
      await this.pause(wordPause, signal);
      await this.speak(text[1], signal);
      await this.pause(spellingPause, signal);
      await this.speak(text[2], signal);
    }).catch(() => {});
    return this.queue;
  }

  // A real, cancellable silence works consistently with Piper and system voices.
  private pause(duration: number, signal: AbortSignal): Promise<void> {
    if (signal.aborted) return Promise.resolve();
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', finish);
        resolve();
      };
      const timer = setTimeout(finish, duration);
      signal.addEventListener('abort', finish, { once: true });
    });
  }

  private browserVoice() {
    const voices = window.speechSynthesis?.getVoices() ?? [];
    // Keep fallback speech on-device too, using a matching installed system voice.
    return voices.find((voice) => voice.localService && voice.lang.toLowerCase().startsWith(this.language));
  }

  private async speak(text: string, signal: AbortSignal) {
    if (signal.aborted) return;
    const fallback = this.browserVoice();
    // Use the system voice immediately while the neural model is downloading.
    // If no matching system voice exists, wait for Piper without blocking input.
    if (this.model.status === 'loading' && !fallback) {
      await new Promise<void>((resolve) => {
        const finish = () => { signal.removeEventListener('abort', finish); resolve(); };
        signal.addEventListener('abort', finish, { once: true });
        void this.model.ready.then(finish);
      });
    }
    if (signal.aborted) return;
    if (this.model.status === 'ready' && this.context?.state === 'running') {
      const clip = await this.model.clip(text);
      if (signal.aborted) return;
      if (clip) { await this.playClip(clip, signal); return; }
    }
    await this.speakWithBrowser(text, signal);
  }

  private playClip(clip: VoiceClip, signal: AbortSignal): Promise<void> {
    const context = this.context!;
    if (signal.aborted || context.state !== 'running') return Promise.resolve();
    const buffer = context.createBuffer(1, clip.samples.length, clip.sampleRate);
    buffer.copyToChannel(clip.samples, 0);
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = buffer;
    gain.gain.value = .75;
    source.connect(gain).connect(context.destination);
    return new Promise((resolve) => {
      const finish = () => {
        signal.removeEventListener('abort', cancel);
        source.onended = null;
        source.disconnect();
        gain.disconnect();
        resolve();
      };
      const cancel = () => { try { source.stop(); } catch { /* Already ended. */ } finish(); };
      source.onended = finish;
      signal.addEventListener('abort', cancel, { once: true });
      source.start();
    });
  }

  private speakWithBrowser(text: string, signal: AbortSignal): Promise<void> {
    const speech = window.speechSynthesis;
    const voice = this.browserVoice();
    if (!speech || !voice || signal.aborted) return Promise.resolve();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = this.language === 'de' ? 'de-DE' : 'en-US';
    utterance.voice = voice;
    utterance.rate = .82;
    utterance.volume = .75;
    return new Promise((resolve) => {
      const finish = () => {
        clearTimeout(timer);
        signal.removeEventListener('abort', cancel);
        resolve();
      };
      const cancel = () => { speech.cancel(); finish(); };
      const timer = setTimeout(cancel, Math.max(3500, text.length * 260));
      utterance.onend = finish;
      utterance.onerror = finish;
      signal.addEventListener('abort', cancel, { once: true });
      speech.speak(utterance);
    });
  }
}
