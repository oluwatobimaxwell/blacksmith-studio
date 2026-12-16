import { useNavigate } from 'react-router-dom'
import { ArrowLeft, Compass } from 'lucide-react'
import { Center, HStack } from '@chakra-ui/react'
import { Button, EmptyState, Text } from '@blacksmith/ui-kit'

/** A link that leads nowhere: say so plainly and offer the two ways
 *  out, back where they came from or to their projects. */
export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <Center minH="100dvh" px="md" bg="surface.canvas" flexDirection="column" gap="sm">
      <Text variant="eyebrow" color="ink.faint">
        404
      </Text>
      <EmptyState
        icon={<Compass size={28} strokeWidth={1.5} />}
        title="This page doesn't exist"
        description="The link may be old, or the page has moved."
        action={
          <HStack spacing="sm">
            <Button variant="secondary" leftIcon={<ArrowLeft size={14} />} onClick={() => navigate(-1)}>
              Go back
            </Button>
            <Button variant="primary" onClick={() => navigate('/')}>
              Go to your projects
            </Button>
          </HStack>
        }
      />
    </Center>
  )
}
