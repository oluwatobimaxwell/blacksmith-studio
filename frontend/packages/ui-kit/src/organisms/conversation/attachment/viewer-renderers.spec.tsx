import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { ViewerBody } from './viewer-renderers'
import type { ConversationAttachment } from '../types'

const HTML_FILE: ConversationAttachment = {
  id: 'att_1',
  name: 'report.html',
  url: 'https://files.example.com/report.html',
  mimeType: 'text/html',
  size: 2048,
} as ConversationAttachment

function htmlFrame() {
  render(<ViewerBody attachment={HTML_FILE} kind="html" />)
  return screen.getByTitle('report.html')
}

describe('ViewerBody · uploaded HTML', () => {
  it('should give an uploaded document an opaque origin', () => {
    /* The same rule a canvas lives by: `allow-same-origin` alongside
     * `allow-scripts` is equivalent to no sandbox at all, because the
     * frame can then reach `window.frameElement` and strip its own
     * sandbox attribute. */
    expect(htmlFrame().getAttribute('sandbox')).not.toContain('allow-same-origin')
  })

  it('should not let an uploaded document open a window', () => {
    /* A popup from untrusted content is a phishing surface, and none of
     * the framing chrome around the viewer survives it. */
    expect(htmlFrame().getAttribute('sandbox')).not.toContain('allow-popups')
  })

  it('should withhold forms from a document no policy is backing', () => {
    /* A canvas may submit because its own CSP refuses the submission.
     * An uploaded file is served with headers that are not ours, so
     * there is nothing underneath to catch it. */
    expect(htmlFrame().getAttribute('sandbox')).not.toContain('allow-forms')
  })

  it('should deny every delegatable browser feature', () => {
    expect(htmlFrame().getAttribute('allow')).toBe('')
  })

  it('should send no referrer', () => {
    expect(htmlFrame().getAttribute('referrerpolicy')).toBe('no-referrer')
  })
})
