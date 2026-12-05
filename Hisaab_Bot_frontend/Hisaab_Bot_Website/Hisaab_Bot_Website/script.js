(() => {
  "use strict";
  const $ = s => document.querySelector(s);
  const pill = (t, c) => `<span class="pill" style="background:${c}">${t}</span>`;

  // nav: solid on scroll + mobile menu
  const nav = $("#nav"), links = $("#links");
  const onScroll = () => nav.classList.toggle("solid", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  $("#burger").onclick = () => { links.classList.toggle("open"); nav.classList.add("solid"); };
  links.querySelectorAll("a").forEach(a => a.onclick = () => links.classList.remove("open"));

  // reveal on scroll
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
  document.querySelectorAll(".reveal").forEach(el => io.observe(el));

  // count-up stats
  const cio = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; cio.unobserve(e.target);
    const el = e.target, to = parseFloat(el.dataset.count), suf = el.dataset.suffix || "";
    const t0 = performance.now();
    const step = t => { const p = Math.min(1, (t - t0) / 1200), v = to * (1 - Math.pow(1 - p, 3)); el.textContent = v.toFixed(1) + suf; if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }), { threshold: .5 });
  document.querySelectorAll("[data-count]").forEach(el => cio.observe(el));

  // ---------- shared helpers (used by the demo tabs) ----------
  const bubble = m => `<div class="b ${m.me ? "me" : "bt"}${m.al ? " al" : ""}">${m.h}<small>${m.me ? "✓✓" : ""}</small></div>`;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // The hero phone is assets/hero-chat.html (interactive), loaded in an iframe.

  // ---------- demo tabs ----------
  const DEMOS = [
    {
      chat: [
        { me: 1, h: "Aaj lunch pe 850 lagay" }, { h: "✅ Saved <b>Rs 850</b> · 🍔 Food · Cash" },
        { me: 1, h: "🎙 Voice note · 0:05" }, { h: "🎙 \"Petrol teen hazaar ka dalwaya\"<br>✅ Saved <b>Rs 3,000</b> · 🚗 Transport" },
        { me: 1, h: "📷 Receipt · IMTIAZ SUPER MARKET" }, { h: "🧾 Receipt parh li: <b>Rs 4,230</b> · 🛒 Groceries" },
        { me: 1, h: "Food pe kitna kharch hua?" }, { h: "<b>Food: Rs 12,450</b> (23 entries)<br>Pichle mahine se 8% kam 👏" },
      ],
      title: "Text, voice or photo. <span class='c-green'>One message</span> is enough.",
      steps: [["Roman Urdu text", "\"Lunch pe 850 lagay\" becomes amount, category and payment type.", "#34a853"],
              ["Voice note", "Whisper turns speech into text, then the same extraction runs.", "#4285f4"],
              ["Receipt photo", "Vision OCR reads the shop name and total from a paper slip.", "#e0a800"],
              ["Ask anything", "Questions are answered with exact totals from the database.", "#ea4335"]],
      note: "Every entry is confirmed back, so a wrong reading is fixed in one reply.",
    },
    {
      chat: [
        { h: "🏦 <b>Auto-detected</b> (Meezan)<br>Debit <b>Rs 15,000</b> to \"M. ASIF KHAN\" · 11:42 PM<br>Ye naam pehli dafa aaya hai. Aap ne bheja?", al: 1 },
        { me: 1, h: "Nahi pehchanta" },
        { h: `Marked ${pill("UNKNOWN", "#ea4335")} · Foran bank helpline call karein.` },
        { me: 1, h: "Kis kis ko paise bheje?" },
        { h: `<b>Sent (Dec)</b><br>Ammi · Rs 20,000 ${pill("Family", "#a142f4")}<br>Water Board · Rs 2,340 ${pill("Bill", "#00897b")}<br>M. Asif Khan · Rs 15,000 ${pill("Unknown", "#ea4335")}<br><b>Received</b><br>Ali · Rs 15,000 ${pill("Dost", "#34a853")}<br>Raza · Rs 1,200 ${pill("Rider", "#e0a800")}` },
      ],
      title: "Auto-detection + P2P: what a <span class='c-red'>general chatbot cannot do</span>.",
      steps: [["Auto-detects bank alerts", "Gmail is checked every 5 minutes; each debit and credit is saved with the other party's name.", "#ea4335"],
              ["Builds your \"known people\" list", "Family, friends, riders, customers and bill companies, each tagged once.", "#4285f4"],
              ["Flags the unknown", "A first-time payee, a late-night debit or an unusual amount triggers a question at once.", "#e0a800"],
              ["Answers \"kis ne, kis ko\"", "Money in and money out, grouped by person, any month.", "#34a853"]],
      note: "A bank app shows \"IBFT CR RAZA M\". Hisaab.Bot shows \"Raza, your rider, Rs 1,200 refund\".",
    },
    {
      chat: [
        { me: 1, h: "Savings plan batao" },
        { h: "🎯 <b>Is mahine kharcha: Rs 40,000</b><br>Rule: har Rs 10,000 par <b>Rs 2,500</b> bachat (25%)<br>Target: <b>Rs 10,000</b><br>Abhi tak: Rs 6,500 (65%)" },
        { me: 1, h: "Percentage 20% kar do" }, { h: "✅ Naya target: <b>Rs 8,000</b>" },
        { h: "📊 <b>Weekly report</b> (1–7 Dec)<br>Kharcha: Rs 11,300<br>Food 38% · Transport 27% · Bills 21%<br>Bachat target: 72% pura 👏" },
      ],
      title: "From \"where did it go\" to <span class='c-green'>\"what should I do next\"</span>.",
      steps: [["Tracks real spending", "The target is built on what you actually spent, not on a guess.", "#34a853"],
              ["Sets a clear target", "25% rule: for every Rs 10,000 spent, save Rs 2,500. Change it in one message.", "#4285f4"],
              ["Nudges every week", "A short Sunday report: where the money went and how close you are.", "#e0a800"]],
      note: "Next: multi-bank ledger, downloadable PDF statements and a tax estimate on current FBR slabs.",
    },
  ];
  const demoChat = $("#demoChat"), demoCopy = $("#demoCopy");
  let demoTimer = null;
  function showDemo(i) {
    const d = DEMOS[i];
    document.querySelectorAll(".tab").forEach(t => t.classList.toggle("on", +t.dataset.tab === i));
    demoCopy.innerHTML = `<h3>${d.title}</h3>` + d.steps.map(([h, p, c], k) => `<div class="step"><span class="k" style="background:${c}">${k + 1}</span><div><h4>${h}</h4><p>${p}</p></div></div>`).join("") + `<div class="note">${d.note}</div>`;
    clearTimeout(demoTimer); demoChat.innerHTML = "";
    if (reduce) { demoChat.innerHTML = d.chat.map(bubble).join(""); return; }
    let k = 0;
    const next = () => { if (k >= d.chat.length) return; demoChat.insertAdjacentHTML("beforeend", bubble(d.chat[k++])); demoTimer = setTimeout(next, 650); };
    next();
  }
  document.querySelectorAll(".tab").forEach(t => t.onclick = () => showDemo(+t.dataset.tab));
  showDemo(0);
})();
