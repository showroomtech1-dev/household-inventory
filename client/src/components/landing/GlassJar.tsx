import { useId } from "react"

export interface JarLook {
  fill: string
  w: number
  h: number
}
const BASE = 140

/** A storage jar standing on the bottom edge of its box, on a deep background. Empty ones are drawn with a broken outline. */
export function GlassJar({ fill, w, h, level }: JarLook & { level: number }) {
  const clip = useId()
  const x = 60 - w / 2
  const top = BASE - h
  const [innerY, innerH] = [top + 20, h - 26]
  return (
    <svg viewBox="0 0 120 140" className="block w-full" aria-hidden>
      <clipPath id={clip}>
        <rect x={x + 6} y={innerY} width={w - 12} height={innerH} rx={10} />
      </clipPath>
      <rect x={x} y={top + 14} width={w} height={h - 14} rx={16} fill="#fdf4f7" fillOpacity={0.1} />
      <g clipPath={`url(#${clip})`}>
        <rect x={x + 6} y={innerY} width={w - 12} height={innerH} fill={fill} className="animate-jar-fill transition-transform duration-500 ease-out" style={{ transform: `translateY(${(1 - level) * innerH}px)` }} />
      </g>
      <rect x={x + w - 17} y={innerY + 8} width={5} height={innerH * 0.5} rx={2.5} fill="#fff" fillOpacity={0.35} />
      <rect x={x} y={top + 14} width={w} height={h - 14} rx={16} fill="none" stroke="#fdf4f7" strokeOpacity={0.8} strokeWidth={2.5} strokeDasharray={level ? undefined : "7 6"} />
      <rect x={x + 8} y={top} width={w - 16} height={11} rx={3.5} fill="#fdf4f7" />
    </svg>
  )
}
