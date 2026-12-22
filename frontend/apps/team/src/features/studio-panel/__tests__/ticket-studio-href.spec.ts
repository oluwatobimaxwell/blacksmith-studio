import { describe, expect, it } from 'vitest'
import { ticketStudioHref } from '../utils/ticket-studio-href'

describe('ticketStudioHref', () => {
  it("should put a ticket no chat has worked in the new chat's composer", () => {
    expect(ticketStudioHref('/w/projects/p/new', 't1')).toBe('/w/projects/p/new?start=t1')
  })
})
