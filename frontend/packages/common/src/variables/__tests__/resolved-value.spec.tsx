import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { VariableValue } from '../components/variable-value'

const written = 'http://localhost:{env.configs.services.api.port}'

describe('VariableValue with what it resolves to', () => {
  it('should show the value and what it resolves to on one line, with one toggle for both', async () => {
    render(
      <VariableValue
        value={written}
        isSecret={false}
        resolved={{ key: 'API_URL', value: 'http://localhost:8001', problem: '', is_hidden: false }}
      />,
    )

    expect(screen.queryByText(written)).not.toBeInTheDocument()
    expect(screen.queryByText('http://localhost:8001')).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: 'Show value' })).toHaveLength(1)
    await userEvent.click(screen.getByRole('button', { name: 'Show value' }))

    expect(screen.getByText(written)).toBeInTheDocument()
    expect(screen.getByText('http://localhost:8001')).toBeInTheDocument()
  })

  it('should never show one that uses a secret, and say why one cannot be resolved', () => {
    render(
      <VariableValue
        value="Bearer {env.variables.TOKEN}"
        isSecret={false}
        resolved={{ key: 'AUTH', value: '', problem: '', is_hidden: true }}
      />,
    )
    expect(screen.getByText('Uses a secret, so what it resolves to is never shown.')).toBeInTheDocument()

    render(
      <VariableValue
        value="{env.configs.services.cache.port}"
        isSecret={false}
        resolved={{ key: 'X', value: '', problem: 'cache is not a service of compose.yml.', is_hidden: false }}
      />,
    )
    expect(screen.getByText('cache is not a service of compose.yml.')).toBeInTheDocument()
  })
})
