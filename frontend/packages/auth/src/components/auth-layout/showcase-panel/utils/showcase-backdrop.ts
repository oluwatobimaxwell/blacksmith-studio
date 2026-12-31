/**
 * The lit ground the scenes stand on, per colour mode: a soft wash of the
 * brand's green from the top right and a little warmth from the bottom
 * left, over the sidebar's colour, so the windows read as lifted off it.
 */
export const SHOWCASE_BACKDROP = {
  light:
    'radial-gradient(120% 90% at 100% 0%, rgba(16, 122, 84, 0.12) 0%, rgba(16, 122, 84, 0) 55%), radial-gradient(90% 70% at 0% 100%, rgba(196, 160, 110, 0.14) 0%, rgba(196, 160, 110, 0) 60%)',
  dark: 'radial-gradient(120% 90% at 100% 0%, rgba(52, 211, 153, 0.13) 0%, rgba(52, 211, 153, 0) 55%), radial-gradient(90% 70% at 0% 100%, rgba(255, 214, 160, 0.06) 0%, rgba(255, 214, 160, 0) 60%)',
}
