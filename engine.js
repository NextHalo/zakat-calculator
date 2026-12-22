/* Zakat engine. No screen code, no dependencies: the app team can lift this file as is.
   Follows section 4.3 and Appendix A of the specification. */
(function (root) {
  const RATE = { lunar: 0.025, solar: 0.02577 };
  const KARAT = { 24: 1, 22: 22 / 24, 21: 21 / 24, 18: 18 / 24 };
  const n = (v) => (Number.isFinite(+v) ? +v : 0);

  /* Appendix A.1 / A.3. Returns the zakatable base and ratio from one set of financials. */
  function financialRatio(f, s) {
    const plus = n(f.cash) + n(f.sti) + n(f.rec) + n(f.inv) + (s.prepaid ? n(f.prepaid) : 0);
    const base = Math.max(0, plus - (s.netting ? n(f.stl) : 0));
    return { base, ratio: base / f.mcap };
  }

  /* Data hierarchy: declared figure, then computed, then default flagged as an estimate. */
  function lookThrough(h, s) {
    const d = h.declared;
    if (d && d.zakatPerUnit > 0) return { ratio: d.zakatPerUnit / 0.025 / h.price, tier: "declared", asOf: d.asOf };
    if (d && d.basePerUnit > 0) return { ratio: d.basePerUnit / h.price, tier: "declared", asOf: d.asOf };
    if (h.type === "etf" && h.constituents && h.constituents.length) {
      const parts = h.constituents.map((c) => {
        const ok = c.fin && c.fin.mcap > 0;
        const r = ok ? financialRatio(c.fin, s).ratio : s.estRatio;
        return { name: c.name, weight: c.weight, ratio: r, tier: ok ? "computed" : "estimate", asOf: c.asOf };
      });
      const covered = parts.reduce((a, p) => a + p.weight, 0);
      const rest = Math.max(0, 1 - covered);
      if (rest > 0.0001) parts.push({ name: "Undisclosed holdings", weight: rest, ratio: s.estRatio, tier: "estimate" });
      const dates = parts.map((p) => p.asOf).filter(Boolean).sort();
      return {
        ratio: parts.reduce((a, p) => a + p.weight * p.ratio, 0), parts, asOf: dates[0],
        tier: parts.some((p) => p.tier === "estimate") ? "estimate" : "computed",
      };
    }
    if (h.fin && h.fin.mcap > 0) return { ...financialRatio(h.fin, s), tier: "computed", asOf: h.asOf };
    return { ratio: s.estRatio, tier: "estimate" };
  }

  function holdingRule(h, s) {
    if (h.intent === "trade") return { ratio: 1, tier: "exact", rule: "Short-term trading: full value counts" };
    if (h.type === "sukuk") {
      const venture = h.structure === "venture";
      const hasPool = (h.fin && h.fin.mcap > 0) || (h.declared && (h.declared.basePerUnit > 0 || h.declared.zakatPerUnit > 0));
      if (venture && hasPool) return { ...lookThrough(h, s), rule: "Venture sukuk: look through to the pool" };
      if (venture) return { ratio: 1, tier: "estimate", rule: "Venture sukuk, no pool data: full value counts" };
      return { ratio: 1, tier: "exact", rule: (h.structure === "lease" ? "Lease" : "Debt") + "-type sukuk: full capital value counts" };
    }
    const rule = h.type === "reit" ? "Buy and hold: look through, rental property excluded"
      : h.type === "etf" ? "Buy and hold: look through to the fund's holdings"
      : "Buy and hold: look through to the company";
    return { ...lookThrough(h, s), rule };
  }

  function calculate(state, market) {
    const s = state.settings;
    const fx = (v, from) => (n(v) / market.fx[from]) * market.fx[s.cur];
    const lines = [];
    const add = (l) => lines.push(l);

    for (const h of state.holdings) {
      const value = fx(n(h.qty) * n(h.price), h.cur);
      const r = holdingRule(h, s);
      add({ id: h.id, src: "holding", group: h.type === "reit" ? "reit" : h.type === "sukuk" ? "sukuk" : "shares", name: h.name, type: h.type, intent: h.intent,
        value, ratio: r.ratio, zakatable: value * r.ratio, rule: r.rule, tier: r.tier, asOf: r.asOf, parts: r.parts, base: r.base,
        inputs: n(h.qty) + " units at " + n(h.price).toFixed(2) + " " + h.cur, converted: h.cur !== s.cur ? h.cur : null });
    }
    const cash = state.cash;
    if (n(cash.balance)) add({ id: "cash", src: "cash", group: "cash", name: "App cash", value: fx(cash.balance, cash.cur), ratio: 1, rule: "Cash: counts in full", tier: "exact", inputs: "In-app balance", converted: cash.cur !== s.cur ? cash.cur : null });
    if (n(cash.dividends)) add({ id: "dividends", src: "cash", group: "cash", name: "Dividends held as cash", value: fx(cash.dividends, cash.cur), ratio: 1, rule: "Cash: counts in full", tier: "exact", inputs: "In-app balance", converted: cash.cur !== s.cur ? cash.cur : null });

    for (const e of state.external) {
      const l = { id: e.id, src: "external", name: e.name, kind: e.kind, ratio: 1, tier: "exact", converted: null };
      if (e.kind === "gold" || e.kind === "silver") {
        const purity = e.kind === "gold" ? KARAT[e.karat] || 1 : 1;
        const g = e.kind === "gold" ? market.gold : market.silver;
        l.value = fx(n(e.grams) * purity * g, "USD");
        l.group = "metal"; l.rule = "Metal: weight at today's price";
        l.inputs = n(e.grams) + " g" + (e.kind === "gold" ? ", " + (e.karat || 24) + " karat" : "") + " at " + g.toFixed(2) + " USD per gram";
      } else {
        l.value = fx(e.amount, e.cur);
        l.converted = e.cur !== s.cur ? e.cur : null;
        l.inputs = "Entered by you" + (l.converted ? " in " + e.cur : "");
        l.group = e.kind === "cash" ? "cash" : e.kind === "debt" ? "debt" : "other";
        l.rule = { cash: "Cash: counts in full", crypto: "Crypto: counts in full", business: "Trade goods and business cash: count in full", owed: "Money you expect to collect: counts in full", debt: "Due within 12 months: deducted" }[e.kind];
        if (e.kind === "invest") {
          const own = e.share !== null && e.share !== undefined && e.share !== "";
          l.ratio = own ? n(e.share) / 100 : s.estRatio;
          l.tier = own ? "exact" : "estimate";
          l.rule = own ? "Held elsewhere: your own zakatable share" : "Held elsewhere: default share, no company data";
        }
      }
      if (e.kind === "debt") l.value = -l.value;
      add(l);
    }
    for (const l of lines) if (l.zakatable === undefined) l.zakatable = l.value * l.ratio;

    const sum = (f, k) => lines.filter(f).reduce((a, l) => a + l[k], 0);
    const isDebt = (l) => l.group === "debt";
    const gross = sum((l) => !isDebt(l), "value");
    const counted = sum((l) => !isDebt(l), "zakatable");
    const debts = -sum(isDebt, "value");
    const net = Math.max(0, counted - debts);
    const rate = RATE[s.calendar];
    const w = s.weight === "classic" ? { gold: 87.48, silver: 612.36 } : { gold: 85, silver: 595 };
    const nisab = fx(w[s.basis] * market[s.basis], "USD");
    const liable = net > 0 && net >= nisab;
    const round = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
    const due = liable ? round(net * rate) : 0;
    const flatNet = Math.max(0, gross - debts);
    const flatDue = flatNet > 0 && flatNet >= nisab ? round(flatNet * rate) : 0;

    /* Requirement 6. A separate duty, never added to or taken from zakat. */
    const purify = state.holdings.filter((h) => n(h.div) > 0 && n(h.ncr) > 0)
      .map((h) => ({ name: h.name, income: fx(h.div, h.cur), pct: n(h.ncr), amount: fx(h.div, h.cur) * n(h.ncr) / 100 }));

    return { lines, gross, counted, debts, net, rate, nisab, nisabWeight: w[s.basis], liable, due, flatDue, purify,
      purification: round(purify.reduce((a, p) => a + p.amount, 0)) };
  }

  /* Hawl dates */
  const fmtH = (() => { try { return new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", { day: "numeric", month: "numeric", year: "numeric" }); } catch (e) { return null; } })();
  const MONTHS = ["Muharram", "Safar", "Rabi al-Awwal", "Rabi al-Thani", "Jumada al-Ula", "Jumada al-Akhirah", "Rajab", "Shaban", "Ramadan", "Shawwal", "Dhu al-Qadah", "Dhu al-Hijjah"];
  const toDate = (iso) => { const [y, m, d] = iso.split("-").map(Number); return new Date(y, m - 1, d, 12); };
  const toISO = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const plus = (d, k) => { const x = new Date(d); x.setDate(x.getDate() + k); return x; };
  function hijri(d) {
    const p = {}; for (const x of fmtH.formatToParts(d)) p[x.type] = parseInt(x.value, 10);
    return { d: p.day, m: p.month, y: p.year, text: p.day + " " + MONTHS[p.month - 1] + " " + p.year };
  }
  function nextYear(iso, calendar) {
    const d = toDate(iso);
    if (calendar === "solar") { const x = new Date(d); x.setFullYear(x.getFullYear() + 1); return toISO(x); }
    const h = hijri(d);
    for (let k = 350; k < 360; k++) {
      const x = plus(d, k), a = hijri(x);
      if (a.m === h.m && (a.d === h.d || (a.d === 29 && h.d === 30 && hijri(plus(x, 1)).m !== h.m))) return toISO(x);
    }
    return toISO(plus(d, 354));
  }
  function nextRamadan(from) { for (let k = 0; k < 400; k++) { const x = plus(from, k), a = hijri(x); if (a.m === 9 && a.d === 1) return toISO(x); } }

  root.Zakat = { calculate, financialRatio, hijri, nextYear, nextRamadan, toDate, toISO, KARAT };
})(typeof globalThis !== "undefined" ? globalThis : window);
