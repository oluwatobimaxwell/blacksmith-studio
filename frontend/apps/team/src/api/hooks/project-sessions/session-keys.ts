import {
  projectSessionsCurrentRetrieveQueryKey,
  projectSessionsListQueryKey,
  projectSessionsMineListQueryKey,
  projectSessionsWithListQueryKey,
} from '@blacksmith/api'

/** Every project's chat history, matched by the query's name alone: a key with `query` would match one project's. */
export function projectSessionsHistoryKeyPrefix() {
  return [{ _id: projectSessionsListQueryKey({ query: { project: '' } })[0]._id }]
}

/** Every project's current chat, for the same reason. */
export function projectSessionsCurrentKeyPrefix() {
  return [{ _id: projectSessionsCurrentRetrieveQueryKey({ query: { project: '' } })[0]._id }]
}

/** Every list of a person's chats with one teammate, for the same reason. */
export function projectSessionsWithKeyPrefix() {
  return [{ _id: projectSessionsWithListQueryKey({ query: { project: '', agent_slug: '' } })[0]._id }]
}

/** Every list of all a person's chats on a project, for the same reason. */
export function projectSessionsMineKeyPrefix() {
  return [{ _id: projectSessionsMineListQueryKey({ query: { project: '' } })[0]._id }]
}

/** Every list that a chat started, given away or deleted changes. */
export function projectSessionsListsKeyPrefixes() {
  return [
    projectSessionsHistoryKeyPrefix(),
    projectSessionsCurrentKeyPrefix(),
    projectSessionsWithKeyPrefix(),
    projectSessionsMineKeyPrefix(),
  ]
}
