// The Hawez server (hawez-api), as the Android app asks it (Access.kt): /join gives a new TV a code of its own,
// /list gives the channels of a code with the day it ends ("x-expires"). A list's own address (M3U) is read
// straight. What is kept between starts is in the TV's own storage.
var API = "https://hawez-api.hawezkamaranrashid.workers.dev";

var Store = {
  get: function (k, d) {
    try { var v = localStorage.getItem("hz_" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; }
  },
  set: function (k, v) { try { localStorage.setItem("hz_" + k, JSON.stringify(v)); } catch (e) {} }
};

var Api = (function () {
  // This TV's key: made once, 32 letters of 0-9 a-f, as the server wants (lib.js isDevice).
  function device() {
    var d = Store.get("device", "");
    if (!/^[0-9a-f]{32}$/.test(d)) {
      d = "";
      var a = new Uint8Array(16);
      (window.crypto || window.msCrypto).getRandomValues(a);
      for (var i = 0; i < a.length; i++) d += ("0" + a[i].toString(16)).slice(-2);
      Store.set("device", d);
    }
    return d;
  }
  var MODEL = "LG webOS";

  function get(url, done) {
    var x = new XMLHttpRequest();
    x.open("GET", url, true);
    x.timeout = 30000;
    x.onload = function () { done(x.status, x.responseText, x); };
    x.onerror = x.ontimeout = function () { done(0, "", x); };
    x.send();
  }
  function json(s) { try { return JSON.parse(s); } catch (e) { return {}; } }
  function q() { return "device=" + device() + "&kind=tv&model=" + encodeURIComponent(MODEL) + "&v=webos1"; }

  // A code of this TV's own, or null with the server's word.
  function join(done) {
    get(API + "/join?" + q(), function (st, body) {
      var o = json(body);
      if (st === 200 && o.code) done(o.code, "", o);
      else done(null, o.message || "", o);
    });
  }

  // The list of a code, or of an address: done(error, text, expires).
  function list(src, done) {
    var isUrl = /^https?:\/\//i.test(src);
    var url = isUrl ? src : API + "/list?code=" + encodeURIComponent(String(src).trim()) + "&" + q();
    get(url, function (st, body, x) {
      if (st === 0) return done("net", "", "");
      if (!isUrl && (st === 401 || st === 403)) return done("code", json(body).message || "ئەم کۆدە دروست نییە", "");
      if (st >= 400) return done("net", "", "");
      if (body.indexOf("#EXTM3U") < 0 && body.indexOf("#EXTINF") < 0) return done("code", "ئەمە لیستی کەناڵ نییە", "");
      var ex = "";
      try { ex = x.getResponseHeader("x-expires") || ""; } catch (e) {}
      done("", body, ex);
    });
  }

  // Days from today to the day a code ends (as the Android app counts them, in UTC); null when not a date.
  function daysLeft(ex) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(ex || "")) return null;
    var end = Date.parse(ex + "T00:00:00Z"), now = Date.now();
    return Math.round((end - (now - now % 86400000)) / 86400000);
  }

  return { device: device, join: join, list: list, daysLeft: daysLeft, get: get, json: json };
})();
