import { formatLongDate } from '@blacksmith/common/utils'
import { formatBytes } from '@blacksmith/ui-kit'
import pluralize from 'pluralize'
import type { AppInstallation, OutsideApp } from '@blacksmith/api'
import type { UploadedAppRow } from '../app-rows'
import type { AppDetail, AppLinkEntry } from './app-detail'
import { showsInText } from './shows-in-text'

/** An uploaded app's page, from what its manifest says of it and Studio's record of it here. */
export function uploadedDetail(installation: AppInstallation, outside: OutsideApp, row: UploadedAppRow): AppDetail {
  const { profile } = outside
  const author = profile.author_name || 'Not given'
  const releasedAt = formatLongDate(outside.released_at)
  const added = [formatLongDate(installation.added_at), installation.added_by].filter(Boolean).join(', by ')
  const links: AppLinkEntry[] = [
    { label: 'Website', url: profile.website },
    { label: 'Help and support', url: profile.support },
    { label: 'Privacy policy', url: profile.privacy },
  ].filter((link) => link.url)
  return {
    key: row.key,
    name: row.label,
    summary: row.hint,
    icon: row.icon,
    logoUrl: profile.logo_url,
    isReviewed: outside.is_reviewed,
    author: { name: profile.author_name, url: profile.author_url, logoUrl: profile.author_logo_url },
    about: profile.description,
    releaseNotes: profile.release_notes,
    screenshots: profile.screenshots,
    reaches: outside.connect,
    links,
    facts: [
      { label: 'Author', value: author },
      { label: 'Version', value: outside.version },
      { label: 'Released', value: releasedAt },
      { label: 'Added here', value: added },
      ...(profile.category ? [{ label: 'Category', value: profile.category }] : []),
      { label: 'Size', value: formatBytes(outside.size) },
      ...(profile.license ? [{ label: 'License', value: profile.license }] : []),
      { label: 'Studio API', value: outside.studio_api },
    ].filter((fact) => fact.value),
    versions: installation.versions.map((entry) => ({
      version: entry.version,
      uploadedAt: formatLongDate(entry.uploaded_at),
      uploadedBy: entry.uploaded_by,
      isRunning: entry.version === outside.version,
    })),
    workspace: {
      isSuspended: row.outside.isSuspended,
      showsIn: showsInText(outside.shows_in),
      projects:
        installation.project_selection === 'all'
          ? 'All projects'
          : pluralize('project', installation.projects.length, true),
    },
    outside: row.outside,
    version: outside.version,
    releasedAt,
    byline: [`Version ${outside.version}`, `Released ${releasedAt}`],
  }
}
