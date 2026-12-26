/** Round axis steps (1, 2 or 5 times a power of ten) covering 0 to max, or min to max when `min` is given. */
export function niceTicks(max: number, count = 4, min = 0): number[] {
  if (max <= min) return min === 0 ? [0, 1] : [min * 0.9, min * 1.1]
  const rough = (max - min) / count
  const power = 10 ** Math.floor(Math.log10(rough))
  const step = [1, 2, 5, 10].map((m) => m * power).find((s) => s >= rough)!
  const first = Math.floor(min / step) * step
  const ticks: number[] = []
  for (let i = 0; ; i++) {
    const tick = Number((first + i * step).toPrecision(12))
    ticks.push(tick)
    if (tick >= max) return ticks
  }
}
