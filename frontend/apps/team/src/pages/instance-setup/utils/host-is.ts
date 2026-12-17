/** Whether an address's host is `domain` or a name under it, wherever else `domain` appears in the address. */
export function hostIs(address: string, domain: string): boolean {
  const host =
    address
      .replace(/^[a-z][a-z0-9+.-]*:\/\//i, '')
      .split(/[/:?#]/, 1)[0]
      ?.toLowerCase() ?? ''
  return host === domain || host.endsWith(`.${domain}`)
}
