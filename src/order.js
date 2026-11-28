// Smart-shirt order: options, prices and checks (no Firebase here, so it is testable).
// firestore.rules recomputes the same prices, so a changed page can't send a wrong total.

export const CURRENCY = "MAD";

export const COLORS = [
  ["#1f2430", "Graphite"], ["#f2efe9", "Chalk"], ["#b23a48", "Redwood"], ["#69212d", "Wine"],
  ["#1f4e79", "Navy"], ["#2f6b4f", "Forest"], ["#2db6a3", "Teal"], ["#d9762b", "Sunset"],
];
export const ACCENTS = [
  ["#b23a48", "Redwood"], ["#f2efe9", "Chalk"], ["#1f2430", "Graphite"], ["#2db6a3", "Teal"], ["#e8c547", "Lemon"], ["#d77a7d", "Coral"],
];

export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];
export const FITS = { compression: "Compression", regular: "Regular", loose: "Loose" };
export const SLEEVES = { sleeveless: "Sleeveless", short: "Short", long: "Long" };
export const COLLARS = { crew: "Round", v: "V-neck" };

export const PACKS = {
  essential: { label: "Essential", price: 0, sensors: ["ECG chest electrodes", "Heart rate and rhythm", "Bluetooth controller", "1000 mAh battery, USB-C"] },
  sport: { label: "Sport", price: 190, sensors: ["Everything in Essential", "Motion and cadence", "Skin temperature"] },
  pro: { label: "Pro", price: 390, sensors: ["Everything in Sport", "Humidity and sweat", "Status light"] },
};

export const PRICE = { base: 590, long: 40, name: 30, number: 20, edgeAi: 450, shipping: 30, freeShippingFrom: 1000 };

// Optional on-shirt AI module: the analysis runs on the shirt instead of in the cloud.
export const EDGE_AI = {
  label: "On-shirt AI",
  price: PRICE.edgeAi,
  parts: ["STM32N6 microcontroller with neural processor", "Runs the heart-rhythm and coaching models on the shirt", "Larger 1500 mAh battery for the extra processing"],
};
export const MAX_QTY = 5;

export const DEFAULT_DESIGN = {
  color: "#1f2430", accent: "#b23a48", size: "M", fit: "compression", sleeves: "short",
  collar: "crew", pack: "sport", name: "", number: null, logo: true, edgeAi: false,
};

const HEX = /^#[0-9a-f]{6}$/;
const NAME = /^[A-Z0-9 .'-]{0,12}$/;

/** Cleans a design: unknown values fall back to the default. */
export function normalizeDesign(d = {}) {
  const pick = (v, ok, def) => (ok(v) ? v : def);
  const color = String(d.color ?? "").toLowerCase();
  const accent = String(d.accent ?? "").toLowerCase();
  const name = String(d.name ?? "").toUpperCase().replace(/\s+/g, " ").trim().slice(0, 12);
  const n = d.number === "" || d.number == null ? null : Number(d.number);
  return {
    color: pick(color, (v) => HEX.test(v), DEFAULT_DESIGN.color),
    accent: pick(accent, (v) => HEX.test(v), DEFAULT_DESIGN.accent),
    size: pick(d.size, (v) => SIZES.includes(v), DEFAULT_DESIGN.size),
    fit: pick(d.fit, (v) => v in FITS, DEFAULT_DESIGN.fit),
    sleeves: pick(d.sleeves, (v) => v in SLEEVES, DEFAULT_DESIGN.sleeves),
    collar: pick(d.collar, (v) => v in COLLARS, DEFAULT_DESIGN.collar),
    pack: pick(d.pack, (v) => v in PACKS, DEFAULT_DESIGN.pack),
    name: NAME.test(name) ? name : name.replace(/[^A-Z0-9 .'-]/g, ""),
    number: Number.isInteger(n) && n >= 0 && n <= 99 ? n : null,
    logo: d.logo !== false,
    edgeAi: d.edgeAi === true,
  };
}

export function unitPrice(d) {
  return PRICE.base + PACKS[d.pack].price + (d.sleeves === "long" ? PRICE.long : 0)
    + (d.name ? PRICE.name : 0) + (d.number != null ? PRICE.number : 0) + (d.edgeAi ? PRICE.edgeAi : 0);
}

export function quote(design, quantity) {
  const d = normalizeDesign(design);
  const qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(quantity) || 1)));
  const unit = unitPrice(d);
  const subtotal = unit * qty;
  const shipping = subtotal >= PRICE.freeShippingFrom ? 0 : PRICE.shipping;
  return { design: d, quantity: qty, unit, subtotal, shipping, total: subtotal + shipping };
}

const PHONE = /^\+?[0-9 ()-]{8,20}$/;

/** Checks the delivery form; returns { ok, errors: {field: message}, value }. */
export function checkShipping(s = {}) {
  const v = {
    fullName: String(s.fullName ?? "").trim(),
    phone: String(s.phone ?? "").trim(),
    address: String(s.address ?? "").trim(),
    city: String(s.city ?? "").trim(),
    postalCode: String(s.postalCode ?? "").trim(),
  };
  const errors = {};
  if (v.fullName.length < 2 || v.fullName.length > 60) errors.fullName = "Enter your full name.";
  if (!PHONE.test(v.phone) || v.phone.replace(/\D/g, "").length < 8) errors.phone = "Enter a phone number we can call, for example +212 6 12 34 56 78.";
  if (v.address.length < 5 || v.address.length > 120) errors.address = "Enter the street address.";
  if (v.city.length < 2 || v.city.length > 40) errors.city = "Enter the city.";
  if (v.postalCode && !/^[0-9A-Za-z -]{3,10}$/.test(v.postalCode)) errors.postalCode = "Check the postal code.";
  return { ok: !Object.keys(errors).length, errors, value: v };
}

export const STATUS = {
  received: "Received",
  confirmed: "Confirmed by PulseGuard",
  making: "Being made",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const money = (n) => `${n.toLocaleString("en-US")} ${CURRENCY}`;

/** One line describing a design, for the order list. */
export function describe(d) {
  const color = COLORS.find(([h]) => h === d.color)?.[1] ?? d.color;
  const bits = [`${PACKS[d.pack].label} pack`, color, d.size, FITS[d.fit], `${SLEEVES[d.sleeves].toLowerCase()} sleeves`, d.collar === "v" ? "V-neck" : "round neck"];
  if (d.edgeAi) bits.splice(1, 0, "on-shirt AI");
  if (d.name || d.number != null) bits.push(`print "${[d.name, d.number].filter((x) => x !== "" && x != null).join(" ")}"`);
  return bits.join(" · ");
}
