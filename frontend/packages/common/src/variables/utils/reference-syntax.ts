/** How a variable's value refers to its environment and to other variables, as the server reads it:
 *  `{env.configs.services.api.port}`, `{env.variables.API_KEY}`; `{{` writes a `{`. */

/** `{{`, or a reference: `{env.` up to its closing brace. */
const TOKEN = /\{\{|\{(env\.[^{}\s]*)\}/g
/** Anything that starts like a reference and is not one: `{env.` never closed, or holding a space or a brace. */
const BROKEN = /(?<!\{)\{env\.(?![^{}\s]*\})/
const VARIABLE = /^[A-Z_][A-Z0-9_]{0,127}$/
const SERVICE = /^[A-Za-z0-9][A-Za-z0-9_.-]*$/

/** What `{env.configs.<field>}` names. */
export const ENVIRONMENT_FIELDS = ['name', 'kind', 'branch'] as const
/** What `{env.configs.services.<service>.<field>}` names. */
export const SERVICE_FIELDS = ['url', 'host', 'port', 'target_port', 'internal_url'] as const

/** The references a value holds, each as written between its braces: `env.variables.API_KEY`. */
export function writtenReferences(value: string): string[] {
  return [...value.matchAll(TOKEN)].map((match) => match[1]).filter((each): each is string => !!each)
}

/** What is wrong with how its references are written, or that it refers to `ownKey`, its own name, in the server's
 *  sentence; empty when nothing is. */
export function referenceProblem(value: string, ownKey = ''): string {
  const broken = BROKEN.exec(value)
  if (broken) {
    return `"${value.slice(broken.index, broken.index + 30)}" is not a whole reference: close it with }, or write {{ for a brace.`
  }
  const references = writtenReferences(value)
  const unknown = references.find((reference) => !isKnown(reference))
  if (unknown) {
    return `{${unknown}} names nothing a variable can refer to. Use {env.variables.NAME}, {env.configs.${ENVIRONMENT_FIELDS.join('|')}} or {env.configs.services.SERVICE.${SERVICE_FIELDS.join('|')}}.`
  }
  return ownKey && references.includes(`env.variables.${ownKey}`) ? `${ownKey} cannot refer to itself.` : ''
}

function isKnown(reference: string): boolean {
  const parts = reference.split('.')
  if (parts[1] === 'variables') return parts.length === 3 && VARIABLE.test(parts[2]!)
  if (parts[1] !== 'configs') return false
  if (parts.length === 3) return (ENVIRONMENT_FIELDS as readonly string[]).includes(parts[2]!)
  return (
    parts.length === 5 &&
    parts[2] === 'services' &&
    SERVICE.test(parts[3]!) &&
    (SERVICE_FIELDS as readonly string[]).includes(parts[4]!)
  )
}
