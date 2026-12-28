/* Read-only demo: answers API calls from recorded test data (window.__DEMO__),
   so the app runs on static hosting with no backend. Anything that would
   change data is politely refused. */
(function () {
  var D = window.__DEMO__ || {};
  var FIX = D.fixtures || {};
  var API = D.apiPrefix || "/api";
  var realFetch = window.fetch.bind(window);
  if (D.localStorage) {
    try { Object.keys(D.localStorage).forEach(function (k) { if (!localStorage.getItem(k)) localStorage.setItem(k, D.localStorage[k]); }); } catch (e) {}
  }
  // Keep "3 days ago" true: the demo's clock starts at the moment the data was recorded.
  if (D.recordedAt) {
    var RD = Date, off = RD.now() - D.recordedAt;
    window.Date = class extends RD {
      constructor() { if (arguments.length) super(...arguments); else super(RD.now() - off); }
      static now() { return RD.now() - off; }
    };
  }
  function norm(u) {
    var q = [];
    u.searchParams.forEach(function (v, k) { q.push([k, v]); });
    q.sort(function (a, b) { return a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0; });
    var s = q.map(function (p) { return encodeURIComponent(p[0]) + "=" + encodeURIComponent(p[1]).replace(/%20/g, "+"); }).join("&");
    return u.pathname + (s ? "?" + s : "");
  }
  function json(status, body) {
    return Promise.resolve(new Response(body === undefined ? null : JSON.stringify(body), {
      status: status, headers: { "Content-Type": "application/json" } }));
  }
  var READ_ONLY = "This is a read-only demo with test data. Changes are switched off.";
  window.fetch = function (input, init) {
    var url = new URL(typeof input === "string" ? input : input.url, location.href);
    var i = url.pathname.indexOf(API + "/");
    if (i < 0) return realFetch(input, init);
    var path = url.pathname.slice(i);
    url = new URL(path + url.search, location.origin);
    var method = ((init && init.method) || (input && input.method) || "GET").toUpperCase();
    var k = norm(url);
    if (method === "GET") {
      var file = (D.files || {})[k] || (D.files || {})[url.pathname];
      if (file) {
        var h = { "Content-Type": file.ct };
        if (file.cd) h["Content-Disposition"] = file.cd;
        var body = file.b64 ? Uint8Array.from(atob(file.b64), function (c) { return c.charCodeAt(0); }) : file.body;
        return Promise.resolve(new Response(body, { status: 200, headers: h }));
      }
      if (k in FIX) return json(200, FIX[k]);
      // Typed searches weren't recorded: filter the matching unsearched list instead.
      var term = ["q", "search", "query"].find(function (n) { return url.searchParams.get(n); });
      if (term) {
        var needle = url.searchParams.get(term).toLowerCase(), u2 = new URL(url);
        u2.searchParams.set(term, ""); var base = FIX[norm(u2)];
        if (base === undefined) { u2.searchParams.delete(term); base = FIX[norm(u2)]; }
        if (base === undefined) base = FIX[url.pathname];
        var pick = function (a) { return a.filter(function (x) { return JSON.stringify(x).toLowerCase().indexOf(needle) >= 0; }); };
        if (Array.isArray(base)) return json(200, pick(base));
        if (base && typeof base === "object") {
          var o = Object.assign({}, base);
          ["items", "findings", "results", "data", "rows"].forEach(function (n) { if (Array.isArray(o[n])) { o[n] = pick(o[n]); if (typeof o.total === "number") o.total = o[n].length; } });
          return json(200, o);
        }
      }
      var bare = url.pathname;
      if (bare in FIX) return json(200, FIX[bare]);
      var hit = Object.keys(FIX).find(function (f) { return f.split("?")[0] === bare; });
      if (hit) return json(200, FIX[hit]);
      console.warn("[demo] no data for", k);
      return json(404, { detail: "Not part of this demo.", message: "Not part of this demo." });
    }
    if (D.allowPost && D.allowPost[k] !== undefined) return json(200, D.allowPost[k]);
    if (/\/auth\/logout$/.test(url.pathname)) return json(204);
    if (/\/auth\/(login|demo)$/.test(url.pathname) && D.login) return json(200, D.login);
    if (/\/theme$/.test(url.pathname)) return json(200, {});
    return json(403, { detail: READ_ONLY, message: READ_ONLY });
  };
  // Plain links to API files (reports, exports) have no server behind them: serve the recorded copy.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    var u = new URL(a.href, location.href);
    if (u.origin !== location.origin || u.pathname.indexOf(API + "/") < 0) return;
    e.preventDefault();
    window.fetch(u.href).then(function (r) {
      if (!r.ok) { alert("This file isn't part of the read-only demo."); return; }
      return r.blob().then(function (b) {
        var href = URL.createObjectURL(b);
        if (b.type.indexOf("text/html") === 0) { window.open(href, "_blank"); return; }
        var d = document.createElement("a"); d.href = href; d.download = u.pathname.split("/").pop(); d.click();
      });
    });
  }, true);
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = (D.bannerText || "Demo · read-only · test data");
    b.setAttribute("role", "status");
    b.style.cssText = "position:fixed;bottom:12px;left:50%;transform:translateX(-50%);z-index:2147483647;" +
      "font:600 12px/1 system-ui,sans-serif;padding:8px 14px;border-radius:999px;color:#fff;" +
      "background:" + (D.bannerColor || "#334155") + ";box-shadow:0 6px 20px rgba(0,0,0,.25);pointer-events:none;opacity:.92";
    document.body.appendChild(b);
  });
})();
