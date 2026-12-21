import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AppSecurityNotice } from '../app-security-notice'

describe('AppSecurityNotice', () => {
  it('should ask for the app to be uploaded again', () => {
    render(<AppSecurityNotice />)

    expect(screen.getByText(/Upload again to update its security/)).toBeInTheDocument()
  })
})
