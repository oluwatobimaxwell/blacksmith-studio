import { useState } from 'react'
import type { WorkProject } from '@blacksmith/api'
import { projectsNamed } from '../utils'

/** What the overview's search holds, and the projects it leaves. */
export function useProjectSearch(projects: WorkProject[]) {
  const [term, setTerm] = useState('')
  return { term, setTerm, shown: projectsNamed(projects, term) }
}
