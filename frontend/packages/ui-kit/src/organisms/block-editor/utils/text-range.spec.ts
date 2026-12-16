import { describe, expect, it } from 'vitest'
import { textRangeIn } from './text-range'

describe('textRangeIn', () => {
  it('should find text that runs across formatted pieces', () => {
    const block = document.createElement('div')
    block.innerHTML = 'Take the <strong>top ticket</strong> that nobody owns.'

    expect(textRangeIn(block, 'top ticket that nobody')?.toString()).toBe('top ticket that nobody')
  })

  it('should find nothing when the text is gone', () => {
    const block = document.createElement('div')
    block.textContent = 'Something else'

    expect(textRangeIn(block, 'nobody owns')).toBeNull()
  })

  it('should find text only inside the passage it is given', () => {
    const block = document.createElement('div')
    block.textContent = 'Ask the team. Later, ask the team again.'

    const range = textRangeIn(block, 'the team', 'Later, ask the team again.')

    expect(range?.startOffset).toBe('Ask the team. Later, ask '.length)
  })
})
