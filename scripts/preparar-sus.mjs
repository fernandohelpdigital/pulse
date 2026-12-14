import fs from "node:fs";
import path from "node:path";
import {
  closeSusDatabase, getSusStatus, importBdsiaPackage, listLocalPackages, openSusDatabase,
} from "../server/datasus.mjs";

// Somente em arquivo novo. Nunca substitui o catálogo em uso, mesmo se a carga falhar.
const packages = listLocalPackages();
const latest = new Map();
for (const pkg of packages) {
  if (!latest.has(pkg.competencia)) latest.set(pkg.competencia, pkg);
}
const selected = [...latest.values()].slice(0, 2).reverse();
if (selected.length < 2) throw new Error("São necessárias duas competências BDSIA locais para comparar as tabelas.");

const dir = fs.mkdtempSync(path.join(path.dirname(selected[0].path), "preparo-"));
const susDbPath = path.join(dir, "sus.sqlite");
try {
  for (const pkg of selected) {
    console.log("Importando", pkg.filename);
    importBdsiaPackage(pkg.path, { susDbPath });
  }
  const db = openSusDatabase(susDbPath);
  const { counts, competencias, importedPackages } = getSusStatus(db);
  const integrity = db.prepare("PRAGMA integrity_check").get().integrity_check;
  if (integrity !== "ok" || !counts.procedimentosAtual || !counts.cids || !counts.municipios || !counts.cbos ||
      !selected.every(pkg => competencias.some(c => c.code === pkg.competencia))) {
    throw new Error("Catálogo incompleto ou inconsistente. Não utilize o arquivo gerado.");
  }
  console.log(JSON.stringify({
    integrity, counts, fontes: importedPackages.map(({ filename, sha256 }) => ({ filename, sha256 })),
    susDbPath,
  }, null, 2));
} finally {
  closeSusDatabase(susDbPath);
}
