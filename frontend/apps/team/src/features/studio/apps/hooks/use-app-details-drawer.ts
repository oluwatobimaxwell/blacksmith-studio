import { useEffect, useState } from 'react'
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
import { LAUNCHER_SECTIONS, type LauncherSection } from '../utils/launcher-sections'
import { appDetailsSchema } from '../utils/app-details-schema'
import { appDetailSectionsWithErrors, appDetailSummaries } from '../utils/app-details-sections'
import { useAppIcon } from './use-app-icon'

/** An app's details, from its tab, with its icon: its manifest, read from the app's folder on the chat's machine while the drawer is
 *  open, as a form; written out on Save and saved there as the Code tab saves a file, the app's newest, with the same check that the machine's
 *  copy has not moved on. The drawer closes once the save is in. */
export function useAppDetailsDrawer(work: StudioBranch, appId: string, isOpen: boolean, onClose: () => void) {
  const editing = useFileEditing(work, openFileSource(work, appId), isOpen ? APP_MANIFEST : null, appId, {
    preloadEditor: false,
  })
  const { canEdit, draft, start, justSaved, cancel } = editing
  const manifest = manifestOf(draft?.original)
  const facts = manifest ? appFactsOf(manifest) : null
  const icon = useAppIcon(work, appId, facts?.logo ?? '', isOpen)
  const form = useForm<AppDetails>({
    resolver: zodResolver(appDetailsSchema),
    values: manifest ? appDetailsOf(manifest) : undefined,
  })

  const values = useWatch({ control: form.control })
  // The first section open; one with an error opens too, on Save.
  const [openSections, setOpenSections] = useState<number[]>([0])
  const openWithErrors = (errors: Parameters<typeof appDetailSectionsWithErrors>[0]) =>
    setOpenSections((open) => [...new Set([...open, ...appDetailSectionsWithErrors(errors)])])

  useEffect(() => {
    if (isOpen && canEdit && !draft) start()
  }, [isOpen, canEdit, draft, start])

  const close = () => {
    cancel()
    icon.reset()
    setOpenSections([0])
    onClose()
  }

  useEffect(() => {
    if (justSaved) close()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [justSaved])

  return {
    form,
    /** The app's id, version, glyph and logo, as its manifest has them; null until it is read. */
    facts,
    icon,
    /** Its line in Studio's menu, as the form has it now. */
    preview: { label: values.label ?? '', hint: values.hint ?? '', section: values.section ?? LAUNCHER_SECTIONS[0] },
    /** Its name as the form has it now, for the drawer's head. */
    name: values.name ?? '',
    /** What each section holds now, shown while it is folded. */
    summaries: appDetailSummaries(values, icon),
    openSections,
    setOpenSections,
    onSection: (next: LauncherSection) => form.setValue('section', next, { shouldDirty: true }),
    errors: form.formState.errors,
    /** Why the form cannot be shown, '' while it can or is on its way. */
    blocked:
      editing.needsMachine || (draft && !manifest ? `${APP_MANIFEST} is not valid JSON. Fix it on the Code tab.` : ''),
    isLoading: !draft && !editing.needsMachine,
    isDirty: form.formState.isDirty || icon.isChanged,
    isSaving: editing.isSaving || icon.isSaving,
    /** The machine's copy moved on since the drawer opened: keep these details over it, or take its. */
    conflict: editing.conflict ? { keepMine: editing.keepMine, takeTheirs: editing.takeTheirs } : null,
    // The icon first, so the manifest names only an icon the app's folder has.
    save: form.handleSubmit(async (details) => {
      if (!manifest) return
      const logo = await icon.save()
      if (logo !== null) editing.saveText(manifestWithDetails(manifest, details, logo))
    }, openWithErrors),
    close,
  }
}

export type AppDetailsDrawerState = ReturnType<typeof useAppDetailsDrawer>
