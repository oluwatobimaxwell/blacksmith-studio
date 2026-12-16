'use client'

import { useEffect, useState } from 'react'

/** The band of the window a section must cross to count as the one being read: a little above the middle. */
const READING_BAND = '-35% 0px -55% 0px'

/** Which of the sections with these ids is being read: none above the first, and none when there are none. */
export function useSectionInView(ids: string[]): string | undefined {
  const [active, setActive] = useState<string>()
  const key = ids.join(' ')

  useEffect(() => {
    setActive(undefined)
    const sections = key
      .split(' ')
      .filter(Boolean)
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null)
    if (sections.length === 0) return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        const crossing = entries.find((entry) => entry.isIntersecting)
        if (crossing) setActive(crossing.target.id)
        else if (window.scrollY < window.innerHeight / 2) setActive(undefined)
      },
      { rootMargin: READING_BAND },
    )
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [key])

  return active
}
