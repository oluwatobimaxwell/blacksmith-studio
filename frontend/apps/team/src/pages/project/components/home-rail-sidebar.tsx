import { useHomeRailSidebar } from '../hooks/use-home-rail-sidebar'
import { HomeSidebar } from './home-sidebar'

/** The project home's inner sidebar, drawn by the page and by the rail. */
export default function HomeRailSidebar() {
  const sidebar = useHomeRailSidebar()
  return sidebar && <HomeSidebar {...sidebar} />
}
