import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { FailureAlert } from '../failure-alert'

describe('FailureAlert', () => {
  it('should say why it failed and copy the error as given', async () => {
    const user = userEvent.setup()
    render(
      <FailureAlert copied={'Port 8001 is taken.\nbind: address already in use'}>Port 8001 is taken.</FailureAlert>,
    )

    expect(screen.getByText('Why it failed')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Copy the error' }))

    expect(await navigator.clipboard.readText()).toBe('Port 8001 is taken.\nbind: address already in use')
  })
})
