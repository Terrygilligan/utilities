# Utility Hub — User Guide

## Receipt & Expense Tracker (`/expenses`)

Everything stays on your device — photos, entries and exports never leave the browser.

### Scanning a receipt

1. **Scan bill** opens the camera (or a file picker if the camera isn't available). You can also drop a receipt photo onto the dropzone.
2. The photo appears as a preview and OCR starts automatically — a "Processing receipt…" banner shows while it works (first scan downloads the recognition data, ~6 MB, cached for offline use afterwards).
3. When it finishes, the note tells you what was filled — check the fields before pressing **Add expense**. OCR only fills the form; nothing is saved until you press the button.
4. **Extract receipt data** re-runs OCR on the same photo; **Clear** removes it.
5. **View recognized text** (under the note) shows the raw OCR output — handy when a field looks wrong.

What the scan fills:

- **Vendor** — prefers lines that look like a business (аптека, магазин, ООД, ЕООД, pharmacy, ltd…) and skips receipt headers (касов бон, фискален, ЕИК, ЗДДС, Оператор…).
- **Date** — ISO `YYYY-MM-DD` or `DD/MM/YYYY` formats; implausible years are ignored.
- **Amount** — the number on the total line (total/итог/общо/сума/дължим/платено), else the largest amount printed next to a currency marker, else the largest amount on the slip.
- **Currency** — auto-detected from the receipt text: `€` or `EUR` → EUR, `£` → GBP, `$` → USD, ISO codes (USD, CHF, RON, …) → that code, and `лв.`/`лева`/`BGN` → **EUR** (Bulgaria adopted the euro — see note below).

> **Old lev receipts:** since 2026 Bulgaria is on the euro, `лв`/`BGN` on a receipt is recorded as **EUR** — the amount is converted at the official fixed rate (1 EUR = 1.95583 BGN). Dual-denominated slips that also print a `€` total use that figure directly.

Tips for better scans:

- Good lighting, fill the frame with the receipt, keep it flat — thermal print fades fast.
- If the text comes out garbled, retake the photo sharper rather than re-running OCR on the same image.

### Entries

- Vendor, date, amount + currency, category (built-ins or **Custom…**, Cyrillic-safe), optional entity, notes and VAT % (VAT shown as the included portion).
- The **currency field accepts any ISO code** — type it (3 letters) or pick from the suggestions; totals stay grouped per currency.
- The receipt photo is **kept with the entry** (downscaled JPEG in IndexedDB) — a thumbnail sits beside each row; click it to view full size. Losing the paper slip no longer loses the proof.
- Edit (pencil) or delete (bin) any row; edits go back into the form. Deleting an entry deletes its stored photo too.
- Entries persist in the browser (`utility-hub.expenses.v1`) and ride in **Export backup** in the sidebar. Receipt photos live in IndexedDB, so they don't ride the localStorage backup — use the ZIP export for a full archive.

### Summary & charts

The summary card shows per-currency totals and a monthly average, plus:

- **Currency toggle** — EUR/GBP/USD plus any other currency found in your entries; each chart shows one currency at a time (no mixing, no fake exchange rates).
- **Monthly spend** — bar chart by month for the selected currency (hover a bar for the exact amount).
- **By category** — donut chart for the selected currency with a legend of amounts and percentages.

### Export

- **CSV** downloads `expenses.csv` — UTF-8 with BOM, `Date, Vendor, Amount, Currency, Category, Entity, VAT, Notes` headers; opens cleanly in Excel/LibreOffice (Cyrillic-safe).
- **Excel** downloads `expenses.xlsx`: an `Expenses` sheet (one row per entry, incl. VAT breakdown) and a `Summary` sheet (totals, per-month and per-category tables with one column per currency used).
- **ZIP** (shown once any entry has a photo) downloads `expenses.zip` — the workbook plus a `receipts/` folder with every stored photo, named `date_vendor_id.jpg`.
- **Link workbook** (Chrome/Edge) picks an `.xlsx` file on disk once; afterwards every saved entry rewrites that file automatically — the sheet is always current, like the old standalone tool. If the browser asks, click **Re-authorize workbook**; **Unlink** detaches it. Firefox/Safari don't support this — use the Excel/ZIP export there.
- **Share** sends the same workbook via the system share sheet (or downloads it where sharing isn't available).
