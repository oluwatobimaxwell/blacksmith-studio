import { WORK_STEP_KINDS, type WorkStep } from '@blacksmith/common'

/** A run's `steps`, which the generated type leaves as `unknown[]`. Re-typed against
 *  `TaskRunSerializer`, with anything unusable dropped rather than shown as a blank row. */
export function asSteps(raw: unknown): WorkStep[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => entry as { seq?: number; line?: string; kind?: string; at?: string | null; ref?: string })
    .map((entry): WorkStep => ({
      seq: entry?.seq ?? 0,
      line: (entry?.line ?? '').trim(),
      kind: WORK_STEP_KINDS.find((kind) => kind === entry?.kind) ?? 'step',
      at: entry?.at ?? null,
      ref: entry?.ref ?? '',
    }))
    .filter((step) => step.line.length > 0)
}
