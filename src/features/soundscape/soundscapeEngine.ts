import { getPublicAssetPath } from '../../utils/assets';

export type Soundscape = 'off' | 'rain' | 'water';
const FADE = 0.6;

function hold(parameter: AudioParam, time: number) {
  if (typeof parameter.cancelAndHoldAtTime === 'function') parameter.cancelAndHoldAtTime(time);
  else {
    const value = parameter.value;
    parameter.cancelScheduledValues(time);
    parameter.setValueAtTime(value, time);
  }
}

/** Created only by a play gesture. No media, network or AudioContext on page load. */
export class SoundscapeEngine {
  private context?: AudioContext;
  private current?: { source: AudioBufferSourceNode; gain: GainNode };
  private cache = new Map<string, AudioBuffer>();
  private request = 0;
  private abort?: AbortController;

  async play(track: Exclude<Soundscape, 'off'>, volume: number) {
    this.stop();
    const request = this.request;
    const context = this.context ??= new AudioContext();
    // Resume synchronously within the visitor's gesture, before any fetch.
    await context.resume();
    if (request !== this.request) return false;
    if (context.state !== 'running') throw new Error('Audio is unavailable');
    let buffer = this.cache.get(track);
    if (!buffer) {
      const abort = this.abort = new AbortController();
      const response = await fetch(getPublicAssetPath(`audio/${track}.wav`, import.meta.env.BASE_URL), { signal: abort.signal });
      if (!response.ok) throw new Error('Soundscape could not load');
      buffer = await context.decodeAudioData(await response.arrayBuffer());
      if (request !== this.request) return false;
      this.cache.set(track, buffer);
    }
    if (request !== this.request) return false;
    const source = context.createBufferSource(), gain = context.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(volume, context.currentTime + FADE);
    source.connect(gain).connect(context.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    this.current = { source, gain };
    source.start();
    return true;
  }

  setVolume(volume: number) {
    if (!this.current || !this.context) return;
    const parameter = this.current.gain.gain;
    hold(parameter, this.context.currentTime);
    parameter.linearRampToValueAtTime(volume, this.context.currentTime + 0.1);
  }

  stop() {
    ++this.request;
    this.abort?.abort();
    this.abort = undefined;
    if (this.current && this.context) {
      const { source, gain } = this.current;
      hold(gain.gain, this.context.currentTime);
      gain.gain.linearRampToValueAtTime(0, this.context.currentTime + FADE);
      source.stop(this.context.currentTime + FADE);
      this.current = undefined;
    }
  }

  dispose() {
    this.stop();
    void this.context?.close();
    this.context = undefined;
    this.cache.clear();
  }
}
