import { createContext, useContext, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Language } from '../../types';
import { SoundscapeEngine } from './soundscapeEngine';
import type { Soundscape } from './soundscapeEngine';
import './soundscape.css';

const STORAGE = 'taipei-faith-map-soundscape';
function preferences(): { track: Soundscape; volume: number } {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? '{}');
    return { track: ['off', 'rain', 'water'].includes(saved.track) ? saved.track : 'off',
      volume: typeof saved.volume === 'number' && Number.isFinite(saved.volume) ? Math.max(0, Math.min(0.5, saved.volume)) : 0.2 };
  } catch { return { track: 'off', volume: 0.2 }; }
}

type Player = {
  track: Soundscape; volume: number; status: 'paused' | 'loading' | 'playing' | 'error';
  select: (track: Soundscape) => void; setVolume: (volume: number) => void; toggle: () => void;
};
const SoundscapeContext = createContext<Player | undefined>(undefined);

export function SoundscapeProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(preferences);
  const [status, setStatus] = useState<Player['status']>('paused');
  const engine = useRef<SoundscapeEngine | undefined>(undefined);
  const request = useRef(0);
  const volume = useRef(settings.volume);
  const pause = () => { ++request.current; engine.current?.stop(); setStatus('paused'); };
  const start = async (track: Soundscape) => {
    if (track === 'off') { pause(); return; }
    const active = ++request.current;
    setStatus('loading');
    try {
      const player = engine.current ??= new SoundscapeEngine();
      const startingVolume = volume.current;
      const started = await player.play(track, startingVolume);
      if (active === request.current && started) {
        if (volume.current !== startingVolume) player.setVolume(volume.current);
        setStatus('playing');
      }
    } catch {
      if (active === request.current) { engine.current?.stop(); setStatus('error'); }
    }
  };
  useEffect(() => {
    try { localStorage.setItem(STORAGE, JSON.stringify(settings)); } catch { /* Playback works without storage. */ }
  }, [settings]);
  useEffect(() => {
    const hidden = () => { if (document.hidden) pause(); };
    const interrupted = () => pause();
    document.addEventListener('visibilitychange', hidden);
    window.addEventListener('pagehide', interrupted);
    return () => {
      ++request.current;
      engine.current?.dispose();
      engine.current = undefined;
      document.removeEventListener('visibilitychange', hidden);
      window.removeEventListener('pagehide', interrupted);
    };
  }, []);
  return <SoundscapeContext.Provider value={{ ...settings, status,
    select: track => {
      setSettings(current => ({ ...current, track }));
      if (track === 'off') pause();
      else if (status === 'playing' || status === 'loading') void start(track);
      else setStatus('paused');
    },
    setVolume: value => {
      volume.current = value;
      setSettings(current => ({ ...current, volume: value }));
      engine.current?.setVolume(value);
    },
    toggle: () => { if (status === 'playing' || status === 'loading') pause(); else void start(settings.track); },
  }}>{children}</SoundscapeContext.Provider>;
}

export function SoundscapePlayer({ language }: { language: Language }) {
  const player = useContext(SoundscapeContext);
  const id = useId();
  if (!player) return null;
  const zh = language === 'zh';
  const active = player.status === 'playing' || player.status === 'loading';
  return <details className="soundscape-player">
    <summary>{zh ? '靜心聲景' : 'Soundscape'} · {player.status === 'playing' ? (zh ? '播放中' : 'Playing') : (zh ? '靜音' : 'Silent')}</summary>
    <div className="soundscape-controls" role="group" aria-label={zh ? '靜心聲景控制' : 'Soundscape controls'}>
      <label htmlFor={`${id}-track`}>{zh ? '聲景' : 'Sound'}</label>
      <select id={`${id}-track`} value={player.track} onChange={event => player.select(event.target.value as Soundscape)}>
        <option value="off">{zh ? '關閉' : 'Off'}</option>
        <option value="rain">{zh ? '柔雨' : 'Soft rain'}</option>
        <option value="water">{zh ? '流水' : 'Flowing water'}</option>
      </select>
      <button type="button" className="text-button" disabled={player.track === 'off'} onClick={player.toggle}>{active ? (zh ? '暫停聲景' : 'Pause soundscape') : (zh ? '播放聲景' : 'Play soundscape')}</button>
      <label htmlFor={`${id}-volume`}>{zh ? '音量' : 'Volume'} {Math.round(player.volume * 100)}%</label>
      <input id={`${id}-volume`} type="range" min="0" max="50" step="1" value={Math.round(player.volume * 100)} onChange={event => player.setVolume(Number(event.target.value) / 100)} />
      <p aria-live="polite" aria-atomic="true">{player.status === 'error' ? (zh ? '無法播放聲景，請再次播放。' : 'Soundscape unavailable. Please try playing again.') : player.status === 'loading' ? (zh ? '正在載入聲景…' : 'Loading soundscape…') : (zh ? '由你選擇播放；切換至背景時暫停。' : 'Play when you choose. Pauses in the background.')}</p>
      <details className="soundscape-credits"><summary>{zh ? '聲音來源與授權' : 'Audio credits'}</summary>
        <p>{zh ? '本站原創合成的自然意象聲景，非實地或宗教儀式錄音。柔雨與流水音檔以 CC0 1.0 釋出。' : 'Original synthesized nature-inspired soundscapes by Taipei Faith Map, not location or religious ceremony recordings. Soft rain and Flowing water audio are dedicated under CC0 1.0.'} <a href="https://creativecommons.org/publicdomain/zero/1.0/">CC0 1.0</a></p>
      </details>
    </div>
  </details>;
}
