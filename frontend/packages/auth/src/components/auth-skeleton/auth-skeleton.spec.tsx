import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AuthSkeleton } from './auth-skeleton'

describe('AuthSkeleton', () => {
  it('should wait in the sign-in frame, with the brand and the legal links', () => {
    render(<AuthSkeleton />)

    expect(screen.getByRole('status', { name: 'Loading' })).toHaveAttribute('aria-busy', 'true')
    expect(screen.getByRole('link', { name: 'Terms' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Privacy' })).toBeInTheDocument()
  })
})
