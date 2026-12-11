import { describe, expect, it } from 'vitest';
import { isValidNoteText, normalizeNoteText, noteTextMetrics, MAX_NOTE_BYTES, MAX_NOTE_GRAPHEMES } from '../../src/features/quiet-corner/noteLimits';
import { validateNoteText, graphemeLength, utf8Length, NOTE_BYTE_LIMIT, NOTE_GRAPHEME_LIMIT } from '../functions/_shared/quietValidation';

describe('browser and authoritative Edge note contracts', () => {
  it('keeps byte and grapheme limits aligned', () => {
    expect(MAX_NOTE_BYTES).toBe(NOTE_BYTE_LIMIT);
    expect(MAX_NOTE_GRAPHEMES).toBe(NOTE_GRAPHEME_LIMIT);
  });
  const corpus: unknown[] = [null, 42, {}, [], '', ' \n ', '\ud800', '\udc00',
    '平安', 'e\u0301', '  平安\r\n喜樂  ', 'a\rb', '👨‍👩‍👧‍👦', '🇹🇼', '👋🏽',
    '<tag>', 'HTTPS://example.org', 'www.example.org', 'mailto:a@example.org',
    ...Array.from({ length: 32 }, (_, i) => 'a' + String.fromCharCode(i) + 'b'),
    ...[0x7f, 0x80, 0x9f, 0x202a, 0x202e, 0x2066, 0x2069].map(code => 'a' + String.fromCodePoint(code) + 'b'),
    ...['a', '祝', 'e\u0301', '👨‍👩‍👧‍👦', '🇹🇼'].flatMap(unit => [1, 39, 40, 41, 79, 80, 81, 82].map(n => unit.repeat(n))),
    ...[509, 510, 511, 512, 513, 600].map(n => 'a' + '\u0301'.repeat(n))];
  it.each(corpus.map((value, index) => ({ value, index })))('agrees on corpus case $index', ({ value }) => {
    const server = validateNoteText(value);
    expect(isValidNoteText(value)).toBe(server !== undefined);
    if (typeof value === 'string') {
      const normalized = normalizeNoteText(value);
      expect(noteTextMetrics(value)).toEqual({ graphemes: graphemeLength(normalized), bytes: utf8Length(normalized) });
      if (server !== undefined) expect(normalized).toBe(server);
    }
  });
});
