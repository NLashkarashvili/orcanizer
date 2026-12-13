import { Orca, Sparkle } from './Orca';

/**
 * Today's free time as a small tank of water with Orca swimming in it (just for fun, a quick glance).
 * The water is the time your day still has; finishing things drains it. Plenty left → Orca is happy,
 * a little → tired, more planned than fits → a puddle, nothing planned yet → sleepy.
 */
export function DayTank({ room, done, toGo }: { room: number; done: number; toGo: number }) {
  const left = Math.max(0, room - done);                 // the day's time not used yet
  const free = left - toGo;                              // after what's still planned
  const mood = free < 0 ? 'puddle' : !done && !toGo ? 'sleepy' : room > 0 && free / room < 0.15 ? 'tired' : 'happy';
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
