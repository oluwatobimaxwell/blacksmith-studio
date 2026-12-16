import type { OnMount } from '@monaco-editor/react'
import type { editor } from 'monaco-editor'
import { useEffect, useRef, useState } from 'react'
import { MARK_CLASS, plainBrackets } from '../utils'

interface Options {
  onSave?: () => void
  markedLines?: ReadonlySet<number>
  focusLine?: number
  startLine?: number
}

/** The mounted editor: it takes the keyboard at `startLine` when given one, ⌘S / Ctrl+S calls the latest `onSave`,
 *  the marked lines carry the change's colours, and the focus line is brought into view and marked. */
export function useSourceEditorMount({ onSave, markedLines, focusLine, startLine }: Options) {
  const [instance, setInstance] = useState<editor.IStandaloneCodeEditor | null>(null)
  const save = useRef(onSave)
  save.current = onSave

  const onMount: OnMount = (mounted, monaco) => {
    mounted.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, () => save.current?.())
    plainBrackets(mounted.getModel())
    if (startLine !== undefined) {
      const lineNumber = Math.max(1, startLine)
      mounted.setPosition({ lineNumber, column: 1 })
      mounted.revealLineInCenterIfOutsideViewport(lineNumber)
      mounted.focus()
    }
    setInstance(mounted)
  }

  useEffect(() => {
    if (!instance) return
    const marks: editor.IModelDeltaDecoration[] = [...(markedLines ?? [])].map((line) => ({
      range: { startLineNumber: line, startColumn: 1, endLineNumber: line, endColumn: 1 },
      options: { isWholeLine: true, className: MARK_CLASS.marked, marginClassName: MARK_CLASS.markedBar },
    }))
    if (focusLine) {
      marks.push({
        range: { startLineNumber: focusLine, startColumn: 1, endLineNumber: focusLine, endColumn: 1 },
        options: { isWholeLine: true, className: MARK_CLASS.focus },
      })
      instance.revealLineInCenter(focusLine)
    }
    const collection = instance.createDecorationsCollection(marks)
    return () => collection.clear()
  }, [instance, markedLines, focusLine])

  return { onMount }
}
