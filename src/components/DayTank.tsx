import { copy } from '../copy/en';
import { Orca, Sparkle } from './Orca';
import { OrcaFace } from './OrcaFace';

export type DayMood = 'sleepy' | 'happy' | 'tired' | 'puddle';
/** Orca has room to swim while at least this share of the free time is left, after what's done and planned. */
const ROOM_TO_SWIM = 0.2;
/** How Orca feels about the day: nothing planned yet, room to spare, a little left, or more than fits. */
export function dayMood(room: number, done: number, toGo: number): DayMood {
  const free = Math.max(0, room - done) - toGo;
  return room - done - toGo < 0 ? 'puddle' : !done && !toGo ? 'sleepy' : room > 0 && free / room < ROOM_TO_SWIM ? 'tired' : 'happy';
}

/** The face beside Orca's words (see OrcaFace): really sad in a puddle, laughing with room to swim. */
const FACE: Record<DayMood, number> = { puddle: 1, tired: 2, sleepy: 3, happy: 5 };

/** The tank, with Orca saying how it feels in one short line. */
export function OrcaTank({ room, done, toGo }: { room: number; done: number; toGo: number }) {
  const mood = dayMood(room, done, toGo);
  return <>
    <DayTank room={room} done={done} toGo={toGo} />
    <p className="yt-note"><OrcaFace mood={FACE[mood]} size={34} /> <span>{copy.you.orcaSays[mood]}</span></p>
  </>;
}

/**
 * Today's free time as a small tank of water with Orca swimming in it (just for fun, a quick glance).
 * The water is the time your day still has; finishing things drains it. Plenty left → Orca is happy,
 * a little → tired, more planned than fits → a puddle, nothing planned yet → sleepy.
 */
export function DayTank({ room, done, toGo }: { room: number; done: number; toGo: number }) {
  const left = Math.max(0, room - done);                 // the day's time not used yet
  const mood = dayMood(room, done, toGo);
  const level = mood === 'puddle' ? 14 : 14 + (room > 0 ? left / room : 0) * 70;   // % of the tank, never quite empty
  return (
    <div className={`tank mini ${mood}`} aria-hidden="true">
      <div className="tank-water" style={{ height: `${level}%`, ['--free' as string]: `${level}%` }}>
        <svg className="tank-surface" viewBox="0 0 600 12" preserveAspectRatio="none">
          <path d={`M0 6 ${Array.from({ length: 40 }, (_, i) => `Q ${i * 15 + 7.5} ${i % 2 ? 11 : 1} ${(i + 1) * 15} 6`).join(' ')} V 12 H 0 Z`} />
        </svg>
        <span className="tank-bubble t1" /><span className="tank-bubble t3" />
        <span className="tank-orca">
          <span className="tank-flip"><Orca size={30} pose={mood === 'sleepy' ? 'rest' : 'swim'} sleepy={mood === 'sleepy'} /></span>
          {mood === 'happy' && <span className="joy"><Sparkle size={7} /></span>}
        </span>
      </div>
    </div>
  );
}
