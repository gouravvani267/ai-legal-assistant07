/**
 * Smooths streamed AI chunks into a steady character-by-character "typing" effect.
 * Push tokens as they arrive; the writer drains them at a fixed cadence via rAF.
 */
export function createTypewriter(
  onChar: (next: string) => void,
  opts: { charsPerSecond?: number } = {}
) {
  const cps = opts.charsPerSecond ?? 35;
  let pending = "";
  let rafId: number | null = null;
  let lastTick = 0;
  let leftover = 0;
  let flushAll = false;
  let donePromise: { resolve: () => void } | null = null;

  const tick = (now: number) => {
    rafId = null;
    if (!lastTick) lastTick = now;
    const dt = (now - lastTick) / 1000;
    lastTick = now;

    let allow = flushAll ? pending.length : Math.floor(leftover + dt * cps);
    leftover = flushAll ? 0 : leftover + dt * cps - allow;
    if (allow > pending.length) allow = pending.length;

    if (allow > 0) {
      const slice = pending.slice(0, allow);
      pending = pending.slice(allow);
      onChar(slice);
    }

    if (pending.length > 0) {
      rafId = requestAnimationFrame(tick);
    } else {
      lastTick = 0;
      leftover = 0;
      if (flushAll && donePromise) {
        const d = donePromise;
        donePromise = null;
        d.resolve();
      }
    }
  };

  return {
    push(text: string) {
      if (!text) return;
      pending += text;
      if (rafId == null) rafId = requestAnimationFrame(tick);
    },
    /** Reveal any remaining buffered text immediately. */
    flush(): Promise<void> {
      flushAll = true;
      if (pending.length === 0) return Promise.resolve();
      return new Promise<void>((resolve) => {
        donePromise = { resolve };
        if (rafId == null) rafId = requestAnimationFrame(tick);
      });
    },
    cancel() {
      if (rafId != null) cancelAnimationFrame(rafId);
      rafId = null;
      pending = "";
    },
  };
}