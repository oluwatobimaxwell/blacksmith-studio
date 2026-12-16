import {
  CANVAS_CSP,
  CANVAS_ESCAPE_MESSAGE,
  CANVAS_HEIGHT_MESSAGE,
  CANVAS_SNAPSHOT_MAX_PIXELS,
  CANVAS_SNAPSHOT_MESSAGE,
  CANVAS_SNAPSHOT_RESULT_MESSAGE,
  CANVAS_THEME_MESSAGE,
} from './constants'
import { paletteVariables } from './palette'

/**
 * Wrap an agent-authored document in the shell it runs inside.
 *
 * The CSP meta tag is the first node on purpose: a policy declared
 * after content has already been parsed does not apply to it, so it
 * has to precede everything the document brought with it.
 *
 * `data-theme` on the root is how a canvas learns which way to render
 * itself. A document that declares its own `:root` and
 * `[data-theme="dark"]` tokens is then complete — it renders the same
 * anywhere, which is what makes it a document rather than a fragment
 * that only works inside this wrapper.
 *
 * The `--canvas-*` palette is still injected underneath. Canvases
 * written against the old contract style themselves entirely from it,
 * and there are already many of those; a document declaring its own
 * tokens simply never reads them.
 *
 * Fonts are named, never fetched. `font-src data:` blocks loading a
 * face, but resolving a family that is already installed locally is
 * not a fetch — so a machine with Inter renders in Inter and every
 * other one falls through the stack.
 */
/** Where the two messages a canvas may send are addressed. The frame
 *  has an opaque origin, but the parent does not, so `targetOrigin` can
 *  still name it precisely rather than settling for `*`. */
function hostOrigin(): string {
  return typeof window !== 'undefined' ? window.location.origin : '*'
}

export function buildSrcdoc(html: string, colorMode: 'light' | 'dark'): string {
  return `<!DOCTYPE html>
<html data-theme="${colorMode}">
<head>
<meta http-equiv="Content-Security-Policy" content="${CANVAS_CSP}">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root {
    ${paletteVariables(colorMode)};
    color-scheme: ${colorMode};
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: var(--canvas-bg);
    color: var(--canvas-ink);
  }
  body {
    font-family: Inter, system-ui, -apple-system, 'Segoe UI', sans-serif;
    font-size: 14px;
    line-height: 1.6;
    /* Comfortable for a diagram; wrong for a full-bleed interface with
       its own header or sidebar. This whole sheet is injected ahead of
       the agent's markup, so any of it can simply be overridden — a UI
       canvas re-declares body padding as 0 and takes the whole frame. */
    padding: 24px;
    -webkit-font-smoothing: antialiased;
  }
  code, pre, .mono {
    font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, monospace;
  }
  svg { max-width: 100%; height: auto; }
  a { color: var(--canvas-accent); }
  /* Form controls do not inherit typography on their own, so without
     this every generated interface renders its inputs and buttons in
     the browser's default 13px system face — the single most reliable
     tell that something was not designed. The color-scheme declared
     above already gives native controls their dark treatment. */
  input, select, textarea, button {
    font: inherit;
    color: inherit;
  }
</style>
</head>
<body>
${html}
${heightReporter()}
${escapeForwarder()}
${themeReceiver()}
${snapshotResponder()}
</body>
</html>`
}

/**
 * Reports the document's own height to the host.
 *
 * Appended after the agent's content so it measures a laid-out
 * document. It re-reports on load and on resize, because a canvas that
 * draws itself asynchronously would otherwise be measured while still
 * empty.
 *
 * Measures the content box rather than `documentElement.scrollHeight`
 * alone. The frame starts at a placeholder height, and a scroll height
 * is clamped by the viewport it is measured in — so asking the
 * document how tall its scroll area is just echoes back the height the
 * host already guessed, and the canvas never grows. `body`'s own
 * bounding box is independent of the frame it sits in.
 *
 * Reports are batched into an animation frame. The document's own
 * `ResizeObserver` fires again every time the host acts on a report, so
 * an unbatched reporter turns one resize into a storm, and this side is
 * where a well-behaved document should decline to start one.
 *
 * It is deliberately not where a storm is *stopped*. This script is
 * appended to a document that could have replaced `postMessage` before
 * it ever ran, so every limit that matters lives on the host side, in
 * `useFrameMessage` and `useCanvasHeight` — the side that can be
 * trusted to still be running.
 */
