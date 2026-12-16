import { LEDGER } from './ids'

/** Where the probe serves the page artifact's HTML, as storage would. */
export const INVOICE_PAGE_URL = `${LEDGER.apiUrl}/media/artifacts/pay-an-invoice.html`

/** The page the agent made for paying an invoice from its link: the amount, what it is for, and one button. */
export const INVOICE_PAGE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pay invoice INV-2041</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { font-family: Inter, system-ui, sans-serif; background: #f4f2ee; color: #1c1b19; min-height: 100vh;
    display: flex; align-items: center; justify-content: center; padding: 48px 20px; }
  .card { width: 100%; max-width: 440px; background: #fff; border-radius: 18px; padding: 36px;
    box-shadow: 0 1px 2px rgba(0,0,0,.04), 0 12px 40px rgba(28,27,25,.08); }
  .brand { display: flex; align-items: center; gap: 10px; font-weight: 600; font-size: 15px; }
  .logo { width: 28px; height: 28px; border-radius: 8px; background: #1f6f54; color: #fff; display: grid;
    place-items: center; font-size: 14px; }
  .from { margin-top: 28px; color: #6b675f; font-size: 14px; }
  .amount { margin-top: 6px; font-size: 44px; font-weight: 650; letter-spacing: -0.02em; }
  .due { display: inline-block; margin-top: 10px; padding: 4px 10px; border-radius: 999px; background: #fdf1dc;
    color: #8a5a12; font-size: 13px; font-weight: 500; }
  .lines { margin-top: 28px; border-top: 1px solid #ece9e3; }
  .line { display: flex; justify-content: space-between; padding: 14px 0; border-bottom: 1px solid #ece9e3;
    font-size: 14px; }
  .line span:last-child { font-variant-numeric: tabular-nums; }
  .total { font-weight: 600; }
  button { margin-top: 28px; width: 100%; border: 0; border-radius: 12px; padding: 15px; font: inherit;
    font-weight: 600; font-size: 15px; background: #1c1b19; color: #fff; cursor: pointer; }
  .note { margin-top: 14px; text-align: center; color: #8b877e; font-size: 12.5px; }
</style>
</head>
<body>
  <main class="card">
    <div class="brand"><span class="logo">L</span>Northwind Studio</div>
    <p class="from">Invoice INV-2041 for Harbor &amp; Pine</p>
    <p class="amount">$4,860.00</p>
    <span class="due">Due Friday, 6 December</span>
    <div class="lines">
      <div class="line"><span>Brand refresh, phase two</span><span>$4,200.00</span></div>
      <div class="line"><span>Print proofs</span><span>$660.00</span></div>
      <div class="line total"><span>Total</span><span>$4,860.00</span></div>
    </div>
    <button>Pay $4,860.00</button>
    <p class="note">Paid securely through Stripe. You get a receipt by email.</p>
  </main>
</body>
</html>`
