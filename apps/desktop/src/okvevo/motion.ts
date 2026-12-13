/**
 * OkVevo motion tokens (DESIGN-OKVEVO §6) for `motion/react` callers.
 * CSS mirrors live in `okvevo.css` as `--okvevo-ease-*` / `--okvevo-dur-*`.
 */
export const okvevoEase = {
  out: [0.16, 1, 0.3, 1] as const,
  move: [0.3, 0.7, 0.2, 1] as const,
  in: [0.4, 0, 1, 1] as const
}

/** Durations in seconds (Motion API). */
export const okvevoDur = {
  instant: 0,
  fast: 0.12,
  base: 0.18,
  slow: 0.24,
  page: 0.32
} as const
