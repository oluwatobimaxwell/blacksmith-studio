import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { BrowserNoticesOffer } from '../components/browser-notices-offer'

const requestPermission = vi.fn()

class FakeNotification {
  static permission: NotificationPermission = 'default'
  static requestPermission = requestPermission
}

describe('BrowserNoticesOffer', () => {
  beforeEach(() => {
    window.localStorage.clear()
    FakeNotification.permission = 'default'
    requestPermission.mockReset().mockResolvedValue('granted')
    vi.stubGlobal('Notification', FakeNotification)
  })

  afterEach(() => vi.unstubAllGlobals())

  it('should offer browser notifications while a reply is under way', () => {
    render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    expect(screen.getByText(/when Ada needs you or finishes/)).toBeInTheDocument()
  })

  it('should not offer while nothing is under way', () => {
    render(<BrowserNoticesOffer isWorking={false} teammateName="Ada" />)

    expect(screen.queryByText(/when Ada needs you/)).not.toBeInTheDocument()
  })

  it('should not offer once the browser has answered', () => {
    FakeNotification.permission = 'denied'
    render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    expect(screen.queryByText(/when Ada needs you/)).not.toBeInTheDocument()
  })

  it('should ask the browser and not offer again after turning on', async () => {
    const { unmount } = render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    await userEvent.click(screen.getByRole('button', { name: 'Turn on' }))
    unmount()
    FakeNotification.permission = 'default'
    render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    expect(requestPermission).toHaveBeenCalled()
    expect(screen.queryByText(/when Ada needs you/)).not.toBeInTheDocument()
  })

  it('should not offer again after not now', async () => {
    const { unmount } = render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    await userEvent.click(screen.getByRole('button', { name: 'Not now' }))
    unmount()
    render(<BrowserNoticesOffer isWorking teammateName="Ada" />)

    expect(requestPermission).not.toHaveBeenCalled()
    expect(screen.queryByText(/when Ada needs you/)).not.toBeInTheDocument()
  })
})
