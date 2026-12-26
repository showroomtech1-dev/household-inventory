import { FAST_TICK_MS } from "../config/constants";
import { env } from "../config/env";
import { runFastTick, runSlowTick } from "./jobs";

/** In-process scheduler. Each tick waits for the last one, so a slow run never overlaps itself. */
export function startScheduler(): () => void {
  if (!env.scheduler.enabled) return () => undefined;
  const timers = new Set<NodeJS.Timeout>();
  const every = (ms: number, firstMs: number, tick: () => Promise<void>) => {
    const schedule = (delay: number) => {
      const timer = setTimeout(() => {
        timers.delete(timer);
        void tick().finally(() => schedule(ms));
      }, delay);
      timers.add(timer);
    };
    schedule(firstMs);
  };
  let stopped = false;
  const guard = (tick: () => Promise<void>) => async () => {
    if (!stopped) await tick();
  };
  every(FAST_TICK_MS, 10_000, guard(runFastTick));
  every(env.scheduler.intervalMinutes * 60_000, 20_000, guard(runSlowTick));
  return () => {
    stopped = true;
    timers.forEach(clearTimeout);
  };
}
