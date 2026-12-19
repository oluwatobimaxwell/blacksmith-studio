/** `getTickets` as `useGetTickets`. */
export function hookName(name: string): string {
  return `use${name.charAt(0).toUpperCase()}${name.slice(1)}`
}
