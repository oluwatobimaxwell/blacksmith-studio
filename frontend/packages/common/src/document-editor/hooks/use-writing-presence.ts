import { useEffect } from 'react'
import { useDocumentWritingTarget } from '../context/document-writing-target'

/** While a write is under way, the document marks the section it is for; the mark goes when the write comes back. */
export function useWritingPresence(callId: string, section: string) {
  const target = useDocumentWritingTarget()
  useEffect(() => {
    target?.startWriting(callId, section)
    return () => target?.stopWriting(callId)
  }, [target, callId, section])
}
