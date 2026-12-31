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
        'card-line': '#E3E6E0',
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
        'card-line': '#252A26',
    }
    FONTS = {
        'sans': "Geist, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Helvetica, Arial, sans-serif",
        'mono': "'Geist Mono', ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace",
    }

    #: Where a client that loads web fonts (Apple Mail, iOS Mail) gets
    #: Geist. The rest fall back down the stack.
    FONT_HREF = 'https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600&family=Geist+Mono:wght@500&display=swap'

    #: The shapes and type the shared layout is drawn in, beside its colours: the headline, a label, the card, the
    #: button. A product's own look changes these, not the layout. `{sans}` and `{mono}` are its font stacks.
    LOOKS = {
        'page-pad': '40px 16px 48px 16px',
        'logo-width': '152',
        'logo-height': '44',
        'card': 'border-radius:16px;',
        'band': 'padding:36px 44px 32px 44px; border-radius:15px 15px 0 0;',
        'band-phone': '28px 24px',
        'card-pad': '32px 44px 40px 44px',
        'card-pad-phone': '32px 24px',
        'eyebrow': 'font-family:{mono}; font-size:11px; line-height:16px; font-weight:500; letter-spacing:0.08em; text-transform:uppercase;',
        'eyebrow-pill': 'display:inline-block; padding:5px 12px; border-radius:999px;',
        'pip': 'display:inline-block;',
        'eyebrow-gap': '18px',
        'h1': 'font-size:28px; line-height:36px; font-weight:500; letter-spacing:-0.4px;',
        'h1-phone': 'font-size: 24px !important; line-height: 31px !important;',
        'body': 'font-size:16px; line-height:26px;',
        'label': 'font-family:{mono}; font-size:11px; line-height:16px; letter-spacing:0.08em; text-transform:uppercase;',
        'label-chip': 'font-family:{mono}; font-size:10px; line-height:14px; letter-spacing:0.08em; text-transform:uppercase;',
        'button': 'padding:14px 28px; font-size:15px; line-height:20px; font-weight:600; border-radius:999px;',
        'button-radius': '999px',
        'button-height': '48px',
        'button-arc': '50%',
        'cta-gap': '32px',
        'signature-gap': '40px',
        'footer-pad': '28px 4px 0 4px',
    }

    @classmethod
    def color(cls, name: str, mode: str = 'light') -> str:
        return (cls.DARK if mode == 'dark' else cls.LIGHT)[name]

    @classmethod
    def font(cls, name: str) -> str:
        return cls.FONTS[name]

    @classmethod
    def look(cls, name: str) -> str:
        return cls.LOOKS[name].format(**cls.FONTS)
