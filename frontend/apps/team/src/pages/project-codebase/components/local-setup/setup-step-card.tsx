import { ExternalLink } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { CodeViewer, Link, Text } from '@blacksmith/ui-kit'
import type { SetupStep } from '../../utils'

interface SetupStepCardProps {
  step: SetupStep
  /** 1-based, shown as the step's number. */
  position: number
}

/** One numbered step: what it is, why, what to type, and where it
 *  lands. */
export function SetupStepCard({ step, position }: SetupStepCardProps) {
  return (
    <Box>
      <Flex align="baseline" gap="sm" mb="sm">
        <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint">
          {String(position).padStart(2, '0')}
        </Text>
        <Text fontSize="14px" fontWeight={600} color="ink">
          {step.title}
        </Text>
      </Flex>

      {step.detail && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6" mb="sm">
          {step.detail}
        </Text>
      )}

      <CodeViewer
        code={step.commands}
        language="bash"
        showLineNumbers={false}
        // Wrapped, unlike a file. A clone URL is wider than this
        // panel will ever be, and scrolling it puts the half somebody
        // needs underneath the copy button — which they cannot see to
        // know is there. These are commands to take, not code to read.
        wrap
        // `CodeViewer` fills its parent by default, which is what the
        // file panel wants and the opposite of what a three-word
        // command wants: stretched, `blacksmith dev` sat at the top
        // of a block six times its height.
        h="auto"
        borderRadius="md"
      />

      {step.urls && step.urls.length > 0 && (
        <Flex direction="column" gap="xs" mt="sm">
          {step.urls.map((url) => (
            <Link
              key={url}
              href={url}
              isExternal
              display="inline-flex"
              alignItems="center"
              gap="xs"
              fontSize="12px"
              fontFamily="mono"
              color="ink.muted"
              _hover={{ color: 'accent' }}
            >
              {url}
              <ExternalLink size={11} aria-hidden />
            </Link>
          ))}
        </Flex>
      )}
    </Box>
  )
}
