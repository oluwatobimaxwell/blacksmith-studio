const color = (token: string) => `var(--chakra-colors-${token.replace('.', '-')})`

/**
 * Draws what follows the pointer while a path is dragged: a small chip with
 * its name, in place of the browser's ghost of the whole row.
 */
export function setDragChipImage(dataTransfer: DataTransfer, label: string) {
  const chip = document.createElement('div')
  chip.textContent = label
  Object.assign(chip.style, {
    position: 'fixed',
    top: '-1000px',
    left: '-1000px',
    padding: '4px 10px',
    borderRadius: '8px',
    font: '500 12px var(--chakra-fonts-mono)',
    color: color('ink'),
    background: color('surface.paper'),
    border: `1px solid ${color('border')}`,
    boxShadow: '0 6px 18px rgba(0, 0, 0, 0.14)',
    whiteSpace: 'nowrap',
  })
  document.body.appendChild(chip)
  dataTransfer.setDragImage(chip, 12, 14)
  // The browser takes its picture of the chip as the drag starts.
  requestAnimationFrame(() => chip.remove())
}
