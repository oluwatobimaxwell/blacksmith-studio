import { useCodebaseFile } from '@blacksmith/common/queries/projects'
import { useToast } from '@blacksmith/ui-kit'
import type { StudioBranch } from '../../utils/studio-branch'
import { useMachineFileWrite } from '../../code/hooks/use-machine-file-write'
import { openFileSource } from '../../code/utils/open-file-source'
import { fileWriteRefusal, type FileWrite } from '../../code/utils/file-write'
import { APP_ICON_PATH } from '../utils/app-details'
import { dataUrlOf } from '../utils/data-url-of'
import type { SquareIcon } from '../utils/square-icon'
import { useAppIconPick } from './use-app-icon-pick'

/**
 * An app's icon in its details: the logo its manifest names (`logo`, a path in the app's folder), read from the chat's
 * machine while the drawer is open; the one picked in its place, or its taking away; and saving a picked one into the
 * app's folder at `APP_ICON_PATH`, over the icon there before, as an image's bytes.
 */
export function useAppIcon(work: StudioBranch, appId: string, logo: string, isOpen: boolean) {
  const pick = useAppIconPick()
  const { data: file } = useCodebaseFile(openFileSource(work, appId), isOpen && logo ? logo : null)
  const writer = useMachineFileWrite(work.target)
  const toast = useToast()
  const current = file?.path === logo ? dataUrlOf(file) : ''

  // Over the icon read there when it was; added where there is none; written over one that was not read, as the
  // person chose a new icon.
  const write = async (icon: SquareIcon, openedSha: string): Promise<FileWrite> => {
    const written = await writer.write({
      path: APP_ICON_PATH,
      content: icon.base64,
      encoding: 'base64',
      opened_sha: openedSha,
      app: appId,
    })
    return written.outcome === 'changed' && !openedSha ? write(icon, written.theirsSha) : written
  }

  return {
    ...pick,
    /** What the drawer shows as the icon now: the one picked, else the one the app has; '' for none. */
    src: pick.picked?.dataUrl ?? (pick.isRemoved ? '' : current),
    isSaving: writer.isWriting,
    /** Saves a picked icon, and settles with the logo the manifest should then name: `APP_ICON_PATH`, '' once taken
     *  away, the one it had when nothing was picked, or null when the icon could not be saved, which a toast says. */
    save: async (): Promise<string | null> => {
      if (pick.isRemoved) return ''
      if (!pick.picked) return logo
      const written = await write(pick.picked, file?.path === APP_ICON_PATH ? file.sha : '')
      if (written.outcome === 'saved') return APP_ICON_PATH
      toast({ intent: 'danger', title: 'Icon not saved', description: fileWriteRefusal(written) })
      return null
    },
  }
}

export type AppIcon = ReturnType<typeof useAppIcon>
