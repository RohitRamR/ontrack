/* eslint-disable @typescript-eslint/no-require-imports */
// One-off generator: writes public/qr/<product>.svg. Uses the QR encoder vendored in qrcode-terminal (Apache-2.0).
const path = require("node:path"), fs = require("node:fs");
const D = process.argv[2];
const QRCode = require(path.join(D, "vendor/QRCode")), L = require(path.join(D, "vendor/QRCode/QRErrorCorrectLevel"));
const BASE = "https://ontrack-rho.vercel.app/check/";
const ids = ["mm-growmax-5", "mm-minoxifin", "mm-minoxifin-advance", "mm-growmax-plus", "finasteride-1mg", "mm-ketoconazole-shampoo"];
for (const id of ids) {
  const q = new QRCode(-1, L.M); q.addData(BASE + id); q.make();
  const n = q.getModuleCount(), m = 4, s = n + 2 * m;
  let d = "";
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  fs.writeFileSync(`public/qr/${id}.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${s} ${s}" shape-rendering="crispEdges"><rect width="${s}" height="${s}" fill="#fff"/><path d="${d}" fill="#000"/></svg>\n`);
  console.log(id, n + "x" + n);
}
