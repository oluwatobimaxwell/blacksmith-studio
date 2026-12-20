/** Whether the CLI runs in a Studio chat's sandbox, where Studio saves and publishes the app itself. */
export function inSandbox(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.SANDBOXED === '1'
}
