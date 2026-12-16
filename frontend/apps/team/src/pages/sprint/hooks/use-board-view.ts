/**
 * The two ways of laying out the Tasks tab: the lanes, or a flat table. `useSprintView` owns the choice and the
 * `?layout=` it is kept in; this file is down to the type the board and its view registry share.
 *
 * The values stay `kanban` / `table` while the switch reads "Board" and "List".
 */
export type BoardView = 'kanban' | 'table'
