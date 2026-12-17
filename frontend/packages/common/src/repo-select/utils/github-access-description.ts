/** The default reason the GitHub install step gives, naming the product being installed. */
export function githubAccessDescription(productName: string): string {
  return (
    `GitHub asks for this separately: install ${productName} on your account so it can create the repository. ` +
    'Come back here when you have, and this step carries on by itself.'
  )
}
