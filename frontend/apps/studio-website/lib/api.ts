/**
 * The site's calls to the backend.
 *
 * Written by hand because the site keeps no generated client. `marketingStudioWaitlist` and `marketingContact` in
 * `@blacksmith/api/generated` are the same endpoints.
 */

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? 'http://localhost:8011'

export type StudioEdition = 'self_hosted' | 'cloud' | 'desktop'

export interface StudioWaitlistSignup {
  email: string
  edition: StudioEdition
  /** Hidden from people; a bot that fills it in is quietly dropped. */
  website: string
}

/** A message to the team, about a dedicated setup. The backend emails it to the partnerships inbox. */
export interface DedicatedSetupMessage {
  name: string
  email: string
  topic: 'studio_dedicated'
  message: string
  /** Hidden from people; a bot that fills it in is quietly dropped. */
  website: string
}

/** A call the backend refused, with its status, so the form can say why in words. */
export class SiteApiError extends Error {
  constructor(readonly status: number) {
    super(`The backend refused the request with ${status}`)
  }
}

async function post(path: string, body: unknown): Promise<void> {
  const response = await fetch(`${BACKEND_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new SiteApiError(response.status)
}

export function joinStudioWaitlist(body: StudioWaitlistSignup): Promise<void> {
  return post('/api/marketing/studio-waitlist/', body)
}

export function sendDedicatedSetupMessage(body: DedicatedSetupMessage): Promise<void> {
  return post('/api/marketing/contact/', body)
}
