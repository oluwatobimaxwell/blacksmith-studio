/** Docker Compose reads YAML: `compose.yml`, `docker-compose.prod.yaml` and the like. */
export function isComposeFile(path: string): boolean {
  return /\.ya?ml$/i.test(path)
}
