import { CallSignature, type SignedCall } from '../call-signature'

/** The same call and signature are checked by Studio's own signer (backend/apps/studio_apps) and the CLI's, so the
 *  three sign alike. */
const VECTOR: { key: string; call: SignedCall; signature: string } = {
  key: 'test-key',
  call: {
    time: '1766300000',
    method: 'POST',
    path: '/notes?x=1',
    body: new TextEncoder().encode('{"a":1}'),
    token: 'tok',
    project: 'p1',
    person: '7',
  },
  signature: '95bb1359eb8f3ec758dc60539b1e93b41dc38acd6691088c399a6604338b9858',
}

describe('CallSignature', () => {
  it('should sign the agreed call as the agreed signature', () => {
    expect(CallSignature.sign(VECTOR.key, VECTOR.call)).toBe(VECTOR.signature)
  })

  it('should pass its own signature near its time, and nothing else', () => {
    const now = Number(VECTOR.call.time) * 1000
    const signature = CallSignature.sign(VECTOR.key, VECTOR.call)

    expect(CallSignature.passes(VECTOR.key, VECTOR.call, signature, now)).toBe(true)
    expect(CallSignature.passes(VECTOR.key, VECTOR.call, signature, now + 6 * 60 * 1000)).toBe(false)
    expect(CallSignature.passes(VECTOR.key, VECTOR.call, 'abcd', now)).toBe(false)
    expect(CallSignature.passes(VECTOR.key, { ...VECTOR.call, time: 'soon' }, signature, now)).toBe(false)
  })
})
