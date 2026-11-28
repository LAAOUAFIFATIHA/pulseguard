// Puts every smart-shirt order in an Excel file for the PulseGuard team.
//
//   npm run orders:excel                 once, from the real Firebase project
//   npm run orders:watch                 stays open: the file is rewritten at each new or changed order
//   npm run orders:excel -- --emulator   from the local emulators (test data)
//
// File: orders/commandes-pulseguard.xlsx (git-ignored: it holds names, phones and addresses).
//
// Real project: the script needs a service account key, because the orders of all
// users are read with admin rights. Firebase console > Project settings > Service
// accounts > Generate new private key, save it as serviceAccount.json in this folder
// (git-ignored), then run the command. Never share or commit this file.
import { readFileSync, existsSync, mkdirSync, renameSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import ExcelJS from "exceljs";
import { initializeApp, cert, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { PACKS, FITS, SLEEVES, COLORS, ACCENTS, STATUS } from "../src/order.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = new Set(process.argv.slice(2));
const EMULATOR = args.has("--emulator");
const WATCH = args.has("--watch");
const PROJECT = JSON.parse(readFileSync(join(ROOT, ".firebaserc"), "utf8")).projects.default;
const OUT_DIR = join(ROOT, "orders");
const OUT = join(OUT_DIR, "commandes-pulseguard.xlsx");

// ── Connection ─────────────────────────────────────────────────────────
if (EMULATOR) {
  process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8085";
  initializeApp({ projectId: PROJECT });
} else {
  delete process.env.FIRESTORE_EMULATOR_HOST;
  const key = join(ROOT, "serviceAccount.json");
  if (existsSync(key)) initializeApp({ credential: cert(JSON.parse(readFileSync(key, "utf8"))), projectId: PROJECT });
  else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) initializeApp({ credential: applicationDefault(), projectId: PROJECT });
  else {
    console.error(`No service account key found.
Firebase console > Project settings > Service accounts > Generate new private key,
then save the file as serviceAccount.json in ${ROOT}
(to test with local data instead: npm run orders:excel -- --emulator)`);
    process.exit(1);
  }
}
const db = getFirestore();

// ── Excel ──────────────────────────────────────────────────────────────
const colorName = (hex, list) => list.find(([h]) => h === hex)?.[1] ?? hex;
const argb = (hex) => "FF" + String(hex ?? "#ffffff").slice(1).toUpperCase();
const STATUS_FR = { received: "Reçue", confirmed: "Confirmée", making: "En fabrication", shipped: "Expédiée", delivered: "Livrée", cancelled: "Annulée" };
const STATUS_FILL = { received: "FFFDE2E4", confirmed: "FFFFF1C9", making: "FFFFF1C9", shipped: "FFD9F0E3", delivered: "FFD9F0E3", cancelled: "FFE5E7EB" };

const COLUMNS = [
  ["Date", "date", 18], ["Statut", "status", 15], ["Client", "name", 22], ["Téléphone", "phone", 18], ["E-mail", "email", 28],
  ["Adresse", "address", 32], ["Ville", "city", 14], ["Code postal", "postal", 11], ["Quantité", "qty", 9],
  ["Pack capteurs", "pack", 13], ["IA dans le t-shirt", "edgeAi", 15], ["Couleur", "color", 13], ["Bordures", "accent", 13],
  ["Taille", "size", 8], ["Coupe", "fit", 13], ["Manches", "sleeves", 12], ["Col", "collar", 9],
  ["Nom imprimé", "printName", 14], ["Numéro", "printNumber", 9], ["Logo", "logo", 7],
  ["Prix unitaire (MAD)", "unit", 13], ["Livraison (MAD)", "shipping", 12], ["Total (MAD)", "total", 12],
  ["Note du client", "note", 34], ["N° de commande", "id", 22], ["Compte (uid)", "uid", 30],
];

function row(o) {
  const d = o.design ?? {};
  return {
    date: o.createdAt?.toDate?.() ?? null,
    status: STATUS_FR[o.status] ?? STATUS[o.status] ?? o.status,
    name: o.delivery?.fullName, phone: o.delivery?.phone, email: o.email,
    address: o.delivery?.address, city: o.delivery?.city, postal: o.delivery?.postalCode || "",
    qty: o.quantity, pack: PACKS[d.pack]?.label ?? d.pack, edgeAi: d.edgeAi ? "Oui" : "Non",
    color: colorName(d.color, COLORS), accent: colorName(d.accent, ACCENTS), size: d.size, fit: FITS[d.fit] ?? d.fit,
    sleeves: SLEEVES[d.sleeves] ?? d.sleeves, collar: d.collar === "v" ? "V" : "Rond",
    printName: d.name || "", printNumber: d.number ?? "", logo: d.logo === false ? "Non" : "Oui",
    unit: o.unitPrice, shipping: o.shipping, total: o.total, note: o.note || "", id: o.id, uid: o.uid,
  };
}

async function writeWorkbook(orders) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "PulseGuard";
  wb.created = new Date();

  // Sheet 1: one line per order, newest first
  const ws = wb.addWorksheet("Commandes", { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = COLUMNS.map(([header, key, width]) => ({ header, key, width }));
  for (const o of orders) {
    const r = ws.addRow(row(o));
    r.getCell("status").fill = { type: "pattern", pattern: "solid", fgColor: { argb: STATUS_FILL[o.status] ?? "FFFFFFFF" } };
    for (const [key, hex] of [["color", o.design?.color], ["accent", o.design?.accent]]) {
      const c = r.getCell(key);
      c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: argb(hex) } };
      const n = parseInt(String(hex ?? "#ffffff").slice(1), 16);
      const light = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255) > 150;
      c.font = { color: { argb: light ? "FF1F2430" : "FFFFFFFF" } };
    }
    if (o.status === "cancelled") r.getCell("total").font = { strike: true, color: { argb: "FF6B7280" } };
  }
  ws.getColumn("date").numFmt = "dd/mm/yyyy hh:mm";
  for (const k of ["unit", "shipping", "total"]) ws.getColumn(k).numFmt = "#,##0";
  ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF69212D" } };
  ws.getRow(1).alignment = { vertical: "middle", wrapText: true };
  ws.getRow(1).height = 32;
  ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: COLUMNS.length } };

  // Sheet 2: totals
  const sum = wb.addWorksheet("Résumé");
  sum.getColumn(1).width = 34;
  sum.getColumn(2).width = 16;
  const active = orders.filter((o) => o.status !== "cancelled");
  const lines = [
    ["Mis à jour le", new Date()],
    ["Commandes (toutes)", orders.length],
    ["Commandes actives (hors annulées)", active.length],
    ["T-shirts à fabriquer (actives)", active.filter((o) => ["received", "confirmed", "making"].includes(o.status)).reduce((n, o) => n + (o.quantity ?? 0), 0)],
    ["Chiffre d'affaires actif (MAD)", active.reduce((n, o) => n + (o.total ?? 0), 0)],
    ["Avec IA dans le t-shirt", active.filter((o) => o.design?.edgeAi).length],
    [],
    ["Par statut", ""],
    ...Object.keys(STATUS_FR).map((s) => [`  ${STATUS_FR[s]}`, orders.filter((o) => o.status === s).length]),
    [],
    ["Par pack (actives)", ""],
    ...Object.entries(PACKS).map(([k, p]) => [`  ${p.label}`, active.filter((o) => o.design?.pack === k).length]),
  ];
  lines.forEach((l) => sum.addRow(l));
  sum.getCell("B1").numFmt = "dd/mm/yyyy hh:mm";
  sum.getCell("B5").numFmt = "#,##0";
  for (const r of [1, 8, 16]) sum.getRow(r).font = { bold: true };
  sum.getRow(1).font = { bold: true, color: { argb: "FF69212D" } };

  // Written next to the file then renamed, so a half-written file never appears.
  mkdirSync(OUT_DIR, { recursive: true });
  const tmp = OUT + ".tmp";
  await wb.xlsx.writeFile(tmp);
  try {
    renameSync(tmp, OUT);
    return OUT;
  } catch (err) {
    if (!["EBUSY", "EPERM", "EACCES"].includes(err.code)) throw err;
    // Excel keeps the file locked while it is open: write a dated copy instead.
    const alt = join(OUT_DIR, `commandes-pulseguard ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.xlsx`);
    renameSync(tmp, alt);
    console.warn("The Excel file is open, so a copy was written instead. Close Excel to update the main file.");
    return alt;
  }
}

