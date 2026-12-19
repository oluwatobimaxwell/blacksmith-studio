export interface BuiltBundle {
  /** `<id>-<version>.zip`. */
  name: string
  bytes: Uint8Array
  files: string[]
}
