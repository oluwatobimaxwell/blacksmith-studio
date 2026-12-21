import { CallSigner } from '../call-signer.js'

describe('CallSigner', () => {
  it('should sign the agreed call as Studio and the SDK do', () => {
    // The same call and signature as the SDK's `call-signature.spec.ts` and Studio's `tests_call_signature.py`.
    const signature = CallSigner.sign('test-key', {
      time: '1766300000',
      method: 'post',
      path: '/notes?x=1',
      body: new TextEncoder().encode('{"a":1}'),
      token: 'tok',
      project: 'p1',
      person: '7',
    })

    expect(signature).toBe('95bb1359eb8f3ec758dc60539b1e93b41dc38acd6691088c399a6604338b9858')
  })

  it('should add the time and signature, reading who the call is for whatever the headers are written in', () => {
    const signer = new CallSigner()
    const headers = signer.headers('GET', '/hi', { 'x-studio-person': '7' })
    const signature = CallSigner.sign(signer.key, {
      time: headers['X-Studio-Time'] ?? '',
      method: 'GET',
      path: '/hi',
      body: new Uint8Array(),
      token: '',
      project: '',
      person: '7',
    })

    expect(headers['X-Studio-Signature']).toBe(signature)
    expect(headers['x-studio-person']).toBe('7')
  })

  it('should make a new key for each run', () => {
    expect(new CallSigner().key).not.toBe(new CallSigner().key)
  })
})
