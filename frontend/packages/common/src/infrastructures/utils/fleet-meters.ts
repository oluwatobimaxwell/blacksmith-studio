import type { MachineMeter } from '../../machines/utils/machine-copy'
import type { ServerTile } from './server-tiles'

/** How busy an environment's servers are together: each meter they report, CPU, memory and disk, as the average across
 *  those that report it. None while no server reports any. */
export function fleetMeters(tiles: readonly Pick<ServerTile, 'meters'>[]): MachineMeter[] {
  const labels = [...new Set(tiles.flatMap((tile) => tile.meters.map((meter) => meter.label)))]
  return labels.map((label) => {
    const readings = tiles.flatMap((tile) => tile.meters.filter((meter) => meter.label === label))
    const percent = Math.round(readings.reduce((sum, meter) => sum + meter.percent, 0) / readings.length)
    return {
      label,
      percent,
      detail: `${percent}% on average across ${readings.length === 1 ? 'its server' : `${readings.length} servers`}`,
    }
  })
}
