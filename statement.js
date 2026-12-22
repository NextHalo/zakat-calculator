/* PDF zakat statement and calendar reminder. jsPDF loads only when someone exports. */
(function () {
  let lib;
  const load = () => lib || (lib = new Promise((ok, no) => { const s = document.createElement("script"); s.src = "jspdf.umd.min.js"; s.onload = () => ok(window.jspdf.jsPDF); s.onerror = () => { lib = null; no(new Error("load")); }; document.head.append(s); }));
  const TIER = { exact: "Exact", declared: "Declared", computed: "Computed", estimate: "Estimate" };
  async function pdf(S, R, market, dateText) {
    const JsPDF = await load(), d = new JsPDF({ unit: "pt", format: "a4" }), W = 595, L = 44, X = W - 44;
    const cur = S.settings.cur;
    const m = (v) => (v < 0 ? "-" : "") + cur + " " + Math.abs(v).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const t = (s, alt) => { s = String(s).replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[\u2018\u2019]/g, "'"); return /^[\x20-\x7e\xa0-\xff]*$/.test(s) ? s : alt || "Item"; };
    const pct = (r) => (r * 100).toFixed(1).replace(".0", "") + "%";
    let y = 0;
    const ink = () => d.setTextColor(21, 19, 63), grey = () => d.setTextColor(86, 84, 124);
    const font = (z, b) => { d.setFontSize(z); d.setFont("helvetica", b ? "bold" : "normal"); };
    const need = (h) => { if (y + h > 790) { d.addPage(); y = 50; } };
    const pair = (a, b, bold) => { need(20); font(10, bold); ink(); d.text(t(a), L, y); d.text(b, X, y, { align: "right" }); y += 18; };
    const title = (s) => { need(60); y += 14; font(13, true); ink(); d.text(s, L, y); y += 20; };
    const para = (s, z = 9) => { font(z); grey(); for (const l of d.splitTextToSize(t(s, s), X - L)) { need(13); d.text(l, L, y); y += z + 3.5; } y += 4; };

    d.setFillColor(21, 19, 63); d.rect(0, 0, W, 176, "F");
    d.setFillColor(88, 255, 183);
    for (const [a, b, w, h] of [[0, 56, 26, 40], [35, 28, 26, 68], [70, 0, 26, 96]]) d.roundedRect(L + a * .27, 36 + b * .27, w * .27, h * .27, .8, .8, "F");
    d.setTextColor(255, 255, 255); font(15, false); d.text("Zakat calculator", L + 36, 54);
    font(10); d.text("Zakat statement", X, 53, { align: "right" });
    font(10); d.text(R.liable ? "Zakat due" : "No zakat due: below the nisab", L, 98);
    font(32); d.text(m(R.due), L, 132);
    font(9); d.text("Assessment date " + t(dateText) + ". Metal and exchange rates of " + market.date + ".", L, 154);
    if (S.sample) { d.setTextColor(88, 255, 183); d.text("SAMPLE PORTFOLIO", X, 98, { align: "right" }); }

    y = 192; title("Summary");
    pair("Total wealth", m(R.gross)); pair("Zakatable wealth", m(R.counted)); pair("Short-term debts", m(-R.debts)); pair("Net zakatable wealth", m(R.net), true);
    pair("Nisab (" + R.nisabWeight + " g of " + S.settings.basis + ")", m(R.nisab)); pair("Liable", R.liable ? "Yes" : "No");
    pair("Rate (" + S.settings.calendar + " year)", (R.rate * 100).toFixed(3).replace(/0$/, "") + "%"); pair("Zakat due", m(R.due), true);

    title("Breakdown");
    const cols = () => { font(8, true); grey(); d.text("Item and treatment", L, y); d.text("Value", 330, y, { align: "right" }); d.text("Counts", 376, y, { align: "right" }); d.text("Zakatable", 470, y, { align: "right" }); d.text("Source", X, y, { align: "right" }); y += 14; };
    cols();
    for (const l of R.lines) {
      const sub = [l.rule, l.inputs, l.asOf && "Figures dated " + l.asOf, l.converted && "Converted from " + l.converted].filter(Boolean).join(". ");
      font(7.5); const wrap = d.splitTextToSize(t(sub, l.rule), 205), h = 16 + wrap.length * 9.5 + 6;
      if (y + h > 790) { d.addPage(); y = 50; cols(); }
      font(9, true); ink(); d.text(d.splitTextToSize(t(l.name, { equity: "Shares", etf: "ETF or fund", reit: "REIT", sukuk: "Sukuk", gold: "Gold", silver: "Silver", cash: "Cash", debt: "Short-term debt" }[l.type || l.kind]), 190)[0], L, y);
      font(9); d.text(m(l.value).replace(cur + " ", ""), 330, y, { align: "right" }); d.text(l.group === "debt" ? "-" : pct(l.ratio), 376, y, { align: "right" }); d.text(m(l.zakatable).replace(cur + " ", ""), 470, y, { align: "right" }); d.text(TIER[l.tier], X, y, { align: "right" });
      font(7.5); grey(); wrap.forEach((w, i) => d.text(w, L, y + 11 + i * 9.5)); y += h;
      for (const p of l.parts || []) { need(11); font(7.5); grey(); d.text(t(p.name) + ", " + pct(p.weight) + " of the fund: " + pct(p.ratio) + " counts, " + TIER[p.tier].toLowerCase() + (p.asOf ? ", figures dated " + p.asOf : ""), L + 12, y - 3); y += 10; }
      if (l.parts) y += 5;
    }
    title("Purification (separate from zakat)");
    for (const p of R.purify) pair(p.name + ": " + p.pct + "% of " + m(p.income) + " dividends", m(p.amount));
    pair("To give away", m(R.purification), true);
    if (S.payments.length) { title("Payments recorded"); for (const p of S.payments) pair(p.date + "  " + t(p.to || "Zakat payment", "Zakat payment"), m(p.amount)); }
    title("Method");
    para("Company short-term liabilities are " + (S.settings.netting ? "" : "not ") + "deducted. Recoverable prepaid expenses are " + (S.settings.prepaid ? "" : "not ") + "included. Holdings with no company data use a " + pct(S.settings.estRatio) + " default and are marked Estimate. Look-through treatment follows AAOIFI Shari'ah Standard No. 35.");
    para("This statement is a calculation aid. Confirm the method with a qualified scholar.");
    const N = d.getNumberOfPages(); for (let i = 1; i <= N; i++) { d.setPage(i); font(8); grey(); d.text("Page " + i + " of " + N, X, 820, { align: "right" }); }
    return d.output("blob");
  }
  function ics(iso) {
    const a = iso.replace(/-/g, ""), n = Zakat.toDate(iso); n.setDate(n.getDate() + 1);
    const b = Zakat.toISO(n).replace(/-/g, "");
    return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Zakat calculator//EN", "BEGIN:VEVENT", "UID:zakat-" + a + "@zakat-calculator", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), "DTSTART;VALUE=DATE:" + a, "DTEND;VALUE=DATE:" + b, "SUMMARY:Zakat assessment day", "DESCRIPTION:Value everything you own today and settle your zakat.", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:Zakat assessment in 7 days", "TRIGGER:-P7D", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
  }
  window.Statement = { pdf, ics };
})();
