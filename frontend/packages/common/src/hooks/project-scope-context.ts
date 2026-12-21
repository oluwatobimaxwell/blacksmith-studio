import { createContext } from 'react'

/** The project a frame shows when its address names none, such as the studio's sidebar beside the workspace's
 *  Projects page; null outside one. */
export const ProjectScopeContext = createContext<string | null>(null)
