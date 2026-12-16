import type { ReactNode } from 'react'
import { Dialog, Flex, Text } from '@blacksmith/ui-kit'
import { SectionFeatureRow, type SectionFeature } from './section-feature-row'

export interface SectionInfo {
  /** Human-readable headline for the modal — e.g. "Your daily loop". */
  title: string
  /** Subhead under the title. One short paragraph explaining the
   *  section's purpose. */
  description: ReactNode
  /** Per-feature breakdown so the user can see what each surface
   *  inside the section is for. Renders as a vertical list below
   *  the description. */
  features: SectionFeature[]
}

interface SectionInfoDialogProps {
  isOpen: boolean
  onClose: () => void
  /** Small eyebrow shown above the info title — the section name
   *  itself (e.g. "Works"). */
  sectionName: string
  info: SectionInfo
}

/** Explainer modal for a sidebar section — title, what-it's-for
 *  paragraph, and a feature-by-feature list. Wraps the kit `Dialog`
 *  so callers only pass data. */
export function SectionInfoDialog({ isOpen, onClose, sectionName, info }: SectionInfoDialogProps) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <Flex direction="column" gap="xs">
          <Text variant="eyebrow" letterSpacing="0.14em" color="ink.muted">
            {sectionName}
          </Text>
          <Text fontSize="lg" fontWeight={600} color="ink" lineHeight="1.3">
            {info.title}
          </Text>
        </Flex>
      }
    >
      <Flex direction="column" gap="lg">
        <Text fontSize="14px" color="ink.muted" lineHeight="1.65">
          {info.description}
        </Text>
        <Flex direction="column" gap="md">
          {info.features.map((feature) => (
            <SectionFeatureRow key={feature.label} {...feature} />
          ))}
        </Flex>
      </Flex>
    </Dialog>
  )
}