function heightReporter(): string {
  return `<script>
(function () {
  var last = 0, pending = false;
  function measure() {
    var body = document.body;
    if (!body) return 0;
    var style = getComputedStyle(body);
    // Body's border box plus its own margins — independent of the
    // frame's current height, unlike any scroll measurement.
    return body.getBoundingClientRect().height
      + parseFloat(style.marginTop || '0')
      + parseFloat(style.marginBottom || '0');
  }
  function flush() {
    pending = false;
    var h = Math.ceil(measure());
    if (h <= 0 || h === last) return;
    last = h;
    parent.postMessage({ type: ${JSON.stringify(CANVAS_HEIGHT_MESSAGE)}, height: h }, ${JSON.stringify(hostOrigin())});
  }
  function report() {
    if (pending) return;
    pending = true;
    (window.requestAnimationFrame || setTimeout)(flush, 0);
  }
  report();
  window.addEventListener('load', report);
  window.addEventListener('resize', report);
  if (window.ResizeObserver && document.body) {
    new ResizeObserver(report).observe(document.body);
  }
  // Catches canvases that build themselves after first paint.
  setTimeout(report, 60);
  setTimeout(report, 400);
})();
</script>`
}

/**
 * Forwards Escape — and only Escape — back to the host.
 *
 * See `CANVAS_ESCAPE_MESSAGE`. Registered in the capture phase so a
 * canvas that stops the key on its own elements cannot take the
 * reader's way out with it, and it does not `preventDefault`, so a
 * canvas that has its own use for Escape still gets it.
 */
function escapeForwarder(): string {
  return `<script>
(function () {
  window.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    parent.postMessage({ type: ${JSON.stringify(CANVAS_ESCAPE_MESSAGE)} }, ${JSON.stringify(hostOrigin())});
  }, true);
})();
</script>`
}

/**
 * Repaints the document when the app changes colour mode.
 *
 * See `CANVAS_THEME_MESSAGE` for why this is a message rather than a
 * rebuilt `srcdoc`. Sets the properties one at a time rather than
 * assigning `cssText`, which would throw away any inline style the
 * canvas had put on its own root element.
 *
 * Unvalidated on purpose: nothing holds a handle to this window except
 * the host that created it, and the worst a message could do is set the
 * colours the host was going to set anyway.
 */
function themeReceiver(): string {
  return `<script>
(function () {
  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.type !== ${JSON.stringify(CANVAS_THEME_MESSAGE)}) return;
    var root = document.documentElement;
    // The attribute first: a self-contained canvas re-themes off this
    // alone, and the variables below are only read by documents
    // written against the older host-injected palette.
    if (data.theme) root.setAttribute('data-theme', data.theme);
    var variables = data.variables || {};
    for (var name in variables) {
      if (Object.prototype.hasOwnProperty.call(variables, name)) {
        root.style.setProperty(name, variables[name]);
      }
    }
    if (data.colorScheme) root.style.setProperty('color-scheme', data.colorScheme);
  });
})();
</script>`
}

/**
 * Draws the document when the host asks for a picture of it.
 *
 * The page's own markup goes into an SVG `foreignObject`, the SVG is
 * loaded as an image, and the image is painted onto a canvas the
 * document owns — the one way a page with no network and no
 * same-origin access can be turned into pixels. Nothing external is
 * involved, which is also why it works: the document was already
 * required to carry its own styles, fonts and images inline.
 *
 * Live state that markup alone would lose is copied across first: what
 * the reader typed into inputs, which options they picked, and what
 * any `<canvas>` in the page has drawn. Scripts are dropped from the
 * copy — a picture does not run.
 *
 * Some browsers refuse to export a bitmap that was painted from a
 * `foreignObject`. The SVG itself still renders anywhere, so it is
 * handed back instead and the host saves that. Only requests from the
 * parent are answered, and only the parent is answered.
 */
