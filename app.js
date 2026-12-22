/* All in One Hotel: a small single-page site with hash routes.
   Bookings and food orders are stored in localStorage only. */

const $ = (sel, root = document) => root.querySelector(sel);
const app = $("#app");
const rs = (n) => "NPR " + Math.round(n).toLocaleString("en-IN");
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ---------- storage ---------- */
const store = {
  get(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode: keep going */ }
  },
};
let bookings = store.get("aioh-bookings", []);
let order = store.get("aioh-order", {});
let saved = store.get("aioh-saved", []);   // wishlist, e.g. "room:king"
const saveBookings = () => { store.set("aioh-bookings", bookings); updateTripCount(); };
const saveOrder = () => store.set("aioh-order", order);

/* ---------- dates ---------- */
const DAY = 86400000;
const iso = (d) => d.toISOString().slice(0, 10);
const today = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const addDays = (d, n) => new Date(d.getTime() + n * DAY);
const nights = (a, b) => Math.round((new Date(b + "T12:00") - new Date(a + "T12:00")) / DAY);
const fmtDate = (s) => new Date(s + "T12:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

// search state shared between pages
const search = { checkin: iso(addDays(today(), 7)), checkout: iso(addDays(today(), 9)), guests: 2 };

/* ---------- availability ---------- */
function unitsBooked(roomId, checkin, checkout) {
  return bookings.filter((b) => b.kind === "room" && b.itemId === roomId && b.checkin < checkout && checkin < b.checkout)
    .reduce((n, b) => n + (b.rooms || 1), 0);
}
function unitsLeft(room, checkin, checkout) {
  return Math.max(0, room.units - unitsBooked(room.id, checkin, checkout));
}

/* ---------- small UI helpers ---------- */
function toast(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 3200);
}
function updateTripCount() {
  const c = $("#trip-count");
  c.textContent = bookings.length;
  c.hidden = bookings.length === 0;
}
function setActiveNav(route) {
  document.querySelectorAll("nav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + route));
}
function amenityChips(list) {
  return `<div class="chips">${list.map((a) => `<span class="chip">${esc(a)}</span>`).join("")}</div>`;
}

/* line icons, drawn like the rest of the site */
const ICONS = {
  wifi: '<path d="M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.5" r="1"/>',
  shower: '<path d="M4 20V8a4 4 0 0 1 8 0M10 8h6M12 12v1M15 12v1M18 12v1M12 16v1M15 16v1M18 16v1"/>',
  tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
  snow: '<path d="M12 2v20M4.9 6.5l14.2 11M4.9 17.5l14.2-11M9 4l3 2 3-2M9 20l3-2 3 2"/>',
  bath: '<path d="M3 12h18v2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6zM6 12V5a2 2 0 0 1 4 0M7 20l-1 2M17 20l1 2"/>',
  view: '<path d="M2 20l7-11 4 6 3-4 6 9zM16 6.5a1.5 1.5 0 1 0 0-.01"/>',
  balcony: '<path d="M4 21V10M20 21V10M2 10h20M8 10v11M12 10v11M16 10v11M2 21h20M7 10V5a5 5 0 0 1 10 0v5"/>',
  cup: '<path d="M4 8h12v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h2a2 2 0 0 1 0 4h-2M8 2v3M12 2v3"/>',
  desk: '<path d="M3 8h18M5 8v12M19 8v12M5 13h6M11 8v12"/>',
  fridge: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M6 10h12M9 5v2M9 13v3"/>',
  space: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  sofa: '<path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2zM5 18v2M19 18v2"/>',
  check: '<path d="M4 12l5 5L20 6"/>',
  heart: '<path d="M12 20s-7.5-4.6-9.3-9.2C1.6 7.6 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.4 3.1 4.3 6.3C19.5 15.4 12 20 12 20z"/>',
  bed: '<path d="M3 19V6M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5a1.5 1.5 0 1 0 0-.01"/>',
  mountain: '<path d="M2 20l7-13 4 7 2-3 7 9z"/>',
  food: '<path d="M7 2v8a3 3 0 0 0 3 3v9M7 2v6M10 2v6M13 2v6M18 22V2c-2 1-3 4-3 8h3"/>',
  gift: '<rect x="3" y="8" width="18" height="13" rx="1"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1s4 1 6 1c2 0 6 2 6-1s-4-3-6 1"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  child: '<circle cx="12" cy="5" r="2.5"/><path d="M8 22l1-8-3-3 3-3h6l3 3-3 3 1 8"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  pin: '<path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
};
const icon = (name, cls = "ic") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ICONS.check}</svg>`;
const AMENITY_ICON = {
  "Wi-Fi": "wifi", "Hot shower": "shower", "Desk": "desk", "Work desk": "desk", "Tea and coffee": "cup", "Private balcony": "balcony",
  "Garden view": "view", "Air conditioning": "snow", "Smart TV": "tv", "Mini fridge": "fridge", "Extra space": "space",
  "Bathtub": "bath", "Lake view": "view", "Lounge area": "sofa",
};

/* wishlist (the heart on each card) */
const isSaved = (key) => saved.includes(key);
function heartBtn(key, name) {
  const on = isSaved(key);
  return `<button type="button" class="heart ${on ? "on" : ""}" data-save="${key}" aria-pressed="${on}" aria-label="${on ? "Remove" : "Save"} ${esc(name)} ${on ? "from" : "to"} your list">${icon("heart")}</button>`;
}
document.addEventListener("click", (e) => {
  const b = e.target.closest("[data-save]");
  if (!b) return;
  e.preventDefault();
  e.stopPropagation();
  const key = b.dataset.save;
  saved = isSaved(key) ? saved.filter((k) => k !== key) : [key, ...saved];
  store.set("aioh-saved", saved);
  const on = isSaved(key);
  document.querySelectorAll(`[data-save="${key}"]`).forEach((x) => { x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
  toast(on ? "Saved to your list (see My bookings)" : "Removed from your list");
  if (location.hash.startsWith("#/trips")) render();
}, true);

/* guest stepper used in the search bar and the booking box */
function guestPicker(id, value, max) {
  return `
    <div class="guests" data-guests="${id}" data-max="${max}">
      <button type="button" class="guests-btn" aria-expanded="false" aria-controls="${id}-pop" id="${id}">${value} ${value > 1 ? "guests" : "guest"}</button>
      <div class="guests-pop" id="${id}-pop" hidden>
        <div class="stepper">
          <div><b>Guests</b><span class="meta">Children under 6 stay free</span></div>
          <div class="step"><button type="button" data-step="-1" aria-label="Fewer guests">−</button><output>${value}</output><button type="button" data-step="1" aria-label="More guests">+</button></div>
        </div>
      </div>
      <input type="hidden" value="${value}">
    </div>`;
}
function bindGuestPickers(onChange) {
  document.querySelectorAll("[data-guests]").forEach((g) => {
    const btn = g.querySelector(".guests-btn"), pop = g.querySelector(".guests-pop"), input = g.querySelector("input"), out = g.querySelector("output");
    const max = +g.dataset.max;
    const set = (v) => {
      v = Math.max(1, Math.min(max, v));
      input.value = v; out.textContent = v;
      btn.textContent = `${v} ${v > 1 ? "guests" : "guest"}`;
      g.querySelector('[data-step="-1"]').disabled = v <= 1;
      g.querySelector('[data-step="1"]').disabled = v >= max;
      if (onChange) onChange(v);
    };
    btn.addEventListener("click", () => { pop.hidden = !pop.hidden; btn.setAttribute("aria-expanded", !pop.hidden); });
    pop.addEventListener("click", (e) => { const s = e.target.closest("[data-step]"); if (s) set(+input.value + +s.dataset.step); });
    document.addEventListener("click", (e) => { if (!g.contains(e.target)) { pop.hidden = true; btn.setAttribute("aria-expanded", "false"); } });
    set(+input.value);
  });
}
const guestValue = (id) => +document.querySelector(`[data-guests="${id}"] input`).value;

// keep check-out after check-in: move it on when check-in passes it
function linkDates(inId, outId, after) {
  const a = $("#" + inId), b = $("#" + outId);
  const sync = () => {
    if (!a.value) return;
    const min = iso(addDays(new Date(a.value + "T12:00"), 1));
    b.min = min;
    if (!b.value || b.value < min) b.value = iso(addDays(new Date(a.value + "T12:00"), Math.max(1, nights(search.checkin, search.checkout))));
    if (after) after();
  };
  a.addEventListener("change", sync);
  b.addEventListener("change", () => after && after());
  sync();
}

/* ---------- pages ---------- */
function home() {
  const featured = ROOMS.filter((r) => ["balcony", "family", "singledeluxe", "doubledeluxe"].includes(r.id));
  return `
  <section class="hero">
    <div class="wrap hero-inner">
      <div class="hero-copy">
        <h1>Sleep by the lake. Leave for the mountains.</h1>
        <p>Rooms in Lakeside, Pokhara, with a Nepali kitchen downstairs and paragliding, rafting and Annapurna treks booked at the same desk.</p>
      </div>
      <figure class="hero-photo"><img src="img/adventures/abctrek.jpg" width="750" height="420" alt="The Namaste sign at Annapurna Base Camp, below snow-covered peaks"><figcaption>Annapurna Base Camp, 4,130 m</figcaption></figure>
      ${searchCard("stay")}
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><div><h2>Rooms</h2><p>Prices per night, taxes included. Totals are for ${nights(search.checkin, search.checkout)} nights.</p></div><a class="link" href="#/stay">See all rooms</a></div>
      <div class="grid four">${featured.map(roomCard).join("")}</div>
    </div>
  </section>

  <section class="section" style="background:#fff">
    <div class="wrap">
      <div class="section-head"><div><h2>Adventures from the hotel</h2><p>Pick-up and drop-off from reception.</p></div><a class="link" href="#/adventures">All adventures</a></div>
      <div class="grid four">${ADVENTURES.slice(0, 4).map(advCard).join("")}</div>
    </div>
  </section>

  <section class="section kitchen">
    <div class="wrap">
      <div class="section-head"><div><h2>From the kitchen</h2><p>Ordered to your room or your table.</p></div><a class="link" href="#/dining">Full menu</a></div>
      <ul class="menu-row">${["thakali", "jholmomo", "chimomo", "latte"].map((id) => FOOD.find((f) => f.id === id)).map((f) => `
        <li><a href="#/dining"><img src="${f.img}" alt="" loading="lazy"><b>${esc(f.name)}</b><span>${rs(f.price)}</span></a></li>`).join("")}
      </ul>
    </div>
  </section>

  <section class="section">
    <div class="wrap">
      <div class="section-head"><div><h2>Packages</h2><p>Room, meals and adventures together, for less.</p></div><a class="link" href="#/packages">Compare packages</a></div>
      <div class="grid">${PACKAGES.map(pkgCard).join("")}</div>
    </div>
  </section>`;
}

function searchCard(active, compact = false) {
  const tab = (id, label, ic) => `<button type="button" class="tab" role="tab" aria-selected="${active === id}" data-tab="${id}">${icon(ic)}${label}</button>`;
  const go = (label) => `<button class="btn go" type="submit" aria-label="${label}">${icon("search")}<span>${label}</span></button>`;
  return `
  <form class="search ${compact ? "compact" : ""}" id="search-form" role="search">
    ${compact ? "" : `<div class="tabs" role="tablist">${tab("stay", "Rooms", "bed")}${tab("adventures", "Adventures", "mountain")}${tab("dining", "Dining", "food")}</div>`}
    <div class="search-row" data-panel="stay" ${active === "stay" ? "" : "hidden"}>
      <div class="field"><label for="s-in">Check-in</label><input id="s-in" type="date" value="${search.checkin}" min="${iso(today())}" required></div>
      <div class="field"><label for="s-out">Check-out</label><input id="s-out" type="date" value="${search.checkout}" min="${iso(addDays(today(), 1))}" required></div>
      <div class="field"><label for="s-guests">Who</label>${guestPicker("s-guests", search.guests, 4)}</div>
      ${compact ? "" : `<div class="field"><label for="s-type">Room type</label><select id="s-type"><option value="">Any room</option>${ROOMS.map((r) => `<option value="${r.id}">${r.name}</option>`).join("")}</select></div>`}
      ${go(compact ? "Update" : "Search")}
    </div>
    <div class="search-row" data-panel="adventures" ${active === "adventures" ? "" : "hidden"}>
      <div class="field" style="grid-column: span 2"><label for="s-adv">What do you want to do?</label><input id="s-adv" placeholder="e.g. rafting, trek, Chitwan"></div>
      <div class="field"><label for="s-level">Difficulty</label><select id="s-level"><option value="">Any</option><option>Easy</option><option>Moderate</option><option>Hard</option></select></div>
      <div class="field"><label for="s-budget">Budget per person</label><select id="s-budget"><option value="">Any</option><option value="3000">Up to NPR 3,000</option><option value="5000">Up to NPR 5,000</option></select></div>
      ${go("Search")}
    </div>
    <div class="search-row" data-panel="dining" ${active === "dining" ? "" : "hidden"}>
      <div class="field" style="grid-column: span 4"><label for="s-food">Search the menu</label><input id="s-food" placeholder="e.g. momo, latte, khana set"></div>
      ${go("Search")}
    </div>
  </form>`;
}

function bindSearchCard() {
  const form = $("#search-form");
  if (!form) return;
  let active = form.querySelector('[aria-selected="true"]')?.dataset.tab || "stay";
  bindGuestPickers();
  linkDates("s-in", "s-out");
  form.querySelectorAll(".tab").forEach((t) => t.addEventListener("click", () => {
    active = t.dataset.tab;
    form.querySelectorAll(".tab").forEach((x) => x.setAttribute("aria-selected", x === t));
    form.querySelectorAll("[data-panel]").forEach((p) => (p.hidden = p.dataset.panel !== active));
  }));
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (active === "stay") {
      const ci = $("#s-in").value, co = $("#s-out").value;
      if (!ci || !co || nights(ci, co) < 1) { toast("Check-out must be after check-in."); return; }
      Object.assign(search, { checkin: ci, checkout: co, guests: guestValue("s-guests") });
      const type = $("#s-type")?.value;
      if (form.classList.contains("compact")) { render(); toast("Dates updated"); return; }
      location.hash = type ? `#/room/${type}` : "#/stay";
    } else if (active === "adventures") {
      const q = new URLSearchParams({ q: $("#s-adv").value.trim(), level: $("#s-level").value, max: $("#s-budget").value });
      location.hash = "#/adventures?" + q;
    } else {
      location.hash = "#/dining?" + new URLSearchParams({ q: $("#s-food").value.trim() });
    }
  });
}

