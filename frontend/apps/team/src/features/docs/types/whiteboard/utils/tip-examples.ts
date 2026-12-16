/** The retro example's columns, each with the note that pops into it. */
export const RETRO_COLUMNS = [
  { title: 'Went well', tint: 'green.400', note: 'Demo', noteBg: 'green.300' },
  { title: 'To improve', tint: 'pink.400', note: 'Long calls', noteBg: 'yellow.200' },
  { title: 'Actions', tint: 'blue.400', note: '', noteBg: '' },
]

/** The timeline example's months. */
export const TIMELINE_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr']

/** The timeline example's phases, each from and for a span of months. */
export const TIMELINE_BARS = [
  { label: 'Research', from: 0, span: 1.3, bg: 'yellow.300' },
  { label: 'Design', from: 0.9, span: 1.3, bg: 'pink.300' },
  { label: 'Build', from: 1.8, span: 1.4, bg: 'blue.300' },
  { label: 'Launch', from: 2.9, span: 1.1, bg: 'green.300' },
]

/** A month's width in the timeline example. */
export const TIMELINE_MONTH_PX = 40

/** The architecture example's parts, in the order they link. */
export const ARCHITECTURE_PARTS = [
  { label: 'Web app', bg: 'purple.300', radius: 'md' },
  { label: 'API', bg: 'blue.300', radius: 'md' },
  { label: 'Database', bg: 'green.300', radius: 'xl' },
]