function snapshotResponder(): string {
  return `<script>
(function () {
  var REQUEST = ${JSON.stringify(CANVAS_SNAPSHOT_MESSAGE)};
  var RESULT = ${JSON.stringify(CANVAS_SNAPSHOT_RESULT_MESSAGE)};
  var MAX_PIXELS = ${CANVAS_SNAPSHOT_MAX_PIXELS};
  var HOST = ${JSON.stringify(hostOrigin())};

  function reply(requestId, payload) {
    payload.type = RESULT;
    payload.requestId = requestId;
    parent.postMessage(payload, HOST);
  }

  function copyFormState(live, copy) {
    var a = live.querySelectorAll('input, textarea, select');
    var b = copy.querySelectorAll('input, textarea, select');
    for (var i = 0; i < a.length && i < b.length; i++) {
      var src = a[i], dst = b[i], tag = src.tagName;
      if (tag === 'TEXTAREA') {
        dst.textContent = src.value;
      } else if (tag === 'SELECT') {
        for (var j = 0; j < src.options.length && j < dst.options.length; j++) {
          if (src.options[j].selected) dst.options[j].setAttribute('selected', '');
          else dst.options[j].removeAttribute('selected');
        }
      } else if (src.type === 'checkbox' || src.type === 'radio') {
        if (src.checked) dst.setAttribute('checked', '');
        else dst.removeAttribute('checked');
      } else {
        dst.setAttribute('value', src.value);
      }
    }
  }

  function copyDrawings(live, copy) {
    var a = live.querySelectorAll('canvas');
    var b = copy.querySelectorAll('canvas');
    for (var i = 0; i < a.length && i < b.length; i++) {
      try {
        var img = document.createElement('img');
        img.setAttribute('src', a[i].toDataURL());
        img.setAttribute('width', String(a[i].width));
        img.setAttribute('height', String(a[i].height));
        img.setAttribute('style', b[i].getAttribute('style') || '');
        b[i].parentNode.replaceChild(img, b[i]);
      } catch (e) { /* a tainted drawing stays blank */ }
    }
  }

  function serialize() {
    var root = document.documentElement;
    var copy = root.cloneNode(true);
    copyFormState(root, copy);
    copyDrawings(root, copy);
    var scripts = copy.querySelectorAll('script');
    for (var i = 0; i < scripts.length; i++) scripts[i].parentNode.removeChild(scripts[i]);
    copy.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
    var body = document.body;
    var width = Math.ceil(Math.max(root.scrollWidth, body ? body.scrollWidth : 0, root.clientWidth));
    var height = Math.ceil(Math.max(root.scrollHeight, body ? body.scrollHeight : 0, root.clientHeight));
    var markup = new XMLSerializer().serializeToString(copy);
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '">'
      + '<foreignObject width="100%" height="100%">' + markup + '</foreignObject></svg>';
    return { svg: svg, width: width, height: height };
  }

  function rasterize(requestId, page) {
    var svgUrl = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(page.svg);
    var scale = Math.min(
      2,
      window.devicePixelRatio || 1,
      Math.sqrt(MAX_PIXELS / Math.max(1, page.width * page.height))
    );
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = Math.ceil(page.width * scale);
      canvas.height = Math.ceil(page.height * scale);
      var ctx = canvas.getContext('2d');
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      try {
        reply(requestId, { ok: true, format: 'png', dataUrl: canvas.toDataURL('image/png'), width: page.width, height: page.height });
      } catch (e) {
        reply(requestId, { ok: true, format: 'svg', dataUrl: svgUrl, width: page.width, height: page.height });
      }
    };
    img.onerror = function () {
      reply(requestId, { ok: false, reason: 'render' });
    };
    img.src = svgUrl;
  }

  window.addEventListener('message', function (event) {
    var data = event.data;
    if (!data || data.type !== REQUEST || event.source !== window.parent) return;
    var requestId = typeof data.requestId === 'string' ? data.requestId : '';
    try {
      rasterize(requestId, serialize());
    } catch (e) {
      reply(requestId, { ok: false, reason: 'serialize' });
    }
  });
})();
</script>`
}
