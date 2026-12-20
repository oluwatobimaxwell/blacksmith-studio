import { projectSessionsAppsEntriesRetrieveQueryKey, projectSessionsAppsFileRetrieveQueryKey } from '@blacksmith/api'

const ANY = { path: { id: '', app_id: '' } }

/** Every read of one Studio app's latest save, a folder or a file, in any chat. */
export function appSourceKeys(appId: string) {
  return [
    [{ _id: projectSessionsAppsEntriesRetrieveQueryKey(ANY)[0]._id, path: { app_id: appId } }],
    [{ _id: projectSessionsAppsFileRetrieveQueryKey(ANY)[0]._id, path: { app_id: appId } }],
  ]
}
