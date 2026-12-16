"""The pages a visitor sees at a preview address when the app isn't
answering: while it wakes, while it is paused, and when there is none.

One self-contained document each: the host serves no assets, so styles
and icons are inline. Colours follow the product's own: near-black ink
on a soft grey, with a dark scheme for visitors who use one.
"""
from __future__ import annotations

import html
from dataclasses import dataclass

from services.preview_host.server.config import config

__all__ = ['WakePage']

#: Lucide icons, inline: moon, pause, compass.
_ICONS = {
    'waking': '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
    'paused': '<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>',
    'missing': (
        '<circle cx="12" cy="12" r="10"/>'
        '<path d="m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411'
        'a2 2 0 0 1 1.265-1.265z"/>'
    ),
}

_STYLE = """
:root{--bg:#f6f6f7;--card:#ffffff;--ink:#0f0f11;--muted:#5b5b66;--faint:#8b8b96;--line:#e6e6ea;
--tile:#f1f1f3;--accent:#18181b}
@media (prefers-color-scheme:dark){:root{--bg:#0c0c0e;--card:#141417;--ink:#f4f4f5;--muted:#a1a1aa;
--faint:#71717a;--line:#26262b;--tile:#1c1c20;--accent:#f4f4f5}}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:var(--bg);
color:var(--ink);font:15px/1.55 Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
-webkit-font-smoothing:antialiased}
main{width:100%;max-width:440px;background:var(--card);border:1px solid var(--line);border-radius:16px;
padding:32px;box-shadow:0 1px 2px rgba(0,0,0,.04),0 12px 32px -12px rgba(0,0,0,.12)}
.tile{width:44px;height:44px;border-radius:12px;background:var(--tile);border:1px solid var(--line);
display:grid;place-items:center;color:var(--ink);margin-bottom:20px}
.tile svg{width:20px;height:20px}
.eyebrow{display:flex;align-items:center;gap:8px;margin:0 0 8px;font:500 11px/1 ui-monospace,
"JetBrains Mono",SFMono-Regular,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--faint)}
.dot{width:6px;height:6px;border-radius:50%;background:var(--faint)}
.waking .dot{background:#d97706;animation:pulse 1.4s ease-in-out infinite}
.paused .dot{background:var(--muted)}
h1{margin:0 0 8px;font-size:20px;line-height:1.3;font-weight:600;letter-spacing:-.01em}
p{margin:0;color:var(--muted)}
.bar{position:relative;height:3px;border-radius:3px;background:var(--tile);overflow:hidden;margin-top:24px}
.bar::after{content:"";position:absolute;inset:0;width:40%;border-radius:3px;background:var(--accent);
animation:slide 1.6s ease-in-out infinite}
.hint{margin-top:10px;font-size:13px;color:var(--faint)}
.cta{display:inline-flex;align-items:center;gap:8px;margin-top:24px;padding:9px 14px;border-radius:10px;
background:var(--accent);color:var(--card);font-size:14px;font-weight:500;text-decoration:none}
.cta:hover{opacity:.88}.cta:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.cta svg{width:15px;height:15px}
footer{margin-top:24px;padding-top:16px;border-top:1px solid var(--line);display:flex;justify-content:space-between;
gap:12px;font:12px/1.4 ui-monospace,"JetBrains Mono",SFMono-Regular,Menlo,monospace;color:var(--faint)}
footer span:first-child{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
footer span:last-child{flex-shrink:0;white-space:nowrap}
@keyframes slide{0%{transform:translateX(-100%)}100%{transform:translateX(250%)}}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion:reduce){.bar::after,.waking .dot{animation:none}}
"""


@dataclass(frozen=True)
class WakePage:
    kind: str
    status: str
    title: str
    message: str
    refresh: bool = False
    #: A way out: to the app, for a page that won't turn into the preview.
    cta: bool = False

    @classmethod
    def waking(cls) -> 'WakePage':
        return cls(
            kind='waking', status='Waking up', refresh=True,
            title='This preview is starting',
            message='It was asleep because nobody had visited for a while. It takes a few seconds, and this page opens it once it is ready.',
        )

    @classmethod
    def paused(cls) -> 'WakePage':
        return cls(
            kind='paused', status='Paused', cta=True,
            title='This preview is paused',
            message="The workspace it belongs to doesn't have live previews on its plan right now. It comes back once its plan includes them.",
        )

    @classmethod
    def missing(cls) -> 'WakePage':
        return cls(
            kind='missing', status='Not found', cta=True,
            title='There is no preview here',
            message='Nothing is deployed at this address. Check the link, or deploy the project again.',
        )

    def render(self, hostname: str = '') -> str:
        meta = '<meta http-equiv="refresh" content="5">' if self.refresh else ''
        progress = (
            '<div class="bar" role="progressbar" aria-label="Starting"></div>'
            '<p class="hint">Checking again in a few seconds.</p>'
        ) if self.refresh else ''
        cta = (
            f'<a class="cta" href="{html.escape(config.app_url, quote=True)}">Open Blacksmith Experience'
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
            'stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg></a>'
        ) if self.cta and config.app_url else ''
        host = html.escape(hostname.split(':')[0]) if hostname else ''
        return (
            '<!doctype html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width,initial-scale=1">'
            '<meta name="robots" content="noindex">'
            f'{meta}<title>{html.escape(self.title)}</title><style>{_STYLE}</style></head>'
            f'<body><main class="{self.kind}">'
            '<div class="tile"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" '
            f'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{_ICONS[self.kind]}</svg></div>'
            f'<p class="eyebrow"><span class="dot"></span>{html.escape(self.status)}</p>'
            f'<h1>{html.escape(self.title)}</h1><p>{html.escape(self.message)}</p>{progress}{cta}'
            f'<footer><span>{host}</span><span>Live preview</span></footer>'
            '</main></body></html>'
        )
