import { generatePath } from 'react-router-dom'

/** A page's path with its parameters filled in, so no path is written out by hand: `buildPath(Path.Ticket, { id })`. */
export const buildPath: typeof generatePath = generatePath
