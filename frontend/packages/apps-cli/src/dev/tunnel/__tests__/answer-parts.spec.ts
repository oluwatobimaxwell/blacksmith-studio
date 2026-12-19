import { answerParts, PART_SIZE } from '../answer-parts.js'

describe('answerParts', () => {
  it('should send a small answer as it is', () => {
    expect(answerParts('r1', { status: 200, content_type: 'text/plain', body: 'aGk=' })).toEqual([
      { type: 'answer', id: 'r1', status: 200, content_type: 'text/plain', body: 'aGk=' },
    ])
  })

  it('should send a big body in parts, in order, that join back to it', () => {
    const body = 'a'.repeat(PART_SIZE) + 'b'.repeat(PART_SIZE) + 'c'
    const parts = answerParts('r1', { status: 200, content_type: 'text/javascript', body }) as {
      body: string
      parts: number
    }[]

    expect(parts).toHaveLength(3)
    expect(parts.every((part) => part.parts === 3)).toBe(true)
    expect(parts.map((part) => part.body).join('')).toBe(body)
  })
})
