// .sql файлыг SSMS шиг "GO" мөрөөр batch болгон хуваана.
// "USE db;" ганцаараа байвал түүнийг дараагийн batch бүрийн эхэнд нэмнэ
// (pool өөр холболт ашигласан ч зөв өгөгдлийн сан дээр ажиллана).
export function splitBatches(sqlText) {
  const parts = String(sqlText)
    .replace(/\r\n/g, '\n')
    .split(/^[ \t]*GO[ \t]*(?:--.*)?$/gim)
    .map((s) => s.trim())
    .filter((s) => s.replace(/\/\*[\s\S]*?\*\/|--.*$/gm, '').trim() !== '');

  const out = [];
  let db = null;
  for (const part of parts) {
    const use = /^USE\s+\[?(\w+)\]?\s*;?$/i.exec(part);
    if (use) {
      db = use[1];
      continue;
    }
    out.push(db ? `USE [${db}];\n${part}` : part);
  }
  return out;
}
