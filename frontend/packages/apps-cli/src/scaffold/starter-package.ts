import { jsonFile } from './json-file.js'

/** A new app's package.json: only what its screens and backend import, which `bundle` puts inside them. */
export function starterPackage(
  id: string,
  dependencies: Record<string, string>,
  devDependencies?: Record<string, string>,
): string {
  return jsonFile({
    name: id.replace(/[^a-z0-9-]/g, '-'),
    private: true,
    type: 'module',
    dependencies,
    devDependencies,
  })
}
