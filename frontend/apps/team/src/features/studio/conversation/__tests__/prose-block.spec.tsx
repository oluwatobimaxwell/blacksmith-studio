import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { ProseBlock } from '../components/prose-block'

describe('ProseBlock', () => {
  it('should show a bare pull request link as the pull request, linking to it', () => {
    render(<ProseBlock text="https://github.com/acme/ledger/pull/321" isTyping={false} />)

    const link = screen.getByRole('link', { name: /acme\/ledger\s*#321/ })
    expect(link).toHaveAttribute('href', 'https://github.com/acme/ledger/pull/321')
  })

  it('should keep a worded link as it was written', () => {
    render(<ProseBlock text="See [the docs](https://example.com/docs)." isTyping={false} />)

    expect(screen.getByRole('link', { name: 'the docs' })).toHaveAttribute('href', 'https://example.com/docs')
  })
})
