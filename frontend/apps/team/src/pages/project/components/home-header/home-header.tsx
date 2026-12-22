import { ShellPageHead } from '@blacksmith/common/shell-page'
import type { HeadlinePart } from '@/shared/components/headline-parts'
import { HomeStanding } from '../overview/home-standing'
import type { ProjectHealth } from '../../utils'

interface Props {
  projectName: string
  /** How the project stands, said under its name. */
  health: ProjectHealth
  headline: HeadlinePart[]
}

/** The home's head: the project's name, and how it stands under it. */
export function HomeHeader({ projectName, health, headline }: Props) {
  return <ShellPageHead title={projectName} description={<HomeStanding health={health} headline={headline} />} />
}
