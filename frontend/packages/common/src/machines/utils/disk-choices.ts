import pluralize from 'pluralize'
import type { DiskSurvey } from '@blacksmith/api'

/** The kinds of what Docker keeps that come back when needed, by their key in a survey and in the choices. */
export type DiskPartKind = 'images' | 'build_cache' | 'containers'

/** What a person chose to free on a server: the safe kinds, and the unused volumes by name. */
export type DiskChoices = Record<DiskPartKind, boolean> & { volumes: string[] }

/** The safe kinds chosen to start with, since anything they free is built or pulled again; no volume, which holds data. */
export const SAFE_CHOICES: DiskChoices = { images: true, build_cache: true, containers: true, volumes: [] }

/** Each safe kind as the Disk tab offers it: its name, and what it is on this server. */
export const DISK_PARTS: readonly { kind: DiskPartKind; label: string; detail: (survey: DiskSurvey) => string }[] = [
  {
    kind: 'images',
    label: 'Unused images',
    detail: (survey) => `${pluralize('image', survey.images.unused_count ?? 0, true)} no container uses`,
  },
  { kind: 'build_cache', label: 'Build cache', detail: () => 'Layers kept to make builds faster' },
  {
    kind: 'containers',
    label: 'Stopped containers',
    detail: (survey) => `${pluralize('container', survey.containers.stopped_count ?? 0, true)} not running`,
  },
]

/** How much choosing these frees, as the survey counted it. */
export function chosenBytes(survey: DiskSurvey, choices: DiskChoices): number {
  const parts = DISK_PARTS.reduce((sum, { kind }) => sum + (choices[kind] ? survey[kind].reclaimable_bytes : 0), 0)
  return (
    parts +
    survey.volumes
      .filter((volume) => choices.volumes.includes(volume.name))
      .reduce((sum, volume) => sum + volume.size_bytes, 0)
  )
}

/** All that could go: every safe kind and every unused volume. */
export function reclaimableBytes(survey: DiskSurvey): number {
  return chosenBytes(survey, {
    images: true,
    build_cache: true,
    containers: true,
    volumes: survey.volumes.map((volume) => volume.name),
  })
}

/** Whether anything at all is chosen. */
export function hasChoice(choices: DiskChoices): boolean {
  return DISK_PARTS.some(({ kind }) => choices[kind]) || choices.volumes.length > 0
}

/** Who a volume belonged to, for its row: its environment, else its project, else that no deploy made it. */
export function volumeOwner(volume: { environment?: string; project: string }): string {
  return volume.environment || (volume.project ? `Project ${volume.project}` : 'Not from a deploy')
}
