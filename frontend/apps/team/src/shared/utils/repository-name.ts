/** A repository's own name, without the account it is under: `acme/shop` is `shop`. */
export function repositoryName(fullName: string): string {
  return fullName.split('/').pop() || fullName
}
