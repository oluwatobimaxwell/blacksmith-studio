'use client'

import { HStack } from '@chakra-ui/react'
import { FilterPill } from '@/components/shared'
import type { PostCategory } from '@/data/blog/post'

interface Props {
  categories: PostCategory[]
  category: PostCategory | null
  onSelect: (category: PostCategory | null) => void
}

/** Every post, or one category of them, as a row of pills. */
export function CategoryFilter({ categories, category, onSelect }: Props) {
  return (
    <HStack as="nav" aria-label="Categories" spacing="xs" justify="center" flexWrap="wrap">
      <FilterPill label="All posts" isActive={category === null} onSelect={() => onSelect(null)} />
      {categories.map((option) => (
        <FilterPill key={option} label={option} isActive={option === category} onSelect={() => onSelect(option)} />
      ))}
    </HStack>
  )
}
