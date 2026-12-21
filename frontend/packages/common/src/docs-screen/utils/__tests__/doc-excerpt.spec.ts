import { describe, expect, it } from 'vitest'
import type { ProjectDocument } from '@blacksmith/api'
import { docExcerpt } from '../doc-excerpt'

const doc = (over: Partial<ProjectDocument>) =>
  ({ title: 'Webhooks', body: '', summary: '', ...over }) as ProjectDocument

describe('docExcerpt', () => {
  it('should read as plain lines, without the markdown', () => {
    const body = '# Webhooks\n\n## The problem\n\nStripe sends **twice**, see [the log](https://x.test).\n\n- Save `id`'

    expect(docExcerpt(doc({ body }))).toBe('The problem\nStripe sends twice, see the log.\nSave id')
  })

  it('should keep a table to its words', () => {
    expect(docExcerpt(doc({ body: '| Step | Takes |\n| --- | --- |\n| Save | 8 ms |' }))).toBe(
      'Step  Takes\nSave  8 ms',
    )
  })

  it('should fall back to the summary, then to nothing', () => {
    expect(docExcerpt(doc({ summary: 'Three numbers.' }))).toBe('Three numbers.')
    expect(docExcerpt(doc({}))).toBe('')
  })
})
