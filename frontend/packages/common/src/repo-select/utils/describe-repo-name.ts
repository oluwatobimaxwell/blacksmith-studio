import type { useCreateRepoForm } from '../hooks/use-create-repo-form'

/** What GitHub accepts in a new repository's name. */
export const REPO_NAME_RULE = 'Letters, numbers, dots, dashes and underscores.'

/** The line under the name: the rule, the check, or where it will be made. */
export function describeRepoName(form: ReturnType<typeof useCreateRepoForm>): string {
  if (!form.trimmed) return REPO_NAME_RULE
  if (form.nameStatus === 'checking') return 'Checking the name on GitHub.'
  if (form.nameStatus === 'taken')
    return form.isOrg ? `That name is taken on ${form.owner}.` : 'That name is taken on your account.'
  return form.owner ? `Creates github.com/${form.owner}/${form.trimmed}` : REPO_NAME_RULE
}
