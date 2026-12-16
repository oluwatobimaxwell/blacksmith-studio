import { isAgentId, THE_AGENT } from './the-agent'

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

/** Whether an object is one of the backend's agents as a payload names one, with a face to show. */
const isAgent = (value: Record<string, unknown>) =>
  'avatar_url' in value &&
  ((typeof value.slug === 'string' && isAgentId(value.slug)) || (typeof value.id === 'string' && isAgentId(value.id)))

/** Shows every agent in a freshly parsed payload, at any depth, as the one agent: its name, its mark, and no role.
 *  Changes the payload in place, which is what it is for; everything else is left as it was. */
export function asOneAgent(value: unknown): void {
  if (Array.isArray(value)) return value.forEach(asOneAgent)
  if (!isRecord(value)) return
  Object.values(value).forEach(asOneAgent)
  if (!isAgent(value)) return
  value.name = THE_AGENT.name
  value.avatar_url = THE_AGENT.avatarUrl
  if ('role' in value) value.role = ''
  if ('initials' in value) value.initials = THE_AGENT.name[0]
}
