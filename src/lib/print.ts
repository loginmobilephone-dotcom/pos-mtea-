function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const RECEIPT_STYLE = `
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 11px;
    line-height: 1.25;
    margin: 0;
    padding: 0;
    width: 80mm;
    color: #000;
    background: #fff;
  }
  pre {
    white-space: pre-wrap;
    font-family: 'Courier New', Courier, monospace;
    font-size: 11px;
    margin: 0;
    padding: 4px;
    page-break-inside: avoid;
  }
  @media print { body { -webkit-print-color-adjust: exact; } }
`;

const STICKER_STYLE = `
  @page { size: 50mm 30mm; margin: 0; }
  * { box-sizing: border-box; }
  body {
    font-family: 'Courier New', Courier, monospace;
    font-size: 9px;
    line-height: 1.15;
    margin: 0;
    padding: 0;
    width: 50mm;
    color: #000;
    background: #fff;
  }
  .label {
    width: 50mm;
    height: 30mm;
    padding: 1.5mm 2mm;
    white-space: pre-wrap;
    overflow: hidden;
    page-break-after: always;
    break-after: page;
  }
  .label:last-child { page-break-after: auto; break-after: auto; }
  @media print { body { -webkit-print-color-adjust: exact; } }
`;

/** Opens an empty print window. Do this inside a click handler so popups are allowed. */
export function openPrintWindow(options?: {
  width?: number;
  height?: number;
  name?: string;
}): Window | null {
  if (typeof window === "undefined") return null;
  return window.open(
    "",
    options?.name ?? "_blank",
    `width=${options?.width ?? 380},height=${options?.height ?? 640}`
  );
}

function writeWindow(win: Window, title: string, style: string, body: string) {
  win.document.open();
  win.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>${style}</style>
      </head>
      <body onload="window.print(); window.close();">
        ${body}
      </body>
    </html>
  `);
  win.document.close();
  win.focus();
}

/** Prints the full receipt on the 80mm thermal printer. */
export function printReceiptInWindow(
  win: Window | null,
  title: string,
  lines: string[]
) {
  if (!win) return;
  writeWindow(win, title, RECEIPT_STYLE, `<pre>${escapeHtml(lines.join("\n"))}</pre>`);
}

/** Prints one sticker per cup on the sticker printer. */
export function printStickersInWindow(
  win: Window | null,
  title: string,
  labels: string[]
) {
  if (!win) return;
  const body = labels
    .map((label) => `<div class="label">${escapeHtml(label)}</div>`)
    .join("");
  writeWindow(win, title, STICKER_STYLE, body);
}

/**
 * Opens a new window formatted for an 80mm thermal printer and triggers print.
 */
export function printDocument(title: string, lines: string[]) {
  printReceiptInWindow(openPrintWindow({ width: 380, height: 640 }), title, lines);
}
