'use client'

import { Box, Wrap, WrapItem, type BoxProps } from '@chakra-ui/react'
import { useState } from 'react'
import { FilterPill, Kicker } from '@/components/shared'
import { type Term } from '@/data/blog/term'
import { TERMS } from '@/data/blog/terms'
import { TermCard } from './term-card'

interface Props extends BoxProps {
  terms: Term[]
}

/** The industry ideas a post leans on, as tags: pick one to see what it means and where to read about it. */
export function PostTerms({ terms, ...rest }: Props) {
  const [picked, setPicked] = useState(terms[0])
  return (
    <Box as="section" aria-label="Learn the ideas in this post" maxW="680px" {...rest}>
      <Kicker fontSize="11.5px" color="ink.faint">
        Learn the ideas in this post
      </Kicker>
      <Wrap mt="md" spacing="sm">
        {terms.map((term) => (
          <WrapItem key={term}>
            <FilterPill
              label={TERMS[term].name}
              isActive={term === picked}
              onSelect={() => setPicked(term)}
              isOutlined
            />
          </WrapItem>
        ))}
      </Wrap>
      {picked && (
        <Box mt="md">
          <TermCard term={TERMS[picked]} />
        </Box>
      )}
    </Box>
  )
}