function roomCard(r) {
  const left = unitsLeft(r, search.checkin, search.checkout);
  const n = nights(search.checkin, search.checkout);
  const badge = left === 0 ? `<span class="badge-img warn">Sold out for your dates</span>`
    : left <= 2 ? `<span class="badge-img warn">Only ${left} left</span>`
    : r.id === "queen" ? `<span class="badge-img">Most booked</span>` : "";
  return `
  <article class="card">
    <div class="media">
      <a href="#/room/${r.id}" tabindex="-1" aria-hidden="true"><img class="card-img" src="${r.img}" alt="" loading="lazy"></a>
      ${badge}${heartBtn("room:" + r.id, r.name)}
    </div>
    <div class="card-body">
      <h3><a href="#/room/${r.id}" class="stretch">${esc(r.name)}</a></h3>
      <div class="meta">${r.beds} · up to ${r.guests} ${r.guests > 1 ? "guests" : "guest"} · ${r.size} m²</div>
      <div class="price-line"><span class="price">${rs(r.price)}</span> <span class="meta">night</span>${n > 0 ? ` <span class="meta">· <u>${rs(r.price * n)} total</u></span>` : ""}</div>
    </div>
  </article>`;
}

function advCard(a) {
  const dur = a.days ? `${a.days} days` : `${a.hours} hours`;
  return `
  <article class="card">
    <div class="media">
      <img class="card-img" src="${a.img}" alt="${esc(a.name)}" loading="lazy">
      <span class="badge-img">${a.level}</span>${heartBtn("adv:" + a.id, a.name)}
    </div>
    <div class="card-body">
      <h3>${esc(a.name)}</h3>
      <div class="meta">${esc(a.place)} · ${dur}</div>
      <p class="blurb">${esc(a.text)}</p>
      <div class="card-foot"><div class="price">${rs(a.price)} <small>/ person</small></div><button class="btn small ghost" data-book-adv="${a.id}">Book</button></div>
    </div>
  </article>`;
}

