import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { PrCheck } from '@blacksmith/api'
import { FailingChecks } from '../components/failing-checks'

const check = (name: string, result: PrCheck['result'] = 'failed') =>
  ({ name, result, url: `https://ci/${name}` }) as PrCheck

describe('FailingChecks', () => {
  it('should name the first three that failed, and open the rest from how many more there are', async () => {
    const checks = ['a', 'b', 'c', 'd', 'e'].map((name) => check(name)).concat(check('ok', 'passed'))
    const { user } = render(<FailingChecks checks={checks} />)

    expect(screen.getByText('c')).toBeInTheDocument()
    expect(screen.queryByText('d')).not.toBeInTheDocument()
    expect(screen.queryByText('ok')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'and 2 more' }))
    expect(screen.getByText('e')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show fewer' }))
    expect(screen.queryByText('e')).not.toBeInTheDocument()
  })
})
