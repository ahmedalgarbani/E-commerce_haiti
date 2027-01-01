import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface Chime {
  isOn: boolean;
}

/** Each device decides for itself: the kitchen's tablet rings, the manager's phone may not. */
export const useChime = create<Chime>()(persist((): Chime => ({ isOn: true }), { name: 'order-chime', skipHydration: true }));

let audio: AudioContext | null = null;

/** Browsers allow sound only after the person has touched the page once. */
export function allowSound(): void {
  audio ??= new AudioContext();
  void audio.resume();
}

const NOTES = [659.25, 987.77, 1318.51];

/** Three strokes of a small bell, twice. */
export function playChime(): void {
  if (audio?.state !== 'running') return;
  const start = audio.currentTime + 0.05;
  for (const round of [0, 0.95]) {
    NOTES.forEach((frequency, i) => strike(audio!, frequency, start + round + i * 0.16));
  }
}

function strike(context: AudioContext, frequency: number, at: number): void {
  const volume = context.createGain();
  volume.gain.setValueAtTime(0.0001, at);
  volume.gain.exponentialRampToValueAtTime(0.32, at + 0.012);
  volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.9);
  volume.connect(context.destination);
  // The second partial is what makes it a bell and not a whistle.
  for (const [partial, share] of [[1, 1], [2.76, 0.22]] as const) {
    const tone = context.createOscillator();
    const level = context.createGain();
    tone.frequency.value = frequency * partial;
    level.gain.value = share;
    tone.connect(level).connect(volume);
    tone.start(at);
    tone.stop(at + 1);
  }
}
