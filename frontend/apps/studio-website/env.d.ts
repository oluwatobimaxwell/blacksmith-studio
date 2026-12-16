/** The kit reads `import.meta.env.VITE_THEME` (optionally), which Next does not type. */
interface ImportMetaEnv {
  readonly [key: string]: string | undefined
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
