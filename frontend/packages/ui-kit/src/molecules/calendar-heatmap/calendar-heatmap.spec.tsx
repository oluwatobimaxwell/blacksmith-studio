import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CalendarHeatmap } from './calendar-heatmap'
import { buildHeatmapWeeks, heatLevel, monthLabels } from './utils'

describe('buildHeatmapWeeks', () => {
  it('should lay whole weeks from the first Monday through the week of the last day', () => {
    const weeks = buildHeatmapWeeks('2026-09-28', '2026-10-07', new Map([['2026-10-01', 2]]))

    expect(weeks).toHaveLength(2)
    expect(weeks[0]?.[0]?.date).toBe('2026-09-28')
    expect(weeks[0]?.[3]).toEqual({ date: '2026-10-01', count: 2, isAfterEnd: false })
    expect(weeks[1]?.[3]?.isAfterEnd).toBe(true)
  })
})

describe('heatLevel', () => {
  it('should step once per item and stop at four', () => {
    expect([0, 1, 3, 9].map(heatLevel)).toEqual([0, 1, 3, 4])
  })
})

describe('monthLabels', () => {
  it('should name a month over the first week that starts in it', () => {
    const weeks = buildHeatmapWeeks('2026-09-21', '2026-10-11', new Map())

    expect(monthLabels(weeks)).toEqual([null, null, 'Oct'])
  })
})

describe('CalendarHeatmap', () => {
  it('should describe the grid and each day', () => {
    render(
      <CalendarHeatmap
        startsOn="2026-10-12"
        endsOn="2026-10-14"
        days={[{ date: '2026-10-13', count: 2 }]}
        label="2 tickets this week"
        describeDay={(day) => `${day.count} on ${day.date}`}
      />,
    )

    expect(screen.getByRole('img', { name: '2 tickets this week' })).toBeInTheDocument()
    expect(screen.getByTitle('2 on 2026-10-13')).toBeInTheDocument()
    expect(screen.queryByTitle(/2026-10-15/)).not.toBeInTheDocument()
  })
})

describe('CalendarHeatmap · renderDay', () => {
  it('should hand each day its cell to wrap, and read as a group', () => {
    render(
      <CalendarHeatmap
        startsOn="2026-10-12"
        endsOn="2026-10-14"
        days={[{ date: '2026-10-13', count: 2 }]}
        label="2 tickets this week"
        describeDay={(day) => `${day.count} on ${day.date}`}
        renderDay={(day, cell) => (
          <button type="button" aria-label={`Open ${day.date}`}>
            {cell}
          </button>
        )}
      />,
    )

    expect(screen.getByRole('group', { name: '2 tickets this week' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Open 2026-10-13' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Open 2026-10-15' })).not.toBeInTheDocument()
  })
})
