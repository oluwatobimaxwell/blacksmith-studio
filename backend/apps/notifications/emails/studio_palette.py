"""`StudioEmailPalette` — Studio's emails, drawn as Studio's pages are (`docs/page-design.md`).

Its app's own palette (`studioTheme`): white and `#191919`, ink and three greys, Inter. The words sit on the page, not
in a card or a dark band; the headline is 24px, the labels sentence case at 13px, never monospace capitals. The main
button is ink with 8px corners, in either mode; green is kept for the brand and for what is live or passed. The layout
is every email's (`base.html`): only these values differ, so Experience's emails keep forge's look."""

from __future__ import annotations

from apps.notifications.emails.palette import EmailPalette

__all__ = ['StudioEmailPalette']


class StudioEmailPalette(EmailPalette):
    LIGHT = {
        'canvas': '#FFFFFF',
        'paper': '#FFFFFF',
        'well': '#F6F5F2',
        'line': '#E7E6E1',
        'ink': '#0B0B0B',
        'body': '#2E2E2A',
        'muted': '#55554F',
        'faint': '#6E6E69',
        'on-ink': '#FFFFFF',
        'success': '#17663D',
        'warning': '#8A5A10',
        'danger': '#B8402F',
        'band': '#FFFFFF',
        'band-ink': '#0B0B0B',
        'band-accent': '#6E6E69',
        'band-pip': '#FFFFFF',
        'bright': '#0B0B0B',
        'on-bright': '#FFFFFF',
        'card-line': '#FFFFFF',
    }
    DARK = {
        'canvas': '#191919',
        'paper': '#191919',
        'well': '#212121',
        'line': '#2C2C2C',
        'ink': '#EFEFEF',
        'body': '#DEDEDE',
        'muted': '#B4B4B4',
        'faint': '#9C9C9C',
        'on-ink': '#191919',
        'success': '#5FD08F',
        'warning': '#E0B060',
        'danger': '#F07A6A',
        'band': '#191919',
        'band-ink': '#EFEFEF',
        'band-accent': '#9C9C9C',
        'band-pip': '#191919',
        'bright': '#EFEFEF',
        'on-bright': '#191919',
        'card-line': '#191919',
    }
    FONTS = {
        'sans': "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
        'mono': "'Geist Mono', ui-monospace, 'SF Mono', SFMono-Regular, Menlo, Consolas, monospace",
    }
    FONT_HREF = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Geist+Mono:wght@500&display=swap'
    LOOKS = {
        **EmailPalette.LOOKS,
        'page-pad': '48px 24px 56px 24px',
        'logo-width': '120',
        'logo-height': '35',
        'card': 'border-radius:0;',
        'band': 'padding:36px 0 0 0; border-radius:0;',
        'band-phone': '28px 0 0 0',
        'card-pad': '20px 0 8px 0',
        'card-pad-phone': '20px 0 8px 0',
        'eyebrow': 'font-family:{sans}; font-size:14px; line-height:20px; font-weight:400; letter-spacing:0; text-transform:none;',
        'eyebrow-pill': 'display:inline-block; padding:0; border-radius:0;',
        'pip': 'display:none;',
        'eyebrow-gap': '6px',
        'h1': 'font-size:24px; line-height:32px; font-weight:600; letter-spacing:-0.3px;',
        'h1-phone': 'font-size: 22px !important; line-height: 29px !important;',
        'body': 'font-size:15px; line-height:24px;',
        'label': 'font-family:{sans}; font-size:13px; line-height:20px; letter-spacing:0; text-transform:none;',
        'label-chip': 'font-family:{sans}; font-size:12px; line-height:16px; letter-spacing:0; text-transform:none;',
        'button': 'padding:10px 18px; font-size:14px; line-height:20px; font-weight:500; border-radius:8px;',
        'button-radius': '8px',
        'button-height': '40px',
        'button-arc': '20%',
        'cta-gap': '28px',
        'signature-gap': '36px',
        'footer-pad': '40px 0 0 0',
    }
