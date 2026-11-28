// Illustrated avatars drawn locally with DiceBear (no network call).
// A card stores a short key "<style>:<seed>" (at most 16 characters, as the
// Firestore rules require). Old emoji avatars still display as text.
//
// Styles (all CC0 artwork, MIT code):
//   lo = Lorelei by Lisa Wischofsky, no = Notionists by Zoish, th = Thumbs by DiceBear.

// The artwork is loaded on first use, in its own chunk, so it does not slow
// down the first page load.
const STYLE_CODES = ["lo", "no", "th"];
let art = null; // { createAvatar, styles } once loaded
let artPromise = null;
function loadArt() {
  artPromise ??= Promise.all([
    import("@dicebear/core"),
    import("@dicebear/lorelei"),
    import("@dicebear/notionists"),
    import("@dicebear/thumbs"),
  ]).then(([core, lo, no, th]) => (art = { createAvatar: core.createAvatar, styles: { lo, no, th } }));
  return artPromise;
}
const BACKGROUNDS = ["fde2e4", "fbd3c6", "f6c4cc", "e9d5ff", "d9f0e3", "d6e8fb", "fff1c9"];
const KEY = /^(lo|no|th):([a-z0-9]{1,12})$/;

/** The 12 avatars offered first in the picker. */
export const AVATARS = [
  "lo:amira", "lo:sami", "lo:nour", "lo:rayan",
  "no:lina", "no:adam", "no:salma", "no:omar",
  "th:sprint", "th:pace", "th:trail", "th:tempo",
];
export const DEFAULT_AVATAR = AVATARS[0];

export const isAvatarKey = (v) => typeof v === "string" && KEY.test(v);

/** A fresh random key in the given style (for the "More" button). */
export function randomAvatar(style) {
  const s = STYLE_CODES.includes(style) ? style : STYLE_CODES[Math.floor(Math.random() * STYLE_CODES.length)];
  return `${s}:${Math.random().toString(36).slice(2, 10)}`;
}

const cache = new Map();
/** SVG data URI for a key (artwork must be loaded). */
function avatarUri(value) {
  if (!cache.has(value)) {
    const [, style, seed] = value.match(KEY);
    cache.set(value, art.createAvatar(art.styles[style], { seed, backgroundColor: BACKGROUNDS, radius: 50 }).toDataUri());
  }
  return cache.get(value);
}

/**
 * Fills `box` with the avatar: an <img> for generated avatars (drawn as soon
 * as the artwork is loaded), the text for legacy emoji ones. Returns the box.
 */
export function paintAvatar(box, value) {
  const v = value ?? DEFAULT_AVATAR;
  box.dataset.avatarKey = v;
  if (!isAvatarKey(v)) {
    box.textContent = v;
    box.classList.remove("has-img");
    return box;
  }
  box.classList.add("has-img");
  const draw = () => {
    if (box.dataset.avatarKey !== v) return; // repainted meanwhile
    const img = document.createElement("img");
    img.src = avatarUri(v);
    img.alt = "";
    img.className = "avatar-img";
    box.replaceChildren(img);
  };
  if (art) draw();
  else {
    box.replaceChildren();
    loadArt().then(draw, (err) => console.error("Avatar artwork failed to load", err));
  }
  return box;
}

/** Creates a tag with the avatar painted in it. */
export function avatarEl(tag, className, value) {
  const box = document.createElement(tag);
  box.className = className;
  box.setAttribute("aria-hidden", "true");
  return paintAvatar(box, value);
}

/** Text prefix for places that only take text (<option>, sentences): emoji only. */
export const avatarText = (value) => (value && !isAvatarKey(value) ? `${value} ` : "");