function pkgCard(p) {
  return `
  <article class="card pkg ${p.popular ? "popular" : ""}">
    <div class="media">
      <img class="card-img" src="${p.img}" alt="${esc(p.name)} package room" loading="lazy">
      ${p.popular ? '<span class="badge-img">Most chosen</span>' : ""}${heartBtn("pkg:" + p.id, p.name + " package")}
    </div>
    <div class="card-body">
      <h3>${esc(p.name)}</h3>
      <div class="meta">${p.nights} nights for two people</div>
      <ul>${p.includes.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
      <div class="card-foot"><div class="price">${rs(p.price)} <small>total</small></div><button class="btn small" data-book-pkg="${p.id}">Book</button></div>
    </div>
  </article>`;
}

/* rooms listing with filters */
function stay() {
  return `
  <div class="wrap page-head">
    <h1>Rooms</h1>
    <p>${fmtDate(search.checkin)} to ${fmtDate(search.checkout)} · ${nights(search.checkin, search.checkout)} nights · ${search.guests} ${search.guests > 1 ? "guests" : "guest"}. Change them here:</p>
    <div style="margin-top:14px">${searchCard("stay", true)}</div>
  </div>
  <div class="wrap listing">
    <form class="filters" id="filters" aria-label="Filter rooms">
      <h2>Filter</h2>
      <fieldset><legend>Price per night</legend>
        <label class="check"><input type="radio" name="price" value="0" checked> Any</label>
        <label class="check"><input type="radio" name="price" value="1250"> Up to NPR 1,250</label>
        <label class="check"><input type="radio" name="price" value="1500"> Up to NPR 1,500</label>
      </fieldset>
      <fieldset><legend>Amenities</legend>
        ${["Air conditioning", "Private balcony", "Bathtub", "Lake view", "Smart TV"].map((a) => `<label class="check"><input type="checkbox" name="am" value="${a}"> ${a}</label>`).join("")}
      </fieldset>
      <label class="check"><input type="checkbox" name="avail" checked> Only show available rooms</label>
    </form>
    <div>
      <div class="results-bar"><div id="count" class="meta"></div>
        <label class="meta">Sort by <select id="sort"><option value="price">Price: low to high</option><option value="-price">Price: high to low</option><option value="size">Size</option></select></label>
      </div>
      <div class="grid" id="room-results"></div>
    </div>
  </div>`;
}
function bindStay() {
  const run = () => {
    const f = $("#filters");
    const max = +f.price.value;
    const ams = [...f.querySelectorAll('[name="am"]:checked')].map((x) => x.value);
    const onlyAvail = f.avail.checked;
    const sort = $("#sort").value;
    let list = ROOMS.filter((r) => r.guests >= search.guests && (!max || r.price <= max) && ams.every((a) => r.amenities.includes(a)));
    if (onlyAvail) list = list.filter((r) => unitsLeft(r, search.checkin, search.checkout) > 0);
    list.sort((a, b) => sort === "price" ? a.price - b.price : sort === "-price" ? b.price - a.price : b.size - a.size);
    $("#count").textContent = `${list.length} ${list.length === 1 ? "room" : "rooms"} for ${search.guests} ${search.guests > 1 ? "guests" : "guest"}`;
    $("#room-results").innerHTML = list.length ? list.map(roomCard).join("") :
      `<div class="empty" style="grid-column:1/-1">No room matches these filters. Try fewer amenities or fewer guests.</div>`;
  };
  $("#filters").addEventListener("change", run);
  $("#sort").addEventListener("change", run);
  bindSearchCard();
  run();
}

