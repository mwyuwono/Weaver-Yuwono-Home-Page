export interface EntranceContext {
  /** Milliseconds the visitor has been looking at the static photo (since navigation) when WebGL became ready. */
  waitedMs: number;
  /** How far the hero has already been scrolled, 0 (page top) to 1 (hero gone). */
  scrollProgress: number;
}

/**
 * Where to start the 1.35 s entrance (dolly-in plus rack focus).
 * 0 = play it all, 1 = skip it and appear at rest, in between = join partway.
 */
export function entranceStart({ waitedMs, scrollProgress }: EntranceContext): number {
  // Currently always plays in full.
  return 0;
}
