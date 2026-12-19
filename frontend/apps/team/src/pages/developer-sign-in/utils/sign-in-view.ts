/** What the sign-in page shows: the approval itself, its skeleton, or a notice of where the sign-in stands. */
export type SignInView = 'approve' | 'loading' | 'approved' | 'denied' | 'no-code' | 'unusable'

type NoticeView = Exclude<SignInView, 'approve' | 'loading'>

const NOTICES: Record<NoticeView, { title: string; text: string }> = {
  approved: { title: 'The CLI is signed in', text: 'You can close this tab and go back to your terminal.' },
  denied: { title: 'Sign-in denied', text: 'The CLI was turned away. You can close this tab.' },
  'no-code': {
    title: 'No code to approve',
    text: "Open the link your terminal shows, or run the CLI's sign-in again.",
  },
  unusable: { title: "This code can't be used", text: '' },
}

/** The notice the view shows, if it is one; an unusable code says Studio's own reason. */
export function signInNotice(view: SignInView, reason: string): { title: string; text: string } | null {
  if (view === 'approve' || view === 'loading') return null
  return view === 'unusable' ? { ...NOTICES.unusable, text: reason } : NOTICES[view]
}

/** What the page shows before the person decides. */
export function signInView(code: string, isLoading: boolean, isFound: boolean): SignInView {
  if (!code) return 'no-code'
  if (isLoading) return 'loading'
  return isFound ? 'approve' : 'unusable'
}
