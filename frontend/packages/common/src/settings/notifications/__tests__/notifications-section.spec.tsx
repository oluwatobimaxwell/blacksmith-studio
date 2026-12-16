import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import NotificationsSection from '../notifications-section'

const mutate = vi.fn()
let data: unknown = []

vi.mock('@blacksmith/common/queries/notifications', () => ({
  useNotificationPreferences: () => ({ data, isLoading: false, isError: false }),
  useUpdateNotificationPreferences: () => ({ mutate, isPending: false, variables: undefined }),
}))

describe('NotificationsSection', () => {
  beforeEach(() => {
    mutate.mockReset()
    data = [
      { category: 'digest', email_enabled: true },
      { category: 'docs', email_enabled: false },
    ]
  })

  it('should show one switch per kind of email, set as saved', () => {
    render(<NotificationsSection />)

    expect(screen.getByRole('checkbox', { name: 'Daily digest' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Artifacts' })).not.toBeChecked()
  })

  it('should save the switch that was turned', async () => {
    render(<NotificationsSection />)

    await userEvent.click(screen.getByRole('checkbox', { name: 'Daily digest' }))

    expect(mutate).toHaveBeenCalledWith(
      { body: { preferences: [{ category: 'digest', email_enabled: false }] } },
      expect.anything(),
    )
  })

  it('should ask this browser for notifications from a click', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted')
    vi.stubGlobal('Notification', { permission: 'default', requestPermission })
    render(<NotificationsSection />)

    await userEvent.click(screen.getByRole('button', { name: 'Turn on browser notifications' }))

    expect(requestPermission).toHaveBeenCalled()
    expect(await screen.findByText(/On in this browser/)).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('should say when this browser blocks notifications', () => {
    vi.stubGlobal('Notification', { permission: 'denied' })
    render(<NotificationsSection />)

    expect(screen.getByText(/This browser blocks notifications/)).toBeInTheDocument()
    vi.unstubAllGlobals()
  })

  it('should say which emails always go out', () => {
    render(<NotificationsSection />)

    expect(screen.getByText('Always sent')).toBeInTheDocument()
    expect(screen.getByText('Billing, payments and receipts')).toBeInTheDocument()
  })
})
