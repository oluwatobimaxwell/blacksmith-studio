import { Text, useTextStyle } from '@blacksmith/ui-kit'

interface TaskCodeRowProps {
  code: string
  isYours: boolean
}

export function TaskCodeRow({ code, isYours }: TaskCodeRowProps) {
  const codeStyle = useTextStyle('taskCode')
  return (
    <Text
      as="span"
      fontSize="12.5px"
      fontWeight={isYours ? 600 : 500}
      color={isYours ? 'accent.text' : 'ink'}
      fontFamily="mono"
      letterSpacing="0.02em"
      data-yours={isYours || undefined}
      sx={codeStyle}
    >
      {code}
    </Text>
  )
}