/* room detail */
// other photos on the room page are of the hotel and nearby, and say so
const GALLERY = [
  { img: "img/banner.jpg", cap: "Our rooms" },
  { img: "img/foods/thakali.jpg", cap: "The restaurant" },
  { img: "img/adventures/campfire.jpg", cap: "Garden campfire" },
  { img: "img/adventures/paragliding.jpg", cap: "Sarangkot, 30 min away" },
];
function room(id) {
  const r = ROOMS.find((x) => x.id === id);
  if (!r) return notFound();
  return `
  <div class="wrap crumbs"><a href="#/">Home</a> / <a href="#/stay">Rooms</a> / ${esc(r.name)}</div>
  <div class="wrap">
    <div class="title-row">
      <h1 class="room-title">${esc(r.name)}</h1>
      ${heartBtn("room:" + r.id, r.name).replace('class="heart', 'class="heart inline')}
    </div>
    <div class="gallery">
      <figure class="g-main"><img src="${r.img}" alt="${esc(r.name)}"></figure>
      ${GALLERY.map((g) => `<figure><img src="${g.img}" alt="${esc(g.cap)}" loading="lazy"><figcaption>${esc(g.cap)}</figcaption></figure>`).join("")}
    </div>
  </div>
  <div class="wrap detail">
    <div>
      <h2 class="sub">${r.beds} in Lakeside, Pokhara</h2>
      <div class="meta">Up to ${r.guests} ${r.guests > 1 ? "guests" : "guest"} · ${r.size} m² · ${r.units} rooms of this type</div>
      <hr>
      <div class="highlights">
        <div>${icon("calendar", "ic big")}<div><b>Free cancellation</b><span>Up to 48 hours before you arrive.</span></div></div>
        <div>${icon("clock", "ic big")}<div><b>Check-in from 1 pm</b><span>Check-out by 11 am, or 2 pm with late check-out.</span></div></div>
        <div>${icon("child", "ic big")}<div><b>Children under 6 stay free</b><span>Cots on request at reception.</span></div></div>
      </div>
      <hr>
      <p class="lead">${esc(r.text)}</p>
      <hr>
      <h3 class="block-h">What this room offers</h3>
      <ul class="amenities">${r.amenities.map((a) => `<li>${icon(AMENITY_ICON[a] || "check")}${esc(a)}</li>`).join("")}</ul>
      <hr>
      <h3 class="block-h">Where you'll be</h3>
      <p class="meta">${icon("pin")} ${esc(HOTEL.town)}, a short walk from Phewa Lake.</p>
      <iframe class="map" title="Map of Lakeside, Pokhara" loading="lazy"
        src="https://www.openstreetmap.org/export/embed.html?bbox=83.945%2C28.200%2C83.975%2C28.222&amp;layer=mapnik&amp;marker=28.2112%2C83.9590"></iframe>
    </div>
    <div class="book-box">
      <div><span class="price">${rs(r.price)}</span> <span class="meta">night</span></div>
      <div class="date-box">
        <div class="field"><label for="d-in">Check-in</label><input id="d-in" type="date" value="${search.checkin}" min="${iso(today())}"></div>
        <div class="field"><label for="d-out">Check-out</label><input id="d-out" type="date" value="${search.checkout}"></div>
        <div class="field wide"><label for="d-guests">Guests</label>${guestPicker("d-guests", Math.min(search.guests, r.guests), r.guests)}</div>
      </div>
      <button class="btn" id="d-book">Reserve</button>
      <p class="meta center">You won't be charged: this is a demo.</p>
      <div id="d-avail"></div>
    </div>
  </div>`;
}
function bindRoom(id) {
  const r = ROOMS.find((x) => x.id === id);
  if (!r) return;
  const check = () => {
    const ci = $("#d-in").value, co = $("#d-out").value, n = nights(ci, co);
    const btn = $("#d-book");
    if (!ci || !co || n < 1) { $("#d-avail").innerHTML = `<p class="meta">Choose a check-out date after check-in.</p>`; btn.disabled = true; return; }
    const left = unitsLeft(r, ci, co);
    $("#d-avail").innerHTML = left
      ? `<div class="breakdown">
          <div><span><u>${rs(r.price)} × ${n} ${n > 1 ? "nights" : "night"}</u></span><span>${rs(n * r.price)}</span></div>
          <div><span>Taxes and service</span><span>Included</span></div>
          <div class="grand"><span>Total</span><span>${rs(n * r.price)}</span></div>
          <p class="meta">${left <= 2 ? `<b class="hot">Only ${left} left</b> for these dates.` : `${left} of ${r.units} rooms free for these dates.`}</p>
        </div>`
      : `<p class="meta"><b class="hot">Sold out for these dates.</b> Try other dates.</p>`;
    btn.disabled = !left;
  };
  linkDates("d-in", "d-out", check);
  bindGuestPickers();
  $("#d-book").addEventListener("click", () => {
    Object.assign(search, { checkin: $("#d-in").value, checkout: $("#d-out").value, guests: guestValue("d-guests") });
    openRoomSheet(r);
  });
  check();
}

