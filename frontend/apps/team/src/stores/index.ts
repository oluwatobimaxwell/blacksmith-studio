/**
 * The app's client stores, on Zustand: each a small store made once, read through hooks that select one value, and
 * changed through actions that never subscribe.
 * - `artifacts/`: each artifact being edited, one draft whoever shows it, its unsaved changes kept between visits.
 * - `board-views/`: where each whiteboard was left, kept between visits.
 * - `drafts/`: the messages being written, one a chat, kept between visits.
 * - `folds/`: which sections of a details panel are folded, the same in every chat.
 * - `new-chats/`: each project's new code chat, made on its first message.
 * - `outbox/`: each chat's messages on their way, while the app is open.
 * - `studio/`: how the studio shows each chat (its tabs, file, panels), kept between visits, and going to a chat.
 * - `persistence/`: how stores are kept in the browser.
 */
export * from './artifacts'
export * from './board-views'
export * from './drafts'
export * from './folds'
export * from './new-chats'
export * from './outbox'
export * from './studio'
