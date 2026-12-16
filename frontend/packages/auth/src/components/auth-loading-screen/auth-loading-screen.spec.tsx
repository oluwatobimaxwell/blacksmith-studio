import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AuthLoadingScreen } from './auth-loading-screen'

describe('AuthLoadingScreen', () => {
  it('should draw the app frame as a busy placeholder', () => {
    render(<AuthLoadingScreen />)

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true')
  })

  it('should not show a spinner', () => {
    render(<AuthLoadingScreen />)

    expect(screen.queryByText('Loading...')).not.toBeInTheDocument()
  })
})
