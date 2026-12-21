// a clickable Canopy demo for the Alley Apparel case study. it's a small
// copy of the real app's main jobs, running on made-up data in the browser:
// nothing is sent anywhere and a reload starts it fresh. the phone on the
// left is Canopy, the panel on the right is the store, and both read the same
// stock, so a change in one shows in the other straight away, like the real
// thing. the security policy blocks inline styles and scripts, so everything
// here is classes and event listeners
(function () {
  "use strict";

  const SIZES = ["M", "L", "XL"];
  const LOW = 2; // two or fewer left counts as running low
  const LEAD_DAYS = 21; // the supplier's delivery time
  const KEEP_DAYS = 28; // days of stock to keep on hand
  const REASONS = [
    ["received", "Received", 1],
    ["trademe", "Sold on Trade Me", -1],
    ["person", "Sold in person", -1],
    ["damaged", "Damaged", -1],
    ["stocktake", "Stocktake", 0]
  ];

  const h = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const money = cents => "$" + (cents / 100).toFixed(2);

  // made-up stock and sales speed (pairs a week) for each size
  function freshState() {
    const styles = [
      ["pp", "Purple Peacock", "purple", [4, 2, 0], [1.2, 1.0, 0.6]],
      ["rp", "Red Patchwork", "red", [3, 5, 2], [0.8, 1.1, 0.5]],
      ["gp", "Green Peacock", "green", [6, 4, 3], [0.6, 0.7, 0.4]],
      ["be", "Blue Elephant", "blue", [1, 3, 2], [1.4, 1.2, 0.7]],
      ["wp", "White Paisley", "white", [5, 0, 1], [0.5, 0.9, 0.5]],
      ["bd", "Black Diamond", "black", [2, 6, 4], [0.9, 0.8, 0.6]]
    ].map(([id, name, tone, counts, speed]) => ({ id, name, tone, price: 2599, stock: { M: counts[0], L: counts[1], XL: counts[2] }, speed: { M: speed[0], L: speed[1], XL: speed[2] } }));
    return {
      styles,
      history: [
        { style: "rp", size: "L", change: -1, after: 5, why: "Website order AA-1042", ago: "2h" },
        { style: "pp", size: "XL", change: -1, after: 0, why: "Sold on Trade Me", ago: "5h" },
        { style: "gp", size: "M", change: 4, after: 6, why: "Received, D-0405", ago: "2d" }
      ],
      orders: [
        { id: "AA-1043", who: "Mia R.", lines: [["be", "M"]], status: "pack", tracking: "" },
        { id: "AA-1042", who: "Sam T.", lines: [["rp", "L"], ["gp", "XL"]], status: "pack", tracking: "" },
        { id: "AA-1039", who: "Jess K.", lines: [["bd", "L"]], status: "posted", tracking: "EG204118377NZ" }
      ],
      nextOrder: 1044,
      deliveries: [
        { id: "D-0412", status: "expected", lines: [["pp", "XL", 3, 3], ["wp", "L", 4, 4], ["be", "M", 3, 3]] }
      ],
      nextDelivery: 413,
      screen: "today",
      styleId: null,
      sheet: null, // the adjust sheet: { size, change, reason }
      shopStyle: "pp",
      shopSize: null,
      toast: null,
      undo: null,
      picked: {}
    };
  }

  function mount(root) {
    if (root.dataset.ready) return;
    root.dataset.ready = "1";
    let s = freshState();
    let toastTimer = 0;

    const style = id => s.styles.find(x => x.id === id);
    const level = n => (n === 0 ? "out" : n <= LOW ? "low" : "ok");
    const onTheWay = () => s.deliveries.filter(d => d.status === "expected").reduce((t, d) => t + d.lines.reduce((a, l) => a + l[2], 0), 0);
    const toPack = () => s.orders.filter(o => o.status !== "posted");
    const lowSizes = () => s.styles.reduce((t, st) => t + SIZES.filter(z => st.stock[z] <= LOW).length, 0);

    root.innerHTML = `
      <p class="cd-note">An interactive demo with made-up data. Tap around: change stock, buy a pair in the store, pack orders, count in a delivery. It all runs in your browser.</p>
      <div class="cd-stage">
        <div class="cd-phone">
          <div class="cd-screen"></div>
          <div class="cd-toast" role="status"></div>
          <nav class="cd-tabs" aria-label="Canopy demo tabs"></nav>
        </div>
        <section class="cd-shop" aria-label="The store, live"></section>
      </div>
      <button type="button" class="cd-reset">Start the demo again</button>`;
    const screen = root.querySelector(".cd-screen");
    const tabs = root.querySelector(".cd-tabs");
    const shop = root.querySelector(".cd-shop");
    const toastEl = root.querySelector(".cd-toast");

    // every stock change goes through here, like the one database function
    // the real app uses: it writes the history and the count together
    function move(styleId, size, change, why) {
      const st = style(styleId);
      const after = st.stock[size] + change;
      if (after < 0) return false;
      st.stock[size] = after;
      s.history.unshift({ style: styleId, size, change, after, why, ago: "now" });
      return true;
    }

    function toast(text, undo) {
      s.toast = text;
      s.undo = undo || null;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { s.toast = null; s.undo = null; drawToast(); }, undo ? 10000 : 4000);
      drawToast();
    }

    function drawToast() {
      toastEl.innerHTML = s.toast ? `<span>${h(s.toast)}</span>${s.undo ? '<button type="button" data-act="undo">Undo</button>' : ""}` : "";
      toastEl.classList.toggle("on", !!s.toast);
    }

    function cells(st) {
      return SIZES.map(z => `<span class="cd-cell cd-${level(st.stock[z])}"><b>${z}</b>${st.stock[z]}</span>`).join("");
    }

    function head(title, sub, back) {
      return `<header class="cd-head">${back ? `<button type="button" class="cd-back" data-go="${back}">Back</button>` : ""}<p>${h(sub)}</p><h3 tabindex="-1">${h(title)}</h3></header>`;
    }

    const views = {
      today() {
        const recent = s.history.slice(0, 4).map(m => `<li><span>${h(style(m.style).name)} ${m.size}</span><span>${h(m.why)}</span><b class="${m.change < 0 ? "cd-minus" : "cd-plus"}">${m.change > 0 ? "+" : ""}${m.change}</b></li>`).join("");
        return head("Today", "Monday", "") + `<div class="cd-body">
          <div class="cd-cards">
            <button type="button" class="cd-card" data-go="orders"><b>${toPack().length}</b><span>Orders to pack</span></button>
            <button type="button" class="cd-card${lowSizes() ? " cd-warn" : ""}" data-go="stock"><b>${lowSizes()}</b><span>Sizes low or sold out</span></button>
            <button type="button" class="cd-card" data-go="delivery"><b>${onTheWay()}</b><span>Pairs on the way</span></button>
            <button type="button" class="cd-card" data-go="reorder"><b>${suggestions().length}</b><span>Sizes to reorder</span></button>
          </div>
          <h4>Latest stock moves</h4><ul class="cd-list cd-moves">${recent}</ul></div>`;
      },
      stock() {
        const rows = s.styles.map(st => `<li><button type="button" class="cd-row" data-style="${st.id}"><span class="cd-name"><i class="cd-tone cd-${st.tone}"></i>${h(st.name)}</span><span class="cd-cells">${cells(st)}</span></button></li>`).join("");
        return head("Stock", `${s.styles.reduce((t, st) => t + SIZES.reduce((a, z) => a + st.stock[z], 0), 0)} pairs on the shop`, "") + `<div class="cd-body"><ul class="cd-list">${rows}</ul></div>`;
      },
      style() {
        const st = style(s.styleId);
        const sizes = SIZES.map(z => `<li class="cd-size"><span><b>${z}</b> <span class="cd-cell cd-${level(st.stock[z])}">${st.stock[z]}</span>${st.stock[z] === 0 ? " Sold out" : st.stock[z] <= LOW ? " Running low" : ""}</span><button type="button" class="cd-btn" data-adjust="${z}">Change</button></li>`).join("");
        const hist = s.history.filter(m => m.style === st.id).slice(0, 5).map(m => `<li><span>${m.size} · ${h(m.why)}</span><span>${m.ago}</span><b class="${m.change < 0 ? "cd-minus" : "cd-plus"}">${m.change > 0 ? "+" : ""}${m.change} → ${m.after}</b></li>`).join("") || "<li><span>No changes yet</span></li>";
        return head(st.name, `${money(st.price)} · launch price`, "stock") + `<div class="cd-body"><ul class="cd-list">${sizes}</ul><h4>History</h4><ul class="cd-list cd-moves">${hist}</ul></div>` + (s.sheet ? sheet(st) : "");
      },
      orders() {
        const line = o => o.lines.map(([id, z]) => `${h(style(id).name)} ${z}`).join(", ");
        const pack = toPack().map(o => `<li class="cd-order"><div><b>${o.id}</b> ${h(o.who)}<br><span>${line(o)}</span></div>${o.status === "pack" ? `<button type="button" class="cd-btn" data-pack="${o.id}">Packed</button>` : `<button type="button" class="cd-btn cd-main" data-post="${o.id}">Posted</button>`}</li>`).join("") || '<li class="cd-empty">All packed. Nice.</li>';
        const posted = s.orders.filter(o => o.status === "posted").slice(0, 3).map(o => `<li class="cd-order"><div><b>${o.id}</b> ${h(o.who)}<br><span>NZ Post ${o.tracking}</span></div><span class="cd-tag">Posted</span></li>`).join("");
        return head("Orders", "To pack today, post by 1 pm", "") + `<div class="cd-body"><ul class="cd-list">${pack}</ul><h4>Posted</h4><ul class="cd-list">${posted}</ul></div>`;
      },
      more() {
        return head("More", "Canopy", "") + `<div class="cd-body"><ul class="cd-list">
          <li><button type="button" class="cd-row" data-go="delivery"><span>Record a delivery</span><span>${onTheWay()} on the way</span></button></li>
          <li><button type="button" class="cd-row" data-go="reorder"><span>Reorder suggestions</span><span>${suggestions().length} sizes</span></button></li>
        </ul></div>`;
      },
      delivery() {
        const d = s.deliveries.find(x => x.status === "expected");
        if (!d) return head("Deliveries", "From the makers", "more") + '<div class="cd-body"><p class="cd-empty">Nothing on the way. Start one from Reorder suggestions.</p></div>';
        const rows = d.lines.map(([id, z, exp, got], i) => `<li class="cd-size"><span><b>${h(style(id).name)} ${z}</b><br><span class="${got < exp ? "cd-short" : ""}">${got} of ${exp}</span></span><span class="cd-step"><button type="button" data-count="${i}" data-by="-1" aria-label="One less ${h(style(id).name)} ${z}">−</button><button type="button" data-count="${i}" data-by="1" aria-label="One more ${h(style(id).name)} ${z}">+</button></span></li>`).join("");
        const short = d.lines.filter(l => l[3] < l[2]).length;
        return head(`Delivery ${d.id}`, "Count each size as it comes in", "more") + `<div class="cd-body"><ul class="cd-list">${rows}</ul>
          ${short ? `<p class="cd-warnline">${short} size${short > 1 ? "s" : ""} short. They'll be chased with the supplier.</p>` : ""}
          <button type="button" class="cd-btn cd-main cd-wide" data-receive="${d.id}">Record delivery</button></div>`;
      },
      reorder() {
        const list = suggestions();
        const rows = list.map(r => `<li class="cd-size"><label><input type="checkbox" data-pick="${r.key}"${s.picked[r.key] !== false ? " checked" : ""}> <b>${h(r.name)} ${r.size}</b><br><span>${r.stock ? `${r.stock} left · about ${r.days} days of sales` : "Sold out"}</span></label><b>+${r.qty}</b></li>`).join("") || '<li class="cd-empty">Nothing to reorder right now.</li>';
        return head("Reorder", `From 8 weeks of sales, ${LEAD_DAYS} day delivery`, "more") + `<div class="cd-body"><ul class="cd-list">${rows}</ul>
          ${list.length ? '<button type="button" class="cd-btn cd-main cd-wide" data-startpo="1">Start a supplier order</button>' : ""}</div>`;
      }
    };

    // how many to order so stock lasts the delivery time plus the days to keep
    function suggestions() {
      const coming = {};
      s.deliveries.filter(d => d.status === "expected").forEach(d => d.lines.forEach(([id, z, exp]) => { coming[id + z] = (coming[id + z] || 0) + exp; }));
      const out = [];
      s.styles.forEach(st => SIZES.forEach(z => {
        const perDay = st.speed[z] / 7;
        const need = Math.ceil(perDay * (LEAD_DAYS + KEEP_DAYS));
        const have = st.stock[z] + (coming[st.id + z] || 0);
        if (need > have) out.push({ key: st.id + z, id: st.id, name: st.name, size: z, stock: st.stock[z], days: Math.round(st.stock[z] / perDay), qty: need - have });
      }));
      return out.sort((a, b) => a.days - b.days);
    }

    function sheet(st) {
      const sh = s.sheet;
      const now = st.stock[sh.size];
      const stocktake = sh.reason === "stocktake";
      const after = stocktake ? sh.count : now + sh.change;
      const bad = after < 0;
      const same = after === now;
      const chips = REASONS.map(([k, label]) => `<button type="button" class="cd-chip${sh.reason === k ? " on" : ""}" aria-pressed="${sh.reason === k}" data-reason="${k}">${label}</button>`).join("");
      return `<div class="cd-sheet" role="group" aria-label="Change ${h(st.name)} ${sh.size}">
        <h4>${h(st.name)} ${sh.size}</h4>
        <div class="cd-chips">${chips}</div>
        <div class="cd-nca">
          <div><span>Now</span><b>${now}</b></div>
          <div><span>${stocktake ? "Counted" : "Change"}</span><span class="cd-step"><button type="button" data-by="-1" aria-label="Less">−</button><b>${stocktake ? sh.count : (sh.change > 0 ? "+" : "") + sh.change}</b><button type="button" data-by="1" aria-label="More">+</button></span></div>
          <div><span>After</span><b class="${bad ? "cd-minus" : ""}">${after}</b></div>
        </div>
        ${bad ? '<p class="cd-warnline">Can\'t go below 0.</p>' : ""}
        <div class="cd-sheetbtns"><button type="button" class="cd-btn" data-sheet="cancel">Cancel</button><button type="button" class="cd-btn cd-main" data-sheet="save"${bad || same ? " disabled" : ""}>Save</button></div>
      </div>`;
    }

    function drawTabs() {
      const on = { style: "stock", delivery: "more", reorder: "more" }[s.screen] || s.screen;
      tabs.innerHTML = [["today", "Today"], ["stock", "Stock"], ["orders", "Orders"], ["more", "More"]]
        .map(([k, label]) => `<button type="button" data-go="${k}"${on === k ? ' aria-current="page"' : ""}>${label}${k === "orders" && toPack().length ? `<i>${toPack().length}</i>` : ""}</button>`).join("");
    }

    function drawShop() {
      const st = style(s.shopStyle);
      const pick = s.shopSize;
      const opts = s.styles.map(x => `<option value="${x.id}"${x.id === st.id ? " selected" : ""}>${h(x.name)}</option>`).join("");
      const sizes = SIZES.map(z => {
        const n = st.stock[z];
        return `<button type="button" class="cd-shopsize${pick === z ? " on" : ""}" data-shopsize="${z}" aria-pressed="${pick === z}"${n === 0 ? " disabled" : ""}><b>${z}</b><span>${n === 0 ? "Sold out" : n + " in stock"}</span></button>`;
      }).join("");
      shop.innerHTML = `
        <p class="cd-shoplabel">The store, live</p>
        <label class="cd-shoppick">Style <select data-shopstyle="1">${opts}</select></label>
        <div class="cd-swatch cd-${st.tone}" aria-hidden="true"></div>
        <p class="cd-shopname">${h(st.name)} harem pants</p>
        <p class="cd-price">${money(st.price)} <span>Launch price</span></p>
        <div class="cd-shopsizes" role="group" aria-label="Size">${sizes}</div>
        <button type="button" class="cd-btn cd-main cd-wide" data-buy="1"${pick && st.stock[pick] > 0 ? "" : " disabled"}>Buy one</button>
        <p class="cd-shopnote">The store and Canopy read the same stock, so a change on either side shows on the other straight away.</p>`;
    }

    function draw(focus) {
      screen.innerHTML = views[s.screen]();
      screen.dataset.screen = s.screen;
      drawTabs();
      drawShop();
      drawToast();
      if (focus) {
        const target = screen.querySelector(s.sheet ? ".cd-sheet .cd-chip.on" : ".cd-head h3");
        if (target) target.focus({ preventScroll: true });
      }
    }

    function go(screenName) {
      s.screen = screenName;
      s.sheet = null;
      screen.scrollTop = 0;
      draw(true);
    }

    root.addEventListener("change", function (e) {
      const t = e.target;
      if (t.matches("[data-shopstyle]")) { s.shopStyle = t.value; s.shopSize = null; drawShop(); root.querySelector("[data-shopstyle]").focus(); }
      if (t.matches("[data-pick]")) { s.picked[t.dataset.pick] = t.checked; }
    });

    root.addEventListener("click", function (e) {
      const b = e.target.closest("button");
      if (!b || !root.contains(b) || b.disabled) return;
      const d = b.dataset;

      if (b.classList.contains("cd-reset")) { s = freshState(); clearTimeout(toastTimer); draw(false); return; }
      if (d.go !== undefined) { go(d.go); return; }
      if (d.style) { s.styleId = d.style; go("style"); return; }
      if (d.adjust) { s.sheet = { size: d.adjust, change: 1, reason: "received", count: style(s.styleId).stock[d.adjust] }; draw(true); return; }
      if (d.reason) {
        s.sheet.reason = d.reason;
        const dir = REASONS.find(r => r[0] === d.reason)[2];
        if (dir && Math.sign(s.sheet.change) !== dir) s.sheet.change = dir;
        draw(false);
        screen.querySelector(`[data-reason="${d.reason}"]`).focus();
        return;
      }
      if (d.by && s.sheet && b.closest(".cd-sheet")) {
        if (s.sheet.reason === "stocktake") s.sheet.count = Math.max(0, s.sheet.count + Number(d.by));
        else s.sheet.change += Number(d.by);
        draw(false);
        const again = screen.querySelector(`.cd-sheet [data-by="${d.by}"]`);
        if (again) again.focus();
        return;
      }
      if (d.sheet === "cancel") { s.sheet = null; draw(true); return; }
      if (d.sheet === "save") {
        const st = style(s.styleId);
        const sh = s.sheet;
        const change = sh.reason === "stocktake" ? sh.count - st.stock[sh.size] : sh.change;
        const label = REASONS.find(r => r[0] === sh.reason)[1];
        if (move(st.id, sh.size, change, label)) {
          s.sheet = null;
          draw(true);
          toast(`${st.name} ${sh.size}: ${change > 0 ? "+" : ""}${change}, now ${st.stock[sh.size]}`, { style: st.id, size: sh.size, change });
        }
        return;
      }
      if (d.act === "undo" && s.undo) {
        const u = s.undo;
        move(u.style, u.size, -u.change, "Undo");
        s.toast = null; s.undo = null;
        draw(false);
        toast("Undone");
        return;
      }
      if (d.pack) { s.orders.find(o => o.id === d.pack).status = "packed"; draw(false); toast(`${d.pack} packed`); return; }
      if (d.post) {
        const o = s.orders.find(x => x.id === d.post);
        o.status = "posted";
        o.tracking = "EG" + (204118400 + s.nextOrder * 7) + "NZ";
        draw(false);
        toast(`${o.id} posted. Tracking saved`);
        return;
      }
      if (d.count !== undefined) {
        const line = s.deliveries.find(x => x.status === "expected").lines[Number(d.count)];
        line[3] = Math.max(0, line[3] + Number(d.by));
        draw(false);
        const again = screen.querySelector(`[data-count="${d.count}"][data-by="${d.by}"]`);
        if (again) again.focus();
        return;
      }
      if (d.receive) {
        const dl = s.deliveries.find(x => x.id === d.receive);
        dl.lines.forEach(([id, z, , got]) => { if (got) move(id, z, got, "Received, " + dl.id); });
        const short = dl.lines.filter(l => l[3] < l[2]).length;
        dl.status = "arrived";
        go("today");
        toast(`${dl.id} recorded, all at once${short ? `. ${short} short, being chased` : ""}`);
        return;
      }
      if (d.startpo) {
        const lines = suggestions().filter(r => s.picked[r.key] !== false).map(r => [r.id, r.size, r.qty, r.qty]);
        if (!lines.length) { toast("Tick at least one size"); return; }
        const id = "D-0" + s.nextDelivery++;
        s.deliveries.push({ id, status: "expected", lines });
        s.picked = {};
        go("delivery");
        toast(`Supplier order ${id} started`);
        return;
      }
      if (d.shopsize) { s.shopSize = d.shopsize; drawShop(); shop.querySelector(`[data-shopsize="${d.shopsize}"]`).focus(); return; }
      if (d.buy) {
        const st = style(s.shopStyle);
        const id = "AA-" + s.nextOrder++;
        if (!move(st.id, s.shopSize, -1, "Website order " + id)) return;
        s.orders.unshift({ id, who: "You", lines: [[st.id, s.shopSize]], status: "pack", tracking: "" });
        if (st.stock[s.shopSize] === 0) s.shopSize = null;
        draw(false);
        toast(`New website order ${id}`);
        shop.querySelector("[data-buy]").focus();
      }
    });

    draw(false);
  }

  window.CanopyDemo = { mount };
})();
