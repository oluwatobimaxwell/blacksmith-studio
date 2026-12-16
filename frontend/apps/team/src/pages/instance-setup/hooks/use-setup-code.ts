import { useCallback, useState } from 'react'

/** Where this tab keeps the code. */
export const SETUP_CODE_STORAGE_KEY = 'instance-setup-code'

/** The setup code for this tab, kept across a reload, forgotten when the tab closes. */
export function useSetupCode() {
  const [code, setCode] = useState(() => sessionStorage.getItem(SETUP_CODE_STORAGE_KEY) ?? '')
  const remember = useCallback((next: string) => {
    const trimmed = next.trim()
    if (trimmed) sessionStorage.setItem(SETUP_CODE_STORAGE_KEY, trimmed)
    else sessionStorage.removeItem(SETUP_CODE_STORAGE_KEY)
    setCode(trimmed)
  }, [])
  return { code, remember }
}
