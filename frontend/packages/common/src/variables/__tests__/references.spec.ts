import { describe, expect, it } from 'vitest'
import { referenceCatalog } from '../utils/reference-catalog'
import { referenceProblem } from '../utils/reference-syntax'
import { referenceWarnings } from '../utils/reference-warnings'

const catalog = referenceCatalog(['api', 'web'], ['API_KEY'])

describe('referenceProblem', () => {
  it('should take references the server takes, and a doubled brace as a brace', () => {
    for (const value of [
      'http://localhost:{env.configs.services.api.port}',
      '{env.variables.API_KEY}',
      '{env.configs.branch}',
      'a {{ brace',
      '{"retries": 3}',
    ]) {
      expect(referenceProblem(value), value).toBe('')
    }
  })

  it('should say what is wrong in the server words', () => {
    expect(referenceProblem('{env.configs.services.api.colour}')).toContain('names nothing a variable can refer to')
    expect(referenceProblem('{env.secrets.X}')).toContain('names nothing a variable can refer to')
    expect(referenceProblem('http://{env.configs.services.api.host')).toContain('is not a whole reference')
  })
})

describe('referenceCatalog', () => {
  it('should offer the environment, each service field and each variable, written in full', () => {
    const labels = catalog.options.map((each) => each.label)

    expect(labels.slice(0, 3)).toEqual(['{env.configs.name}', '{env.configs.kind}', '{env.configs.branch}'])
    expect(labels).toContain('{env.configs.services.web.internal_url}')
    expect(labels.at(-1)).toBe('{env.variables.API_KEY}')
    expect(labels).toHaveLength(3 + 2 * 5 + 1)
  })
})

describe('referenceWarnings', () => {
  it('should say which named service or variable this environment does not have now', () => {
    expect(
      referenceWarnings('{env.configs.services.cache.port} {env.variables.TOKEN} {env.variables.API_KEY}', catalog),
    ).toEqual([
      '{env.configs.services.cache.port}: cache is not a service of the Compose file.',
      '{env.variables.TOKEN}: TOKEN is not set here yet.',
    ])
  })
})
