'use client'

import { Center, VStack, type BoxProps } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { Image as ImageIcon, Video } from 'lucide-react'
import { type FeatureMedia, MEDIA_KIND_LABEL, MediaKind } from '@/data/media/feature-media'
import { AppWindow } from './app-window'

export interface MediaPlaceholderProps extends BoxProps {
  media: FeatureMedia
  /** The app window's title, the part of the studio it will show. */
  title: string
}

/** An app window that holds the place of a capture still to be taken, saying what it will show. */
export function MediaPlaceholder({ media, title, ...rest }: MediaPlaceholderProps) {
  const KindIcon = media.kind === MediaKind.Video ? Video : ImageIcon
  return (
    <AppWindow title={title} {...rest}>
      <Center flex={1} p="lg">
        <VStack spacing="sm" maxW="380px" textAlign="center">
          <Center boxSize="44px" borderRadius="full" bg="rgba(127,127,127,0.16)" opacity={0.85}>
            <KindIcon size={20} strokeWidth={1.6} aria-hidden />
          </Center>
          <Text fontSize="13px" fontWeight={500} letterSpacing="0.02em" color="inherit" opacity={0.85}>
            {MEDIA_KIND_LABEL[media.kind]}
          </Text>
          <Text fontSize="14px" lineHeight="1.55" color="inherit" opacity={0.75}>
            {media.shows}
          </Text>
        </VStack>
      </Center>
    </AppWindow>
  )
}
