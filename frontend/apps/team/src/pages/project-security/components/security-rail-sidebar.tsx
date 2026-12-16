import { useThreatsSidebar } from '../hooks'
import { SecuritySidebar } from './security-sidebar'

/** The security center's inner sidebar, drawn by the frame beside the page and from the rail: none before the first
 *  scan. */
export default function SecurityRailSidebar() {
  const sidebar = useThreatsSidebar()
  return sidebar && <SecuritySidebar {...sidebar} />
}
