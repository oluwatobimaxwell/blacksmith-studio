/** A box's two layers: the container, removed when the box is suspended, and the volume under it, which stays. */
export const BOX_LAYERS = {
  container: {
    title: 'Container',
    detail: 'Removed on suspend, made again on resume',
    side: 'GOES ON SUSPEND',
    items: ['Running processes', 'npm and pip download caches'],
  },
  volume: {
    title: 'Volume',
    detail: 'Kept until the box is deleted',
    side: 'STAYS',
    items: ['The checkout and its branches', 'Uncommitted work', 'node_modules and .venv', 'Toolchains it installed'],
  },
}
