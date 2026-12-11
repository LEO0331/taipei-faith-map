export const MAX_NOTE_GRAPHEMES = 80;
export const MAX_NOTE_BYTES = 1024;

// Keep this normalization and acceptance contract in parity with the authoritative
// Edge validator; the differential corpus tests both independent implementations.
export function normalizeNoteText(value: string): string {
  return value.normalize('NFC').replace(/\r\n?/gu, '\n').trim();
}

export function noteTextMetrics(value: string): { graphemes: number; bytes: number } {
  const content = normalizeNoteText(value);
  // Older clients count code points conservatively; the server remains authoritative.
  const graphemes = typeof Intl.Segmenter === 'function'
    ? [...new Intl.Segmenter('und', { granularity: 'grapheme' }).segment(content)].length
    : Array.from(content).length;
  return { graphemes, bytes: new TextEncoder().encode(content).byteLength };
}

export function isValidNoteText(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const content = normalizeNoteText(value);
  if (!content || /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(content)
    || /\p{Surrogate}/u.test(content) || /[<>]/u.test(content) || /(?:https?:\/\/|www\.|mailto:)/iu.test(content)) return false;
  const metrics = noteTextMetrics(content);
  return metrics.graphemes <= MAX_NOTE_GRAPHEMES && metrics.bytes <= MAX_NOTE_BYTES;
}

export function isQuietNoteId(value: unknown): value is string {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
