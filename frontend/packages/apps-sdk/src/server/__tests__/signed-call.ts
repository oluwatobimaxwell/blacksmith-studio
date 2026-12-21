import { CallSignature } from '../call-signature'

export const STUDIO = { 'X-Studio-Token': 'person-token', 'X-Studio-Project': 'p1', 'X-Studio-Person': '7' }
export const KEY = 'backend-call-key'

/** A call as Studio signs it, with the key given and at the time given. */
export const signed = (
  path: string,
  {
    method = 'GET',
    body = '',
    who = STUDIO as Record<string, string>,
    key = KEY,
    time = Math.floor(Date.now() / 1000),
  } = {},
): RequestInit => {
  const at = String(time)
  const signature = CallSignature.sign(key, {
    time: at,
    method,
    path,
    body: new TextEncoder().encode(body),
    token: who['X-Studio-Token'] ?? '',
    project: who['X-Studio-Project'] ?? '',
    person: who['X-Studio-Person'] ?? '',
  })
  return { method, headers: { ...who, 'X-Studio-Time': at, 'X-Studio-Signature': signature }, body: body || undefined }
}
