import { slugify } from '@/shared/utils/slugify'

export const BRANCH_PREFIXES = ['feat', 'fix', 'chore', 'refactor', 'docs', 'test', 'none'] as const

export type BranchPrefix = (typeof BRANCH_PREFIXES)[number]

interface SuggestArgs {
  code: string
  title: string
  prefix?: BranchPrefix
}

export function suggestBranchName({ code, title, prefix = 'feat' }: SuggestArgs): string {
  const codeUpper = (code || '').toUpperCase()
  const titleSlug = slugify(title, 50)
  const core = titleSlug ? `${codeUpper}-${titleSlug}` : codeUpper
  return prefix === 'none' ? core : `${prefix}/${core}`
}
