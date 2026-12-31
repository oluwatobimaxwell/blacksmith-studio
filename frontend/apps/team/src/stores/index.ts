/**
 * The app's client stores, on Zustand: each a small store made once, read through hooks that select one value, and
 * changed through actions that never subscribe.
 * - `artifacts/`: each artifact being edited, one draft whoever shows it, its unsaved changes kept between visits.
 * - `attachments/`: what waits above each chat's box to go with its next message, kept between visits.
 * - `board-layouts/`: how each board of tasks was last laid out (board, list, flow), kept between visits.
 * - `board-views/`: where each whiteboard was left, kept between visits.
 * - `drafts/`: the messages being written, one a chat, kept between visits.
 * - `flow-map/`: the open Flow map's live state, what is running and what is moving, read a stage or a ticket at a time.
 * - `folds/`: which sections of a details panel are folded, the same in every chat.
 * - `last-projects/`: the project last opened in each workspace, for the workspace's own pages to show its sidebar.
 * - `new-chats/`: each project's new code chat, made on its first message.
 * - `outbox/`: each chat's messages on their way, while the app is open.
 * - `ticket-drawer/`: what the ticket drawer offers from the screen under it, such as adding the ticket to its chat,
 *   and the ticket it shows ahead of the address.
 * - `studio/`: how the studio shows each chat (its tabs, file, panels), kept between visits, and going to a chat.
 * - `persistence/`: how stores are kept in the browser.
 */
export * from './artifacts'
export * from './attachments'
export * from './board-layouts'
export * from './board-views'
export * from './drafts'
export * from './flow-map'
export * from './folds'
export * from './last-projects'
export * from './new-chats'
export * from './outbox'
export * from './studio'
export * from './ticket-drawer'
