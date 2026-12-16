import { describe, expect, it } from 'vitest'
import { visitAttribution } from '../utils/visit-attribution'

const now = new Date('2026-11-12T09:00:00Z')
const visit = (search: string, referrer = '') => ({
  hostname: 'blacksmithexp.dev',
  pathname: '/pricing',
  search,
  referrer,
})

describe('visitAttribution', () => {
  it('should read the campaign from the UTM parameters', () => {
    expect(visitAttribution(visit('?utm_source=newsletter&utm_medium=email&utm_campaign=launch'), now)).toMatchObject({
      utm_source: 'newsletter',
      utm_medium: 'email',
      utm_campaign: 'launch',
      landing_path: '/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=launch',
      first_seen_at: '2026-11-12T09:00:00.000Z',
    })
  })

  it('should keep a referring site that is not ours', () => {
    expect(visitAttribution(visit('', 'https://www.google.com/'), now)?.referrer).toBe('https://www.google.com/')
  })

  it('should credit nobody for a direct visit or a move between our own sites', () => {
    expect(visitAttribution(visit(''), now)).toBeNull()
    expect(visitAttribution(visit('', 'https://app.blacksmithexp.dev/login'), now)).toBeNull()
  })
})
