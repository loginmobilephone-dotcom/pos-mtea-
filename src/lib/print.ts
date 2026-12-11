function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Opens a new window formatted for an 80mm thermal printer and triggers print.
 */
export function printDocument(title: string, lines: string[]) {
  if (typeof window === "undefined") return;
  const printWindow = window.open("", "_blank", "width=380,height=640");
  if (!printWindow) return;

  printWindow.document.write(`
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(title)}</title>
        <style>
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
        </style>
      </head>
      <body onload="window.print(); window.close();">
        <pre>${escapeHtml(lines.join("\n"))}</pre>
      </body>
    </html>
  `);
  printWindow.document.close();
}