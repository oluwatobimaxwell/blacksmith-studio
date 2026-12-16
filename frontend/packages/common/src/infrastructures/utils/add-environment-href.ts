/** The address param, and its value, that open the add-environment dialog on an Infrastructures page. */
export const ADD_ENVIRONMENT_PARAM = 'add'
export const ADD_ENVIRONMENT_VALUE = 'environment'

/** `href` with the add-environment dialog open over it: a link from anywhere opens adding on the page it names. */
export function addEnvironmentHref(href: string): string {
  return `${href}?${ADD_ENVIRONMENT_PARAM}=${ADD_ENVIRONMENT_VALUE}`
}
