import { Field, type FieldProps } from '../../atoms/field'
import { RichTextEditor, type RichTextEditorProps } from '../rich-text-editor'
import { useMarkdownValue } from './use-markdown-value'

export interface RichTextFieldProps
  extends
    Pick<FieldProps, 'label' | 'helper' | 'error' | 'isRequired' | 'isDisabled'>,
    Pick<RichTextEditorProps, 'placeholder' | 'minHeight' | 'maxHeight' | 'hideToolbar'> {
  /** The text, in markdown. */
  value: string
  onChange: (markdown: string) => void
}

/** A form field written as it will read, in markdown: the label, helper and error the other `*Field`s carry, around
 *  the rich text editor. Controlled, so a form's reset puts the text back. */
export function RichTextField({
  value,
  onChange,
  placeholder,
  minHeight,
  maxHeight,
  hideToolbar,
  label,
  helper,
  error,
  isRequired,
  isDisabled,
}: RichTextFieldProps) {
  const editor = useMarkdownValue(value, onChange)
  return (
    <Field label={label} helper={helper} error={error} isRequired={isRequired} isDisabled={isDisabled}>
      <RichTextEditor
        ref={editor.ref}
        defaultMarkdown={value}
        onChange={editor.onChange}
        placeholder={placeholder}
        minHeight={minHeight}
        maxHeight={maxHeight}
        hideToolbar={hideToolbar}
        isDisabled={isDisabled}
        isInvalid={Boolean(error)}
      />
    </Field>
  )
}
