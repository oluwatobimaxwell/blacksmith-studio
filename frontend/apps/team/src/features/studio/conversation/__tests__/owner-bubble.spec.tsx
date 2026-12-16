import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { screen } from '@testing-library/react'
import { useLocation } from 'react-router-dom'
import { render } from '@blacksmith/test-utils'
import { OpenCodeContext } from '../../code/components/code-comments/open-code-context'
import { OwnerBubble } from '../components/owner-bubble'
import { formatMessage } from '../../composer/utils/code-references'
import { threatsMessage } from '../../composer/utils/threats-message'

vi.mock('@/api/hooks/search', () => ({ useLinkSearch: () => ({ data: undefined }) }))

function Address() {
  return <output aria-label="Address">{useLocation().search}</output>
}

describe('OwnerBubble', () => {
  it('should show the code a message points at above its words', () => {
    const body = formatMessage(
      [
        { kind: 'path', path: 'src/api', isFolder: true },
        {
          kind: 'lines',
          path: 'src/api/limits.ts',
          side: 'new',
          start: 12,
          end: 12,
          code: 'const limit = 20',
          note: 'Read it from settings',
        },
      ],
      'Then push it.',
    )

    render(<OwnerBubble label="You · 10:08 AM" body={body} />)

    expect(screen.getByText('api/')).toBeInTheDocument()
    expect(screen.getByText('limits.ts')).toBeInTheDocument()
    expect(screen.getByText('L12')).toBeInTheDocument()
    expect(screen.getByText('Read it from settings')).toBeInTheDocument()
    expect(screen.getByText('Then push it.')).toBeInTheDocument()
    expect(screen.queryByText(/On `src/)).not.toBeInTheDocument()
  })

  it('should show a plain message as it was written', () => {
    render(<OwnerBubble label="You" body="Add the logout button" />)

    expect(screen.getByText('Add the logout button')).toBeInTheDocument()
  })

  it('should open a file it points at in the code', async () => {
    const openCode = vi.fn()
    const body = formatMessage(
      [
        { kind: 'path', path: 'src/app.ts', isFolder: false },
        { kind: 'lines', path: 'src/api/limits.ts', side: 'new', start: 3, end: 3, code: 'x', note: '' },
      ],
      'Look',
    )
    render(
      <OpenCodeContext.Provider value={openCode}>
        <OwnerBubble label="You" body={body} />
      </OpenCodeContext.Provider>,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Open src/app.ts' }))
    await userEvent.click(screen.getByRole('button', { name: 'Open src/api/limits.ts' }))

    expect(openCode.mock.calls).toEqual([['src/app.ts'], ['src/api/limits.ts', 3]])
  })

  it('should show the threats a message hands over as a card, each opening in the drawer', async () => {
    const xlsx = {
      key: 'lock|xlsx',
      title: 'xlsx',
      severity: 'High',
      color: 'ember.500',
      where: 'frontend/package-lock.json',
      findingIds: ['f-1', 'f-2'],
    }
    render(
      <>
        <OwnerBubble label="You" body={threatsMessage([xlsx], 'fix this')} />
        <Address />
      </>,
    )

    expect(screen.getByText('1 threat to fix')).toBeInTheDocument()
    expect(screen.getByText('2 issues')).toBeInTheDocument()
    expect(screen.getByText('fix this')).toBeInTheDocument()
    expect(screen.queryByText(/findings f-1/)).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Open threat xlsx' }))

    expect(screen.getByLabelText('Address')).toHaveTextContent('?threat=f-1')
  })

  it('should show a ticket handed on as a card that opens it, with the words added under it', () => {
    const body = [
      'Work on S1-003: Upgrade tinypool\nTicket t-3 on sprint s-1',
      'Upgrade tinypool to 2.1.2.',
      'Run the tests for what you change, then open a pull request.',
      'Keep the lockfile otherwise as it is.',
    ].join('\n\n')
    render(<OwnerBubble label="You" body={body} />)

    expect(screen.getByText('Upgrade tinypool')).toBeInTheDocument()
    expect(screen.getByText('Upgrade tinypool to 2.1.2.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open S1-003' }).getAttribute('href')).toContain('/sprints/s-1/tasks/t-3')
    expect(screen.getByText('Keep the lockfile otherwise as it is.')).toBeInTheDocument()
    expect(screen.queryByText(/Run the tests/)).not.toBeInTheDocument()
  })

  it('should show an option picked on a question as that option, not as "I choose"', () => {
    render(<OwnerBubble label="You · 11:54 AM" body="I choose: Leave it to CI" />)

    expect(screen.getByText('Leave it to CI')).toBeInTheDocument()
    expect(screen.queryByText(/I choose/)).not.toBeInTheDocument()
  })

  it('should send a message again from under it', async () => {
    const onResend = vi.fn()
    render(<OwnerBubble label="You · 11:54 AM" body="make a PR" onResend={onResend} />)

    await userEvent.click(screen.getByRole('button', { name: 'Send again' }))

    expect(onResend).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Copy message' })).toBeInTheDocument()
  })

  it('should make an address in a message a link that opens in a new tab', () => {
    render(<OwnerBubble label="You · 11:54 AM" body="do you know about this site https://studio.scholarphy.com" />)

    const link = screen.getByRole('link', { name: 'https://studio.scholarphy.com' })
    expect(link).toHaveAttribute('href', 'https://studio.scholarphy.com')
    expect(link).toHaveAttribute('target', '_blank')
  })

  it('should show review comments passed on as code cards under their command, not as markdown', () => {
    const body = [
      '/code-notes',
      '',
      '**Review comment d43bb504**',
      'On `src/provider.test.tsx` lines 13-24:',
      '```tsx',
      'const system = useChakraContext();',
      '```',
      '> is this correct?',
    ].join('\n')

    render(<OwnerBubble label="You" body={body} />)

    expect(screen.getByText('/code-notes')).toBeInTheDocument()
    expect(screen.getByText('provider.test.tsx')).toBeInTheDocument()
    expect(screen.getByText('is this correct?')).toBeInTheDocument()
    expect(screen.queryByText(/Review comment/)).not.toBeInTheDocument()
    expect(screen.queryByText(/```/)).not.toBeInTheDocument()
  })

  it('should show design notes passed on as cards, with the words after them', () => {
    const body = [
      '/design-notes',
      '',
      '**Design note 7f3a9c21** · /checkout at 390px',
      '> The button wraps onto two lines',
      '',
      'Then redeploy.',
    ].join('\n')

    render(<OwnerBubble label="You" body={body} />)

    expect(screen.getByText('The button wraps onto two lines')).toBeInTheDocument()
    expect(screen.getByText('/checkout at 390px')).toBeInTheDocument()
    expect(screen.getByText('Then redeploy.')).toBeInTheDocument()
    expect(screen.queryByText(/Design note 7f3a9c21/)).not.toBeInTheDocument()
  })
})
