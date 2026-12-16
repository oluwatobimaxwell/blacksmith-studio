import { Bold } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'
import { MarkControl } from './mark-control'

export const BoldControl = (props: ControlProps) => <MarkControl {...props} mark="bold" icon={Bold} label="Bold" />
