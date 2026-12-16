import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { QaPerformedByEnum } from '@blacksmith/api'
import { WorkSettingsForm } from '../components/work-settings-form'
import type { UseWorkFormResult } from '../hooks'

function form(over: Partial<UseWorkFormResult> = {}): UseWorkFormResult {
  return {
    aiTeammatesEnabled: true,
    setAiTeammatesEnabled: vi.fn(),
    qaEnabled: false,
    setQaEnabled: vi.fn(),
    qaPerformedBy: QaPerformedByEnum.OWNER,
    setQaPerformedBy: vi.fn(),
    designReviewEnabled: false,
    setDesignReviewEnabled: vi.fn(),
    testEnvironmentUrl: '',
    setTestEnvironmentUrl: vi.fn(),
    testEnvironmentUrlError: undefined,
    isDirty: false,
    isSubmitting: false,
    submit: vi.fn(),
    discard: vi.fn(),
    ...over,
  }
}

describe('WorkSettingsForm · AI teammates', () => {
  it('should stage the change rather than saving it', async () => {
    const setAiTeammatesEnabled = vi.fn()
    const { user } = render(<WorkSettingsForm form={form({ setAiTeammatesEnabled })} />)

    await user.click(screen.getByRole('checkbox', { name: /ai agent/i }))

    expect(setAiTeammatesEnabled).toHaveBeenCalledWith(false)
  })

  it('should say what it lets in', () => {
    // Somebody is deciding whether an agent writes into their
    // repository. That is the sentence they need, not "enable AI".
    render(<WorkSettingsForm form={form()} />)

    expect(screen.getByText(/writing into your repository/i)).toBeInTheDocument()
  })
})

describe('WorkSettingsForm · QA', () => {
  it('should not offer it while teammates are switched off', () => {
    render(<WorkSettingsForm form={form({ aiTeammatesEnabled: false })} />)

    expect(screen.queryByRole('checkbox', { name: /^QA/ })).toBeNull()
  })

  it('should stage turning QA on', async () => {
    const setQaEnabled = vi.fn()
    const { user } = render(<WorkSettingsForm form={form({ setQaEnabled })} />)

    await user.click(screen.getByRole('checkbox', { name: /^QA/ }))

    expect(setQaEnabled).toHaveBeenCalledWith(true)
  })

  it('should let the owner run the cases and show AI testers as coming', () => {
    render(<WorkSettingsForm form={form({ qaEnabled: true })} />)

    expect(screen.getByRole('radio', { name: 'Task owner' })).toBeChecked()
    expect(screen.getByRole('radio', { name: /AI agent/ })).toBeDisabled()
    expect(screen.getByText('Coming soon')).toBeInTheDocument()
  })
})

describe('WorkSettingsForm · Design review', () => {
  it('should offer design review while AI teammates are on, staging the change', async () => {
    const setDesignReviewEnabled = vi.fn()
    const { user } = render(<WorkSettingsForm form={form({ setDesignReviewEnabled })} />)

    await user.click(screen.getByRole('checkbox', { name: /design review/i }))

    expect(setDesignReviewEnabled).toHaveBeenCalledWith(true)
  })

  it('should not offer it while AI teammates are off', () => {
    render(<WorkSettingsForm form={form({ aiTeammatesEnabled: false })} />)

    expect(screen.queryByRole('checkbox', { name: /design review/i })).not.toBeInTheDocument()
  })

  it('should ask for the test environment once design review is on, staging what is typed', async () => {
    const setTestEnvironmentUrl = vi.fn()
    const { user } = render(<WorkSettingsForm form={form({ designReviewEnabled: true, setTestEnvironmentUrl })} />)

    await user.type(screen.getByRole('textbox', { name: /test environment/i }), 'h')

    expect(setTestEnvironmentUrl).toHaveBeenCalledWith('h')
  })

  it('should not ask for the test environment while design review is off', () => {
    render(<WorkSettingsForm form={form()} />)

    expect(screen.queryByRole('textbox', { name: /test environment/i })).not.toBeInTheDocument()
  })

  it('should show why the address will not save', () => {
    render(
      <WorkSettingsForm
        form={form({ designReviewEnabled: true, testEnvironmentUrlError: 'Enter the full address.' })}
      />,
    )

    expect(screen.getByText('Enter the full address.')).toBeInTheDocument()
  })
})
