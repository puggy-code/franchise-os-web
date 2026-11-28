/* Control board tab for Channel Control (Jack 2026-11-28, main session: "control board for every single function. marketing, hiring, app
   features, texting, all pieces of the puzzle. search ... download ... attach unbuilt or needs work to the items we aren't ready to ship").
   One list from control_board() (2480): every organizations switch, every marketing/hiring channel, the J1126-2 owner cards, every FOS
   function and web page, every Mac agent and every unbuilt queue item, by area, each tagged Shipped / Ready / Built / Needs work / Unbuilt.
   Switches: owner only (set_control, logged). A plain switch or channel flips for real. A card or build item records your OK ("Approved");
   a builder then finishes the go-live and marks it Live. test_mode and charges_frozen ask you to type CUTOVER first.
   Download: the filtered list as a CSV file. Managers see everything read-only. */
(function () {
  var AREAS = ["marketing", "hiring", "texting", "customers", "operations", "training", "money", "app", "security", "systems"];
  var AREA_NAME = { marketing: "Marketing", hiring: "Hiring", texting: "Texting", customers: "Customers + booking", operations: "Operations",
                    training: "Training", money: "Money", app: "App + pages", security: "Security", systems: "Systems + Mac agents" };
  var READY = { shipped: ["Shipped", "#e6f4ea", "#157347"], ready: ["Ready, waits on you", "#e8f0fe", "#0A47A8"], built: ["Built", "#eef0f4", "#3c4350"],
                needs_work: ["Needs work", "#fde9dc", "#a2470d"], unbuilt: ["Unbuilt", "#FFED00", "#10151E"] };
  var SOURCE = { card: "Owner card", switch: "Switch", channel: "Channel", fos_function: "App function", web_page: "Web page", mac_agent: "Mac agent", queue: "Queue item" };
  var CUTOVER_KEYS = { test_mode: 1, charges_frozen: 1, lockout_customer_texts: 1 };
  var S = { rows: [], q: "", ready: "notready", area: "all", source: "all", busy: {} };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function isOn(r) { return r.state === "on" || r.state === "approved" || r.state === "live"; }
  function match(r) {
    if (S.area !== "all" && r.area !== S.area) return false;
    if (S.source !== "all" && r.source !== S.source) return false;
    if (S.ready === "notready" && !(r.readiness === "needs_work" || r.readiness === "unbuilt")) return false;
    if (S.ready !== "all" && S.ready !== "notready" && r.readiness !== S.ready) return false;
    if (!S.q) return true;
    var hay = (r.name + " " + r.key + " " + (r.what || "") + " " + (r.readiness_note || "") + " " + (r.ref || "")).toLowerCase();
    return S.q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
  }
  function chip(label, val, cur, attr) { return '<button class="cb-chip' + (val === cur ? " on" : "") + '" data-' + attr + '="' + esc(val) + '">' + esc(label) + "</button>"; }

  function stateCell(r, canEdit) {
    var txt = r.kind === "item" ? ({ off: "Off", approved: "Approved", live: "Live" }[r.state] || r.state) : (r.state === "on" ? "On" : "Off");
    var held = r.held ? '<div class="cb-held">Waits for the cutover</div>' : "";
    if (!canEdit) return '<span class="cb-state ' + (isOn(r) ? "on" : "") + '">' + esc(txt) + "</span>" + held;
    return '<label class="cb-sw" title="' + esc(r.kind === "item" ? "Tap = your OK; a builder finishes the go-live" : "Flips this switch for real") + '">' +
      '<input type="checkbox" data-kind="' + esc(r.kind) + '" data-key="' + esc(r.key) + '"' + (isOn(r) ? " checked" : "") + (S.busy[r.kind + r.key] ? " disabled" : "") + '>' +
      '<span class="cb-track"></span><span class="cb-txt">' + esc(txt) + "</span></label>" + held;
  }

  function render(pane, opts) {
    var list = S.rows.filter(match);
    var counts = {}; S.rows.forEach(function (r) { counts[r.readiness] = (counts[r.readiness] || 0) + 1; });
    var h = ['<div class="cb">',
      '<div class="cb-head"><div><h2>Control board</h2><p class="cb-sub">Every piece of the business in one place: ' + S.rows.length + " items. " +
        (counts.unbuilt || 0) + " unbuilt, " + (counts.needs_work || 0) + " need work, " + (counts.ready || 0) + " ready and waiting on you, " +
        (counts.shipped || 0) + " shipped." + (opts.canEdit ? "" : " Read-only: only the owner can flip a switch.") + "</p></div>",
      '<button class="cb-dl" id="cb-dl">Download CSV (' + list.length + ")</button></div>",
      '<input class="cb-q" id="cb-q" placeholder="Search everything: texting, Emily, payroll, postcards, U1234…" value="' + esc(S.q) + '">',
      '<div class="cb-row">' + chip("Not ready to ship", "notready", S.ready, "ready") + chip("Everything", "all", S.ready, "ready") +
        Object.keys(READY).map(function (k) { return chip(READY[k][0], k, S.ready, "ready"); }).join("") + "</div>",
      '<div class="cb-row">' + chip("All areas", "all", S.area, "area") + AREAS.map(function (a) { return chip(AREA_NAME[a], a, S.area, "area"); }).join("") + "</div>",
      '<div class="cb-row">' + chip("All kinds", "all", S.source, "source") + Object.keys(SOURCE).map(function (k) { return chip(SOURCE[k], k, S.source, "source"); }).join("") + "</div>"];
    var shown = 0;
    AREAS.forEach(function (a) {
      var rows = list.filter(function (r) { return r.area === a; });
      if (!rows.length) return;
      var open = S.q || S.area !== "all" || rows.length <= 40;
      h.push("<details class=\"cb-area\"" + (open ? " open" : "") + "><summary>" + esc(AREA_NAME[a]) + ' <span class="cb-n">' + rows.length + "</span></summary>");
      h.push('<table class="cb-t"><thead><tr><th>What</th><th>Ready?</th><th>Switch</th></tr></thead><tbody>');
      rows.slice(0, S.q ? 400 : 250).forEach(function (r) {
        shown++;
        var rd = READY[r.readiness] || ["", "#eee", "#333"];
        h.push("<tr><td><b>" + esc(r.name) + '</b> <span class="cb-src">' + esc(SOURCE[r.source] || r.source) + (r.ref ? " · " + esc(r.ref) : "") + "</span>" +
          (r.what ? '<div class="cb-what">' + esc(String(r.what).slice(0, 260)) + "</div>" : "") + "</td>" +
          '<td><span class="cb-pill" style="background:' + rd[1] + ";color:" + rd[2] + '">' + esc(rd[0]) + "</span>" +
          (r.readiness_note && r.readiness !== "shipped" ? '<div class="cb-what">' + esc(r.readiness_note) + "</div>" : "") + "</td>" +
          "<td>" + stateCell(r, opts.canEdit) + "</td></tr>");
      });
      if (rows.length > (S.q ? 400 : 250)) h.push('<tr><td colspan="3" class="cb-what">' + (rows.length - (S.q ? 400 : 250)) + " more: search to narrow, or download the CSV.</td></tr>");
      h.push("</tbody></table></details>");
    });
    if (!shown) h.push('<p class="cb-sub">Nothing matches.</p>');
    h.push("</div>");
    pane.innerHTML = h.join("");
    var q = pane.querySelector("#cb-q");
    q.oninput = function () { S.q = q.value.trim().toLowerCase(); var pos = q.selectionStart; render(pane, opts); var n = pane.querySelector("#cb-q"); n.focus(); n.setSelectionRange(pos, pos); };
    pane.querySelectorAll("[data-ready]").forEach(function (b) { b.onclick = function () { S.ready = b.getAttribute("data-ready"); render(pane, opts); }; });
    pane.querySelectorAll("[data-area]").forEach(function (b) { b.onclick = function () { S.area = b.getAttribute("data-area"); render(pane, opts); }; });
    pane.querySelectorAll("[data-source]").forEach(function (b) { b.onclick = function () { S.source = b.getAttribute("data-source"); render(pane, opts); }; });
    pane.querySelector("#cb-dl").onclick = function () { download(list); };
    pane.querySelectorAll(".cb-sw input").forEach(function (inp) { inp.onchange = function () { flip(pane, opts, inp); }; });
  }

  function flip(pane, opts, inp) {
    var kind = inp.getAttribute("data-kind"), key = inp.getAttribute("data-key"), on = inp.checked;
    var r = S.rows.filter(function (x) { return x.kind === kind && x.key === key; })[0];
    if (!r) return;
    var msg = kind === "item"
      ? (on ? "Approve \"" + r.name + "\"?\n\nThis records your OK. A builder then finishes the go-live and marks it Live." + (r.held ? "\n\nIt still waits for the BookingKoala cutover." : "") : "Take back your OK for \"" + r.name + "\"?")
      : "Turn " + (on ? "ON" : "OFF") + " \"" + r.name + "\" for real?\n\n" + (r.what || "");
    if (kind === "switch" && CUTOVER_KEYS[key]) {
      var typed = window.prompt("This is a cutover hold. Changing it can let customer texts, emails or charges go out.\n\nType CUTOVER to change " + key + ".");
      if (typed !== "CUTOVER") { inp.checked = !on; return; }
    } else if (!window.confirm(msg)) { inp.checked = !on; return; }
    if (opts.demo) { r.state = on ? (kind === "item" ? "approved" : "on") : "off"; render(pane, opts); return; }
    S.busy[kind + key] = 1;
    opts.sb.rpc("set_control", { p_kind: kind, p_key: key, p_on: on }).then(function (res) {
      delete S.busy[kind + key];
      if (res.error) { window.alert("Could not change it: " + res.error.message); inp.checked = !on; return; }
      r.state = kind === "item" ? res.data : (on ? "on" : "off");
      render(pane, opts);
    });
  }

  function download(list) {
    var cols = ["area", "name", "readiness", "readiness_note", "state", "held", "kind", "source", "key", "ref", "risk", "what"];
    var csv = [cols.join(",")].concat(list.map(function (r) {
      return cols.map(function (c) { var v = r[c] == null ? "" : String(r[c]); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(",");
    })).join("\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = "control-board-" + new Date().toISOString().slice(0, 10) + ".csv";
    document.body.appendChild(a); a.click(); a.remove();
  }

  function css() {
    if (document.getElementById("cb-css")) return;
    var s = document.createElement("style"); s.id = "cb-css";
    s.textContent = ".cb h2{margin:0 0 4px;font-size:20px}.cb-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:10px}" +
      ".cb-sub{color:#5E6776;font-size:14px;margin:0}.cb-q{width:100%;box-sizing:border-box;padding:10px 12px;border:1px solid #d5dae2;border-radius:10px;font-size:15px;margin:6px 0 8px}" +
      ".cb-row{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px}.cb-chip{padding:5px 10px;border:1px solid #d5dae2;background:#fff;border-radius:999px;font-size:13px;cursor:pointer}" +
      ".cb-chip.on{background:#004AAD;color:#fff;border-color:#004AAD}.cb-dl{padding:8px 12px;border:1px solid #004AAD;color:#004AAD;background:#fff;border-radius:8px;cursor:pointer;font-size:14px;white-space:nowrap}" +
      ".cb-area{background:#fff;border:1px solid #e3e7ee;border-radius:12px;margin:10px 0;padding:4px 10px}.cb-area summary{font-weight:700;padding:8px 0;cursor:pointer;font-size:16px}" +
      ".cb-n{color:#5E6776;font-weight:500;font-size:13px}.cb-t{width:100%;border-collapse:collapse}.cb-t th{text-align:left;font-size:12px;color:#5E6776;padding:4px 6px;border-bottom:1px solid #eef0f4}" +
      ".cb-t td{padding:7px 6px;border-bottom:1px solid #f1f3f6;vertical-align:top;font-size:14px}.cb-t td:nth-child(2){width:170px}.cb-t td:nth-child(3){width:150px}" +
      ".cb-src{color:#8a8f99;font-size:12px}.cb-what{color:#5E6776;font-size:12.5px;margin-top:2px}.cb-pill{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:700}" +
      ".cb-held{font-size:11.5px;color:#a2470d;margin-top:3px}.cb-state{font-size:13px;color:#5E6776}.cb-state.on{color:#157347;font-weight:700}" +
      ".cb-sw{display:inline-flex;align-items:center;gap:8px;cursor:pointer}.cb-sw input{position:absolute;opacity:0;width:1px;height:1px}" +
      ".cb-track{width:38px;height:22px;border-radius:999px;background:#c9ced8;position:relative;transition:background .15s;flex:none}" +
      ".cb-track:after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}" +
      ".cb-sw input:checked+.cb-track{background:#004AAD}.cb-sw input:checked+.cb-track:after{left:19px}.cb-sw input:focus-visible+.cb-track{outline:2px solid #004AAD;outline-offset:2px}" +
      ".cb-txt{font-size:13px}@media(max-width:700px){.cb-t td:nth-child(2),.cb-t td:nth-child(3){width:auto}.cb-head{flex-direction:column}}";
    document.head.appendChild(s);
  }

  var DEMO_ROWS = [
    { kind: "item", key: "points_store", area: "training", name: "Points store", what: "Staff trade earned points for rewards.", risk: "medium", state: "off", held: false, ref: "#218", source: "card", readiness: "ready", readiness_note: "Built; waits for your OK." },
    { kind: "switch", key: "test_mode", area: "texting", name: "Test mode", what: "Holds customer texts and emails.", risk: "high", state: "on", held: false, ref: "", source: "switch", readiness: "shipped", readiness_note: "" },
    { kind: "item", key: "queue:u0675", area: "marketing", name: "Postcard reply tracking", what: "", risk: "medium", state: "off", held: false, ref: "queue U0675", source: "queue", readiness: "unbuilt", readiness_note: "Open, no blocker noted" }
  ];

  window.ControlBoardTab = {
    render: function (pane, opts) {
      css();
      if (S.rows.length) { render(pane, opts); }
      else pane.innerHTML = '<p class="cb-sub">Loading the control board…</p>';
      if (opts.demo) { S.rows = DEMO_ROWS; render(pane, opts); return; }
      opts.sb.rpc("control_board").then(function (res) {
        if (res.error) { pane.innerHTML = '<p class="cb-sub">Could not load the control board: ' + esc(res.error.message) + "</p>"; return; }
        S.rows = res.data || []; render(pane, opts);
      });
    }
  };
})();
