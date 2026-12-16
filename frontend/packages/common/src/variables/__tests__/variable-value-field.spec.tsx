import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { VariableValueField } from '../components/variable-value-field'
import { referenceCatalog } from '../utils/reference-catalog'

function Harness({
  withReferences = true,
  ownKey,
  isCompact,
}: {
  withReferences?: boolean
  ownKey?: string
  isCompact?: boolean
}) {
  const [value, setValue] = useState('')
  return (
    <VariableValueField
      label="Value"
      value={value}
      onChange={setValue}
      references={withReferences ? referenceCatalog(['api'], ['API_KEY', 'SAMPLE']) : undefined}
      ownKey={ownKey}
      isCompact={isCompact}
    />
  )
}

describe('VariableValueField', () => {
  it('should still pick a reference after @ in a one-line row, with nothing under it', async () => {
    const { user } = render(<Harness isCompact />)

    expect(screen.queryByRole('button', { name: 'Insert a reference' })).not.toBeInTheDocument()
    expect(screen.queryByText(/Type @ to refer/)).not.toBeInTheDocument()
    await user.type(screen.getByLabelText('Value'), '@')
    await user.type(await screen.findByRole('searchbox', { name: /Search services/ }), 'API_K')
    await user.keyboard('{Enter}')

    expect(screen.getByLabelText('Value')).toHaveValue('{env.variables.API_KEY}')
  })

  it('should pick a reference after @ and write it in full', async () => {
    const { user } = render(<Harness />)

    await user.type(screen.getByLabelText('Value'), 'http://localhost:@')
    await user.type(await screen.findByRole('searchbox', { name: /Search services/ }), 'api.po')
    await user.keyboard('{Enter}')

    expect(screen.getByLabelText('Value')).toHaveValue('http://localhost:{env.configs.services.api.port}')
  })

  it('should replace the rest of a reference begun with {env.', async () => {
    const { user } = render(<Harness />)

    await user.type(screen.getByLabelText('Value'), '{{env.')
    await user.type(await screen.findByRole('searchbox', { name: /Search services/ }), 'API_K')
    await user.keyboard('{Enter}')

    expect(screen.getByLabelText('Value')).toHaveValue('{env.variables.API_KEY}')
  })

  it('should say what is wrong with how a reference is written', async () => {
    const { user } = render(<Harness />)

    await user.click(screen.getByLabelText('Value'))
    await user.paste('{env.configs.colour}')

    expect(screen.getByText(/names nothing a variable can refer to/)).toBeInTheDocument()
  })

  it('should say which variable the environment does not set', async () => {
    const { user } = render(<Harness />)

    await user.click(screen.getByLabelText('Value'))
    await user.paste('Bearer {env.variables.TOKEN}')

    expect(screen.getByText('{env.variables.TOKEN}: TOKEN is not set here yet.')).toBeInTheDocument()
  })

  it('should never offer a variable its own name, and say it cannot refer to itself', async () => {
    const { user } = render(<Harness ownKey="SAMPLE" />)

    await user.type(screen.getByLabelText('Value'), '@')
    await user.type(await screen.findByRole('searchbox', { name: /Search services/ }), 'SAMP')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(screen.getByLabelText('Value'))
    await user.paste(' {env.variables.SAMPLE}')

    expect(screen.getByText('SAMPLE cannot refer to itself.')).toBeInTheDocument()
  })

  it('should offer no picker where nothing resolves references', async () => {
    const { user } = render(<Harness withReferences={false} />)

    await user.type(screen.getByLabelText('Value'), '@')

    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Insert a reference' })).not.toBeInTheDocument()
  })
})
