import { gradient } from '../lib/types'

const SUNS = ['#FDE68A', '#FFFFFF', '#FBCFE8', '#BFDBFE', '#FED7AA', '#DDD6FE']
const HILLS = [
  ['#F59E0B', '#EA580C'],
  ['#6366F1', '#4338CA'],
  ['#10B981', '#0F766E'],
  ['#EC4899', '#BE185D'],
  ['#84CC16', '#15803D'],
  ['#8B5CF6', '#6D28D9'],
]

/**
 * Sahna uchun yengil illyustratsiya (demo kadr). Haqiqiy AI rasm ulanganda
 * shu komponent o'rniga <img> qo'yiladi.
 */
export function SceneArt({ seed, initials = [], className = '', moving = false }: { seed: number; initials?: string[]; className?: string; moving?: boolean }) {
  const i = ((seed % 6) + 6) % 6
  const [h1, h2] = HILLS[i]
  const sunX = 20 + ((seed * 37) % 60)
  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative '}overflow-hidden bg-gradient-to-br ${gradient(seed)} ${className}`} aria-hidden>
      <svg viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice" className={`absolute inset-0 w-full h-full ${moving ? 'animate-kenburns' : ''}`}>
        <circle cx={sunX} cy="24" r="11" fill={SUNS[i]} opacity="0.9" />
        <path d={`M0 70 Q 40 ${48 + (seed % 9)} 80 66 T 160 60 V90 H0 Z`} fill={h1} opacity="0.55" />
        <path d={`M0 78 Q 50 ${62 + (seed % 7)} 100 76 T 160 72 V90 H0 Z`} fill={h2} opacity="0.75" />
        {seed % 3 === 0 && (
          <g fill="#ffffff" opacity="0.75">
            <ellipse cx={120 - (seed % 30)} cy="18" rx="12" ry="4" />
            <ellipse cx={128 - (seed % 30)} cy="15" rx="7" ry="4" />
          </g>
        )}
      </svg>
      {initials.length > 0 && (
        <div className="absolute inset-x-0 bottom-[34%] flex justify-center gap-[6%]">
          {initials.slice(0, 3).map((c, k) => (
            <span
              key={k}
              className="grid place-items-center rounded-full bg-white/85 text-stone-700 font-extrabold shadow-sm"
              style={{ width: '17%', aspectRatio: '1', fontSize: 'clamp(9px, 2.2vw, 22px)' }}
            >
              {c}
            </span>
          ))}
        </div>
      )}
    </div>
  )
}
