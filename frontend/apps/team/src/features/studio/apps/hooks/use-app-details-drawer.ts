import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import type { StudioBranch } from '../../utils/studio-branch'
import { useFileEditing } from '../../code/hooks/use-file-editing'
import { openFileSource } from '../../code/utils/open-file-source'
import {
  APP_MANIFEST,
  appDetailsOf,
  appFactsOf,
  manifestOf,
  manifestWithDetails,
  type AppDetails,
} from '../utils/app-details'
import type { LauncherSection } from '../utils/launcher-sections'
import { appDetailsSchema } from '../utils/app-details-schema'

/** An app's details, from its tab: its manifest, read from the app's folder on the chat's machine while the drawer is
 *  open, as a form; written out on Save and saved there as the Code tab saves a file, the app's newest, with the same check that the machine's
 *  copy has not moved on. The drawer closes once the save is in. */
export function useAppDetailsDrawer(work: StudioBranch, appId: string, isOpen: boolean, onClose: () => void) {
  const editing = useFileEditing(work, openFileSource(work, appId), isOpen ? APP_MANIFEST : null, appId, {
    preloadEditor: false,
  })
  const { canEdit, draft, start, justSaved, cancel } = editing
  const manifest = manifestOf(draft?.original)
  const form = useForm<AppDetails>({
    resolver: zodResolver(appDetailsSchema),
    values: manifest ? appDetailsOf(manifest) : undefined,
  })

  const [label, hint, section] = useWatch({ control: form.control, name: ['label', 'hint', 'section'] })

  useEffect(() => {
    if (isOpen && canEdit && !draft) start()
  }, [isOpen, canEdit, draft, start])

  const close = () => {
    cancel()
    onClose()
  }

  useEffect(() => {
    if (justSaved) close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justSaved])

  return {
    form,
    /** The app's id, version and icon, as its manifest has them; null until it is read. */
    facts: manifest ? appFactsOf(manifest) : null,
    /** Its line in Studio's menu, as the form has it now. */
    preview: { label, hint, section },
    onSection: (next: LauncherSection) => form.setValue('section', next, { shouldDirty: true }),
    errors: form.formState.errors,
    /** Why the form cannot be shown, '' while it can or is on its way. */
    blocked:
      editing.needsMachine || (draft && !manifest ? `${APP_MANIFEST} is not valid JSON. Fix it on the Code tab.` : ''),
    isLoading: !draft && !editing.needsMachine,
    isDirty: form.formState.isDirty,
    isSaving: editing.isSaving,
    /** The machine's copy moved on since the drawer opened: keep these details over it, or take its. */
    conflict: editing.conflict ? { keepMine: editing.keepMine, takeTheirs: editing.takeTheirs } : null,
    save: form.handleSubmit((details) => manifest && editing.saveText(manifestWithDetails(manifest, details))),
    close,
  }
}

export type AppDetailsDrawerState = ReturnType<typeof useAppDetailsDrawer>
