/** An installed app's manifest id: a dev install's key is the app's id with `.dev-<who>` after it. */
export function appKeyOf(installKey: string): string {
  return installKey.replace(/\.dev-[^.]+$/, '')
}
