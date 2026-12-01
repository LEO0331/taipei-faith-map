// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SoundscapePlayer, SoundscapeProvider } from './SoundscapePlayer';
import { SoundscapeEngine } from './soundscapeEngine';

const sources: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; loop: boolean }[] = [];
const resume = vi.fn(async (): Promise<void> => undefined);
const close = vi.fn(async () => undefined);
const decode = vi.fn(async () => ({ duration: 24 }));
let contexts = 0;
class MockAudioContext {
  state = 'running'; currentTime = 0; destination = {};
  constructor() { contexts++; }
  resume = resume; close = close; decodeAudioData = decode;
  createBufferSource() {
    const source = { start: vi.fn(), stop: vi.fn(), connect: vi.fn(), disconnect: vi.fn(), loop: false, buffer: null, onended: null };
    sources.push(source);
    source.connect.mockImplementation((gain: unknown) => gain);
    return source;
  }
  createGain() {
    return { connect: vi.fn(), disconnect: vi.fn(), gain: { value: 0.2, setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() } };
  }
}
beforeEach(() => {
  localStorage.clear(); sources.length = 0; contexts = 0;
  vi.clearAllMocks();
  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) })));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });
function player() { return render(<SoundscapeProvider><SoundscapePlayer language="en" /></SoundscapeProvider>); }
function select(track = 'rain') { fireEvent.change(screen.getByLabelText('Sound'), { target: { value: track } }); }

it('stays silent without requests on first load and with restored preferences', () => {
  localStorage.setItem('taipei-faith-map-soundscape', JSON.stringify({ track: 'water', volume: 0.3 }));
  player();
  expect((screen.getByLabelText('Sound') as HTMLSelectElement).value).toBe('water');
  expect(screen.getByRole('button', { name: 'Play soundscape' })).toBeTruthy();
  expect(contexts).toBe(0); expect(fetch).not.toHaveBeenCalled();
});

it('shares playback between views, pauses in background, and never auto-resumes', async () => {
  const view = render(<SoundscapeProvider><SoundscapePlayer language="en" /><SoundscapePlayer language="zh" /></SoundscapeProvider>);
  select(); fireEvent.click(screen.getByRole('button', { name: 'Play soundscape' }));
  await screen.findByRole('button', { name: 'Pause soundscape' });
  expect(screen.getByRole('button', { name: '暫停聲景' })).toBeTruthy();
  expect(contexts).toBe(1); expect(sources).toHaveLength(1); expect(sources[0].loop).toBe(true);
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  fireEvent(document, new Event('visibilitychange'));
  expect(screen.getByRole('button', { name: 'Play soundscape' })).toBeTruthy();
  expect(sources[0].stop).toHaveBeenCalled();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  fireEvent(document, new Event('visibilitychange'));
  expect(sources).toHaveLength(1);
  view.unmount(); expect(close).toHaveBeenCalledOnce();
});

it('does not let a late download start after Pause or Off', async () => {
  let resolve!: (value: Response) => void;
  vi.mocked(fetch).mockImplementation(() => new Promise(done => { resolve = done; }) as Promise<Response>);
  player(); select(); fireEvent.click(screen.getByRole('button', { name: 'Play soundscape' }));
  await waitFor(() => expect(fetch).toHaveBeenCalledOnce());
  select('off');
  await act(async () => resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) } as Response));
  expect(sources).toHaveLength(0);
  expect(screen.getByRole('button', { name: 'Play soundscape' }).hasAttribute('disabled')).toBe(true);
});

it('shows a recoverable error on load failure and retries on a fresh gesture', async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
  player(); select(); fireEvent.click(screen.getByRole('button', { name: 'Play soundscape' }));
  await screen.findByText('Soundscape unavailable. Please try playing again.');
  fireEvent.click(screen.getByRole('button', { name: 'Play soundscape' }));
  await screen.findByRole('button', { name: 'Pause soundscape' });
  expect(sources).toHaveLength(1);
});

it('switches loops while playing, reuses decoded assets, and saves volume without autoplay state', async () => {
  player(); select(); fireEvent.click(screen.getByRole('button', { name: 'Play soundscape' }));
  await screen.findByRole('button', { name: 'Pause soundscape' });
  select('water'); await waitFor(() => expect(sources).toHaveLength(2));
  expect(sources[0].stop).toHaveBeenCalled();
  await screen.findByRole('button', { name: 'Pause soundscape' });
  select('rain'); await waitFor(() => expect(sources).toHaveLength(3));
  expect(fetch).toHaveBeenCalledTimes(2);
  fireEvent.change(screen.getByRole('slider'), { target: { value: '35' } });
  expect(JSON.parse(localStorage.getItem('taipei-faith-map-soundscape')!)).toEqual({ track: 'rain', volume: 0.35 });
});

it('cancels pending context resume before any asset request', async () => {
  let finish!: () => void;
  resume.mockImplementationOnce(() => new Promise<void>(done => { finish = done; }));
  const engine = new SoundscapeEngine();
  const pending = engine.play('rain', 0.2);
  engine.stop(); finish();
  expect(await pending).toBe(false); expect(fetch).not.toHaveBeenCalled();
  engine.dispose();
});

it('survives malformed or unavailable preference storage', () => {
  localStorage.setItem('taipei-faith-map-soundscape', 'null');
  const view = player();
  expect((screen.getByLabelText('Sound') as HTMLSelectElement).value).toBe('off');
  view.unmount();
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
  player(); expect(contexts).toBe(0);
});
