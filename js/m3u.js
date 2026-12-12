// The channel list (M3U), read as the Android app reads it (M3u.kt): name, address, logo, category, radio,
// the logo on the picture, pinned channels, and the guide's address. What only Android can play (DRM keys,
// a user agent or referer of its own) is kept, so a later version can use it.
var M3u = (function () {
  function attr(s, name) {
    var m = new RegExp(name + '="([^"]*)"', "i").exec(s);
    return m ? m[1] : "";
  }
  function yes(s, name) { return new RegExp(name + '="(1|true)"', "i").test(s); }

  function parse(text, other) {
    var out = [], cur = null, guide = "";
    var lines = String(text || "").split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var s = lines[i].trim();
      if (!s) continue;
      if (s.indexOf("#EXTM3U") === 0) {
        var g = /(?:url-tvg|x-tvg-url)="([^",]*)/.exec(s);
        guide = g ? g[1].trim() : "";
      } else if (s.indexOf("#EXTINF") === 0) {
        cur = {
          name: s.substring(s.lastIndexOf(",") + 1).trim(),
          logo: attr(s, "tvg-logo"), group: attr(s, "group-title"), id: attr(s, "tvg-id"),
          radio: yes(s, "radio"), mark: attr(s, "hz-mark").trim(), pin: yes(s, "hz-pin"),
          agent: "", referer: ""
        };
      } else if (s.charAt(0) === "#") {
        var o = cur && /^#EXTVLCOPT:http-(user-agent|referr?er)=(.*)$/i.exec(s);
        if (o) { if (o[1].charAt(0).toLowerCase() === "u") cur.agent = o[2].trim(); else cur.referer = o[2].trim(); }
      } else if (cur) {
        // An address may carry "|user-agent=…&referer=…" after it.
        var bar = s.indexOf("|");
        cur.url = bar > 0 ? s.substring(0, bar) : s;
        cur.group = cur.group || other;
        out.push(cur);
        cur = null;
      }
    }
    return { channels: out, guide: guide };
  }

  // Pinned channels first in their own category, the rest in the list's own order (Channels.kt).
  function order(list) {
    var groups = {}, seen = [], out = [];
    list.forEach(function (c) {
      if (!groups[c.group]) { groups[c.group] = { pin: [], rest: [] }; seen.push(c.group); }
      groups[c.group][c.pin ? "pin" : "rest"].push(c);
    });
    // In the whole list each category keeps its places; they are filled with its pinned ones first.
    var next = {};
    seen.forEach(function (g) { next[g] = groups[g].pin.concat(groups[g].rest); });
    var at = {};
    list.forEach(function (c) { at[c.group] = at[c.group] || 0; out.push(next[c.group][at[c.group]++]); });
    return out;
  }

  return { parse: parse, order: order };
})();
