import { Building2, User } from 'lucide-react'

/** Where GitHub makes the App: the owner's own account, or an organisation they own. */
export const GITHUB_ACCOUNTS = [
  { value: 'personal', title: 'My account', description: 'The App lives in your own GitHub account.', icon: User },
  {
    value: 'organization',
    title: 'An organisation',
    description: "The App lives in your company's organisation. You need to be one of its owners.",
    icon: Building2,
  },
] as const

export type GithubAccount = (typeof GITHUB_ACCOUNTS)[number]['value']
