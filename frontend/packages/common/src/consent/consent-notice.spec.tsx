import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { ConsentNotice } from './consent-notice'
import { consentAllows, resetConsentForTests } from './store'

function clearBrowserState(): void {
  document.cookie = 'bx_consent=; Path=/; Max-Age=0'
  window.sessionStorage.clear()
  resetConsentForTests()
}

const notice = () => screen.queryByTestId('consent-notice')

describe('ConsentNotice', () => {
  beforeEach(clearBrowserState)

  it('should ask when nobody has answered', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)

    await waitFor(() => expect(notice()).toBeInTheDocument())
    expect(screen.getByText('We use cookies')).toBeInTheDocument()
  })

  it('should not ask again once there is an answer', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Accept all' }))

    await waitFor(() => expect(notice()).not.toBeInTheDocument())
    expect(consentAllows('analytics')).toBe(true)
    expect(consentAllows('marketing')).toBe(true)
  })

  it('should give reject the same weight as accept', async () => {
    /* Both are buttons in the same row. A reject buried behind the
     * preferences dialog is not a free choice, and that asymmetry is
     * the thing regulators actually act on. */
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Reject non-essential' }))

    await waitFor(() => expect(notice()).not.toBeInTheDocument())
    expect(consentAllows('analytics')).toBe(false)
    expect(consentAllows('marketing')).toBe(false)
  })

  it('should grant nothing when closed without answering', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Close without choosing' }))

    await waitFor(() => expect(notice()).not.toBeInTheDocument())
    expect(consentAllows('analytics')).toBe(false)
    expect(consentAllows('marketing')).toBe(false)
  })

  it('should open the preferences dialog from Manage', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Manage' }))

    await waitFor(() => expect(screen.getByTestId('consent-preferences')).toBeInTheDocument())
  })

  it('should save only the category that was switched on', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Manage' }))
    await waitFor(() => expect(screen.getByTestId('consent-preferences')).toBeInTheDocument())

    await userEvent.click(screen.getByLabelText('Analytics'))
    await userEvent.click(screen.getByRole('button', { name: 'Save preferences' }))

    await waitFor(() => expect(consentAllows('analytics')).toBe(true))
    expect(consentAllows('marketing')).toBe(false)
  })

  it('should keep strictly necessary out of the visitor’s hands', async () => {
    render(<ConsentNotice policyHref="/privacy#cookies" />)
    await waitFor(() => expect(notice()).toBeInTheDocument())
    await userEvent.click(screen.getByRole('button', { name: 'Manage' }))
    await waitFor(() => expect(screen.getByTestId('consent-preferences')).toBeInTheDocument())

    expect(screen.getByLabelText('Strictly necessary')).toBeDisabled()
  })
})
