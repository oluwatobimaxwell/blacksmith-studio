// The picker is often mounted inside a modal whose children unmount on
// close, so React state alone would forget the account every time. The
// login is kept so reopening lands on whichever account they last chose.
const STORAGE_KEY = 'bs:repo-picker:scope-login'

export function readStoredScopeLogin(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

export function writeStoredScopeLogin(login: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, login)
  } catch {
    // ignore: private mode, quota, etc.
  }
}
