import { describe, expect, it } from 'vitest'
import { CHECKOUT_PARAMS, readCheckoutOutcome } from '../checkout-outcome'
import { cancelPathFor, successPathFor } from '../checkout-paths'

/** The query string a provider actually redirects to, built from the
 *  path we handed it plus whatever it appends. */
const landing = (path: string, appended: Record<string, string> = {}) => {
  const [, query = ''] = path.split('?')
  const params = new URLSearchParams(query)
  Object.entries(appended).forEach(([key, value]) => params.set(key, value))
  return params
}

describe('readCheckoutOutcome', () => {
  describe('stripe — two URLs, the landing tells you which', () => {
    it('should read a return to the success path as success', () => {
      expect(readCheckoutOutcome(landing(successPathFor('/billing')))).toBe('success')
    })

    it('should read a return to the cancel path as cancelled', () => {
      expect(readCheckoutOutcome(landing(cancelPathFor('/billing')))).toBe('cancel')
    })
  })

  describe('flutterwave — one URL, status tells you what happened', () => {
    // Every case lands on the SUCCESS path, because that is the only
    // URL Flutterwave is given.
    const returned = (status: string) =>
      landing(successPathFor('/billing'), {
        status,
        tx_ref: 'blk-cr-abc123',
        transaction_id: '285959875',
      })

    it('should not congratulate someone who cancelled', () => {
      // The bug this file exists for: `checkout=success` is in the URL
      // we handed over, so reading it first says "Checkout complete"
      // to a person who just backed out.
      expect(readCheckoutOutcome(returned('cancelled'))).toBe('cancel')
    })

    it('should treat a successful charge as success', () => {
      expect(readCheckoutOutcome(returned('successful'))).toBe('success')
    })

    it('should treat a completed charge as success', () => {
      expect(readCheckoutOutcome(returned('completed'))).toBe('success')
    })

    it('should treat a failed charge as failed, not cancelled', () => {
      expect(readCheckoutOutcome(returned('failed'))).toBe('failed')
    })

    it('should treat an unrecognised status as failed rather than paid', () => {
      expect(readCheckoutOutcome(returned('something-new'))).toBe('failed')
    })

    it('should ignore the case the provider chose', () => {
      expect(readCheckoutOutcome(returned('SUCCESSFUL'))).toBe('success')
      expect(readCheckoutOutcome(returned('Cancelled'))).toBe('cancel')
    })

    it('should accept the American spelling of cancelled', () => {
      expect(readCheckoutOutcome(returned('canceled'))).toBe('cancel')
    })
  })

  describe('paystack — one URL that reports nothing', () => {
    // Its provider retags the callback, because a decline lands on it
    // exactly as a payment does. Reading that as success would
    // congratulate someone whose card was refused.
    const returned = () =>
      landing('/billing?checkout=pending', {
        trxref: 'blk-cr-abc123',
        reference: 'blk-cr-abc123',
      })

    it('should say pending rather than guess', () => {
      expect(readCheckoutOutcome(returned())).toBe('pending')
    })
  })

  describe('anything else', () => {
    it('should stay quiet on a plain visit to the billing page', () => {
      expect(readCheckoutOutcome(new URLSearchParams())).toBeNull()
    })

    it('should stay quiet on unrelated query params', () => {
      expect(readCheckoutOutcome(new URLSearchParams('tab=invoices'))).toBeNull()
    })
  })

  describe('CHECKOUT_PARAMS', () => {
    it('should cover every param a provider leaves behind', () => {
      const params = landing(successPathFor('/billing'), {
        status: 'cancelled',
        tx_ref: 'blk-cr-abc123',
        transaction_id: '285959875',
        trxref: 'blk-cr-abc123',
        reference: 'blk-cr-abc123',
      })
      CHECKOUT_PARAMS.forEach((param) => params.delete(param))

      // Nothing left means a refresh can't replay the toast.
      expect([...params.keys()]).toEqual([])
    })

    it('should leave unrelated params alone', () => {
      const params = landing(successPathFor('/billing'), { tab: 'invoices' })
      CHECKOUT_PARAMS.forEach((param) => params.delete(param))
      expect([...params.keys()]).toEqual(['tab'])
    })
  })
})
