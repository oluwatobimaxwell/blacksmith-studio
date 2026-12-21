import { formatLongDate } from '@blacksmith/common/utils'
import { formatBytes } from '@blacksmith/ui-kit'
import pluralize from 'pluralize'
import type { AppInstallation, OutsideApp } from '@blacksmith/api'
import type { UploadedAppRow } from '../app-rows'
import { reachText } from '../reach-text'
import type { AppDetail, AppInfoRow } from './app-detail'
import { appNotice } from './app-notice'
import { showsInText } from './shows-in-text'

/** An uploaded app's page, from what its manifest says of it and Studio's record of it here. */
export function uploadedDetail(installation: AppInstallation, outside: OutsideApp, row: UploadedAppRow): AppDetail {
  const { profile } = outside
  const releasedAt = formatLongDate(outside.released_at)
  const added = [formatLongDate(installation.added_at), installation.added_by].filter(Boolean).join(', by ')
  const projects =
    installation.project_selection === 'all' ? 'All projects' : pluralize('project', installation.projects.length, true)
  const links: AppInfoRow[] = [
    { label: 'Website', url: profile.website },
    { label: 'Help and support', url: profile.support },
    { label: 'Privacy policy', url: profile.privacy },
    { label: 'Terms of service', url: profile.terms },
  ].flatMap(({ label, url }) => (url ? [{ label, value: '', url }] : []))
  const facts: AppInfoRow[] = [
    { label: 'Developer', value: profile.author_name, url: profile.author_url || undefined },
    { label: 'Category', value: profile.category },
    { label: 'Version', value: `${outside.version}, released ${releasedAt}` },
    { label: 'Added here', value: added },
    { label: 'Shows in', value: showsInText(outside.shows_in) },
    { label: 'Projects', value: projects },
    { label: 'Reaches', value: reachText(outside.connect) },
    { label: 'Size', value: formatBytes(outside.size) },
    { label: 'License', value: profile.license },
    { label: 'Studio API', value: outside.studio_api },
  ]
  return {
    key: row.key,
    name: row.label,
    summary: row.hint,
    icon: row.icon,
    logoUrl: profile.logo_url,
    isSuspended: row.outside.isSuspended,
    author: { name: profile.author_name, url: profile.author_url, logoUrl: profile.author_logo_url },
    about: profile.description,
    banner: profile.screenshots[0] ?? null,
    tools: outside.tools,
    skills: outside.skills,
    information: [...facts.filter((fact) => fact.value), ...links],
    outside: row.outside,
    notice: appNotice(row.label, profile.author_name, outside.is_reviewed),
    isBehindOnSecurity: outside.is_behind_on_security,
    ownAppId: installation.is_own ? installation.app_id : '',
  }
}
