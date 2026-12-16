/** A repository slug as a project name: `hospital-management-system`
 *  becomes `Hospital management system`. */
export function humanizeRepoName(slug: string): string {
  const words = slug
    .trim()
    .replace(/[-_.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!words) return ''
  return words.charAt(0).toUpperCase() + words.slice(1)
}
