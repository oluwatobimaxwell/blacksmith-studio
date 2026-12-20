import { slugify } from '@/shared/utils/slugify'

/** An app id from the workspace's handle and the app's name, as its manifest takes it: `acme.savings-planner`. */
export function suggestedAppId(workspaceSlug: string, name: string): string {
  const app = slugify(name, 49)
  return app ? `${slugify(workspaceSlug, 39)}.${app}` : ''
}
