{
const $ = (q, r = document) => r.querySelector(q);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");
const KEY = "zakat-v1";
const today = () => Zakat.toISO(new Date());
const uid = () => "x" + Math.random().toString(36).slice(2, 9);
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const main = $("#main"), sheet = $("#sheet"), toastEl = $("#toast");

/* state */
const fresh = (base) => ({ ...base, settings: SETTINGS(), prices: null });
let S = fresh(SAMPLE()), R, open = null, tab = "zakat", shown = null;
let saver = { save: async ({ filename, data }) => {
  const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: "text/calendar" })), a = document.createElement("a");
  a.href = u; a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
} };
const market = () => (S.prices ? { ...MARKET, ...S.prices } : MARKET);
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* words and numbers */
const ICON = {
  zakat: '<path d="M4 14h4v6H4zM10 9h4v11h-4zM16 4h4v16h-4z"/>', holdings: '<path d="m4 16 5-5 4 4 7-8M15 7h5v5"/>', wealth: '<path d="M3 8h18v11H3zM3 8l3-4h12l3 4M15 13.5h2"/>', statement: '<path d="M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>', close: '<path d="m6 6 12 12M18 6 6 18"/>', down: '<path d="m7 10 5 5 5-5"/>', plus: '<path d="M12 5v14M5 12h14"/>', bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>', file: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', flag: '<path d="M5 21V4h13l-3 4.5 3 4.5H5"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  cash: '<path d="M3 6h18v12H3z"/><circle cx="12" cy="12" r="2.5"/>', gold: '<path d="M8 6h8l3 12H5z"/>', silver: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>', invest: '<path d="m4 16 5-5 4 4 7-8M15 7h5v5"/>', crypto: '<path d="M12 3 20 8v8l-8 5-8-5V8z"/>', business: '<path d="M4 9h16v11H4zM4 9l2-5h12l2 5M9 20v-6h6v6"/>', owed: '<path d="M20 8H6M10 4 6 8l4 4M4 17h14M14 13l4 4-4 4"/>', debt: '<path d="M4 12h16"/>',
};
const icon = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const money = (v, c = S.settings.cur, dp = 2) => (v < -0.004 ? "−" : "") + new Intl.NumberFormat("en-US", { style: "currency", currency: c, currencyDisplay: "narrowSymbol", minimumFractionDigits: dp, maximumFractionDigits: dp }).format(Math.abs(v));
const whole = (v) => money(v, S.settings.cur, 0);
const pct = (r) => (r * 100).toFixed(1).replace(/\.0$/, "") + "%";
const day = (iso) => Zakat.toDate(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const hij = (iso) => { try { return Zakat.hijri(Zakat.toDate(iso)).text + " AH"; } catch (e) { return ""; } };
const daysTo = (iso) => Math.round((Zakat.toDate(iso) - Zakat.toDate(today())) / 864e5);
const TYPES = { equity: "Shares", etf: "ETF or fund", reit: "REIT", sukuk: "Sukuk" };
const INTENT = { hold: "Buy and Hold", trade: "Short-term Trading" };
const TIER = { exact: "Exact", declared: "Declared by issuer", computed: "From company figures", estimate: "Estimate" };
const GROUPS = { shares: "Shares and funds", reit: "REITs", sukuk: "Sukuk", cash: "Cash", metal: "Gold and silver", other: "Everything else", debt: "Short-term debts" };
const KINDS = {
  cash: ["Cash and savings", "Bank accounts, cash at home, e-wallets"], gold: ["Gold", "By weight and karat"], silver: ["Silver", "By weight"],
  invest: ["Pension or other broker", "Investments we can't see"], crypto: ["Crypto", "Counts in full"], business: ["Business assets", "Stock for sale and business cash"],
  owed: ["Money owed to you", "Only what you expect to get back"], debt: ["Short-term debts", "Due within 12 months"],
};
const TONES = [["#58ffb7", "#00dac2", "#15133f"], ["#818bff", "#4586ff", "#15133f"], ["#d4d1ff", "#818bff", "#00dac2"], ["#4586ff", "#58ffb7", "#15133f"], ["#00dac2", "#d4d1ff", "#4586ff"]];
const tile = (name) => { let k = 0; for (const c of name) k += c.charCodeAt(0); const [a, b, c] = TONES[k % 5]; return `<svg class="tile" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill="${a}"/><rect y="20" width="20" height="20" fill="${b}"/><rect x="20" width="20" height="20" fill="${b}" opacity=".55"/><rect x="20" y="20" width="20" height="20" fill="${c}"/></svg>`; };
const blocks = (ratio, cls = "") => { const on = ratio > 0 ? Math.max(1, Math.min(100, Math.round(ratio * 100))) : 0; return `<div class="blocks" role="img" aria-label="${on} of 100 blocks count toward zakat">${Array.from({ length: 100 }, (_, i) => `<i${i < on ? ` class="on ${cls}" style="--k:${i}"` : ""}></i>`).join("")}</div>`; };
const tag = (t) => `<span class="tag ${t}">${TIER[t]}</span>`;
const dueSpan = (v, id = "") => { const s = money(v); return `<span class="due num ${s.length > 11 ? "long" : ""}" ${id && `id="${id}"`}>${s}</span>`; };
const paid = () => S.payments.reduce((a, p) => a + p.amount, 0);
const left = () => Math.max(0, Math.round((R.due - paid()) * 100) / 100);
const top = () => `<div class="top"><p class="name"><img src="brand/icon.svg" alt="">Zakat calculator</p><div><button class="icon" data-act="settings" aria-label="Settings">${icon("gear")}</button></div></div>`;
const stale = () => daysTo(market().date) < 0 ? -daysTo(market().date) : 0;

/* screens */
const views = {
  zakat() {
    const has = R.lines.length > 0, share = R.gross ? R.counted / R.gross : 0, away = daysTo(S.settings.date);
    const g = Object.keys(GROUPS).map((k) => { const l = R.lines.filter((x) => x.group === k); return { k, n: l.length, v: l.reduce((a, x) => a + x.value, 0), z: l.reduce((a, x) => a + x.zakatable, 0) }; }).filter((x) => x.n);
    const max = Math.max(R.net, R.nisab) * 1.08 || 1, diff = R.flatDue - R.due;
    return `<div class="hero">${top()}<div class="in"><h1>${R.due && paid() ? "Zakat left to pay" : "Your zakat"}</h1>${dueSpan(R.due ? left() : 0, "due")}
      <p>${!has ? "Add what you own to work it out." : !R.liable ? "You're below the nisab, so nothing is due." : away > 0 ? "If your zakat day were today." : "Your zakat day has arrived."}</p></div></div>
    ${!has ? `<div class="wealth"><img class="bot" src="mascot/sit.webp" alt=""><h2>Start with what you own</h2><p style="margin:8px 0 18px">Investments first, then cash, gold and anything you owe.</p><div class="row2"><button class="btn go" data-act="add-holding">Investment</button><button class="btn white" data-act="add-external">Cash or gold</button></div></div>`
    : `<div class="wealth"><img class="bot" src="mascot/sit.webp" alt="Robot mascot"><h2>${pct(Math.round(share * 100) / 100)} of what you own counts</h2>${blocks(share)}
      <div class="key"><div><b class="num">${whole(R.counted)}</b><span>Zakatable</span></div><div><b class="num">${whole(R.gross)}</b><span>Total wealth</span></div></div></div>
    ${S.sample ? `<section class="sample"><span>You're viewing a sample portfolio</span><button class="btn sm white" data-act="own">Use my numbers</button></section>` : ""}
    ${diff > 0.005 ? `<section class="card"><h2>A standard calculator would charge ${money(diff)} more</h2><p>It counts every share at full price, factories and all.</p><div class="vs"><div class="me"><span>This calculator</span><b class="num">${money(R.due)}</b><u style="width:${Math.max(1, R.due / R.flatDue * 100)}%"></u></div><div><span>Standard calculator</span><b class="num">${money(R.flatDue)}</b><u style="width:100%"></u></div></div></section>` : ""}
    <section class="card"><h2>What counts</h2><div class="list">${g.map((x) => `<button class="line" data-act="tab" data-id="${["shares", "reit", "sukuk"].includes(x.k) ? "holdings" : "wealth"}"><span>${GROUPS[x.k]}</span><b class="num">${money(x.z)}</b><span class="sm">${x.k === "debt" ? "Deducted" : pct(x.v ? x.z / x.v : 0) + " counts"}</span><span class="sm num">${x.k === "debt" ? "" : "of " + money(x.v)}</span></button>`).join("")}<div class="line"><b>Net zakatable wealth</b><b class="num">${money(R.net)}</b></div></div></section>`}
    <section class="card"><h2>${!has ? "The nisab threshold" : R.liable ? "You're above the nisab" : "You're below the nisab"}</h2>
      <div class="meter ${R.liable ? "" : "no"}"><u style="width:${R.net / max * 100}%"></u><s style="left:${R.nisab / max * 100}%"></s></div>
      <div class="ends"><span>Your net <b class="num">${whole(R.net)}</b></span><span>Nisab <b class="num">${whole(R.nisab)}</b></span></div>
      <div class="seg" role="radiogroup" aria-label="Nisab basis" style="margin-top:16px">${["gold", "silver"].map((b) => `<label><input type="radio" name="basis" id="basis-${b}" value="${b}" data-set="basis" ${S.settings.basis === b ? "checked" : ""}><span>${b === "gold" ? "Gold" : "Silver"}</span></label>`).join("")}</div>
      <p class="sm soft" style="margin-top:12px">${R.nisabWeight} g of ${S.settings.basis} at ${money(market()[S.settings.basis], "USD")} per gram, ${S.prices ? "entered by you on" : "priced on"} ${day(market().date)}.${stale() ? ` <b>Prices are ${stale()} day${stale() > 1 ? "s" : ""} old. Update them in settings.</b>` : ""}</p></section>
    <section class="card hawl"><h2>${away > 1 ? away + " days to your zakat day" : away === 1 ? "Your zakat day is tomorrow" : away === 0 ? "Today is your zakat day" : "Your zakat day was " + -away + " day" + (away < -1 ? "s" : "") + " ago"}</h2><p>${day(S.settings.date)}<br>${hij(S.settings.date)}</p>
      <div class="row2"><button class="btn sm" data-act="settings">Change date</button>${away >= 0 ? (saver ? `<button class="btn sm white" data-act="remind">${icon("bell")}Remind me</button>` : "") : `<button class="btn sm white" data-act="roll">Start next year</button>`}</div></section>
    ${S.holdings.length ? `<section class="card pur"><h2>Purification is separate</h2><p>${R.purify.length ? "A small part of your dividends came from non-compliant income. Give it away. It doesn't reduce your zakat." : "To work it out, add dividends and the non-compliant income percentage to an investment."}</p><p class="big num" style="margin:14px 0 4px">${money(R.purification)}</p>${R.purify.length ? `<button class="btn sm white" data-act="purify" style="margin-top:10px">See how it adds up</button>` : ""}</section>` : ""}
    <p class="foot" style="margin:14px 16px 0">This is a calculation aid. Check the method with a scholar you trust. Your entries stay in this browser.</p>`;
  },

  holdings() {
    return `${top()}<div class="page"><h1>Why do you hold it?</h1><p>Bought to sell, and the full value counts. Bought to keep, and only the zakatable part does.</p></div>
    <section>${S.holdings.map((h) => { const l = R.lines.find((x) => x.id === h.id); return `<div class="hold"><button data-act="holding" data-id="${h.id}">${tile(h.name)}<span><h3>${esc(h.name)}</h3><span>${TYPES[h.type]}${l.tier === "estimate" ? ", estimate" : ""}</span></span><span><b class="num">${money(l.zakatable)}</b><span class="num">${pct(l.ratio)} of ${whole(l.value)}</span></span></button>
      <label class="pick"><span>I hold this for</span><select id="intent-${h.id}" data-intent="${h.id}">${Object.entries(INTENT).map(([k, v]) => `<option value="${k}" ${h.intent === k ? "selected" : ""}>${v}</option>`).join("")}</select>${icon("down")}</label></div>`; }).join("") || `<div class="card empty"><img src="mascot/happy.webp" alt=""><h2>No investments yet</h2><p>Add shares, funds, REITs or sukuk.</p></div>`}</section>
    <section><button class="btn wide" data-act="add-holding">${icon("plus")}Add an investment</button></section>`;
  },

  wealth() {
    const row = (l, act) => `<button class="line" data-act="${act}" data-id="${l.id}"><span>${esc(l.name)}</span><b class="num">${money(l.zakatable)}</b><span class="sm">${esc(act === "external" ? KINDS[l.kind][0] : "In your account")}</span><span class="sm num">${l.ratio < 1 ? pct(l.ratio) + " of " + whole(l.value) : ""}</span></button>`;
    const ext = R.lines.filter((l) => l.src === "external"), own = ext.filter((l) => l.kind !== "debt"), debts = ext.filter((l) => l.kind === "debt"), cash = R.lines.filter((l) => l.src === "cash");
    return `${top()}<div class="page"><h1>Everything else you own</h1><p>Add what the app can't see. Leave out your home, your car and anything else you use.</p></div>
    ${cash.length ? `<section class="card"><h2>In your account</h2><div class="list">${cash.map((l) => row(l, "cash")).join("")}</div></section>` : ""}
    <section class="card"><h2>Outside the app</h2>${own.length ? `<div class="list">${own.map((l) => row(l, "external")).join("")}</div>` : `<p>Cash, gold, silver, crypto, a pension, business stock or money owed to you.</p>`}</section>
    <section class="card"><h2>What you owe</h2>${debts.length ? `<div class="list">${debts.map((l) => row(l, "external")).join("")}</div>` : `<p>Debts due in the next 12 months come off your total.</p>`}</section>
    <section class="row2"><button class="btn" data-act="add-external">${icon("plus")}Add asset</button><button class="btn white" data-act="add-debt">${icon("plus")}Add debt</button></section>`;
  },

  statement() {
    const est = R.lines.filter((l) => l.tier === "estimate"), conv = R.lines.filter((l) => l.converted), trade = S.holdings.filter((h) => h.intent === "trade");
    const flags = [];
    if (est.length) flags.push(`<b>${est.length} line${est.length > 1 ? "s use" : " uses"} an estimate:</b> ${est.map((l) => esc(l.name)).join(", ")}. Add company figures for an exact ratio.`);
    if (conv.length) flags.push(`<b>Converted to ${S.settings.cur}:</b> ${conv.map((l) => esc(l.name) + " from " + l.converted).join(", ")}.`);
    if (trade.length) flags.push(`<b>Counted at full value as trading:</b> ${trade.map((h) => esc(h.name)).join(", ")}.`);
    if (stale()) flags.push(`<b>Metal and exchange rates are ${stale()} day${stale() > 1 ? "s" : ""} old.</b> Update them in settings before you pay.`);
    const done = R.due > 0 && left() === 0;
    const prov = (l) => [["Treatment", l.rule], ["Inputs", l.inputs], ["Counts", l.group === "debt" ? "Deducted in full" : pct(l.ratio)], ["Source", TIER[l.tier]], l.asOf && ["Figures dated", day(l.asOf)], l.converted && ["Converted", `${l.converted} to ${S.settings.cur} at ${(market().fx[S.settings.cur] / market().fx[l.converted]).toFixed(4)}`], ...(l.parts || []).map((p) => [p.name, `${pct(p.weight)} of fund, ${pct(p.ratio)} counts`])].filter(Boolean);
    return `${top()}<div class="page"><h1>Your zakat statement</h1><p>Tap any line to see where the number came from.</p></div>
    ${done ? `<section class="card paid"><h2>Zakat paid. Duty done.</h2><p>You've recorded ${money(paid())}. May it be accepted.</p><img src="mascot/cape.webp" alt=""></section>` : ""}
    <section class="paper"><header><p>Zakat due</p>${dueSpan(R.due)}<p class="sm">${S.sample ? "Sample portfolio. " : ""}Assessed for ${day(S.settings.date)}</p></header>
      <div class="sum"><div><span>Total wealth</span><span class="num">${money(R.gross)}</span></div><div><span>Zakatable wealth</span><span class="num">${money(R.counted)}</span></div><div><span>Short-term debts</span><span class="num">${money(-R.debts)}</span></div><div><b>Net zakatable wealth</b><b class="num">${money(R.net)}</b></div><div><span>Nisab (${S.settings.basis})</span><span class="num">${money(R.nisab)}</span></div><div><span>Liable</span><span>${R.liable ? "Yes" : "No"}</span></div><div><span>Rate, ${S.settings.calendar} year</span><span>${S.settings.calendar === "solar" ? "2.577%" : "2.5%"}</span></div></div>
      ${Object.keys(GROUPS).map((k) => { const ls = R.lines.filter((l) => l.group === k); return ls.length ? `<p class="grp">${GROUPS[k]}</p>${ls.map((l) => `<details id="d-${l.id}"><summary class="line"><span>${esc(l.name)}</span><b class="num">${money(l.zakatable)}</b><span class="sm">${l.group === "debt" ? "Deducted" : l.intent ? INTENT[l.intent] : pct(l.ratio) + " counts"}</span><span class="sm num">${l.group === "debt" ? "" : "of " + money(l.value)}</span></summary><dl class="prov">${prov(l).map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl></details>`).join("")}` : ""; }).join("")}</section>
    ${flags.length ? `<section class="card"><h2>Worth checking</h2><ul class="flags">${flags.map((f) => `<li>${icon("flag")}<span>${f}</span></li>`).join("")}</ul></section>` : ""}
    <section class="card"><h2>${done ? "Payments" : R.due ? money(left()) + " left to pay" : "Payments"}</h2>${S.payments.length ? `<div class="list">${S.payments.map((p) => `<div class="line"><span>${esc(p.to || "Zakat payment")}</span><b class="num">${money(p.amount)}</b><span class="sm">${day(p.date)}</span><button class="btn sm lite" data-act="unpay" data-id="${p.id}" aria-label="Remove payment of ${money(p.amount)}">Remove</button></div>`).join("")}</div>` : `<p>Paid some or all of it? Record it here to keep track.</p>`}
      ${R.due && !done ? `<button class="btn lite wide" data-act="pay" style="margin-top:14px">Record a payment</button>` : ""}</section>
    <section class="card pur"><div class="line" style="padding:0"><h2>Purification</h2><b class="num big">${money(R.purification)}</b></div><p class="sm">Give this away separately. It isn't part of your zakat.</p></section>
    ${saver ? `<section><button class="btn go wide" id="export" data-act="export">${icon("file")}Download PDF statement</button></section>` : ""}`;
  },
};

function render(anim) {
  R = Zakat.calculate(S, market());
  const y = scrollY, f = document.activeElement && document.activeElement.id, openD = [...main.querySelectorAll("details[open]")].map((d) => d.id);
  main.innerHTML = views[tab]();
  openD.forEach((i) => { const d = document.getElementById(i); if (d) d.open = true; });
  if (!anim) main.querySelectorAll(".blocks i").forEach((i) => (i.style.animation = "none"));
  $("#tabs").innerHTML = [["zakat", "Zakat"], ["holdings", "Holdings"], ["wealth", "Wealth"], ["statement", "Statement"]].map(([k, v]) => `<a href="#${k}" ${k === tab ? 'aria-current="page"' : ""}>${icon(k)}${v}</a>`).join("");
  scrollTo(0, anim ? 0 : y);
  if (f && !anim) document.getElementById(f)?.focus({ preventScroll: true });
  const el = $("#due"); if (el) countTo(el, R.due ? left() : 0);
}
let raf;
function countTo(el, to) {
  const from = shown === null ? to * 0.6 : shown; shown = to; cancelAnimationFrame(raf);
  if (reduce || Math.abs(from - to) < 0.01) { el.textContent = money(to); return; }
  const t0 = performance.now();
  const step = (t) => { const p = Math.min(1, Math.max(0, (t - t0) / 700)), e = 1 - (1 - p) ** 4; el.textContent = money(from + (to - from) * e); if (p < 1) raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
}
const commit = (msg, undo) => { save(); render(); if (msg) toast(msg, undo); };
let toastT;
function toast(msg, undo) {
  toastEl.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ""}`;
  if (undo) $("button", toastEl).onclick = () => { S = undo; toastEl.classList.remove("show"); commit(); };
  toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove("show"), undo ? 7000 : 3200);
}
const copy = () => JSON.parse(JSON.stringify(S));

/* sheets */
const curOpts = (c) => Object.keys(MARKET.fx).map((k) => `<option ${k === c ? "selected" : ""}>${k}</option>`).join("");
const field = (id, label, v = "", o = {}) => `<label class="f"><span>${label}</span><input id="${id}" name="${id}" value="${esc(v)}" ${o.text ? 'maxlength="60" autocomplete="off"' : o.date ? 'type="date"' : 'inputmode="decimal" autocomplete="off"'} ${o.ph ? `placeholder="${o.ph}"` : ""}>${o.hint ? `<small>${o.hint}</small>` : ""}</label>`;
const pickF = (id, label, opts, v, hint) => `<label class="f"><span>${label}</span><select id="${id}" name="${id}">${opts.map(([k, t]) => `<option value="${k}" ${k === v ? "selected" : ""}>${t}</option>`).join("")}</select>${hint ? `<small>${hint}</small>` : ""}</label>`;
const seg = (id, label, opts, v) => `<fieldset><legend>${label}</legend><div class="seg">${opts.map(([k, t]) => `<label><input type="radio" name="${id}" id="${id}-${k}" value="${k}" ${k === v ? "checked" : ""}><span>${t}</span></label>`).join("")}</div></fieldset>`;
const swt = (id, label, on, hint) => `<label class="sw"><span>${label}</span><input type="checkbox" role="switch" id="${id}" name="${id}" ${on ? "checked" : ""}><small class="soft sm">${hint}</small></label>`;
const formEnd = (label, del) => `<p class="err" role="alert"></p><button class="btn wide">${label}</button>${del ? `<button type="button" class="btn lite wide" data-act="${del}">Delete</button>` : ""}`;

const sheets = {
  holding(id) {
    const h = S.holdings.find((x) => x.id === id), l = R.lines.find((x) => x.id === id), f = h.fin, look = h.intent === "hold" && h.type !== "sukuk";
    const num = (v) => (+v || 0).toLocaleString("en-US");
    const fig = look && l.tier === "computed" && f && !l.parts;
    return [h.name, `<div class="light">${blocks(l.ratio, l.tier === "estimate" ? "est" : "")}<div class="key"><div><b class="num">${money(l.zakatable)}</b><span>${pct(l.ratio)} counts</span></div><div><b class="num">${money(l.value)}</b><span>Full value</span></div></div></div>
      <p>${esc(l.rule)}. ${l.tier === "estimate" && look ? "We have no company figures, so a cautious " + pct(S.settings.estRatio) + " default is used." : h.intent === "trade" ? "You're buying it to sell, so the share itself is your stock in trade." : l.ratio < 1 ? "The other " + pct(1 - l.ratio) + " is fixed assets and growth already in the price." : ""}</p>
      ${fig ? `<div class="calc"><div><span>Cash</span><span class="num">${num(f.cash)}</span></div><div><span>Short-term investments</span><span class="num">${num(f.sti)}</span></div><div><span>Receivables</span><span class="num">${num(f.rec)}</span></div><div><span>${h.type === "reit" ? "Property held for sale" : "Inventory"}</span><span class="num">${num(f.inv)}</span></div>${S.settings.prepaid ? `<div><span>Prepaid expenses</span><span class="num">${num(f.prepaid)}</span></div>` : ""}<div class="${S.settings.netting ? "" : "off"}"><span>Short-term liabilities${S.settings.netting ? "" : " (not deducted)"}</span><span class="num">−${num(f.stl)}</span></div><div class="tot"><span>Zakatable base</span><span class="num">${num(l.base)}</span></div><div><span>Market cap</span><span class="num">${num(f.mcap)}</span></div><div class="tot"><span>Ratio</span><span class="num">${pct(l.ratio)}</span></div></div><p class="sm soft">Company figures in millions of ${h.cur}.</p>` : ""}
      ${l.parts ? `<div class="calc">${l.parts.map((p) => `<div><span>${esc(p.name)}<br><small class="soft sm">${pct(p.weight)} of the fund</small></span><span class="num">${pct(p.ratio)}</span></div>`).join("")}<div class="tot"><span>Weighted ratio</span><span class="num">${pct(l.ratio)}</span></div></div>` : ""}
      ${h.declared && look && l.tier === "declared" ? `<div class="calc"><div><span>${h.declared.zakatPerUnit ? "Zakat" : "Zakatable assets"} per unit, declared</span><span class="num">${money(h.declared.zakatPerUnit || h.declared.basePerUnit, h.cur)}</span></div><div><span>Price per unit</span><span class="num">${money(h.price, h.cur)}</span></div><div class="tot"><span>Ratio</span><span class="num">${pct(l.ratio)}</span></div></div>` : ""}
      <p>${tag(l.tier)} ${l.asOf ? `<span class="sm soft">Figures dated ${day(l.asOf)}</span>` : ""}</p>
      <div class="row2"><button class="btn" data-act="edit-holding" data-id="${id}">Edit</button><button class="btn lite" data-act="del-holding">Delete</button></div>`];
  },
  "edit-holding"(id) {
    const h = S.holdings.find((x) => x.id === id) || { type: "equity", intent: "hold", cur: S.settings.cur, structure: "lease" }, f = h.fin || {}, d = h.declared || {};
    const fund = h.constituents ? `<p class="sm soft">This fund's holdings are already looked through. Add a declared figure below to override them.</p>` : "";
    return [id ? "Edit " + h.name : "Add an investment", `<form class="sb" style="padding:0" data-form="holding">
      ${field("name", "Name", h.name, { text: 1, ph: "Company or fund" })}${pickF("type", "Type", Object.entries(TYPES), h.type)}
      <div data-only="sukuk">${pickF("structure", "Sukuk structure", [["debt", "Murabaha, istisna or salam"], ["lease", "Ijara"], ["venture", "Musharaka, mudaraba or wakala"]], h.structure || "lease")}</div>
      ${pickF("intent", "I hold this for", Object.entries(INTENT), h.intent)}
      <div class="row2">${field("qty", "Units", h.qty)}${field("price", "Price per unit", h.price)}</div>${pickF("cur", "Currency", Object.keys(MARKET.fx).map((k) => [k, k]), h.cur)}
      <div data-not="fixed" class="sb" style="padding:0">${fund}<fieldset data-not="etf"><legend>Company figures <span class="soft">(optional)</span></legend><p class="sm soft">From the latest balance sheet, all in the same unit and currency. Leave blank to use a ${pct(S.settings.estRatio)} estimate.</p>
        <div class="row2">${field("cash", "Cash", f.cash)}${field("sti", "Short-term investments", f.sti)}${field("rec", "Receivables", f.rec)}${field("inv", "Inventory or property for sale", f.inv)}${field("stl", "Short-term liabilities", f.stl)}${field("mcap", "Market cap", f.mcap)}</div></fieldset>
        ${field("dpu", "Declared zakatable assets per unit", d.basePerUnit || "", { hint: "If the issuer or fund publishes one, it's used first." })}
        ${field("asOf", "Date of the figures", h.asOf || d.asOf || "", { date: 1 })}</div>
      <fieldset><legend>Purification <span class="soft">(optional)</span></legend><div class="row2">${field("div", "Dividends this year", h.div || "")}${field("ncr", "Non-compliant income %", h.ncr || "")}</div></fieldset>
      ${formEnd(id ? "Save changes" : "Add investment")}</form>`];
  },
  "add-external"() { return ["What do you want to add?", `<div class="kinds">${Object.keys(KINDS).filter((k) => k !== "debt").map((k) => `<button data-act="kind" data-id="${k}">${icon(k)}<span>${KINDS[k][0]}</span></button>`).join("")}</div>`]; },
  external(id) {
    const isNew = id.startsWith("new-"), e = isNew ? { kind: id.slice(4), cur: S.settings.cur, karat: 24 } : S.external.find((x) => x.id === id), k = e.kind;
    const hints = { gold: "Scholars differ on jewellery you wear. Include it if that's the view you follow.", owed: "Leave out anything you don't expect to be repaid.", debt: "Only count what falls due within the next 12 months.", business: "Goods for sale, raw materials and business cash. Leave out equipment and premises." };
    return [isNew ? "Add " + KINDS[k][0].toLowerCase() : e.name, `<form class="sb" style="padding:0" data-form="external" data-kind="${k}">${hints[k] ? `<p>${hints[k]}</p>` : ""}
      ${field("name", "Name", e.name || (isNew ? KINDS[k][0] : ""), { text: 1 })}
      ${k === "gold" || k === "silver" ? field("grams", "Weight in grams", e.grams) : `<div class="row2">${field("amount", "Amount", e.amount)}<label class="f"><span>Currency</span><select id="cur" name="cur">${curOpts(e.cur)}</select></label></div>`}
      ${k === "gold" ? pickF("karat", "Karat", ["24", "22", "21", "18"].map((x) => [x, x + " karat"]), String(e.karat)) : ""}
      ${k === "invest" ? field("share", "Share that counts, %", e.share ?? "", { hint: `Ask your provider for the zakatable share. Leave blank to use a ${pct(S.settings.estRatio)} estimate. Enter 100 if you trade it.` }) : ""}
      ${formEnd(isNew ? "Add" : "Save changes", isNew ? "" : "del-external")}</form>`];
  },
  cash() { const c = S.cash; return ["Cash in your account", `<form class="sb" style="padding:0" data-form="cash"><p>The live app fills this in from your account.</p>${field("balance", "Cash balance", c.balance)}${field("dividends", "Dividends held as cash", c.dividends)}<label class="f"><span>Currency</span><select id="cur" name="cur">${curOpts(c.cur)}</select></label>${formEnd("Save changes")}</form>`]; },
  pay() { return ["Record a payment", `<form class="sb" style="padding:0" data-form="pay">${field("amount", "Amount in " + S.settings.cur, left().toFixed(2))}${field("to", "Paid to", "", { text: 1, ph: "Charity or person" })}${field("date", "Date", today(), { date: 1 })}${formEnd("Record payment")}</form>`]; },
  purify() { return ["How purification adds up", `<p>Dividends received, multiplied by the share of each company's income that isn't compliant.</p><div class="calc">${R.purify.map((p) => `<div><span>${esc(p.name)}<br><small class="soft sm">${p.pct}% of ${money(p.income)}</small></span><span class="num">${money(p.amount)}</span></div>`).join("")}<div class="tot"><span>To give away</span><span class="num">${money(R.purification)}</span></div></div><p class="sm soft">Use your purification amount for charity only. It never counts as zakat.</p>`]; },
  settings() {
    const s = S.settings, m = market();
    return ["Settings", `<form class="sb" style="padding:0" data-form="settings">
      ${field("date", "Your zakat day", s.date, { date: 1, hint: hij(s.date) + ". Most people keep the same date every year." })}
      ${seg("calendar", "Year", [["lunar", "Lunar, 2.5%"], ["solar", "Solar, 2.577%"]], s.calendar)}
      ${pickF("cur", "Show amounts in", Object.keys(MARKET.fx).map((k) => [k, k]), s.cur)}
      ${pickF("weight", "Nisab weight", [["standard", "85 g gold or 595 g silver"], ["classic", "87.48 g gold or 612.36 g silver"]], s.weight)}
      <fieldset><legend>Metal prices, USD per gram</legend><div class="row2">${field("gold", "Gold", m.gold)}${field("silver", "Silver", m.silver)}</div><p class="sm soft">Priced on ${day(m.date)}. Update them here when prices move.</p></fieldset>
      <fieldset><legend>Method, set by your Sharia board</legend>${swt("netting", "Deduct company liabilities", s.netting, "Takes short-term liabilities off a company's zakatable assets.")}${swt("prepaid", "Include prepaid expenses", s.prepaid, "Counts recoverable prepayments.")}
      ${field("est", "Default when there's no data, %", +(s.estRatio * 100).toFixed(2), { hint: "Used only for lines marked Estimate." })}</fieldset>
      ${formEnd("Save settings")}</form><button class="btn lite wide" data-act="${S.sample ? "own" : "sample"}">${S.sample ? "Clear the sample and start fresh" : "Load the sample portfolio"}</button>`];
  },
};
function openSheet(kind, id = "", draft) {
  const [title, body] = sheets[kind](id); open = { kind, id };
  sheet.innerHTML = `<div class="sh"><h2 id="sheet-title" tabindex="-1">${esc(title)}</h2><button class="icon" data-act="close" aria-label="Close">${icon("close")}</button></div><div class="sb">${body}</div>`;
  if (draft) for (const [k, v] of Object.entries(draft)) for (const el of sheet.querySelectorAll(`[name="${k}"]`)) { if (el.type === "radio") el.checked = el.value === v; else if (el.type === "checkbox") el.checked = v === true; else el.value = v; }
  adapt(); if (!sheet.open) sheet.showModal(); sheet.scrollTop = 0; $("#sheet-title").focus({ preventScroll: true });
}
const closeSheet = () => sheet.open && sheet.close();
sheet.addEventListener("close", () => { open = null; sheet.innerHTML = ""; });
sheet.addEventListener("click", (e) => { if (e.target === sheet) closeSheet(); });
/* show only the fields that matter for the chosen type */
function adapt() {
  const f = $('[data-form="holding"]', sheet); if (!f) return;
  const t = f.elements.type.value, fixed = t === "sukuk" && f.elements.structure.value !== "venture";
  $('[data-only="sukuk"]', f).hidden = t !== "sukuk"; $('[data-not="fixed"]', f).style.display = fixed ? "none" : ""; $('fieldset[data-not="etf"]', f).style.display = t === "etf" ? "none" : "";
}
sheet.addEventListener("change", adapt);

/* forms */
class Bad extends Error { constructor(m, f) { super(m); this.field = f; } }
sheet.addEventListener("submit", (ev) => {
  ev.preventDefault(); const f = ev.target, E = f.elements, raw = (k) => String(E[k].value).trim();
  sheet.querySelectorAll("[aria-invalid]").forEach((x) => x.removeAttribute("aria-invalid"));
  const num = (k, label, { req = true, min = 0, max = 1e15, pos } = {}) => {
    const t = raw(k).replace(/[,\s]/g, ""); if (!t) { if (req) throw new Bad(`Enter ${label}.`, k); return null; }
    if (!/^\d*\.?\d+$|^\d+\.$/.test(t)) throw new Bad(`Enter ${label} as a number, like 1250.50.`, k);
    const v = +t; if (pos && v <= 0) throw new Bad(`Enter ${label} above zero.`, k); if (v < min || v > max) throw new Bad(`Enter ${label} between ${min} and ${max}.`, k); return v;
  };
  const name = () => { const t = raw("name"); if (!t) throw new Bad("Give it a name.", "name"); return t; };
  const date = (k) => { if (!/^\d{4}-\d\d-\d\d$/.test(raw(k))) throw new Bad("Choose a date.", k); return raw(k); };
  const before = copy();
  try {
    let msg = "Saved";
    if (f.dataset.form === "holding") {
      const old = S.holdings.find((x) => x.id === open.id), type = raw("type");
      const h = { ...(old || {}), id: old ? old.id : uid(), name: name(), type, intent: raw("intent"), qty: num("qty", "the number of units", { pos: 1 }), price: num("price", "the price per unit", { pos: 1 }), cur: raw("cur"), div: num("div", "your dividends", { req: false }) || 0, ncr: num("ncr", "the non-compliant income", { req: false, max: 100 }) || 0 };
      delete h.fin; delete h.declared; delete h.asOf; if (type === "sukuk") h.structure = raw("structure"); if (type !== "etf") delete h.constituents;
      if (!(type === "sukuk" && h.structure !== "venture")) {
        if (raw("asOf")) h.asOf = date("asOf");
        const keys = ["cash", "sti", "rec", "inv", "stl", "mcap"];
        if (type !== "etf" && keys.some((k) => raw(k))) {
          const miss = keys.find((k) => !raw(k)); if (miss) throw new Bad("Fill in every company figure, or clear them all to use the estimate. Enter 0 where there's none.", miss);
          h.fin = { prepaid: old?.fin?.prepaid || 0 }; for (const k of keys) h.fin[k] = num(k, "this figure", { pos: k === "mcap" });
        }
        const dpu = num("dpu", "the declared figure", { req: false }); if (dpu) h.declared = { basePerUnit: dpu, asOf: h.asOf }; else if (old?.declared?.zakatPerUnit) h.declared = old.declared;
      }
      if (old) S.holdings[S.holdings.indexOf(old)] = h; else { S.holdings.push(h); msg = h.name + " added"; }
    } else if (f.dataset.form === "external") {
      const old = S.external.find((x) => x.id === open.id), kind = f.dataset.kind, e = { id: old ? old.id : uid(), kind, name: name() };
      if (E.grams) e.grams = num("grams", "the weight", { pos: 1 }); else { e.amount = num("amount", "the amount", { pos: 1 }); e.cur = raw("cur"); }
      if (E.karat) e.karat = +raw("karat"); if (E.share) e.share = num("share", "the share", { req: false, max: 100 });
      if (old) S.external[S.external.indexOf(old)] = e; else { S.external.push(e); msg = e.name + " added"; }
    } else if (f.dataset.form === "cash") S.cash = { balance: num("balance", "your balance"), dividends: num("dividends", "your dividends"), cur: raw("cur") };
    else if (f.dataset.form === "pay") { S.payments.push({ id: uid(), amount: Math.round(num("amount", "the amount", { pos: 1 }) * 100) / 100, to: raw("to"), date: date("date") }); msg = "Payment recorded"; }
    else if (f.dataset.form === "settings") {
      const s = S.settings, m = market(), g = num("gold", "the gold price", { pos: 1 }), sv = num("silver", "the silver price", { pos: 1 }), cur = raw("cur");
      const est = num("est", "the default share", { max: 100 }) / 100, dt = date("date");
      if (cur !== s.cur) for (const p of S.payments) p.amount = Math.round(p.amount / m.fx[s.cur] * m.fx[cur] * 100) / 100;
      if (g !== m.gold || sv !== m.silver) S.prices = { gold: g, silver: sv, date: today() };
      Object.assign(s, { date: dt, calendar: raw("calendar"), cur, weight: raw("weight"), netting: E.netting.checked, prepaid: E.prepaid.checked, estRatio: est }); shown = null;
    }
    closeSheet(); commit(msg);
  } catch (err) {
    S = before; if (!(err instanceof Bad)) throw err;
    $(".err", f).textContent = err.message; const el = E[err.field]; el.setAttribute("aria-invalid", "true"); el.focus();
  }
});

/* taps */
async function saveFile(filename, data) {
  try { await saver.save({ filename, data }); toast("Saved"); }
  catch (e) { if (e && e.code === "declined") return; toast(e && e.code === "rate_limited" ? "Give it a moment, then try again" : "This file couldn't be saved here"); if (e && ["unavailable", "host_unavailable", "not_granted", "capability_disabled"].includes(e.code)) { saver = null; render(); } }
}
const acts = {
  tab: (id) => { location.hash = id; }, close: closeSheet, settings: () => openSheet("settings"), holding: (id) => openSheet("holding", id), "edit-holding": (id) => openSheet("edit-holding", id), "add-holding": () => openSheet("edit-holding"),
  "add-external": () => openSheet("add-external"), "add-debt": () => openSheet("external", "new-debt"), kind: (id) => openSheet("external", "new-" + id), external: (id) => openSheet("external", id), cash: () => openSheet("cash"), pay: () => openSheet("pay"), purify: () => openSheet("purify"),
  "del-holding": () => { const u = copy(), id = open.id; S.holdings = S.holdings.filter((h) => h.id !== id); closeSheet(); commit("Investment deleted", u); },
  "del-external": () => { const u = copy(), id = open.id; S.external = S.external.filter((h) => h.id !== id); closeSheet(); commit("Deleted", u); },
  unpay: (id) => { const u = copy(); S.payments = S.payments.filter((p) => p.id !== id); commit("Payment removed", u); },
  own: () => { const u = copy(); S = { ...S, ...EMPTY() }; S.cash.cur = S.settings.cur; closeSheet(); save(); go("zakat"); toast("Sample cleared", u); },
  sample: () => { const u = copy(); S = { ...S, ...SAMPLE() }; closeSheet(); save(); go("zakat"); toast("Sample loaded", u); },
  roll: () => { const u = copy(); do S.settings.date = Zakat.nextYear(S.settings.date, S.settings.calendar); while (daysTo(S.settings.date) < 0); S.payments = []; commit("Next zakat day set. Payments cleared.", u); },
  remind: () => saveFile("zakat-day.ics", Statement.ics(S.settings.date)),
  export: async () => { const b = $("#export"); b.disabled = true; b.textContent = "Preparing your PDF"; try { const blob = await Statement.pdf(S, R, market(), day(S.settings.date)); await saveFile("zakat-statement-" + S.settings.date + ".pdf", blob); } catch (e) { toast("The PDF couldn't be made. Try again."); } render(); },
};
document.addEventListener("click", (e) => { const b = e.target.closest("[data-act]"); if (b && acts[b.dataset.act]) acts[b.dataset.act](b.dataset.id || ""); });
main.addEventListener("change", (e) => {
  const t = e.target;
  if (t.dataset.intent) { S.holdings.find((h) => h.id === t.dataset.intent).intent = t.value; const old = R.due; commit(); toast(R.due === old ? "Your zakat is unchanged" : "Your zakat is now " + money(R.due)); }
  if (t.dataset.set === "basis") { S.settings.basis = t.value; commit(); }
});
function go(t) { tab = views[t] ? t : "zakat"; if (location.hash.slice(1) !== tab) history.replaceState(null, "", "#" + tab); render(true); }
addEventListener("hashchange", () => { closeSheet(); go(location.hash.slice(1)); });

/* start */
function start() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.settings && Array.isArray(s.holdings)) S = { ...EMPTY(), ...s, settings: { ...SETTINGS(), ...s.settings } }; } catch (e) {}
  tab = views[location.hash.slice(1)] ? location.hash.slice(1) : "zakat"; render(true);
}
start();
}
