import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { FloatingBar } from './floating-bar'

describe('FloatingBar', () => {
  it('should say what stands to be done beside the buttons that do it', () => {
    render(<FloatingBar actions={<button type="button">Save</button>}>Unsaved changes</FloatingBar>)

    expect(screen.getByText('Unsaved changes')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Save' })).toBeInTheDocument()
  })

  it('should hide from the reader while there is nothing to do', () => {
    render(
      <FloatingBar isShown={false} actions={<button type="button">Save</button>}>
        Unsaved changes
      </FloatingBar>,
    )

    expect(screen.queryByRole('button', { name: 'Save' })).not.toBeInTheDocument()
  })
})
