import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CommandInput } from './command-input'

describe('CommandInput', () => {
  it('should highlight the command the text starts with', () => {
    render(
      <CommandInput
        aria-label="Ask"
        value="/write-artifact A spec"
        onChange={() => {}}
        command={{ text: '/write-artifact', title: 'Write an artifact', description: 'Saved to Artifacts' }}
      />,
    )

    expect(screen.getByText('/write-artifact')).toBeInTheDocument()
    expect(screen.getByLabelText('Ask')).toHaveValue('/write-artifact A spec')
  })

  it('should draw nothing over text without the command', () => {
    render(
      <CommandInput
        aria-label="Ask"
        value="Write a spec"
        onChange={() => {}}
        command={{ text: '/write-artifact', title: 'Write an artifact', description: 'Saved to Artifacts' }}
      />,
    )

    expect(screen.queryByText('/write-artifact')).not.toBeInTheDocument()
  })
})
