import { components as forge } from '../../forge'
import { Badge } from './badge'
import { Button } from './button'
import { Heading } from './heading'
import { NavItem } from './nav-item'
import { SegmentedControl } from './segmented-control'
import { Tabs } from './tabs'

/** Forge's components, with Studio's shapes in place of a few. */
export const components = { ...forge, Badge, Button, Heading, NavItem, SegmentedControl, Tabs }
