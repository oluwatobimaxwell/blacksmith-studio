import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { docsMessage } from '@blacksmith/common/docs-screen'
import { OpenArtifactContext } from '../../composer/components/open-artifact-context'
import { OwnerBubble } from '../components/owner-bubble'

const BODY = docsMessage(
  [
    { key: 'd-1', title: 'Project plan', to: '/w-1/projects/p-1/docs/d-1' },
    { key: 'd-3', title: 'Setup', to: '/w-1/projects/p-1/docs/d-3' },
  ],
  'Follow these',
)

describe('OwnerBubble with artifacts', () => {
  it('should show the artifacts handed on as cards above the words, each opening in the Artifacts tab', async () => {
    const open = vi.fn()
    render(
      <OpenArtifactContext.Provider value={open}>
        <OwnerBubble label="You" body={BODY} />
      </OpenArtifactContext.Provider>,
    )

    expect(screen.getByText('Follow these')).toBeInTheDocument()
    expect(screen.queryByText(/About these docs/)).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Open Project plan' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open Setup' }))

    expect(open.mock.calls).toEqual([['doc:d-1'], ['doc:d-3']])
  })
})