/* adventures */
function adventures(params) {
  return `
  <div class="wrap page-head"><h1>Adventures</h1><p>Booked through reception, with pick-up from the hotel. Prices per person.</p></div>
  <div class="wrap listing">
    <form class="filters" id="adv-filters" aria-label="Filter adventures">
      <div class="field"><label for="a-q">Search</label><input id="a-q" value="${esc(params.get("q") || "")}" placeholder="rafting, trek, Chitwan"></div>
      <fieldset><legend>Difficulty</legend>
        ${["", "Easy", "Moderate", "Hard"].map((l) => `<label class="check"><input type="radio" name="level" value="${l}" ${l === (params.get("level") || "") ? "checked" : ""}> ${l || "Any"}</label>`).join("")}
      </fieldset>
      <fieldset><legend>Budget per person</legend>
        ${[["", "Any"], ["3000", "Up to NPR 3,000"], ["5000", "Up to NPR 5,000"]].map(([v, t]) => `<label class="check"><input type="radio" name="max" value="${v}" ${v === (params.get("max") || "") ? "checked" : ""}> ${t}</label>`).join("")}
      </fieldset>
    </form>
    <div><div class="results-bar"><div id="adv-count" class="meta"></div></div><div class="grid" id="adv-results"></div></div>
  </div>`;
}
function bindAdventures() {
  const f = $("#adv-filters");
  const run = () => {
    const q = $("#a-q").value.trim().toLowerCase(), level = f.level.value, max = +f.max.value;
    const list = ADVENTURES.filter((a) => (!q || (a.name + " " + a.place + " " + a.text).toLowerCase().includes(q)) && (!level || a.level === level) && (!max || a.price <= max));
    $("#adv-count").textContent = `${list.length} ${list.length === 1 ? "adventure" : "adventures"}`;
    $("#adv-results").innerHTML = list.length ? list.map(advCard).join("") : `<div class="empty" style="grid-column:1/-1">Nothing matches. Clear the search to see all adventures.</div>`;
  };
  f.addEventListener("input", run);
  f.addEventListener("submit", (e) => e.preventDefault());
  run();
}

