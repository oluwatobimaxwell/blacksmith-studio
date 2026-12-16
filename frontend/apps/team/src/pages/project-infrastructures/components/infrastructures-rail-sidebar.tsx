import { useInfrastructuresSidebar } from '../hooks/use-infrastructures-sidebar'
import { InfrastructuresSidebar } from './infrastructures-sidebar'

/** The Infrastructures page's inner sidebar, drawn by the frame beside the page and from the rail. */
export default function InfrastructuresRailSidebar() {
  const sidebar = useInfrastructuresSidebar()
  return sidebar && <InfrastructuresSidebar sidebar={sidebar} />
}
