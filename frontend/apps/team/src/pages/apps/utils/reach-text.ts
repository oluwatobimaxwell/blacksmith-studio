import { formatList } from '@blacksmith/common/utils'

/** Where an app reaches outside Studio, from its manifest's `network.connect`. */
export const reachText = (connect: readonly string[]): string => (connect.length ? formatList(connect) : 'Only its own files')
