/** Whether something pressed or focused belongs to the words being typed: the editor, its bar, or a menu or picker
 *  the bar opened, which the kit puts in a portal. */
export const isWordsUi = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('[data-words-ui], .chakra-portal')
