import { useRef } from 'react'
import { Box } from '@chakra-ui/react'
import { Button, Dialog, Flex, Input, Text } from '@blacksmith/ui-kit'
import { Download, FileText, Upload } from 'lucide-react'
import { BULK_INVITE_SAMPLE_ROWS, downloadBulkInviteSample } from './bulk-invite-sample'
import { useBulkInviteForm } from './use-bulk-invite-form'

export interface OrgMemberBulkInviteModalProps {
  isOpen: boolean
  onClose: () => void
  orgId: string
}

const FORM_ID = 'shared-org-bulk-invite-form'

/**
 * CSV bulk-invite dialog — one file, first column is the email,
 * headers skipped, existing members quietly ignored. Owns its file
 * state + mutation via `useBulkInviteForm`.
 */
export function OrgMemberBulkInviteModal({ isOpen, onClose, orgId }: OrgMemberBulkInviteModalProps) {
  const { file, setFile, isSubmitting, onSubmit, reset } = useBulkInviteForm({ orgId, onSuccess: onClose })
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Bulk invite members"
      footer={
        <Flex gap="sm">
          <Button variant="subtle" onClick={handleClose} type="button">
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={FORM_ID} isLoading={isSubmitting} isDisabled={!file}>
            Upload + send
          </Button>
        </Flex>
      }
    >
      <form id={FORM_ID} onSubmit={onSubmit} noValidate>
        <Flex direction="column" gap="md">
          <Text variant="muted" fontSize="sm">
            Put one email address per row in the first column. An &ldquo;email&rdquo; header row is optional —
            it&rsquo;s skipped if present. People already in the org are quietly ignored.
          </Text>

          <Box borderWidth="1px" borderColor="border.subtle" borderRadius="md" overflow="hidden">
            <Flex
              align="center"
              justify="space-between"
              gap="sm"
              px="md"
              py="xs"
              bg="surface.subtle"
              borderBottomWidth="1px"
              borderColor="border.subtle"
            >
              <Text
                fontSize="xs"
                fontWeight="medium"
                color="ink.muted"
                textTransform="uppercase"
                letterSpacing="0.06em"
              >
                Example
              </Text>
              <Button
                variant="subtle"
                size="sm"
                leftIcon={<Download size={13} aria-hidden />}
                onClick={downloadBulkInviteSample}
                type="button"
              >
                Download sample
              </Button>
            </Flex>
            <Box px="md" py="sm" fontFamily="mono" fontSize="12px" lineHeight="1.7" whiteSpace="pre" overflowX="auto">
              {BULK_INVITE_SAMPLE_ROWS.map((row, i) => (
                <Text as="div" key={row} color={i === 0 ? 'ink.faint' : 'ink'}>
                  {row}
                  {i === 0 ? '   (optional header)' : ''}
                </Text>
              ))}
            </Box>
          </Box>

          <Input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            display="none"
            onChange={(e) => {
              const next = e.target.files?.[0] ?? null
              setFile(next)
            }}
          />

          <Box
            as="button"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            borderWidth="1px"
            borderStyle="dashed"
            borderColor="border.default"
            borderRadius="md"
            px="lg"
            py="lg"
            textAlign="center"
            _hover={{ bg: 'bg.subtle' }}
            transition="background 120ms ease"
          >
            <Flex direction="column" align="center" gap="xs">
              {file ? (
                <>
                  <FileText size={20} />
                  <Text fontWeight="medium">{file.name}</Text>
                  <Text variant="muted" fontSize="xs">
                    {(file.size / 1024).toFixed(1)} KB · click to replace
                  </Text>
                </>
              ) : (
                <>
                  <Upload size={20} />
                  <Text fontWeight="medium">Choose a CSV file</Text>
                  <Text variant="muted" fontSize="xs">
                    .csv up to a few MB
                  </Text>
                </>
              )}
            </Flex>
          </Box>
        </Flex>
      </form>
    </Dialog>
  )
}
