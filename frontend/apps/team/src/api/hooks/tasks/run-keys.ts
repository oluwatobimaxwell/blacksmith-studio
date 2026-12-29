import { tasksHistoryRetrieveQueryKey, tasksMessagesListQueryKey, tasksRetrieveQueryKey } from '@blacksmith/api'

/** Every ticket's chat history, its turns and messages a page at a time. Matched by the query's name alone: a key
 *  that also carried `path` would only match the ticket it named. */
export function taskHistoryQueryKeyPrefix() {
  return [{ _id: tasksHistoryRetrieveQueryKey({ path: { id: '' } })[0]._id }]
}

/** Every ticket, for the same reason. */
export function taskQueryKeyPrefix() {
  return [{ _id: tasksRetrieveQueryKey({ path: { id: '' } })[0]._id }]
}

/** Every ticket's chat messages. */
export function taskMessagesQueryKeyPrefix() {
  return [{ _id: tasksMessagesListQueryKey({ path: { id: '' } })[0]._id }]
}