const fromSnap = (snap) => snap.docs
  .map((d) => ({ id: d.id, uid: d.ref.parent.parent?.id, ...d.data() }))
  .sort((a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0));

const where = EMULATOR ? "local emulators" : `project ${PROJECT}`;
if (!WATCH) {
  const orders = fromSnap(await db.collectionGroup("orders").get());
  const file = await writeWorkbook(orders);
  console.log(`${orders.length} order(s) from the ${where} -> ${file}`);
  process.exit(0);
} else {
  console.log(`Watching orders in the ${where}. Press Ctrl+C to stop.`);
  let known = null, busy = Promise.resolve();
  db.collectionGroup("orders").onSnapshot((snap) => {
    const orders = fromSnap(snap);
    const added = known == null ? 0 : snap.docChanges().filter((c) => c.type === "added").length;
    known = orders.length;
    busy = busy.then(() => writeWorkbook(orders)).then((file) => {
      const t = new Date().toLocaleTimeString();
      console.log(`[${t}] ${orders.length} order(s)${added ? `, ${added} new` : ""} -> ${file}`);
      if (added) process.stdout.write("\x07"); // beep for a new order
    }).catch((err) => console.error("Could not write the Excel file:", err.message));
  }, (err) => { console.error("Firestore error:", err.message); process.exit(1); });
  process.on("SIGINT", () => { rmSync(OUT + ".tmp", { force: true }); process.exit(0); });
}
