import type { PreviewVerdict } from './preview-verdict'

/** What a preview check found, as one sentence under its card's title. */
export function previewVerdictLine(verdict: PreviewVerdict): string {
  switch (verdict.kind) {
    case 'none':
      return verdict.text
    case 'shown':
      return `It answered ${verdict.status}, and the studio can show it in Previews.`
    case 'down':
      return `It did not answer: ${verdict.reason}.`
    case 'refused':
      return `It answered ${verdict.status}, but tells browsers not to show it inside the studio:`
  }
}
