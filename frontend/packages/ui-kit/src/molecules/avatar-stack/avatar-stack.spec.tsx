import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { AvatarStack } from './avatar-stack'

const mark = (name: string) => ({ key: name, name, mark: <span>{name} logo</span> })

describe('AvatarStack', () => {
  it('should draw a mark in place of an avatar, and count the ones past the most', () => {
    render(<AvatarStack max={2} items={[mark('DeepWiki'), mark('Linear'), mark('Sentry')]} />)

    expect(screen.getByText('DeepWiki logo')).toBeInTheDocument()
    expect(screen.getByText('Linear logo')).toBeInTheDocument()
    expect(screen.queryByText('Sentry logo')).not.toBeInTheDocument()
    expect(screen.getByText('+1')).toBeInTheDocument()
  })
})
