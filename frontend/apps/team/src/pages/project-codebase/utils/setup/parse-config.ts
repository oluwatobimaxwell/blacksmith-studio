import {
  BACKEND_FRAMEWORKS,
  FRONTEND_FRAMEWORKS,
  type BackendFramework,
  type FrontendFramework,
  type ProjectShape,
  type ProjectType,
  type ScaffoldConfig,
} from './types'

/**
 * The repository's `blacksmith.config.json`, or nothing.
 *
 * Nothing covers both "there is no such file" and "there is one and
 * it is mid-edit": steps built from half a parsed file would be
 * confidently wrong, and a repository somebody brought themselves has
 * no config at all. Both want the same answer.
 */
export function readShape(configJson: string | null): ProjectShape | null {
  const config = parse(configJson)
  if (!config) return null

  return {
    type: projectType(config),
    backend: backendFramework(config),
    frontend: frontendFramework(config),
    backendPort: config.backend?.port ?? 8000,
    frontendPort: config.frontend?.port ?? 5173,
  }
}

function parse(configJson: string | null): ScaffoldConfig | null {
  if (!configJson) return null
  try {
    const parsed: unknown = JSON.parse(configJson)
    return parsed && typeof parsed === 'object' ? (parsed as ScaffoldConfig) : null
  } catch {
    return null
  }
}

function projectType(config: ScaffoldConfig): ProjectType {
  // Fullstack is the CLI's own default, and the shape of every
  // blueprint we scaffold.
  return config.type === 'backend' || config.type === 'frontend' ? config.type : 'fullstack'
}

function frontendFramework(config: ScaffoldConfig): FrontendFramework {
  // React when it does not say: the key did not exist before 0.1.24,
  // and every project written until then has React on disk.
  const framework = config.frontend?.framework
  return FRONTEND_FRAMEWORKS.find((known) => known === framework) ?? 'react'
}

function backendFramework(config: ScaffoldConfig): BackendFramework {
  // Django for the same reason, and for one more: the key did not
  // exist before CLI 0.1.14, so every project scaffolded until then
  // has a config that says nothing here and a Django backend on disk.
  const framework = config.backend?.framework
  return BACKEND_FRAMEWORKS.find((known) => known === framework) ?? 'django'
}
