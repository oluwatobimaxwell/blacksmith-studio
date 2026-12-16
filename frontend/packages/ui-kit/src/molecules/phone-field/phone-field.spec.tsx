import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen } from '@blacksmith/test-utils'
import { PhoneField } from './phone-field'
import { formatPhone, isValidPhone, phoneHref } from './phone-value'

function Harness({ initial = '' }: { initial?: string }) {
  const [value, setValue] = useState(initial)
  return (
    <>
      <PhoneField aria-label="Phone" value={value} onChange={setValue} defaultCountry="NG" />
      <output data-testid="value">{value}</output>
    </>
  )
}

describe('PhoneField', () => {
  it('should format the number the way its country writes it, and store it international', async () => {
    render(<Harness />)

    await userEvent.type(screen.getByLabelText('Phone'), '08031234567')

    expect(screen.getByLabelText('Phone')).toHaveValue('0803 123 4567')
    expect(screen.getByTestId('value')).toHaveTextContent('+2348031234567')
  })

  it('should pick the country from a number that starts with +', async () => {
    render(<Harness />)

    await userEvent.type(screen.getByLabelText('Phone'), '+447400123456')

    expect(screen.getByRole('button', { name: /^country, united kingdom \+44/i })).toBeInTheDocument()
    expect(screen.getByTestId('value')).toHaveTextContent('+447400123456')
  })

  it('should keep the number when the country changes, and store it under the new code', async () => {
    render(<Harness />)
    await userEvent.type(screen.getByLabelText('Phone'), '2015550123')

    await userEvent.click(screen.getByRole('button', { name: /^country/i }))
    await userEvent.type(screen.getByPlaceholderText('Search countries or codes'), '+1')
    await userEvent.click(await screen.findByRole('button', { name: /united states/i }))

    expect(screen.getByTestId('value')).toHaveTextContent('+12015550123')
  })

  it('should let them delete past a space it added', async () => {
    render(<Harness />)
    const input = screen.getByLabelText('Phone')
    await userEvent.type(input, '0803123')

    await userEvent.type(input, '{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}')

    expect(input).toHaveValue('080')
  })

  it('should open a saved number on its own country', () => {
    render(<Harness initial="+447400123456" />)

    expect(screen.getByRole('button', { name: /^country, united kingdom/i })).toBeInTheDocument()
    expect(screen.getByLabelText('Phone')).toHaveValue('07400 123456')
  })
})

describe('phone values', () => {
  it('should read, check and dial a stored number', () => {
    expect(formatPhone('+2348031234567')).toBe('+234 803 123 4567')
    expect(isValidPhone('+2348031234567')).toBe(true)
    expect(isValidPhone('+23480')).toBe(false)
    expect(phoneHref('+2348031234567')).toBe('tel:+2348031234567')
  })
})
