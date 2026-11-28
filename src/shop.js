// "Smart shirt" page: 3D customiser, price, order form and the buyer's orders.
import { placeOrder, watchOrders, cancelOrder } from "./db.js";
import {
  COLORS, ACCENTS, SIZES, FITS, SLEEVES, COLLARS, PACKS, PRICE, EDGE_AI, MAX_QTY, DEFAULT_DESIGN, STATUS,
  normalizeDesign, quote, checkShipping, money, describe,
} from "./order.js";

const $ = (id) => document.getElementById(id);
const el = (tag, className, text) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
};
const DRAFT_KEY = "pulseguard-shirt-draft";
const DELIVERY_KEY = "pulseguard-delivery";

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key) ?? "null"); } catch { return null; }
}
function writeJSON(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ }
}

export function initShop() {
  let design = normalizeDesign(readJSON(DRAFT_KEY) ?? DEFAULT_DESIGN);
  let qty = 1;
  let viewer = null, loading = null;
  let unwatch = null;

  // ── Options ─────────────────────────────────────────────────────────
  function swatches(box, list, key, nameEl) {
    box.replaceChildren(...list.map(([hex, name]) => {
      const b = el("button", "swatch");
      b.type = "button";
      b.style.setProperty("--sw", hex);
      b.setAttribute("role", "radio");
      b.setAttribute("aria-label", name);
      b.title = name;
      b.dataset.value = hex;
      b.onclick = () => set({ [key]: hex });
      return b;
    }));
    const custom = el("label", "swatch swatch-custom");
    custom.title = "Other colour";
    const input = Object.assign(document.createElement("input"), { type: "color", ariaLabel: "Other colour" });
    input.oninput = () => set({ [key]: input.value });
    custom.append(input);
    box.append(custom);
    return () => {
      let known = false;
      for (const b of box.querySelectorAll("button.swatch")) {
        const on = b.dataset.value === design[key];
        known ||= on;
        b.setAttribute("aria-checked", String(on));
      }
      custom.classList.toggle("on", !known);
      input.value = design[key];
      custom.style.setProperty("--sw", known ? "transparent" : design[key]);
      nameEl.textContent = "· " + (list.find(([h]) => h === design[key])?.[1] ?? design[key]);
    };
  }

  function segs(box, options, key, price) {
    box.replaceChildren(...Object.entries(options).map(([value, label]) => {
      const b = el("button", "seg-btn", label);
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.value = value;
      if (price?.[value]) b.append(el("small", null, `+${price[value]}`));
      b.onclick = () => set({ [key]: value });
      return b;
    }));
    return () => box.querySelectorAll(".seg-btn").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.value === design[key])));
  }

  function packs() {
    const box = $("sh-packs");
    box.replaceChildren(...Object.entries(PACKS).map(([value, p]) => {
      const b = el("button", "pack");
      b.type = "button";
      b.setAttribute("role", "radio");
      b.dataset.value = value;
      const head = el("span", "pack-head");
      head.append(el("strong", null, p.label), el("span", "pack-price", p.price ? `+${p.price}` : "Included"));
      const ul = el("ul");
      for (const s of p.sensors) ul.append(el("li", null, s));
      b.append(head, ul);
      b.onclick = () => set({ pack: value });
      return b;
    }));
    return () => box.querySelectorAll(".pack").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.value === design.pack)));
  }

  const syncs = [
    swatches($("sh-colors"), COLORS, "color", $("sh-color-name")),
    swatches($("sh-accents"), ACCENTS, "accent", $("sh-accent-name")),
    segs($("sh-collar"), COLLARS, "collar"),
    segs($("sh-sleeves"), SLEEVES, "sleeves", { long: PRICE.long }),
    segs($("sh-fit"), FITS, "fit"),
    segs($("sh-size"), Object.fromEntries(SIZES.map((s) => [s, s])), "size"),
    packs(),
    edge(),
  ];

  function edge() {
    $("sh-edge-price").textContent = `+${EDGE_AI.price}`;
    $("sh-edge-parts").replaceChildren(...EDGE_AI.parts.map((p) => el("li", null, p)));
    $("sh-edge").onclick = () => {
      const on = !design.edgeAi;
      set({ edgeAi: on });
      if (on && viewer) { // show where the module sits
        viewer.setSensors(true);
        $("shop-sensors").setAttribute("aria-pressed", "true");
        viewer.setView("back");
        $("shop-spin").setAttribute("aria-pressed", "false");
      }
    };
    return () => {
      $("sh-edge").setAttribute("aria-checked", String(design.edgeAi));
      $("sh-edge-note").textContent = design.edgeAi
        ? "Results you choose to save or share (run summaries, alerts) still sync to your account."
        : "Without it, the analysis runs on your phone (Gemini Nano) when it can, and in the cloud otherwise.";
    };
  }

  $("sh-name").oninput = () => set({ name: $("sh-name").value }, false);
  $("sh-name").onblur = () => ($("sh-name").value = design.name);
  $("sh-number").oninput = () => set({ number: $("sh-number").value }, false);
  $("sh-logo").onchange = () => set({ logo: $("sh-logo").checked });
  const setQty = (n) => { qty = Math.min(MAX_QTY, Math.max(1, Math.round(Number(n) || 1))); render(); };
  $("sh-qty").onchange = () => setQty($("sh-qty").value);
  $("sh-minus").onclick = () => setQty(qty - 1);
  $("sh-plus").onclick = () => setQty(qty + 1);
  $("sh-reset").onclick = () => { design = normalizeDesign(DEFAULT_DESIGN); qty = 1; render(true); viewer?.update(design); writeJSON(DRAFT_KEY, design); };

  function set(patch, syncInputs = true) {
    design = normalizeDesign({ ...design, ...patch });
    writeJSON(DRAFT_KEY, design);
    viewer?.update(design);
    render(syncInputs);
  }

  function render(syncInputs = true) {
    for (const s of syncs) s();
    if (syncInputs) {
      $("sh-name").value = design.name;
      $("sh-number").value = design.number ?? "";
      $("sh-logo").checked = design.logo;
    }
    $("sh-qty").value = qty;
    $("sh-minus").disabled = qty <= 1;
    $("sh-plus").disabled = qty >= MAX_QTY;
    const q = quote(design, qty);
    const lines = [[`Shirt × ${q.quantity}`, money(q.unit * q.quantity)], ["Delivery", q.shipping ? money(q.shipping) : "Free"], ["Total", money(q.total)]];
    $("sh-price").replaceChildren(...lines.flatMap(([k, v], i) => {
      const dt = el("dt", i === 2 ? "total" : null, k), dd = el("dd", i === 2 ? "total" : null, v);
      return [dt, dd];
    }));
  }

  // ── 3D viewer ───────────────────────────────────────────────────────
  function loadViewer() {
    loading ??= import("./shirt3d.js")
      .then(({ createShirtViewer }) => {
        $("shop-loading").remove();
        viewer = createShirtViewer($("shop-stage"), design);
        viewer.start();
      })
      .catch((err) => {
        console.error("3D viewer failed", err);
        $("shop-loading").textContent = "The 3D preview can't run in this browser. You can still choose and order your shirt.";
      });
    return loading;
  }
  document.querySelectorAll("[data-view]").forEach((b) => (b.onclick = () => { viewer?.setView(b.dataset.view); $("shop-spin").setAttribute("aria-pressed", "false"); }));
  $("shop-spin").onclick = () => {
    const on = $("shop-spin").getAttribute("aria-pressed") !== "true";
    $("shop-spin").setAttribute("aria-pressed", String(on));
    viewer?.spin(on);
  };
  $("shop-sensors").onclick = () => {
    const on = $("shop-sensors").getAttribute("aria-pressed") !== "true";
    $("shop-sensors").setAttribute("aria-pressed", String(on));
    viewer?.setSensors(on);
  };
  $("shop-stage").addEventListener("pointerdown", () => $("shop-spin").setAttribute("aria-pressed", "false"));

  // ── Order dialog ────────────────────────────────────────────────────
  const FIELDS = { fullName: "od-name", phone: "od-phone", address: "od-address", city: "od-city", postalCode: "od-postal" };
  const dialog = $("order-dialog");
  for (const [k, id] of Object.entries(FIELDS)) {
    $(id).addEventListener("input", () => {
      dialog.querySelector(`.field-error[data-for="${k}"]`).textContent = "";
      $(id).removeAttribute("aria-invalid");
    });
  }
  $("sh-order").onclick = () => {
    const q = quote(design, qty);
    const sum = $("order-summary");
    sum.replaceChildren(el("strong", null, `${q.quantity} × PulseGuard smart shirt`), el("p", "muted", describe(q.design)), el("p", "order-total", `Total ${money(q.total)}`));
    const saved = readJSON(DELIVERY_KEY) ?? {};
    for (const [k, id] of Object.entries(FIELDS)) if (!$(id).value && saved[k]) $(id).value = saved[k];
    dialog.querySelectorAll(".field-error").forEach((p) => (p.textContent = ""));
    $("order-status").textContent = "";
    $("order-submit").disabled = false;
    dialog.showModal();
  };
  $("order-cancel").onclick = () => dialog.close();
  $("order-form").onsubmit = async (e) => {
    e.preventDefault();
    const check = checkShipping(Object.fromEntries(Object.entries(FIELDS).map(([k, id]) => [k, $(id).value])));
    dialog.querySelectorAll(".field-error").forEach((p) => (p.textContent = check.errors[p.dataset.for] ?? ""));
    for (const [k, id] of Object.entries(FIELDS)) $(id).setAttribute("aria-invalid", String(!!check.errors[k]));
    if (!check.ok) { $(FIELDS[Object.keys(check.errors)[0]]).focus(); return; }
    $("order-submit").disabled = true;
    $("order-status").textContent = "Sending…";
    try {
      await placeOrder(quote(design, qty), check.value, $("od-note").value.trim().slice(0, 300));
      writeJSON(DELIVERY_KEY, check.value);
      $("od-note").value = "";
      dialog.close();
      toast("Order sent. The PulseGuard team will call you to confirm it.");
      $("sh-orders").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) {
      console.error("order failed", err);
      $("order-status").textContent = /permission/i.test(err?.message ?? "")
        ? "The order was refused. Check that your email is verified, then try again."
        : "The order could not be sent. Check your connection and try again.";
      $("order-submit").disabled = false;
    }
  };

  function toast(msg) {
    let t = document.querySelector(".shop-toast");
    if (!t) { t = el("div", "shop-toast"); t.setAttribute("role", "status"); document.body.append(t); }
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => (t.hidden = true), 4000);
  }

  // ── My orders ───────────────────────────────────────────────────────
  function renderOrders(list) {
    const ul = $("sh-orders");
    if (!list.length) { ul.replaceChildren(el("li", "empty muted", "No orders yet. Your shirt appears here once you send the order.")); return; }
    ul.replaceChildren(...list.map((o) => {
      const li = el("li", "order");
      const sw = el("span", "order-sw");
      sw.style.setProperty("--sw", o.design?.color ?? "#888");
      sw.style.setProperty("--ac", o.design?.accent ?? "#888");
      const text = el("div", "order-text");
      const when = o.createdAt?.toDate?.().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) ?? "Sending…";
      text.append(el("strong", null, `${o.quantity} × smart shirt · ${money(o.total)}`), el("span", "muted", describe(normalizeDesign(o.design))), el("span", "muted small", `${when} · ${o.delivery?.city ?? ""}`));
      const right = el("div", "order-right");
      right.append(el("span", `pill status-${o.status}`, STATUS[o.status] ?? o.status));
      if (o.status === "received") {
        const c = el("button", "btn btn-ghost btn-sm", "Cancel");
        c.type = "button";
        c.onclick = async () => {
          if (!confirm("Cancel this order?")) return;
          c.disabled = true;
          await cancelOrder(o.id).catch((err) => { console.error(err); c.disabled = false; toast("Could not cancel. Try again."); });
        };
        right.append(c);
      }
      li.append(sw, text, right);
      return li;
    }));
  }

  render();
  return {
    enter() {
      loadViewer().then(() => viewer?.start());
      unwatch ??= watchOrders(renderOrders, (err) => {
        console.error("orders", err);
        $("sh-orders").replaceChildren(el("li", "empty muted", "Your orders could not be loaded."));
      });
    },
    leave() { viewer?.stop(); },
  };
}
