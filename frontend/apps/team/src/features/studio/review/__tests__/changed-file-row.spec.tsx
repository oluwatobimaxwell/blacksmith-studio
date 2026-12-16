import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { TaskPrFile } from '@blacksmith/api'
import { ChangedFileRow } from '../components/changes/changed-file-row'

const FILE = {
  path: 'backend/config/__tests__/test_health.py',
  status: 'added',
  additions: 12,
  deletions: 0,
  patch: '',
} as TaskPrFile

describe('ChangedFileRow', () => {
  it('should show the file name whole, its folder beside it, what happened and the lines', async () => {
    const onOpen = vi.fn()
    render(<ChangedFileRow file={FILE} isActive={false} onOpen={onOpen} />)

    expect(screen.getByText('test_health.py')).toBeInTheDocument()
    expect(screen.getByText('backend/config/__tests__')).toBeInTheDocument()
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.getByText('+12')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: FILE.path }))

    expect(onOpen).toHaveBeenCalled()
  })
})
