import { describe, expect, it } from 'vitest'
import { VIEW_PARAMS } from '@/stores'
import { TICKET_PARAM, TICKET_VIEW_PARAMS, ticketHref, ticketSearch } from '../utils/ticket-param'

describe('ticketSearch', () => {
  it('should open a ticket over the page, keeping what the page keeps', () => {
    expect(ticketSearch('?view=list', 't1').toString()).toBe('view=list&ticket=t1')
  })

  it('should open another ticket fresh, without the tab or test case the last one had open', () => {
    expect(ticketSearch('?ticket=t1&focus=comments&ticketCase=c1', 't2').toString()).toBe('ticket=t2')
  })

  it("should close the ticket with what it kept beside it, and leave the page's own", () => {
    expect(ticketSearch('?view=list&ticket=t1&focus=comments&ticketCase=c1', '').toString()).toBe('view=list')
  })

  it('should share no param with those the studio takes off a chat address', () => {
    const taken = new Set<string>(VIEW_PARAMS)
    expect([TICKET_PARAM, ...TICKET_VIEW_PARAMS].filter((name) => taken.has(name))).toEqual([])
  })
})

describe('ticketHref', () => {
  it('should link a page with the ticket open over it', () => {
    expect(ticketHref('/w/projects/p/board', 't1')).toBe('/w/projects/p/board?ticket=t1')
  })
})
