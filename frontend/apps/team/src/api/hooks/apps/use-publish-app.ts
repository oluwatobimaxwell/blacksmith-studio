import { organizationsAppsBuildsPublishCreateMutation, useApiMutation } from '@blacksmith/api'

/** Publish pressed on an app built in Studio, with the version asked; its build goes on in the background, and the
 *  plan is read again from the publish's news. */
export function usePublishApp() {
  return useApiMutation(organizationsAppsBuildsPublishCreateMutation())
}
