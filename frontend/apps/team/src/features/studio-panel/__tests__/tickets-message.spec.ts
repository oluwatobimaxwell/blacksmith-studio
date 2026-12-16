import { describe, expect, it } from 'vitest'
import { ticketsMessage } from '../utils/tickets-message'

const ticket = (code: string, title: string) => ({ key: code, id: code, code, title })

describe('ticketsMessage', () => {
  it('should name each ticket picked after what was written', () => {
    expect(ticketsMessage([ticket('S1-001', 'Add login'), ticket('S1-002', 'Add logout')], ' Which is bigger? ')).toBe(
      'Which is bigger?\n\nAbout these tickets:\n- S1-001: Add login\n- S1-002: Add logout',
    )
  })

  it('should send the ticket alone when nothing was written', () => {
    expect(ticketsMessage([ticket('S1-001', 'Add login')], '')).toBe('About this ticket:\n- S1-001: Add login')
  })

  it('should leave the message as written with no tickets', () => {
    expect(ticketsMessage([], 'Hello')).toBe('Hello')
  })
})