/* packages */
function packages() {
  return `
  <div class="wrap page-head"><h1>Packages</h1><p>Room, meals and adventures in one booking. All prices are for two people.</p></div>
  <div class="wrap section" style="padding-top:24px"><div class="grid">${PACKAGES.map(pkgCard).join("")}</div></div>`;
}

/* dining */
function dining(params) {
  const cats = ["All", ...new Set(FOOD.map((f) => f.cat))];
  return `
  <div class="wrap page-head"><h1>Dining</h1><p>Order from our kitchen to your room or the garden. Served 7 am to 10 pm.</p></div>
  <div class="wrap">
    <div class="field" style="max-width:420px;margin-top:18px"><label for="f-q">Search the menu</label><input id="f-q" value="${esc(params.get("q") || "")}" placeholder="momo, latte, khana set"></div>
    <div class="cat-tabs" id="cats">${cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-cat="${c}">${c}</button>`).join("")}</div>
    <div class="dining">
      <div class="grid" id="food-results"></div>
      <aside class="order" aria-label="Your order"><h2>Your order</h2><div id="order-lines"></div></aside>
    </div>
  </div>`;
}
function bindDining() {
  let cat = "All";
  const run = () => {
    const q = $("#f-q").value.trim().toLowerCase();
    const list = FOOD.filter((f) => (cat === "All" || f.cat === cat) && (!q || (f.name + " " + f.cat + " " + f.tags.join(" ")).toLowerCase().includes(q)));
    $("#food-results").innerHTML = list.length ? list.map((f) => `
      <article class="card food-card">
        <img class="card-img" src="${f.img}" alt="${esc(f.name)}" loading="lazy">
        <div class="card-body">
          <h3 style="font-size:18px">${esc(f.name)}</h3>
          <div class="chips">${f.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
          <div class="card-foot"><div class="price">${rs(f.price)}</div><button class="btn small" data-add="${f.id}">Add</button></div>
        </div>
      </article>`).join("") : `<div class="empty" style="grid-column:1/-1">No dish matches "${esc(q)}".</div>`;
  };
  $("#cats").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-cat]");
    if (!b) return;
    cat = b.dataset.cat;
    document.querySelectorAll("#cats button").forEach((x) => x.setAttribute("aria-pressed", x === b));
    run();
  });
  $("#f-q").addEventListener("input", run);
  $("#food-results").addEventListener("click", (e) => {
    const b = e.target.closest("[data-add]");
    if (!b) return;
    order[b.dataset.add] = (order[b.dataset.add] || 0) + 1;
    saveOrder(); renderOrder();
    toast(`${FOOD.find((f) => f.id === b.dataset.add).name} added to your order`);
  });
  $("#order-lines").addEventListener("click", (e) => {
    const b = e.target.closest("[data-qty]");
    if (b) {
      const [id, d] = b.dataset.qty.split(":");
      order[id] = Math.max(0, (order[id] || 0) + +d);
      if (!order[id]) delete order[id];
      saveOrder(); renderOrder();
    }
    if (e.target.closest("#place-order")) placeOrder();
  });
  run(); renderOrder();
}
function renderOrder() {
  const el = $("#order-lines");
  if (!el) return;
  const ids = Object.keys(order);
  if (!ids.length) { el.innerHTML = `<p class="meta">Nothing yet. Add dishes from the menu.</p>`; return; }
  const total = ids.reduce((s, id) => s + FOOD.find((f) => f.id === id).price * order[id], 0);
  el.innerHTML = ids.map((id) => {
    const f = FOOD.find((x) => x.id === id);
    return `<div class="order-line"><span>${esc(f.name)}</span><span class="qty"><button aria-label="One less ${esc(f.name)}" data-qty="${id}:-1">−</button>${order[id]}<button aria-label="One more ${esc(f.name)}" data-qty="${id}:1">+</button></span></div>`;
  }).join("") + `<div class="total"><span>Total</span><span>${rs(total)}</span></div>
    <div class="field"><label for="o-room">Deliver to</label><select id="o-room"><option>My room</option><option>Garden table</option><option>Pick up at the restaurant</option></select></div>
    <button class="btn" id="place-order" style="width:100%;margin-top:12px">Place order</button>`;
}
function placeOrder() {
  const ids = Object.keys(order);
  const total = ids.reduce((s, id) => s + FOOD.find((f) => f.id === id).price * order[id], 0);
  bookings.unshift({
    code: code(), kind: "food", itemId: "order", title: "Food order", img: FOOD.find((f) => f.id === ids[0]).img,
    detail: ids.map((id) => `${order[id]} × ${FOOD.find((f) => f.id === id).name}`).join(", ") + ` · ${$("#o-room").value}`,
    total, created: new Date().toISOString(),
  });
  order = {}; saveOrder(); saveBookings(); renderOrder();
  toast("Order placed. You can see it under My bookings.");
}

/* my bookings */
function savedCards() {
  const cards = saved.map((k) => {
    const [kind, id] = k.split(":");
    if (kind === "room") { const r = ROOMS.find((x) => x.id === id); return r && roomCard(r); }
    if (kind === "adv") { const a = ADVENTURES.find((x) => x.id === id); return a && advCard(a); }
    if (kind === "pkg") { const p = PACKAGES.find((x) => x.id === id); return p && pkgCard(p); }
  }).filter(Boolean);
  return cards.length
    ? `<div class="wrap section" style="padding-top:8px"><h2 class="block-h">Saved for later</h2><div class="grid four">${cards.join("")}</div></div>`
    : "";
}
function trips() {
  return `
  <div class="wrap page-head"><h1>My bookings</h1><p>Saved in this browser only. Clearing your browser data removes them.</p></div>
  ${savedCards()}
  <div class="wrap section" style="padding-top:24px">${saved.length ? `<h2 class="block-h">Bookings</h2>` : ""}
    ${bookings.length ? bookings.map((b) => `
      <article class="trip">
        <img src="${b.img}" alt="">
        <div>
          <h3 style="font-size:20px">${esc(b.title)}</h3>
          <div class="meta">${esc(b.detail)}</div>
          <div class="meta" style="margin-top:4px">Booking code <span class="code">${b.code}</span> · ${rs(b.total)}</div>
        </div>
        <button class="btn ghost small" data-cancel="${b.code}">Cancel</button>
      </article>`).join("") :
      `<div class="empty">No bookings yet. <a class="link" href="#/stay">Find a room</a>, <a class="link" href="#/adventures">an adventure</a> or <a class="link" href="#/dining">something to eat</a>.</div>`}
  </div>`;
}
function bindTrips() {
  app.addEventListener("click", tripsClick);
}
function tripsClick(e) {
  const b = e.target.closest("[data-cancel]");
  if (!b) return;
  bookings = bookings.filter((x) => x.code !== b.dataset.cancel);
  saveBookings();
  toast("Booking cancelled.");
  render();
}

function notFound() {
  return `<div class="wrap section"><div class="empty">That page doesn't exist. <a class="link" href="#/">Go to the home page</a>.</div></div>`;
}

