/* Facilities building feedback (3880, Jack 2026-12-14). twohourmaids.com/facilities/feedback?c=CODE, opened by the lobby magnet's QR code and
   NFC tap spot. Asks supabase/functions/facilities-feedback whether the page is on; ON draws a short "what should we change" form into
   #fac-fb, OFF leaves the page's call-or-text line alone. No libraries; visitor and server text is only ever set with textContent. */
(function () {
  var API = "https://isbhlmihbibdnajvicrj.supabase.co/functions/v1/facilities-feedback";
  var root = document.getElementById("fac-fb");
  if (!root || root.getAttribute("data-on")) return;
  root.setAttribute("data-on", "1");
  var code = "";
  try { code = (new URLSearchParams(location.search).get("c") || "").toUpperCase().replace(/[^A-Z2-9]/g, ""); } catch (e) {}
  if (code.length !== 6) code = "";

  function post(o) {
    o.code = code;
    return fetch(API, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(o) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .catch(function () { return { ok: false, why: "No connection. Please call or text (763) 230-6795." }; });
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    for (var k in (attrs || {})) { if (k === "text") n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }

  var css = "#fac-fb form{max-width:560px;margin:0 auto;font:16px/1.45 system-ui,sans-serif}" +
    "#fac-fb label{display:block;margin:0 0 12px;font-weight:600;color:#004aad}" +
    "#fac-fb textarea,#fac-fb input{display:block;width:100%;box-sizing:border-box;margin-top:4px;padding:10px;border:1px solid #b8c1ce;border-radius:8px;font:inherit;color:#10151e}" +
    "#fac-fb textarea{min-height:130px;resize:vertical}#fac-fb .ff-opt{font-weight:400;color:#5b6573}" +
    "#fac-fb button{min-height:46px;width:100%;border:0;border-radius:999px;background:#004aad;color:#fff;font:inherit;font-weight:700;cursor:pointer}" +
    "#fac-fb button:disabled{opacity:.6}#fac-fb .ff-msg{font-weight:600;color:#004aad;margin:10px 0 0}#fac-fb .ff-bad{color:#a11}" +
    "#fac-fb .ff-trap{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}";

  post({ action: "status" }).then(function (r) {
    if (!r || !r.on) return; // switch OFF: the page keeps its call-or-text line
    var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);
    var msg = el("p", { class: "ff-msg", hidden: "" });
    var ta = el("textarea", { name: "message", maxlength: "2000", required: "" });
    var nm = el("input", { name: "name", maxlength: "120", autocomplete: "name" });
    var ct = el("input", { name: "contact", maxlength: "160", autocomplete: "email" });
    var trap = el("input", { name: "website", tabindex: "-1", autocomplete: "off" });
    var btn = el("button", { type: "submit", text: "Send" });
    var form = el("form", { novalidate: "" }, [
      el("label", {}, ["What should we change or do better?", ta]),
      el("label", {}, ["Your name ", el("span", { class: "ff-opt", text: "(optional)" }), nm]),
      el("label", {}, ["Phone or email, if you would like an answer ", el("span", { class: "ff-opt", text: "(optional)" }), ct]),
      el("div", { class: "ff-trap", "aria-hidden": "true" }, [el("label", {}, ["Leave this empty", trap])]),
      btn, msg,
    ]);
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      btn.disabled = true;
      post({ action: "send", message: ta.value, name: nm.value, contact: ct.value, website: trap.value }).then(function (a) {
        msg.hidden = false;
        if (a && a.ok && a.saved) {
          form.replaceChildren(el("p", { class: "ff-msg", text: a.message || "Thank you. We got your note." }));
        } else {
          btn.disabled = false;
          msg.className = "ff-msg ff-bad";
          msg.textContent = (a && a.why) || "That did not go through. Please call or text (763) 230-6795.";
        }
      });
    });
    root.replaceChildren(form);
  });
})();
