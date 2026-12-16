import { describe, expect, it } from 'vitest'
import type { Block } from '@blocknote/core'
import { blockContent, firstChangedBlock } from './first-changed-block'

const block = (id: string, text: string) =>
  ({
    id,
    type: 'paragraph',
    props: {},
    content: [{ type: 'text', text, styles: {} }],
    children: [],
  }) as unknown as Block

describe('firstChangedBlock', () => {
  it('should find the first block whose words changed, whatever its id', () => {
    const before = [block('a', 'One'), block('b', 'Two')].map(blockContent)

    expect(firstChangedBlock(before, [block('x', 'One'), block('y', 'Two, longer')])).toBe('y')
  })

  it('should point at a block added at the end', () => {
    const before = [block('a', 'One')].map(blockContent)

    expect(firstChangedBlock(before, [block('a', 'One'), block('b', 'Two')])).toBe('b')
  })

  it('should point at the last block when the end was taken away', () => {
    const before = [block('a', 'One'), block('b', 'Two')].map(blockContent)

    expect(firstChangedBlock(before, [block('a', 'One')])).toBe('a')
  })

  it('should find nothing when nothing changed', () => {
    const before = [block('a', 'One')].map(blockContent)

    expect(firstChangedBlock(before, [block('z', 'One')])).toBeNull()
  })
})
