import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { LearningSuggestionCard } from './learning-suggestion-card'
import type { ConversationLearningResource, ConversationLearningSuggestion } from '../types'

const RESOURCES: ConversationLearningResource[] = [
  {
    id: 'r1',
    title: 'Idempotency in 10 minutes',
    url: 'https://youtube.test/watch?v=1',
    kind: 'video',
    minutes: 10,
  },
  {
    id: 'r2',
    title: 'Designing safe retries',
    url: 'https://blog.test/retries',
    kind: 'article',
    minutes: 6,
  },
]

const TOPIC: ConversationLearningSuggestion = {
  id: 's1',
  label: 'Idempotency',
  reason: 'You said the second write wins. That is the bit that bites.',
  resources: RESOURCES,
  topicHref: '/learning/backend/topics/t1',
}

const EXTERNAL: ConversationLearningSuggestion = {
  id: 's2',
  label: 'Bind mounts',
  reason: 'Your container sees a different file than your laptop does.',
  resources: RESOURCES.slice(0, 1),
}

describe('LearningSuggestionCard', () => {
  it('should show the subject and the reason it was raised', () => {
    render(<LearningSuggestionCard suggestion={TOPIC} />)

    expect(screen.getByText('Idempotency')).toBeInTheDocument()
    // The reason is the payload — the label alone is trivia.
    expect(screen.getByText(/the second write wins/i)).toBeInTheDocument()
  })

  it('should list every place they can go and learn it', () => {
    render(<LearningSuggestionCard suggestion={TOPIC} />)

    expect(screen.getByRole('link', { name: /idempotency in 10 minutes/i })).toHaveAttribute(
      'href',
      'https://youtube.test/watch?v=1',
    )
    expect(screen.getByRole('link', { name: /designing safe retries/i })).toHaveAttribute(
      'href',
      'https://blog.test/retries',
    )
  })

  it('should open every resource away from the app', () => {
    render(<LearningSuggestionCard suggestion={EXTERNAL} />)

    const link = screen.getByRole('link', { name: /idempotency in 10/i })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'))
  })

  it('should say what each one is and how long it takes', () => {
    /* "Twelve minutes" and "a 400-page manual" are different offers. */
    render(<LearningSuggestionCard suggestion={TOPIC} />)

    expect(screen.getByText('Video · 10 min')).toBeInTheDocument()
    expect(screen.getByText('Article · 6 min')).toBeInTheDocument()
  })

  it('should offer the topic page when the subject has one', () => {
    render(<LearningSuggestionCard suggestion={TOPIC} />)

    expect(screen.getByRole('link', { name: /see the full topic/i })).toHaveAttribute(
      'href',
      '/learning/backend/topics/t1',
    )
  })

  it('should not offer a topic page to a subject that has none', () => {
    render(<LearningSuggestionCard suggestion={EXTERNAL} />)

    expect(screen.queryByRole('link', { name: /see the full topic/i })).not.toBeInTheDocument()
  })

  it('should not offer a way to dismiss it', () => {
    /* Not taking it is how you decline, and the backend reads that
       silence as a cooldown. */
    render(<LearningSuggestionCard suggestion={TOPIC} />)

    expect(screen.queryByRole('button', { name: /dismiss|not relevant|no thanks/i })).not.toBeInTheDocument()
  })

  it('should still read as a note when nothing was found', () => {
    render(<LearningSuggestionCard suggestion={{ ...EXTERNAL, resources: [] }} />)

    expect(screen.getByText('Bind mounts')).toBeInTheDocument()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })
})
