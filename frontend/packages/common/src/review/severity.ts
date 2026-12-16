import type { BadgeProps } from '@blacksmith/ui-kit'
import type { ReviewFinding } from '@blacksmith/api'

interface SeverityMeta {
  label: string
  intent: BadgeProps['intent']
  /** Worst first. A reader working through a review is deciding what
   *  to fix, and the model emits findings in whatever order it found
   *  them — which is the order it read the files in, not the order
   *  they matter. */
  rank: number
}

/** How the reviewer's severities read to somebody who has to decide
 *  what to fix first. The words are the reviewer's; the ordering and
 *  the colour are ours. */
const META: Record<string, SeverityMeta> = {
  critical: { label: 'Critical', intent: 'danger', rank: 0 },
  high: { label: 'High', intent: 'danger', rank: 1 },
  medium: { label: 'Medium', intent: 'warning', rank: 2 },
  low: { label: 'Low', intent: 'neutral', rank: 3 },
  info: { label: 'Info', intent: 'neutral', rank: 4 },
}

/** The reviewer's scale as numbers, as some rounds store it: `Severity` in the backend, low to critical. */
const BY_NUMBER = ['low', 'medium', 'high', 'critical']

const UNKNOWN: Omit<SeverityMeta, 'label'> = {
  intent: 'neutral',
  // After everything we recognise. A word we have no rank for is not
  // evidence that it does not matter, only that we cannot place it,
  // so it sits at the end rather than being guessed into the middle.
  rank: 90,
}

export interface SeverityGroup extends SeverityMeta {
  key: string
  findings: ReviewFinding[]
}

export class Severity {
  /** Unrecognised severities keep the reviewer's own word rather than
   *  being flattened to "unknown" — it still means something to a
   *  reader, and inventing a label would not. */
  static describe(raw: string | number | null | undefined): SeverityMeta {
    const key = Severity.key(raw)
    return META[key] ?? { label: String(raw ?? '') || 'Note', ...UNKNOWN }
  }

  /** The word for a severity, whether it came as the word or as its place on the scale. */
  static key(raw: string | number | null | undefined): string {
    const text = String(raw ?? '')
      .trim()
      .toLowerCase()
    return /^\d+$/.test(text) ? (BY_NUMBER[Number(text)] ?? text) : text
  }

  /**
   * The findings, worst first, in bands.
   *
   * Bands rather than one sorted list: the band header carries the
   * severity for everything under it, so a run of six high findings
   * stops repeating the same red chip six times, and a reader who
   * only has time for the critical ones can stop at the second
   * header.
   *
   * Order inside a band is the reviewer's own. They read the change
   * in some order and two findings of equal weight have no better
   * one to be put in.
   */
  static group(findings: ReviewFinding[]): SeverityGroup[] {
    const bands = new Map<string, SeverityGroup>()

    for (const finding of findings) {
      const key = Severity.key(finding.severity) || 'note'
      const band = bands.get(key)
      if (band) {
        band.findings.push(finding)
        continue
      }
      bands.set(key, {
        key,
        ...Severity.describe(finding.severity ?? ''),
        findings: [finding],
      })
    }

    return [...bands.values()].sort((a, b) => a.rank - b.rank)
  }
}
