import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { OrDivider } from './or-divider'

describe('OrDivider', () => {
  it('should render the default "or" label', () => {
    render(<OrDivider />)
    expect(screen.getByText('or')).toBeInTheDocument()
  })

  it('should render a custom label', () => {
    render(<OrDivider label="or continue with" />)
    expect(screen.getByText('or continue with')).toBeInTheDocument()
  })

  it('should expose role=separator', () => {
    render(<OrDivider />)
    expect(screen.getByRole('separator')).toBeInTheDocument()
  })

  it('should set aria-label from string label', () => {
    render(<OrDivider label="or" />)
    expect(screen.getByRole('separator')).toHaveAttribute('aria-label', 'or')
  })

  it('should keep a plain label in its own case', () => {
    render(<OrDivider label="or with email" isPlain />)
    expect(screen.getByText('or with email')).toHaveStyle({ textTransform: 'none' })
  })

  it('should pass through additional props', () => {
    render(<OrDivider data-testid="d" mt="lg" />)
    expect(screen.getByTestId('d')).toBeInTheDocument()
  })
})
