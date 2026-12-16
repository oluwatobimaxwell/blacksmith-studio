import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { VariableValue } from '../components/variable-value'

describe('VariableValue', () => {
  it('should hide a plain value until asked, then hide it again', async () => {
    render(<VariableValue value="production" isSecret={false} />)

    expect(screen.queryByText('production')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Show value' }))
    expect(screen.getByText('production')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Copy value' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Hide value' }))
    expect(screen.queryByText('production')).not.toBeInTheDocument()
  })

  it('should not offer to copy a value while it is hidden', () => {
    render(<VariableValue value="production" isSecret={false} />)

    expect(screen.queryByRole('button', { name: 'Copy value' })).not.toBeInTheDocument()
  })

  it('should give a sensitive value no way to be shown or copied', () => {
    render(<VariableValue value={null} isSecret />)

    expect(screen.queryByRole('button', { name: 'Show value' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy value' })).not.toBeInTheDocument()
  })

  it('should say why there is no value yet', () => {
    render(<VariableValue value={null} isSecret={false} emptyLabel="Set on the first deploy" />)

    expect(screen.getByText('Set on the first deploy')).toBeInTheDocument()
  })
})
