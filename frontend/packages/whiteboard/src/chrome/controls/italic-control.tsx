import { Italic } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'
import { MarkControl } from './mark-control'

export const ItalicControl = (props: ControlProps) => (
  <MarkControl {...props} mark="italic" icon={Italic} label="Italic" />
)
