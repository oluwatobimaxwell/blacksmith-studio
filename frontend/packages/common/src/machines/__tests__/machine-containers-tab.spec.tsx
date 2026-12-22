import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Machine } from '@blacksmith/api'
import { MachineContainersTab } from '../components/machine-containers-tab'

const container = (id: string, service: string, state: string) => ({
  id,
  name: `ledger-${service}-1`,
  image: `ledger/${service}:abc`,
  state,
  health: '',
  started_at: '',
  created_at: '',
  group: 'ledger',
  group_kind: 'stack',
  service,
  ports: [],
})

const machine = {
  id: 'm1',
  name: 'Box',
  state: 'online',
  containers: [container('c1', 'api', 'running'), container('c2', 'worker', 'exited')],
} as unknown as Machine

describe('MachineContainersTab', () => {
  it('should list each group on the page with every container open and how many run', () => {
    render(<MachineContainersTab machine={machine} isOnPage />)

    expect(screen.getByText('1 of 2 running')).toBeInTheDocument()
    expect(screen.getByText('api')).toBeInTheDocument()
    expect(screen.getByText('worker')).toBeInTheDocument()
  })

  it('should keep each group closed in a card off the page', () => {
    render(<MachineContainersTab machine={machine} />)

    expect(screen.getByRole('button', { name: /ledger/ })).toHaveAttribute('aria-expanded', 'false')
  })
})
