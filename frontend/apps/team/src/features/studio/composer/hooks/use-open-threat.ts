import { useContext } from 'react'
import { THREAT_PARAM } from '@/features/security/utils'
import { useStateParam } from '@/shared/hooks'
import { OpenThreatContext } from '../components/open-threat-context'

/** Opens a threat from the chat: in a codebase chat's studio, whole in its Security tab; elsewhere, beside the
 *  Security page's chat, in the page's drawer. */
export function useOpenThreat() {
  const inStudio = useContext(OpenThreatContext)
  const [, setOpened] = useStateParam(THREAT_PARAM, '')
  return inStudio ?? setOpened
}
