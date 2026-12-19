import type { ApiRequest } from '@blacksmith/apps-sdk/protocol'

/** What Studio's API answered: its status, and its JSON (or text, where it sent none). */
export interface AppApiAnswer {
  status: number
  body: unknown
}

const bodyOf = (text: string): unknown => {
  try {
    return text ? JSON.parse(text) : null
  } catch {
    return text
  }
}

/** Calls Studio's API for an app at `url`, with the person's app token. */
export async function callAppApi(url: string, token: string, request: ApiRequest): Promise<AppApiAnswer> {
  const hasBody = request.body !== undefined
  const response = await fetch(url, {
    method: request.method,
    headers: { Authorization: `AppToken ${token}`, ...(hasBody ? { 'Content-Type': 'application/json' } : {}) },
    body: hasBody ? JSON.stringify(request.body) : undefined,
  })
  return { status: response.status, body: bodyOf(await response.text()) }
}
