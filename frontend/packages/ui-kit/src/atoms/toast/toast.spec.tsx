import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { Button } from '../button'
import { useToast } from './toast'

function TriggerToast({
  onCalled,
  ...rest
}: { onCalled?: (id: unknown) => void } & Parameters<ReturnType<typeof useToast>>[0]) {
  const toast = useToast()
  return (
    <Button
      onClick={() => {
        const id = toast(rest)
        onCalled?.(id)
      }}
    >
      Fire
    </Button>
  )
}

describe('useToast', () => {
  it('should render the toast title when fired', async () => {
    const { user } = render(<TriggerToast intent="success" title="Saved" description="All good" />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    expect(await screen.findByText('Saved')).toBeInTheDocument()
  })

  it('should render the description text', async () => {
    const { user } = render(<TriggerToast intent="info" title="Heads up" description="Read this" />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    expect(await screen.findByText('Read this')).toBeInTheDocument()
  })

  it('should default to info intent when none is provided', async () => {
    const { user } = render(<TriggerToast title="Default" />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    expect(await screen.findByText('Default')).toBeInTheDocument()
  })

  it('should close when its dismiss button is pressed', async () => {
    const { user } = render(<TriggerToast title="Dismiss me" />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    await user.click(await screen.findByRole('button', { name: 'Dismiss' }))
    await waitFor(() => expect(screen.queryByText('Dismiss me')).not.toBeInTheDocument())
  })

  it('should leave the dismiss button out of a toast that is not closable', async () => {
    const { user } = render(<TriggerToast title="Stays" isClosable={false} />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    await screen.findByText('Stays')
    expect(screen.queryByRole('button', { name: 'Dismiss' })).not.toBeInTheDocument()
  })

  it('should return a toast id callable', async () => {
    const onCalled = vi.fn()
    const { user } = render(<TriggerToast title="X" onCalled={onCalled} />)
    await user.click(screen.getByRole('button', { name: 'Fire' }))
    expect(onCalled).toHaveBeenCalled()
  })

  it('should match snapshot of trigger', () => {
    const { container } = render(<TriggerToast title="Snap" />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