/* ---------- booking sheet ---------- */
const code = () => "AIO-" + Math.random().toString(36).slice(2, 7).toUpperCase();
let lastFocus = null;
let refreshAfterClose = false;  // re-draw the page once a booking is confirmed (availability changed)

function openSheet(html) {
  lastFocus = document.activeElement;
  const s = $("#sheet");
  s.innerHTML = `<button class="close" type="button" data-close>Close</button>` + html;
  s.hidden = false;
  $("#sheet-backdrop").hidden = false;
  document.body.style.overflow = "hidden";
  (s.querySelector("input, select, button:not([data-close])") || s).focus();
}
function closeSheet() {
  $("#sheet").hidden = true;
  $("#sheet-backdrop").hidden = true;
  document.body.style.overflow = "";
  if (refreshAfterClose) { refreshAfterClose = false; render(); return; }
  if (lastFocus) lastFocus.focus();
}
$("#sheet-backdrop").addEventListener("click", closeSheet);
$("#sheet").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) closeSheet(); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#sheet").hidden) closeSheet(); });

function guestFields() {
  return `
    <div class="field"><label for="g-name">Full name</label><input id="g-name" required autocomplete="name"></div>
    <div class="two">
      <div class="field"><label for="g-email">Email</label><input id="g-email" type="email" required autocomplete="email"></div>
      <div class="field"><label for="g-phone">Phone</label><input id="g-phone" type="tel" autocomplete="tel"></div>
    </div>`;
}

function openRoomSheet(r) {
  const n = nights(search.checkin, search.checkout);
  openSheet(`
    <h2 id="sheet-title">${esc(r.name)}</h2>
    <div class="meta">${fmtDate(search.checkin)} to ${fmtDate(search.checkout)} · ${n} ${n > 1 ? "nights" : "night"} · ${search.guests} ${search.guests > 1 ? "guests" : "guest"}</div>
    <form id="room-form" novalidate>
      ${guestFields()}
      <fieldset style="border:0;padding:0;margin:0;display:grid;gap:6px"><legend style="font-weight:600;margin-bottom:4px">Add to your stay</legend>
        ${EXTRAS.map((x) => `<label class="check"><input type="checkbox" name="extra" value="${x.id}"> ${x.name} (${rs(x.price)} / ${x.per})</label>`).join("")}
      </fieldset>
      <div class="summary" id="room-sum"></div>
      <div class="error" id="room-err" role="alert"></div>
      <button class="btn" type="submit">Confirm booking</button>
    </form>`);
  const form = $("#room-form");
  const total = () => {
    let t = r.price * n;
    const lines = [[`${rs(r.price)} × ${n} ${n > 1 ? "nights" : "night"}`, r.price * n]];
    form.querySelectorAll('[name="extra"]:checked').forEach((c) => {
      const x = EXTRAS.find((e) => e.id === c.value);
      const cost = x.id === "breakfast" ? x.price * search.guests * n : x.price;
      lines.push([x.name, cost]); t += cost;
    });
    $("#room-sum").innerHTML = lines.map(([a, b]) => `<div><span>${a}</span><span>${rs(b)}</span></div>`).join("") + `<div class="grand"><span>Total</span><span>${rs(t)}</span></div>`;
    return t;
  };
  form.addEventListener("change", total);
  total();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#g-name").value.trim(), email = $("#g-email").value.trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) { $("#room-err").textContent = "Please enter your name and a valid email."; return; }
    if (!unitsLeft(r, search.checkin, search.checkout)) { $("#room-err").textContent = "Sorry, this room was just booked out for these dates."; return; }
    const b = { code: code(), kind: "room", itemId: r.id, rooms: 1, title: r.name, img: r.img, checkin: search.checkin, checkout: search.checkout,
      detail: `${fmtDate(search.checkin)} to ${fmtDate(search.checkout)} · ${search.guests} ${search.guests > 1 ? "guests" : "guest"} · ${name}`, total: total(), created: new Date().toISOString() };
    bookings.unshift(b); saveBookings(); confirmSheet(b);
  });
}

