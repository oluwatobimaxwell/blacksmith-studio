import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { IdentityForm } from '../components/identity-form'
import type { UseGeneralFormResult } from '../hooks/use-general-form'

function form(): UseGeneralFormResult {
  return {
    // Through `unknown`: the stub is never called, and RHF's
    // `UseFormRegister` and a bare function do not overlap enough for
    // a direct assertion.
    register: (() => ({})) as unknown as UseGeneralFormResult['register'],
    errors: { name: undefined, description: undefined, code: undefined },
    isDirty: false,
    isValid: true,
    isSubmitting: false,
    submit: vi.fn(),
    discard: vi.fn(),
  }
}

describe('IdentityForm', () => {
  it('should ask for the name, description and code', () => {
    render(<IdentityForm form={form()} />)

    expect(screen.getByText('Name')).toBeInTheDocument()
    expect(screen.getByText('Description')).toBeInTheDocument()
    expect(screen.getByText('Code')).toBeInTheDocument()
  })

  it('should not ask for a mode or how work is done: those live on Work', () => {
    render(<IdentityForm form={form()} />)

    expect(screen.queryByRole('radio')).toBeNull()
    expect(screen.queryByRole('checkbox', { name: /ai agent/i })).toBeNull()
  })
})
