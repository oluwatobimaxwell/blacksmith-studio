import type { Review } from '../../studio/upload/review.js'
import type { Output } from '../../core/output.js'

/** A review, as lines: the version it replaces, what it asks for, and where it reaches. */
export class ReviewPrinter {
  constructor(private readonly out: Output) {}

  print(review: Review, granted: ReadonlySet<string> = new Set()): void {
    const was = review.installed ? `, replacing ${review.installed.version}` : ', new to the workspace'
    this.out.line(`${review.name} ${review.version} (${review.id})${was}.`)
    if (review.permissions.length === 0) this.out.line('It asks for no data.')
    for (const each of review.permissions) {
      const kind = each.is_optional ? (granted.has(each.scope) ? 'optional, granted' : 'optional') : 'required'
      const fresh = each.is_new ? ', new in this version' : ''
      this.out.line(`  ${each.scope} (${kind}${fresh}): ${each.reason}`)
    }
    if (review.connect.length > 0) this.out.line(`It reaches: ${review.connect.join(', ')}.`)
  }
}
