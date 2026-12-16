import { tasksMessagesListQueryKey, tasksRetrieveQueryKey, tasksRunsListQueryKey } from '@blacksmith/api'

/** Every ticket's runs. Matched by the query's name alone: a key that
 *  also carried `path` would only match the ticket it named. */
export function taskRunsQueryKeyPrefix() {
  return [{ _id: tasksRunsListQueryKey({ path: { id: '' } })[0]._id }]
}

/** Every ticket, for the same reason. */
export function taskQueryKeyPrefix() {
  return [{ _id: tasksRetrieveQueryKey({ path: { id: '' } })[0]._id }]
}

/** Every ticket's chat messages. */
export function taskMessagesQueryKeyPrefix() {
  return [{ _id: tasksMessagesListQueryKey({ path: { id: '' } })[0]._id }]
}
