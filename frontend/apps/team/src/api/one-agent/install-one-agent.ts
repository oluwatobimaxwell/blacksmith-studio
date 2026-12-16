import { AgentSlugEnum } from '@blacksmith/api'
import { client } from '@blacksmith/api/generated/client.gen'
import { asOneAgent } from '@/shared/utils/as-one-agent'

/** What only an answer naming an agent holds: an 'agent:' id, or an agent's slug as a value. Every other answer goes
 *  through untouched, read once. */
const NAMES_AN_AGENT = new RegExp(`"agent:|"(${Object.values(AgentSlugEnum).join('|')})"`)

/** Shows the backend's agents as one agent in every answer the team app reads, at the one place they all come in, so
 *  no page, shared component or payload that names an agent shows a persona. */
export function installOneAgent(): void {
  client.interceptors.response.use(async (response) => {
    if (!response.ok || !response.headers.get('content-type')?.includes('application/json')) return response
    const text = await response.clone().text()
    if (!NAMES_AN_AGENT.test(text)) return response
    const body = JSON.parse(text)
    asOneAgent(body)
    const headers = new Headers(response.headers)
    headers.delete('content-length')
    return new Response(JSON.stringify(body), { status: response.status, statusText: response.statusText, headers })
  })
}
