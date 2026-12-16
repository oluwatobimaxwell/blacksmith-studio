import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { CodeEditor } from '../code-editor'

function Editor({ initial = '', onSubmit }: { initial?: string; onSubmit?: () => void }) {
  const [value, setValue] = useState(initial)
  return <CodeEditor value={value} onChange={setValue} language="ts" aria-label="Code" onSubmit={onSubmit} />
}

describe('CodeEditor', () => {
  it('should indent with Tab and keep the indent on a new line', async () => {
    render(<Editor initial="if (ready) {" />)
    const box = screen.getByRole('textbox', { name: 'Code' })

    await userEvent.click(box)
    await userEvent.type(box, '{end}{enter}go(){enter}{tab}x')

    expect(box).toHaveValue('if (ready) {\n  go()\n    x')
  })

  it('should submit on Ctrl+Enter and number every line', async () => {
    const onSubmit = vi.fn()
    render(<Editor initial={'a\nb\nc'} onSubmit={onSubmit} />)

    await userEvent.type(screen.getByRole('textbox', { name: 'Code' }), '{Control>}{enter}{/Control}')

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(screen.getByText('3')).toBeInTheDocument()
  })
})
