"""`EmailPalette` — the colours and type every email is drawn in.

The website's home palette (`apps/website/theme/home-colors.ts`):
greys with a green tint, white paper on a hairline, near-black ink and
Geist. The band at the top of the card and the bright green button
stay the same in either mode, as the website's dark bands do. One
place, read by every template through the `color` and `font` tags, so
the emails cannot drift from each other or from the website.

Light is what every client shows by default. Dark is applied by the
clients that honour `prefers-color-scheme` (Apple Mail, iOS Mail and a
few webmails); Gmail and Outlook invert on their own, which the light
values survive."""

from __future__ import annotations


class EmailPalette:
    LIGHT = {
        'canvas': '#FAFAF8',
        'paper': '#FFFFFF',
        'well': '#F1F2EE',
        'line': '#E3E6E0',
        'ink': '#0D110F',
        'body': '#2A312D',
        'muted': '#3A423D',
        'faint': '#5D665F',
        'on-ink': '#FAFAF8',
        'success': '#17603F',
        'warning': '#8A5A10',
        'danger': '#B8402F',
        'band': '#0B100D',
        'band-ink': '#EEF4F0',
        'band-accent': '#7FC9A0',
        'band-pip': '#1B2822',
        'bright': '#3FBF7F',
        'on-bright': '#04110A',
    }
    DARK = {
        'canvas': '#0B0D0C',
        'paper': '#131614',
        'well': '#181B19',
        'line': '#252A26',
        'ink': '#EEF2EF',
        'body': '#C9D0CB',
        'muted': '#B5BDB7',
        'faint': '#8D958F',
        'on-ink': '#0B0D0C',
        'success': '#4CC38A',
        'warning': '#E0B060',
        'danger': '#F07A6A',
        'band': '#0B100D',
        'band-ink': '#EEF4F0',
        'band-accent': '#7FC9A0',
        'band-pip': '#1B2822',
        'bright': '#3FBF7F',
        'on-bright': '#04110A',
    }
    FONTS = {
        'sans': "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif",
        'mono': "'Geist Mono', ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace",
    }

    #: Where a client that loads web fonts (Apple Mail, iOS Mail) gets
    #: Geist. The rest fall back down the stack.
    FONT_HREF = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@500&display=swap'

    @classmethod
    def color(cls, name: str, mode: str = 'light') -> str:
        return (cls.DARK if mode == 'dark' else cls.LIGHT)[name]

    @classmethod
    def font(cls, name: str) -> str:
        return cls.FONTS[name]
