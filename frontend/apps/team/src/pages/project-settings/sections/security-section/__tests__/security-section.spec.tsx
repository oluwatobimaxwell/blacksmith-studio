import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { useSecurityOverview, useUpdateSecuritySettings } from '@/api/hooks/security'
import { useCurrentProject } from '@/shared/hooks'
import SecuritySection from '../security-section'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentProject: vi.fn() }))

vi.mock('@/api/hooks/security', () => ({
  useSecurityOverview: vi.fn(),
  useUpdateSecuritySettings: vi.fn(),
}))

const mutate = vi.fn()

function given(canManage: boolean) {
  vi.mocked(useCurrentProject).mockReturnValue({ projectId: 'p-1', project: { can_manage: canManage } } as never)
  vi.mocked(useSecurityOverview).mockReturnValue({
    data: { settings: { scan_on_push: true, schedule: 'daily' } },
    isLoading: false,
  } as never)
  vi.mocked(useUpdateSecuritySettings).mockReturnValue({ mutate, isPending: false } as never)
}

describe('SecuritySection', () => {
  beforeEach(() => mutate.mockReset())

  it('should let a manager stop scans on push and scan weekly, each saved at once', async () => {
    given(true)

    render(<SecuritySection />)
    await userEvent.click(screen.getByRole('checkbox', { name: 'Scan on every push' }))
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Scheduled scans' }), 'weekly')

    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ body: { scan_on_push: false } }), expect.anything())
    expect(mutate).toHaveBeenCalledWith(expect.objectContaining({ body: { schedule: 'weekly' } }), expect.anything())
  })

  it('should say the settings could not be loaded rather than show them locked', () => {
    vi.mocked(useSecurityOverview).mockReturnValue({ data: undefined, isLoading: false, isError: true } as never)
    vi.mocked(useUpdateSecuritySettings).mockReturnValue({ mutate, isPending: false } as never)

    render(<SecuritySection />)

    expect(screen.getByText("Couldn't load the security settings")).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).toBeNull()
  })

  it('should show a member the settings without a way to change them', () => {
    given(false)

    render(<SecuritySection />)

    expect(screen.getByRole('checkbox', { name: 'Scan on every push' })).toBeDisabled()
    expect(screen.getByRole('combobox', { name: 'Scheduled scans' })).toBeDisabled()
    expect(screen.getByText('Only someone who manages the project can change these.')).toBeInTheDocument()
  })
})
