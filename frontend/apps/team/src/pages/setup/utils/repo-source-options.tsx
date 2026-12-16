import { FolderGit2, FolderPlus } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'
import type { RepoSource } from '../types'

/** The two ways to a repository, as the switch names them. */
export const REPO_SOURCE_OPTIONS: SegmentedControlOption<RepoSource>[] = [
  { value: 'existing', label: 'Existing repository', icon: <FolderGit2 size={14} aria-hidden /> },
  { value: 'new', label: 'New repository', icon: <FolderPlus size={14} aria-hidden /> },
]
