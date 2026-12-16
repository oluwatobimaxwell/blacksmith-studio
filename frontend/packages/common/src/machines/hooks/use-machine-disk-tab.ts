import { useEffect, useRef, useState } from 'react'
import type { Machine } from '@blacksmith/api'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useCurrentWorkspace } from '../../hooks/use-current-workspace'
import { useMachineDisk } from '../../queries/machines'
import { toggleItem } from '../../utils/toggle-item'
import { SAFE_CHOICES, chosenBytes, hasChoice, type DiskChoices, type DiskPartKind } from '../utils/disk-choices'
import { useFailureToast } from '../../hooks/use-failure-toast'

/**
 * A server's Disk tab: its disk surveyed the first time the tab is opened on a server online, and again when asked;
 * what to free ticked, the safe kinds to start with and no volume; and freeing it, straight away for the safe kinds,
 * after a confirm naming them when any volume is ticked, as a removed volume's data is gone.
 */
export function useMachineDiskTab(machine: Machine) {
  const failed = useFailureToast()
  const { workspaceId } = useCurrentWorkspace()
  const query = useMachineDisk(workspaceId ?? '', machine.id)
  const [choices, setChoices] = useState<DiskChoices>(SAFE_CHOICES)
  const confirm = useDisclosure()
  const isOnline = machine.state === 'online'
  const { disk } = query
  const survey = disk?.survey ?? null
  const isWorking = !!disk?.working || query.isAsking

  const look = () => query.survey({ onError: failed("Couldn't look at the disk") })
  const asked = useRef(false)
  useEffect(() => {
    if (asked.current || query.isLoading || !isOnline || survey || disk?.working) return
    asked.current = true
    look()
  })

  const free = () => {
    confirm.onClose()
    query.clean(choices, {
      onSuccess: () => setChoices((was) => ({ ...was, volumes: [] })),
      onError: failed("Couldn't free the space"),
    })
  }

  return {
    isLoading: query.isLoading,
    isOnline,
    disk,
    survey,
    isWorking,
    choices,
    toggle: (kind: DiskPartKind) => setChoices((was) => ({ ...was, [kind]: !was[kind] })),
    toggleVolume: (name: string) => setChoices((was) => ({ ...was, volumes: toggleItem(was.volumes, name) })),
    chosenBytes: survey ? chosenBytes(survey, choices) : 0,
    canFree: isOnline && !!survey && !isWorking && hasChoice(choices),
    look,
    /** Freeing: a volume ticked asks first, as its data cannot be had back. */
    ask: () => (choices.volumes.length ? confirm.onOpen() : free()),
    confirm,
    free,
  }
}

export type MachineDiskTab = ReturnType<typeof useMachineDiskTab>