function openSimpleSheet(item, kind) {
  const isPkg = kind === "package";
  openSheet(`
    <h2 id="sheet-title">${esc(item.name)}${isPkg ? " package" : ""}</h2>
    <div class="meta">${isPkg ? `${item.nights} nights for two` : `${esc(item.place)} · ${rs(item.price)} per person`}</div>
    <form id="simple-form" novalidate>
      <div class="two">
        <div class="field"><label for="x-date">${isPkg ? "Arrival" : "Date"}</label><input id="x-date" type="date" min="${iso(addDays(today(), 1))}" value="${iso(addDays(today(), 7))}" required></div>
        ${isPkg ? `<div class="field"><label>People</label><input value="2" disabled></div>` :
          `<div class="field"><label for="x-people">People</label><select id="x-people">${[1, 2, 3, 4, 5, 6].map((n) => `<option ${n === 2 ? "selected" : ""}>${n}</option>`).join("")}</select></div>`}
      </div>
      ${guestFields()}
      <div class="summary" id="x-sum"></div>
      <div class="error" id="x-err" role="alert"></div>
      <button class="btn" type="submit">Confirm booking</button>
    </form>`);
  const form = $("#simple-form");
  const total = () => {
    const people = isPkg ? 2 : +$("#x-people").value;
    const t = isPkg ? item.price : item.price * people;
    $("#x-sum").innerHTML = `<div><span>${isPkg ? item.name + " package" : `${rs(item.price)} × ${people}`}</span><span>${rs(t)}</span></div><div class="grand"><span>Total</span><span>${rs(t)}</span></div>`;
    return [t, people];
  };
  form.addEventListener("change", total);
  total();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = $("#g-name").value.trim(), email = $("#g-email").value.trim(), date = $("#x-date").value;
    if (!date || !name || !/^\S+@\S+\.\S+$/.test(email)) { $("#x-err").textContent = "Please choose a date and enter your name and a valid email."; return; }
    const [t, people] = total();
    const b = { code: code(), kind, itemId: item.id, title: isPkg ? `${item.name} package` : item.name, img: item.img,
      detail: `${fmtDate(date)} · ${people} ${people > 1 ? "people" : "person"} · ${name}`, total: t, created: new Date().toISOString() };
    bookings.unshift(b); saveBookings(); confirmSheet(b);
  });
}

function confirmSheet(b) {
  refreshAfterClose = true;
  $("#sheet").innerHTML = `
    <button class="close" type="button" data-close>Close</button>
    <h2 id="sheet-title">You're booked</h2>
    <p>${esc(b.title)}<br><span class="meta">${esc(b.detail)}</span></p>
    <div class="summary"><div><span>Booking code</span><span class="code">${b.code}</span></div><div class="grand"><span>Total</span><span>${rs(b.total)}</span></div></div>
    <p class="meta">This is a demo, so no email is sent and nothing is charged.</p>
    <a class="btn" href="#/trips" data-close>See my bookings</a>`;
  $("#sheet .btn").focus();
}

// booking buttons on cards (adventures and packages appear on several pages)
app.addEventListener("click", (e) => {
  const a = e.target.closest("[data-book-adv]");
  if (a) openSimpleSheet(ADVENTURES.find((x) => x.id === a.dataset.bookAdv), "adventure");
  const p = e.target.closest("[data-book-pkg]");
  if (p) openSimpleSheet(PACKAGES.find((x) => x.id === p.dataset.bookPkg), "package");
});

/* ---------- router ---------- */
function render() {
  const raw = location.hash.replace(/^#\/?/, "");
  const [path, query] = raw.split("?");
  const params = new URLSearchParams(query || "");
  const [route, id] = path.split("/");
  app.removeEventListener("click", tripsClick);
  closeSheetIfOpen();
  const pages = {
    "": [home, bindSearchCard], stay: [stay, bindStay], room: [() => room(id), () => bindRoom(id)],
    adventures: [() => adventures(params), bindAdventures], dining: [() => dining(params), bindDining],
    packages: [packages, () => {}], trips: [trips, bindTrips],
  };
  const [view, bind] = pages[route] || [notFound, () => {}];
  app.innerHTML = view();
  bind();
  setActiveNav(route === "room" ? "stay" : route);
  $("#nav").classList.remove("open");
  $(".menu-btn").setAttribute("aria-expanded", "false");
  window.scrollTo(0, 0);
  app.focus({ preventScroll: true });
  const titles = { stay: "Rooms", room: "Room", adventures: "Adventures", dining: "Dining", packages: "Packages", trips: "My bookings" };
  document.title = (titles[route] ? titles[route] + " · " : "") + "All in One Hotel, Pokhara";
}
function closeSheetIfOpen() { if (!$("#sheet").hidden) closeSheet(); }

$(".menu-btn").addEventListener("click", () => {
  const open = $("#nav").classList.toggle("open");
  $(".menu-btn").setAttribute("aria-expanded", open);
});
window.addEventListener("hashchange", render);
updateTripCount();
render();
