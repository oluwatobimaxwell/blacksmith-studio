import { Box, Flex, HStack } from '@chakra-ui/react'
import { Download, FileText } from 'lucide-react'
import { CANVAS_PERMISSIONS, UNTRUSTED_DOCUMENT_SANDBOX } from '../../../atoms/sandbox-frame'
import { Text } from '../../../atoms/text'
import { RetryableViewer } from './retryable-viewer'
import { SheetViewer } from './sheet-viewer'
import { SlidesViewer } from './slides-viewer'
import { TextViewer } from './text-viewer'
import { WordViewer } from './word-viewer'
import { attachmentSrc, type AttachmentKind } from './utils'
import type { ConversationAttachment } from '../types'

interface ViewerBodyProps {
  attachment: ConversationAttachment
  kind: AttachmentKind
}

/**
 * Picks the right inline renderer for an attachment opened in the
 * viewer modal. Images / videos / audio / PDFs render natively;
 * Word documents, spreadsheets and PowerPoint decks are read in the
 * browser;
 * markdown / code / text get fetched and rendered inline; anything
 * else falls back to a centered file-icon card with a download CTA.
 */
export function ViewerBody({ attachment, kind }: ViewerBodyProps) {
  return (
    <RetryableViewer>
      <ViewerContent attachment={attachment} kind={kind} />
    </RetryableViewer>
  )
}

/** The renderer itself, mounted afresh on each try. */
function ViewerContent({ attachment, kind }: ViewerBodyProps) {
  const src = attachmentSrc(attachment)
  if (!src) return <FallbackBody attachment={attachment} />

  if (kind === 'image') return <ImageViewer src={src} alt={attachment.name} />
  if (kind === 'video') return <VideoViewer src={src} />
  if (kind === 'audio') {
    return <AudioViewer src={src} name={attachment.name} />
  }
  if (kind === 'pdf') return <PdfViewer src={src} title={attachment.name} />
  if (kind === 'word') return <WordViewer src={src} />
  if (kind === 'sheet') return <SheetViewer src={src} />
  if (kind === 'slides') return <SlidesViewer src={src} />
  if (kind === 'html') return <HtmlViewer src={src} title={attachment.name} />
  if (kind === 'markdown') {
    return <TextViewer attachment={attachment} src={src} mode="markdown" />
  }
  if (kind === 'code') {
    return <TextViewer attachment={attachment} src={src} mode="code" />
  }
  if (kind === 'text') {
    return <TextViewer attachment={attachment} src={src} mode="text" />
  }
  return <FallbackBody attachment={attachment} />
}

function ImageViewer({ src, alt }: { src: string; alt: string }) {
  return (
    <Box
      as="img"
      src={src}
      alt={alt}
      maxW="100%"
      maxH="100%"
      objectFit="contain"
      borderRadius="md"
      boxShadow="0 24px 48px rgba(0,0,0,0.45)"
    />
  )
}

function VideoViewer({ src }: { src: string }) {
  return <Box as="video" src={src} controls maxW="100%" maxH="100%" borderRadius="md" bg="black" />
}

function AudioViewer({ src, name }: { src: string; name: string }) {
  return (
    <Flex
      direction="column"
      align="center"
      gap="lg"
      bg="rgba(255,255,255,0.05)"
      border="1px solid"
      borderColor="rgba(255,255,255,0.1)"
      borderRadius="lg"
      px="xl"
      py="lg"
      minW={{ base: '90%', md: '480px' }}
    >
      <Text as="span" color="white" fontSize="14px" fontWeight={500}>
        {name}
      </Text>
      <Box as="audio" src={src} controls w="full" />
    </Flex>
  )
}

function PdfViewer({ src, title }: { src: string; title: string }) {
  return <Box as="iframe" src={src} title={title} w="100%" h="100%" bg="white" borderRadius="md" border="none" />
}

function HtmlViewer({ src, title }: { src: string; title: string }) {
  /* An uploaded HTML file is untrusted code running inside an
   * authenticated app, which is the same problem a canvas has — so it
   * answers to the same contract rather than a second one that drifted
   * (see `UNTRUSTED_DOCUMENT_SANDBOX`). Omitting `allow-same-origin` is
   * the load-bearing part: it forces an opaque origin even though the
   * frame is in this tab, so the document cannot reach the session,
   * storage or parent DOM.
   *
   * Unlike a canvas there is no CSP underneath this one — the document
   * is fetched rather than assembled here, so its headers are its
   * server's. It therefore gets the stricter of the two sandboxes, and
   * network egress is a question for whatever serves the file. */
  return (
    <Box
      as="iframe"
      src={src}
      title={title}
      sandbox={UNTRUSTED_DOCUMENT_SANDBOX}
      allow={CANVAS_PERMISSIONS}
      referrerPolicy="no-referrer"
      w="100%"
      h="100%"
      bg="white"
      borderRadius="md"
      border="none"
    />
  )
}

export function FallbackBody({ attachment }: { attachment: ConversationAttachment }) {
  const href = attachment.url ?? attachment.previewUrl
  return (
    <Flex direction="column" align="center" gap="md" color="white" textAlign="center" px="lg">
      <Box w="64px" h="64px" borderRadius="full" bg="rgba(255,255,255,0.08)" display="grid" placeItems="center">
        <FileText size={28} aria-hidden />
      </Box>
      <Text as="span" fontSize="16px" fontWeight={600} color="white">
        {attachment.name}
      </Text>
      <Text as="span" fontSize="13px" color="rgba(255,255,255,0.7)">
        No inline preview available for this file type.
      </Text>
      {href && (
        <HStack
          as="a"
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          download={attachment.name}
          gap="8px"
          px="14px"
          py="8px"
          borderRadius="md"
          bg="white"
          color="ink"
          textDecoration="none"
          fontWeight={500}
          fontSize="13px"
          mt="sm"
          _hover={{ bg: 'rgba(255,255,255,0.85)' }}
        >
          <Download size={14} aria-hidden />
          Download
        </HStack>
      )}
    </Flex>
  )
}
