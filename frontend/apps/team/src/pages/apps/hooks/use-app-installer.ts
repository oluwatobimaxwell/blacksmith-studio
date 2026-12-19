import { useState } from 'react'
import { getErrorMessage, organizationsAppsBundlesCreateMutation } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useGrantedUpload } from '@blacksmith/common/queries/uploads'
import { useAppBundleReview, useWorkspaceAppMutation } from '@/api/hooks/apps'
import { useProjects } from '@/pages/projects/hooks/use-projects'
import {
  installerChoiceOf,
  installerHeading,
  NO_BUNDLE,
  pickedStep,
  reviewAdds,
  type InstallerStep,
  type PickedBundle,
} from '../utils/installer'
import { reachText } from '../utils/reach-text'
import { useAppLink } from './use-app-link'
import { useInstallerChoice } from './use-installer-choice'

/** How many projects the installer offers to choose from: a workspace's whole list. */
const INSTALLER_PROJECTS = 100

/** The installer the Apps page opens, as its parts read it. */
export type AppInstaller = ReturnType<typeof useAppInstaller>

/** Adding an app in steps: the .zip goes straight to the bucket, the server reads it and says what it adds and asks
 *  for, the admin approves its permissions and projects, and only then is it added. Nothing is added before that. The
 *  installer is mounted only while open, so it starts afresh each time. */
export function useAppInstaller(workspaceId: string) {
  const [picked, setPicked] = useState<PickedBundle>(NO_BUNDLE)
  const put = useGrantedUpload('app_bundle')
  const review = useAppBundleReview()
  const add = useWorkspaceAppMutation(workspaceId, organizationsAppsBundlesCreateMutation())
  const choice = useInstallerChoice()
  const failed = useFailureToast()('Could not add the app')
  const appLink = useAppLink()

  const refuse = (error: Error) => {
    setPicked((now) => ({ ...now, refusal: getErrorMessage(error) }))
  }
  const choose = (file: File) => {
    setPicked({ ...NO_BUNDLE, fileName: file.name })
    put(file, workspaceId, {
      onSuccess: (uploadId) =>
        review.mutate(
          { path: { org_id: workspaceId }, body: { upload: uploadId } },
          {
            onSuccess: (reviewed) => {
              setPicked((now) => ({ ...now, uploadId, review: reviewed }))
              choice.start(installerChoiceOf(reviewed))
            },
            onError: refuse,
          },
        ),
      onError: refuse,
    })
  }
  const confirm = () => {
    const { optional, selection, projects } = choice
    add.mutate(
      {
        path: { org_id: workspaceId },
        body: { upload: picked.uploadId, optional, project_selection: selection, projects },
      },
      { onError: failed },
    )
  }
  const restart = () => {
    add.reset()
    setPicked(NO_BUNDLE)
  }
  const step: InstallerStep = add.isSuccess ? 'done' : add.isPending ? 'adding' : pickedStep(picked)

  return {
    step,
    ...picked,
    heading: installerHeading(step, picked.review, picked.fileName),
    pageLink: picked.review ? appLink(picked.review.id) : null,
    adds: picked.review ? reviewAdds(picked.review) : [],
    reach: reachText(picked.review?.connect ?? []),
    choice,
    projects: useProjects(workspaceId, INSTALLER_PROJECTS).projects,
    choose,
    confirm,
    restart,
  }
}
