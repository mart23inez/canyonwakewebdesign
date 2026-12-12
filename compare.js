/* Canyon Wake, /compare: the plan explorer. Every price and inclusion below matches /pricing.
   The sample business (Lakeline Mobile Detail) and its own prices are fictional.
   Styles live in compare.css, scoped under .px so nothing leaks into the shared site styles. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  /* The site's fixed header sits above the sticky plan bar. Track its compact (scrolled) height and the
     plan bar's height as CSS variables, so the plan bar, scroll targets and sticky cards clear both. */
  const siteBar = $(".cw-bar"), planBar = $("#plans"), root = document.documentElement;
  let stuckH = 0;
  const headH = () => stuckH || (siteBar ? siteBar.offsetHeight : 0);
  const measure = () => {
    if (siteBar && siteBar.classList.contains("is-stuck")) stuckH = siteBar.offsetHeight;
    root.style.setProperty("--px-bar", headH() + "px");
    if (planBar) root.style.setProperty("--px-plans", planBar.offsetHeight + "px");
  };
  if ("ResizeObserver" in window) { const ro = new ResizeObserver(measure); if (siteBar) ro.observe(siteBar); if (planBar) ro.observe(planBar); }
  window.addEventListener("resize", () => { stuckH = 0; measure(); });
  measure();
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const calm = () => motion.matches;
  const phone = () => window.matchMedia("(max-width: 760px)").matches;
  const money = (n) => "$" + n.toLocaleString("en-US");

  const ORDER = ["starter", "starter-addons", "starter-care", "starter-care-plus", "full", "full-addons", "full-care-plus"];

  const CARE_BASICS = [
    { t: "The design doesn't change", d: "Care looks after your site; it isn't a different site. The preview stays as it was.", cls: "is-same" },
    { t: "Hosting, SSL (the padlock), uptime checks and backups", d: "All looked after, so you never have to think about it. The padlock itself comes free with the hosting, with or without Care.", cls: "is-care" },
    { t: "A monthly contact-form test", d: "So your leads aren't silently lost.", cls: "is-care" },
  ];
  const CARE_TERMS = { t: "Month to month", d: "No minimum, no cancellation fee. Billing starts on launch day. If you cancel, I move the site to your own free Cloudflare account or send you the files, at no charge. Backups are kept for 90 days after Care ends.", cls: "is-care" };
  const PLUS_EXTRAS = [
    { t: "6 small updates a month", d: "Instead of Care's 2. A small update is anything up to 30 minutes.", cls: "is-care" },
    { t: "Same-day replies", d: "On business days, if you send it before 3 pm Pacific.", cls: "is-care" },
    { t: "A quarterly seasonal refresh", d: "Watch the sample month: it's a refresh month.", cls: "is-care" },
    { t: "A short monthly visitor report", d: "", cls: "is-care" },
    { t: "Google hours and photos kept in step with the site", d: "Change it once and your Google listing matches.", cls: "is-care" },
  ];

  const PLANS = {
    "starter": {
      adds: ["1–2 pages", "tap-to-call", "map", "contact form", "1 booking service", "2 rounds"], pagesN: 2, pagesFrom: "base", pagesNote: "plan allows 1–2",
      name: "Starter", once: 350, from: false, monthly: 0, build: "About 1 week", rounds: "2",
      site: {}, care: "none",
      fit: "For you if you have no site, or a bad one, and mainly need customers to find you, trust you and call. Barbers, food trucks, mobile detailers, a one-truck handyman.",
      kicker: "The base plan", title: "What Starter gets you",
      changes: [
        { t: "1 or 2 phone-first pages", d: "Here: Home and Services. Who you are and what you do.", go: ["home", ".s-hero"] },
        { t: "Tap-to-call", d: "In the header and the hero, one tap from a phone.", go: ["home", ".s-actions"] },
        { t: "Map and directions", d: "With an Open in Google Maps link.", go: ["home", ".s-map-card"] },
        { t: "A contact form", d: "Plain and short. The phone field is optional.", go: ["home", ".s-contact"] },
        { t: "One booking or ordering service linked", d: "Square here. It could be Booksy, Toast, OpenTable, Jobber or whatever you already use.", go: ["home", ".s-reach"] },
        { t: "Copy written for you, from a short chat", d: "Every word on the preview is the kind of copy you get." },
        { t: "Basic Google setup", d: "Search Console, Google Business Profile linked and checked, search tags, free visitor stats." },
        { t: "Tested at launch on phone and desktop", d: "2 rounds of changes, usually ready for final review about 1 week after payment." },
      ],
    },
    "starter-addons": {
      adds: ["+ service picker, from $150", "+ extra page, $150"], pagesN: 3, pagesFrom: 2, pagesNote: "1–2 + 1 extra page",
      name: "Starter + add-ons", once: 650, from: true, monthly: 0, build: "About 1 week", rounds: "2",
      site: { picker: true, xpage: true }, care: "none", focus: ["home", ".s-picker"],
      fit: "Add the feature your mockup showed. Every free mockup shows one feature idea built around what your customers ask most; adding it to your site is an add-on.",
      kicker: "Compared with Starter", title: "What the add-ons change",
      changes: [
        { t: "A service picker", d: "A small interactive piece, from $150. Customers pick their vehicle and how it looks, and get a ballpark before they call.", cls: "is-add", go: ["home", ".s-picker"] },
        { t: "An extra page: Ceramic coating", d: "$150 each, beyond the plan's page count. The tabs grow from 2 to 3.", cls: "is-add", go: ["ceramic", ".s-ceramic"] },
        { t: "Everything else stays Starter", d: "Same build. Add-on prices are “from” prices: $350 + $150 + $150 = from $650.", cls: "is-same" },
        { t: "Other add-ons, if you want them", d: "Another booking service $50, business email setup $50 on Starter, bigger tools quoted, bigger changes after launch $60 an hour." },
      ],
    },
    "starter-care": {
      adds: ["+ hosting looked after", "+ uptime checks & backups", "+ 2 small updates/mo", "+ replies in 1 business day", "+ monthly form test", "design unchanged"], pagesN: 2, pagesFrom: "same", pagesNote: "plan allows 1–2",
      name: "Starter + Care", once: 350, from: false, monthly: 39, build: "About 1 week", rounds: "2",
      site: {}, care: "care",
      fit: "For you if you'd rather text a change than ever log in to anything.",
      kicker: "Compared with Starter", title: "What Care adds around the site",
      changes: [
        ...CARE_BASICS,
        { t: "2 small updates a month", d: "Anything up to 30 minutes: new hours, prices, photos, a menu item, a banner.", cls: "is-care" },
        { t: "Replies within 1 business day", d: "", cls: "is-care" },
        CARE_TERMS,
      ],
    },
    "starter-care-plus": {
      adds: ["+ 6 updates/mo (Care: 2)", "+ same-day replies", "+ quarterly refresh", "+ monthly visitor report", "+ Google kept in step"], pagesN: 2, pagesFrom: "same", pagesNote: "plan allows 1–2",
      name: "Starter + Care Plus", once: 350, from: false, monthly: 79, build: "About 1 week", rounds: "2",
      site: {}, care: "plus",
      fit: "For you if things change often: restaurants and cafés with specials, seasonal trades, anyone who posts promotions.",
      kicker: "Compared with Starter + Care", title: "What Care Plus adds on top of Care",
      changes: [
        ...PLUS_EXTRAS,
        { t: "Everything in Care stays", d: "Hosting, SSL, uptime checks, backups, the monthly form test. Still month to month.", cls: "is-same" },
      ],
    },
    "full": {
      adds: ["3–5 pages (here 5)", "+ photo gallery", "+ privacy page", "+ 2nd booking service", "+ business email setup", "3 rounds"], pagesN: 5, pagesFrom: 2, pagesNote: "plan allows 3–5",
      name: "Full site", once: 750, from: false, monthly: 0, build: "2–3 weeks", rounds: "3",
      site: { full: true }, care: "none", fresh: true,
      fit: "For you if you have several services or a lot of work to show. Landscapers, painters, contractors, salons, restaurants with a real menu, movers.",
      kicker: "Compared with Starter", title: "What the Full site adds",
      changes: [
        { t: "3 to 5 pages", d: "Here: Home, Services, Gallery, About and Contact. Watch the tabs grow.", cls: "is-full", go: ["home", ".s-head"] },
        { t: "A photo gallery", d: "Room to show your work, not just describe it.", cls: "is-full", go: ["gallery", ".s-gallery-head"] },
        { t: "A page for your approved privacy notice", d: "Linked in the footer.", cls: "is-full", go: ["privacy", ".s-privacy"] },
        { t: "Up to two booking or ordering services", d: "Square for details and Jobber for fleet quotes, in this sample.", cls: "is-full", go: ["contact", ".s-contact-page"] },
        { t: "Business email setup at your domain, if you want it", d: "Included here ($50 on Starter). Google Workspace is about $7 per person a month, paid to Google.", cls: "is-full", go: ["contact", ".s-contact-page"] },
        { t: "A fuller Google Business Profile tidy-up", d: "Categories, services, description, up to 10 photos.", cls: "is-full" },
        { t: "3 rounds of changes instead of 2", d: "Usually 2–3 weeks instead of about 1.", cls: "is-full" },
      ],
    },
    "full-addons": {
      adds: ["+ request builder, from $300"], pagesN: 5, pagesFrom: "same", pagesNote: "plan allows 3–5",
      name: "Full site + add-ons", once: 1050, from: true, monthly: 0, build: "2–3 weeks", rounds: "3",
      site: { full: true, builder: true }, care: "none", focus: ["home", ".s-builder"],
      fit: "For you if you quote most jobs: one tidy email holds everything you need to quote or confirm.",
      kicker: "Compared with the Full site", title: "What the request builder adds",
      changes: [
        { t: "An order or request builder", d: "From $300. Customers pick what they want, and you get a tidy email with everything you need to quote or confirm.", cls: "is-add", go: ["home", ".s-builder"] },
        { t: "Everything else stays Full site", d: "Same build. Add-on prices are “from” prices: $750 + $300 = from $1,050.", cls: "is-same" },
        { t: "Other add-ons work the same on Full", d: "Small interactive piece from $150, extra page $150 each beyond 5, extra connected service $50." },
      ],
    },
    "full-care-plus": {
      adds: ["+ hosting looked after", "+ uptime checks & backups", "+ 6 updates/mo", "+ same-day replies", "+ quarterly refresh", "+ monthly visitor report", "+ Google kept in step"], pagesN: 5, pagesFrom: "same", pagesNote: "plan allows 3–5",
      name: "Full site + Care Plus", once: 750, from: false, monthly: 79, build: "2–3 weeks", rounds: "3",
      site: { full: true }, care: "plusFull",
      fit: "A bigger site, for you if things change often and you want changes done the same day.",
      kicker: "Compared with the Full site", title: "What Care Plus adds around the Full site",
      changes: [...CARE_BASICS, ...PLUS_EXTRAS, CARE_TERMS],
    },
  };

  /* ---------- Sample month (illustrative) ---------- */
  // A 30-day month that starts on a Monday. Weekend = Sat/Sun.
  const MONTH = {
    care: { allow: 2, events: [
      { d: 1, type: "sys", t: "<b>Care running.</b> Hosting, SSL, uptime checks and backups looked after all month.", tag: "All month" },
      { d: 3, type: "upd", t: "You text <b>“Closed next Monday.”</b> Banner up within 1 business day.", tag: "Small update 1 of 2" },
      { d: 15, type: "test", t: "<b>Monthly contact-form test.</b> Test message sent and received.", tag: "So leads aren't silently lost" },
      { d: 22, type: "upd", t: "You send <b>a new price for the Interior Reset.</b> Updated within 1 business day.", tag: "Small update 2 of 2" },
      { d: 30, type: "sys", t: "<b>Month done.</b> 2 of 2 small updates used.", tag: "Updates are 2 a month" },
    ]},
    plus: { allow: 6, events: [
      { d: 1, type: "sys", t: "<b>Care running.</b> Hosting, SSL, uptime checks and backups looked after all month.", tag: "All month" },
      { d: 2, type: "big", t: "<b>Quarterly seasonal refresh:</b> a summer hero photo and a seasonal banner.", tag: "Quarterly refresh" },
      { d: 3, type: "upd", t: "10:15 am: <b>“Open Saturdays from 6 am.”</b> Hours updated the same day, and on Google to match.", tag: "Update 1 of 6 · hours in step" },
      { d: 8, type: "upd", t: "9:40 am: <b>new price for the Interior Reset.</b> Done the same day.", tag: "Update 2 of 6 · same day" },
      { d: 10, type: "upd", t: "4:40 pm: <b>a note on the Maintenance Wash card.</b> After 3 pm, so done the next business day.", tag: "Update 3 of 6" },
      { d: 15, type: "test", t: "<b>Monthly contact-form test.</b> Test message sent and received.", tag: "So leads aren't silently lost" },
      { d: 17, type: "upd", t: "9:05 am: <b>3 new photos for the services cards.</b> Up the same day, and on Google too.", tag: "Update 4 of 6 · photos in step" },
      { d: 23, type: "upd", t: "11:30 am: <b>weekend promo banner.</b> Live the same day.", tag: "Update 5 of 6 · same day" },
      { d: 25, type: "upd", t: "1:50 pm: <b>holiday hours.</b> Changed on the site and on Google the same day.", tag: "Update 6 of 6 · hours in step" },
      { d: 30, type: "big", label: "Monthly", t: "<b>A short monthly visitor report.</b>", tag: "Visitor report", report: true },
    ]},
    plusFull: { allow: 6, events: [
      { d: 1, type: "sys", t: "<b>Care running.</b> Hosting, SSL, uptime checks and backups looked after all month.", tag: "All month" },
      { d: 2, type: "big", t: "<b>Quarterly seasonal refresh:</b> a summer hero photo and a seasonal banner.", tag: "Quarterly refresh" },
      { d: 3, type: "upd", t: "10:15 am: <b>“Open Saturdays from 6 am.”</b> Hours updated the same day, and on Google to match.", tag: "Update 1 of 6 · hours in step" },
      { d: 8, type: "upd", t: "9:40 am: <b>new price for the Full Detail</b> on the Services page. Done the same day.", tag: "Update 2 of 6 · same day" },
      { d: 10, type: "upd", t: "4:40 pm: <b>“Pause fleet quotes for now”</b> on the Contact page. After 3 pm, so done the next business day.", tag: "Update 3 of 6" },
      { d: 15, type: "test", t: "<b>Monthly contact-form test.</b> Test message sent and received.", tag: "So leads aren't silently lost" },
      { d: 17, type: "upd", t: "9:05 am: <b>6 new gallery photos.</b> Up the same day, and on Google too.", tag: "Update 4 of 6 · photos in step" },
      { d: 23, type: "upd", t: "11:30 am: <b>weekend promo banner.</b> Live the same day.", tag: "Update 5 of 6 · same day" },
      { d: 25, type: "upd", t: "1:50 pm: <b>a new line on the About page.</b> Done the same day.", tag: "Update 6 of 6 · same day" },
      { d: 30, type: "big", label: "Monthly", t: "<b>A short monthly visitor report.</b>", tag: "Visitor report", report: true },
    ]},
  };

  /* ---------- Sample site: clone into both frames ---------- */
  const tpl = $("#site-tpl");
  const vps = $$("[data-vp]");
  const sites = vps.map((vp) => {
    vp.appendChild(tpl.content.cloneNode(true));
    return vp.firstElementChild;
  });
  let page = "home";
  let flags = {};
  let planId = null;

  const pageOK = (p, f) => (p === "home" || p === "services") || (p === "ceramic" && f.xpage) || (["gallery", "about", "contact", "privacy"].includes(p) && f.full);

  function goPage(p, keepScroll) {
    if (!pageOK(p, flags)) p = "home";
    page = p;
    sites.forEach((site, i) => {
      $$(".pg", site).forEach((pg) => { pg.hidden = pg.dataset.page !== p; });
      $$(".s-tab", site).forEach((t) => { if (t.dataset.go === p) t.setAttribute("aria-current", "page"); else t.removeAttribute("aria-current"); });
      const tabs = $(".s-tabs", site), cur = $(".s-tab[aria-current]", site);
      if (cur && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, cur.offsetLeft - tabs.offsetLeft - 16);
      if (!keepScroll) vps[i].scrollTop = 0;
    });
    $("[data-out=urlPath]").textContent = p === "home" ? "" : "/" + p;
  }

  function scrollToIn(sel, flash) {
    sites.forEach((site, i) => {
      const vp = vps[i];
      const el = $(sel, site);
      if (!el || el.closest("[hidden]")) return;
      const scale = vp._scale || 1;
      const head = sel === ".s-head" ? 0 : ($(".s-head", site).offsetHeight + 24);
      const top = (el.getBoundingClientRect().top - vp.getBoundingClientRect().top) / scale + vp.scrollTop - head;
      vp.scrollTo({ top: Math.max(0, top), behavior: calm() ? "auto" : "smooth" });
      if (flash && !calm()) { el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash"); }
    });
  }

  function evalIf(expr, f) { return expr.startsWith("!") ? !f[expr.slice(1)] : !!f[expr]; }

  function applySite(f, animate) {
    flags = f;
    sites.forEach((site) => {
      $$("[data-if]", site).forEach((el) => {
        const show = evalIf(el.dataset.if, f);
        const was = !el.hidden;
        el.hidden = !show;
        if (show && !was && animate) {
          if (!calm()) { el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop"); }
          el.classList.add("fresh");
          clearTimeout(el._fr); el._fr = setTimeout(() => el.classList.remove("fresh"), 2800);
        }
      });
    });
    const n = $$(".s-tab", sites[0]).filter((t) => !t.hidden).length;
    const pc = $("[data-out=pageCount]");
    const txt = n + (n === 1 ? " page" : " pages") + (f.full ? " + privacy" : "");
    if (animate && pc.textContent !== txt) { pc.classList.remove("fresh"); void pc.offsetWidth; pc.classList.add("fresh"); }
    pc.textContent = txt;
    goPage(page, true);
  }

  /* Wire each copy of the sample site */
  sites.forEach((site) => {
    site.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (go) { e.preventDefault(); goPage(go.dataset.go); return; }
      if (e.target.closest("[data-noop]")) { e.preventDefault(); return; }
      const send = e.target.closest("[data-demo-send]");
      if (send) { const m = $("[data-demo-msg]", send.parentElement); if (m) m.hidden = false; }
    });
    $$("[data-demo-form]", site).forEach((form) => form.addEventListener("submit", (e) => { e.preventDefault(); $("[data-demo-msg]", form).hidden = false; }));

    // Service picker (add-on)
    const PK = {
      wash: { name: "Maintenance Wash", base: 79, time: "1 hr", note: "Foam pre-wash, two-bucket hand wash, wheels and tires, streak-free glass." },
      inside: { name: "Interior Reset", base: 149, time: "2 hrs", note: "Vacuum, steam on seats and mats, dash and door cards wiped down, glass inside and out." },
      full: { name: "Full Detail", base: 229, time: "4 hrs", note: "The wash and the reset, plus a one-step polish and a sealant that lasts months." },
    };
    const picker = $(".s-picker", site);
    const ticket = $(".s-ticket", picker);
    picker.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pick]");
      if (!b) return;
      $$(`[data-pick="${b.dataset.pick}"]`, picker).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const v = +$('[data-pick="v"][aria-pressed="true"]', picker).dataset.val;
      const c = PK[$('[data-pick="c"][aria-pressed="true"]', picker).dataset.val];
      $("[data-pick-name]", picker).textContent = c.name;
      $("[data-pick-price]", picker).textContent = money(c.base + v);
      $("[data-pick-note]", picker).textContent = c.note;
      $("[data-pick-time]", picker).textContent = c.time;
      if (!calm()) { ticket.classList.remove("tick"); void ticket.offsetWidth; ticket.classList.add("tick"); }
    });

    // Request builder (add-on)
    const bld = $(".s-builder", site);
    const DAYS = { Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday" };
    bld.addEventListener("click", (e) => {
      const b = e.target.closest("[data-b]");
      if (!b) return;
      const k = b.dataset.b;
      if (k === "extra") b.setAttribute("aria-pressed", String(b.getAttribute("aria-pressed") !== "true"));
      else $$(`[data-b="${k}"]`, bld).forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      const val = (key) => $$(`[data-b="${key}"][aria-pressed="true"]`, bld).map((x) => x.textContent);
      const out = { vehicle: val("vehicle")[0], pkg: val("pkg")[0], extra: val("extra").join(", ") || "None", day: DAYS[val("day")[0]] };
      out.subject = `${out.pkg}, ${out.vehicle}`;
      Object.entries(out).forEach(([key, v]) => {
        const el = $(`[data-b-out="${key}"]`, bld);
        if (el.textContent !== v) {
          el.textContent = v;
          if (!calm() && el.tagName === "DD") { el.classList.remove("chg"); void el.offsetWidth; el.classList.add("chg"); }
        }
      });
      $("[data-demo-msg]", bld).hidden = true;
    });

    // Drag-to-scroll review row (mouse); touch scrolls natively. No arrow buttons.
    $$("[data-drag]", site).forEach((row) => {
      let x0 = 0, s0 = 0, down = false, moved = false;
      row.addEventListener("pointerdown", (e) => { if (e.pointerType !== "mouse") return; down = true; moved = false; x0 = e.clientX; s0 = row.scrollLeft; row.setPointerCapture(e.pointerId); });
      row.addEventListener("pointermove", (e) => { if (!down) return; const dx = e.clientX - x0; if (Math.abs(dx) > 3) { moved = true; row.classList.add("dragging"); } row.scrollLeft = s0 - dx / ((row.closest("[data-vp]") || {})._scale || 1); });
      const up = () => { down = false; row.classList.remove("dragging"); };
      row.addEventListener("pointerup", up); row.addEventListener("pointercancel", up);
      row.addEventListener("click", (e) => { if (moved) e.preventDefault(); }, true);
    });
  });

  const trackEl = $("[data-track]");
  const edge = () => trackEl.classList.toggle("at-end", trackEl.scrollLeft + trackEl.clientWidth >= trackEl.scrollWidth - 4);
  trackEl.addEventListener("scroll", edge, { passive: true });
  window.addEventListener("resize", edge);

  /* ---------- Frame scaling ---------- */
  const DESK = { w: 1280, h: 780 }, PHONE = { w: 390, h: 820 };
  function fit() {
    $$("[data-screen]").forEach((screen) => {
      const vp = $("[data-vp]", screen);
      const box = screen.dataset.screen === "desktop" ? DESK : PHONE;
      const w = screen.clientWidth;
      if (!w) return;
      const s = Math.min(1, w / box.w);
      vp._scale = s;
      vp.style.transform = `scale(${s})`;
      screen.style.height = Math.round(box.h * s) + "px";
    });
  }
  new ResizeObserver(fit).observe($(".frames"));
  window.addEventListener("resize", fit);

  // Phone / desktop toggle (shown under 1000px)
  const frames = $(".frames");
  $$("[data-view]").forEach((b) => b.addEventListener("click", () => {
    frames.dataset.viewMode = b.dataset.view;
    $$("[data-view]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    requestAnimationFrame(fit);
  }));

  /* ---------- Receipt ---------- */
  const shown = {};
  function tween(key, to, prefix) {
    const el = $(`[data-num="${key}"]`);
    const from = shown[key] ?? to;
    shown[key] = to;
    const render = (v) => { el.innerHTML = (prefix ? "<i>from</i>" : "") + money(Math.round(v)); };
    if (calm() || from === to) { render(to); return; }
    const t0 = performance.now(), dur = 520;
    el.parentElement.classList.remove("bump"); void el.offsetWidth; el.parentElement.classList.add("bump");
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      render(from + (to - from) * e);
      if (k < 1 && el._tw === step) requestAnimationFrame(step);
    };
    el._tw = step;
    requestAnimationFrame(step);
  }
  function setOut(key, val) { $$(`[data-out="${key}"]`).forEach((el) => { el.textContent = val; }); }

  /* ---------- What changed ---------- */
  function renderChanges(p) {
    setOut("changesKicker", p.kicker);
    setOut("changesTitle", p.title);
    const list = $("[data-out-list=changes]");
    list.innerHTML = "";
    list.classList.toggle("collapsed", p.changes.length > 4);
    const more = $("[data-more]");
    more.hidden = p.changes.length <= 4;
    more.setAttribute("aria-expanded", "false");
    more.textContent = `Show all ${p.changes.length}`;
    p.changes.forEach((c, i) => {
      const li = document.createElement("li");
      if (c.cls) li.className = c.cls;
      li.style.setProperty("--i", i);
      li.innerHTML = `<p class="ch-t"></p>${c.d ? '<p class="ch-d"></p>' : ""}`;
      li.querySelector(".ch-t").textContent = c.t;
      if (c.d) li.querySelector(".ch-d").textContent = c.d;
      if (c.go) {
        const b = document.createElement("button");
        b.type = "button"; b.className = "ch-go"; b.textContent = "Show me";
        b.setAttribute("aria-label", "Show " + c.t + " in the preview");
        b.addEventListener("click", () => {
          goPage(c.go[0]);
          requestAnimationFrame(() => scrollToIn(c.go[1], true));
          $(".stage").scrollIntoView({ behavior: calm() ? "auto" : "smooth", block: "start" });
        });
        li.appendChild(b);
      }
      list.appendChild(li);
    });
  }

  /* ---------- Behind the scenes ---------- */
  const careEl = $(".care");
  const cal = $("[data-cal]"), feed = $("[data-feed]");
  let timer = null, careMode = "none", careVisible = false, played = false;
  function stopMonth() { clearTimeout(timer); timer = null; }
  function buildMonth(mode) {
    const m = MONTH[mode];
    $("[data-allow]").textContent = m.allow;
    $("[data-used]").textContent = "0";
    cal.innerHTML = ["M", "T", "W", "T", "F", "S", "S"].map((d) => `<span class="dow">${d}</span>`).join("");
    for (let d = 1; d <= 30; d++) {
      const ev = m.events.find((e) => e.d === d && e.type !== "sys" && !e.label);
      const we = (d - 1) % 7 >= 5;
      cal.insertAdjacentHTML("beforeend", `<span class="d${we ? " we" : ""}" data-d="${d}">${d}${ev ? `<i class="t-${ev.type}"></i>` : ""}</span>`);
    }
    feed.innerHTML = m.events.map((e, i) => `<li class="t-${e.type}" data-ev="${i}"><span class="f-day">${e.label || "Day " + e.d}</span><div><p class="f-t">${e.t}</p><span class="f-tag">${e.tag}</span>${e.report ? '<div class="f-report" aria-hidden="true"><span style="height:40%"></span><span style="height:62%"></span><span style="height:48%"></span><span style="height:80%"></span><span style="height:70%"></span><span style="height:100%"></span></div>' : ""}</div></li>`).join("");
    $$(".on-chip").forEach((c) => c.classList.remove("on"));
  }
  function showDay(mode, d) {
    const m = MONTH[mode];
    $$(".d", cal).forEach((c) => { const n = +c.dataset.d; c.classList.toggle("past", n <= d); c.classList.toggle("now", n === d && d < 30); });
    let used = 0;
    m.events.forEach((e, i) => {
      const li = $(`[data-ev="${i}"]`, feed);
      const on = e.d <= d;
      if (on && !li.classList.contains("lit")) { li.classList.add("lit", "just"); setTimeout(() => li.classList.remove("just"), 500); }
      if (!on) li.classList.remove("lit");
      if (on && e.type === "upd") used++;
    });
    $("[data-used]").textContent = used;
    if (d >= 1) $$(".on-chip").forEach((c, i) => setTimeout(() => c.classList.add("on"), calm() ? 0 : i * 120));
  }
  function playMonth() {
    stopMonth();
    if (careMode === "none") return;
    buildMonth(careMode);
    played = true;
    if (calm()) { showDay(careMode, 30); return; }
    let d = 0;
    const tick = () => { d++; showDay(careMode, d); if (d < 30) timer = setTimeout(tick, 210); };
    timer = setTimeout(tick, 300);
  }
  function setCare(mode, title) {
    careMode = mode;
    careEl.dataset.care = mode;
    stopMonth();
    $("[data-nocare]").hidden = mode !== "none";
    $("[data-month]").hidden = mode === "none";
    $("[data-replay]").hidden = mode === "none";
    setOut("careTitle", title);
    if (mode === "none") return;
    buildMonth(mode);
    played = false;
    if (careVisible) playMonth();
  }
  new IntersectionObserver((ents) => {
    ents.forEach((en) => { careVisible = en.isIntersecting; if (careVisible && !played && careMode !== "none") playMonth(); });
  }, { threshold: 0.25 }).observe(careEl);
  $("[data-replay]").addEventListener("click", playMonth);

  /* ---------- Comparison table ---------- */
  const T = true, F = false;
  // "~" = muted text (available but not part of this option)
  const ROWS = [
    ["grp", "The build"],
    ["Paid once", "$350", "from $650", "$350", "$350", "$750", "from $1,050", "$750"],
    ["Monthly", F, F, "$39", "$79", F, F, "$79"],
    ["First-year total", "$350", "from $650", "$818", "$1,298", "$750", "from $1,050", "$1,698"],
    ["Pages", "1–2", "1–2 + 1 extra", "1–2", "1–2", "3–5", "3–5", "3–5"],
    ["Tap-to-call, map, contact form", T, T, T, T, T, T, T],
    ["Copy written for you", T, T, T, T, T, T, T],
    ["Booking or ordering services", "1", "1", "1", "1", "Up to 2", "Up to 2", "Up to 2"],
    ["Photo gallery", F, F, F, F, T, T, T],
    ["Privacy notice page", F, F, F, F, T, T, T],
    ["Business email setup", "~Add-on, $50", "~Add-on, $50", "~Add-on, $50", "~Add-on, $50", T, T, T],
    ["Google setup", "Basic", "Basic", "Basic", "Basic", "Fuller tidy-up", "Fuller tidy-up", "Fuller tidy-up"],
    ["Rounds of changes", "2", "2", "2", "2", "3", "3", "3"],
    ["Build time", "About 1 week", "About 1 week", "About 1 week", "About 1 week", "2–3 weeks", "2–3 weeks", "2–3 weeks"],
    ["grp", "Add-ons (available on either plan)"],
    ["Small interactive piece", "~Available, from $150", "Included here, from $150", "~Available, from $150", "~Available, from $150", "~Available, from $150", "~Available, from $150", "~Available, from $150"],
    ["Extra page", "~Available, $150 each", "1 included here, $150", "~Available, $150 each", "~Available, $150 each", "~Available, $150 each", "~Available, $150 each", "~Available, $150 each"],
    ["Order or request builder", "~Available, from $300", "~Available, from $300", "~Available, from $300", "~Available, from $300", "~Available, from $300", "Included here, from $300", "~Available, from $300"],
    ["grp", "After launch"],
    ["Hosting", "~$0, set up in your own account at launch", "~$0, set up in your own account at launch", "Looked after for you", "Looked after for you", "~$0, set up in your own account at launch", "~$0, set up in your own account at launch", "Looked after for you"],
    ["SSL (the padlock)", "Free with the hosting", "Free with the hosting", "Free with the hosting", "Free with the hosting", "Free with the hosting", "Free with the hosting", "Free with the hosting"],
    ["Uptime checks & backups", F, F, T, T, F, F, T],
    ["Monthly contact-form test", F, F, T, T, F, F, T],
    ["Small updates a month", F, F, "2", "6", F, F, "6"],
    ["Replies", F, F, "Within 1 business day", "Same day, before 3 pm PT", F, F, "Same day, before 3 pm PT"],
    ["Quarterly seasonal refresh", F, F, F, T, F, F, T],
    ["Monthly visitor report", F, F, F, T, F, F, T],
    ["Google hours & photos kept in step", F, F, F, T, F, F, T],
  ];
  const CHECK = '<span class="ck" role="img" aria-label="Included"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3.5 8.4 2.8 2.8 6.2-6.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  const DASH = '<span class="no" aria-label="Not included">—</span>';
  function buildTable() {
    const tbl = $("[data-table]");
    const short = { "starter": ["Starter", "$350"], "starter-addons": ["+ add-ons", "from $650"], "starter-care": ["+ Care", "$350 + $39/mo"], "starter-care-plus": ["+ Care Plus", "$350 + $79/mo"], "full": ["Full site", "$750"], "full-addons": ["Full + add-ons", "from $1,050"], "full-care-plus": ["Full + Care Plus", "$750 + $79/mo"] };
    let h = '<thead><tr><th scope="col"><span class="sr">Feature</span></th>';
    ORDER.forEach((id, i) => { h += `<th scope="col" data-col="${i}"><button type="button" class="col-btn" data-pick-plan="${id}">${short[id][0]}<small>${short[id][1]}</small></button></th>`; });
    h += "</tr></thead><tbody>";
    ROWS.forEach((r) => {
      if (r[0] === "grp") { h += `<tr class="grp"><th scope="colgroup" colspan="8"><span class="grp-l">${r[1]}</span></th></tr>`; return; }
      const vals = r.slice(1);
      const same = vals.every((v) => v === vals[0]);
      h += `<tr${same ? ' class="same"' : ""}><th scope="row">${r[0]}</th>`;
      vals.forEach((v, i) => {
        const muted = typeof v === "string" && v.startsWith("~");
        const cls = [typeof v === "string" ? "txt" : "", muted ? "muted" : "", !same && !muted && v !== vals[0] ? "diff" : ""].filter(Boolean).join(" ");
        h += `<td data-col="${i}" class="${cls}">${v === true ? CHECK : v === false ? DASH : muted ? v.slice(1) : v}</td>`;
      });
      h += "</tr>";
    });
    tbl.innerHTML = h + "</tbody>";
    tbl.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pick-plan]");
      if (!b) return;
      location.hash = b.dataset.pickPlan;
      if (!phone()) $(".receipt-wrap").scrollIntoView({ behavior: calm() ? "auto" : "smooth" });
    });
  }
  function markTable(id) {
    const col = String(ORDER.indexOf(id));
    $$("[data-table] [data-col]").forEach((c) => c.classList.toggle("on", c.dataset.col === col));
    $$("[data-pick-plan]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.pickPlan === id)));
    const sc = $(".table-scroll"), th = $(`[data-table] thead th[data-col="${col}"]`), lab = $("[data-table] thead th");
    if (sc.scrollWidth > sc.clientWidth && th) sc.scrollLeft = Math.max(0, th.offsetLeft - lab.offsetWidth - (+col ? th.offsetWidth * 0.5 : 0));
  }

  /* Phones: after a tap, bring "What changed" up under the tiles */
  function toChanges() {
    if (!phone()) return;
    const c = $(".changes"), bar = headH() + $("#plans").offsetHeight;
    const top = c.getBoundingClientRect().top;
    if (top < bar || top > innerHeight * 0.45) window.scrollTo({ top: scrollY + top - bar - 10, behavior: calm() ? "auto" : "smooth" });
  }
  $$(".tile").forEach((t) => t.addEventListener("click", () => { if (t.dataset.plan === planId) toChanges(); }));

  /* ---------- Apply a plan ---------- */
  function apply(id, initial) {
    if (!PLANS[id]) { if (planId) return; id = "starter"; }
    if (id === planId) return;
    const prev = planId;
    planId = id;
    const p = PLANS[id];

    $$(".tile").forEach((t) => {
      const on = t.dataset.plan === id;
      if (on) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current");
      if (on) {
        const track = t.parentElement;
        if (track.scrollWidth > track.clientWidth) {
          const left = t.offsetLeft - (track.clientWidth - t.offsetWidth) / 2;
          track.scrollTo({ left, behavior: calm() || initial ? "auto" : "smooth" });
        }
      }
    });

    setOut("name", p.name);
    setOut("fit", p.fit);
    tween("once", p.once, p.from);
    tween("monthly", p.monthly, false);
    tween("year", p.once + 12 * p.monthly, p.from);
    setOut("onceNote", p.from ? "add-on prices are “from” prices" : "one invoice, no deposit");
    setOut("monthlyNote", p.monthly ? "month to month, from launch day" : "no monthly bill");
    setOut("yearNote", p.monthly ? `${money(p.once)} + 12 × ${money(p.monthly)}` : "build only, plus the domain");
    const bump = (key, val) => { const el = $(`[data-out="${key}"]`); if (el.textContent !== val && !initial && !calm()) { el.parentElement.classList.remove("bump"); void el.offsetWidth; el.parentElement.classList.add("bump"); } el.textContent = val; };
    bump("build", p.build);
    bump("rounds", p.rounds);
    bump("pages", typeof p.pagesFrom === "number" ? `${p.pagesFrom} → ${p.pagesN}` : String(p.pagesN));
    setOut("pagesNote", (typeof p.pagesFrom === "number" ? "in this sample · " : "in this sample · ") + p.pagesNote);
    setOut("addsK", id === "starter" ? "What Starter includes" : p.kicker.replace("Compared with", "What this adds over"));
    const adds = $("[data-out-list=adds]");
    adds.innerHTML = "";
    p.adds.forEach((t, i) => { const li = document.createElement("li"); li.textContent = t; li.style.setProperty("--i", i); if (t.startsWith("+")) li.className = "plus"; adds.appendChild(li); });
    const gh = $("[data-out-href=ghost]");
    gh.setAttribute("href", p.site.full ? "#full-care-plus" : "#starter-care");
    gh.innerHTML = (p.site.full ? "See a month on Full site + Care Plus" : "See a month on Starter + Care") + ' <span aria-hidden="true">→</span>';

    applySite(p.site, !initial);
    renderChanges(p);
    setCare(p.care, p.care === "none" ? "After launch, with no Care" : p.care === "care" ? "A sample month on Care, $39" : "A sample month on Care Plus, $79");
    markTable(id);
    if (!initial) document.title = `${p.name} | Compare plans | Canyon Wake Web Design`;

    if (!initial) toChanges();
    if (!initial && p.focus && prev) {
      goPage(p.focus[0]);
      setTimeout(() => scrollToIn(p.focus[1], true), calm() ? 0 : 260);
    } else if (!initial) {
      sites.forEach((s, i) => vps[i].scrollTo({ top: 0, behavior: calm() ? "auto" : "smooth" }));
    }
  }

  function fromHash() { return decodeURIComponent(location.hash.replace(/^#/, "")); }
  window.addEventListener("hashchange", () => apply(fromHash(), false));

  buildTable();
  $(".ghost-cal").innerHTML = Array.from({ length: 28 }, (_, i) => `<span${[2, 14, 21].includes(i) ? ' class="g-dot"' : ""}></span>`).join("");
  $("[data-more]").addEventListener("click", (e) => {
    const list = $("[data-out-list=changes]");
    const open = list.classList.toggle("collapsed") === false;
    e.currentTarget.setAttribute("aria-expanded", String(open));
    e.currentTarget.textContent = open ? "Show fewer" : `Show all ${list.children.length}`;
  });
  fit();
  apply(fromHash(), true);
  edge();
})();
