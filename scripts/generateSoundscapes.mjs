// Original procedural sound design. No recordings, samples, or external packages.
// Run from any directory: node scripts/generateSoundscapes.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const sampleRate = 24000;
const duration = 24;
const length = sampleRate * duration;
const tau = 2 * Math.PI;
const output = new URL('../public/audio/', import.meta.url);
mkdirSync(output, { recursive: true });

function random(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

// Two traversals let the one-pole filter settle into its periodic steady state.
// The resulting buffer wraps continuously, including the filter's memory.
function lowpass(input, cutoff) {
  const result = new Float64Array(length);
  const alpha = 1 - Math.exp(-tau * cutoff / sampleRate);
  let state = 0;
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < length; i++) {
      state += alpha * (input[i] - state);
      result[i] = state;
    }
  }
  return result;
}

function noise(rng) {
  return Float64Array.from({ length }, () => rng() * 2 - 1);
}

function rain() {
  const rng = random(0x7261696e);
  const source = noise(rng);
  const soft = lowpass(source, 1900);
  const body = lowpass(source, 350);
  const result = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const phase = tau * i / length;
    const swell = 0.83 + 0.10 * Math.sin(phase) + 0.06 * Math.sin(phase * 3 + 1.2);
    result[i] = (soft[i] * 0.65 + body[i] * 0.75) * swell;
  }
  // Quiet, softened patter, mixed underneath the continuous rain bed.
  for (let event = 0; event < 360; event++) {
    const start = Math.floor(rng() * length);
    const count = Math.floor(sampleRate * (0.025 + rng() * 0.045));
    const frequency = 650 + rng() * 900;
    const amplitude = 0.008 + rng() * 0.018;
    for (let j = 0; j < count; j++) {
      const position = j / count;
      const envelope = Math.sin(Math.PI * position) ** 2 * Math.exp(-4 * position);
      result[(start + j) % length] += amplitude * envelope * Math.sin(tau * frequency * j / sampleRate);
    }
  }
  return lowpass(result, 2400);
}

function water() {
  const rng = random(0x77617465);
  const source = noise(rng);
  const soft = lowpass(source, 1100);
  const body = lowpass(source, 170);
  const result = new Float64Array(length);
  for (let i = 0; i < length; i++) {
    const phase = tau * i / length;
    const swell = 0.76 + 0.12 * Math.sin(phase * 2) + 0.08 * Math.sin(phase * 5 + 0.8);
    result[i] = (soft[i] * 0.55 + body[i] * 1.1) * swell;
  }
  // Overlapping low bubbling ripples; circular indexing preserves loop tails.
  for (let event = 0; event < 200; event++) {
    const start = Math.floor(rng() * length);
    const seconds = 0.08 + rng() * 0.22;
    const count = Math.floor(sampleRate * seconds);
    const frequency = 180 + rng() * 420;
    const amplitude = 0.015 + rng() * 0.035;
    for (let j = 0; j < count; j++) {
      const t = j / sampleRate;
      const position = j / count;
      const envelope = Math.sin(Math.PI * position) ** 2;
      const phase = tau * frequency * (t - 0.25 * t * t / seconds);
      result[(start + j) % length] += amplitude * envelope * Math.sin(phase);
    }
  }
  return lowpass(result, 1600);
}

function write(name, samples) {
  const mean = samples.reduce((sum, sample) => sum + sample, 0) / length;
  const rms = Math.sqrt(samples.reduce((sum, sample) => sum + (sample - mean) ** 2, 0) / length);
  // Match perceived bed levels without normalizing isolated peaks to full scale.
  const gain = 0.12 / rms;
  const wav = Buffer.alloc(44 + length * 2);
  wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36);
  wav.writeUInt32LE(length * 2, 40);
  let peak = 0;
  let maxDelta = 0;
  const pcm = samples.map(sample => Math.round((sample - mean) * gain * 32767));
  for (let i = 0; i < length; i++) {
    peak = Math.max(peak, Math.abs(pcm[i]));
    maxDelta = Math.max(maxDelta, Math.abs(pcm[i] - pcm[(i + length - 1) % length]));
    if (Math.abs(pcm[i]) >= 32767) throw new Error(`${name}: clipping`);
    wav.writeInt16LE(pcm[i], 44 + i * 2);
  }
  writeFileSync(new URL(`${name}.wav`, output), wav);
  console.log(JSON.stringify({ file: fileURLToPath(new URL(`${name}.wav`, output)), bytes: wav.length,
    seconds: duration, sampleRate, rms: 0.12, peak: peak / 32767,
    seamDelta: Math.abs(pcm[0] - pcm[length - 1]) / 32767,
    maxAdjacentDelta: maxDelta / 32767,
    sha256: createHash('sha256').update(wav).digest('hex') }, null, 2));
}

write('rain', rain());
write('water', water());
