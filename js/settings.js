// Settings (SettingsScreen.kt), over the whole screen in deep blue: «ڕێکخستن» and the clock on top, the sections
// as tabs between them (the one open white), the page under them, what the remote's keys do at the bottom.
// On the tabs ◀▶ change the section; ▼ goes into the page, where ◀▶ change a choice and OK presses a button.
function SettingsScreen() {
  var TABS = ["لێدەر و دەنگ", "ئەژمێر", "دەربارە"], tab = 0, at = -1, items = [];
  var VERSION = "webOS 1.0";

  // A line with a name and its choices; the chosen one is yellow.
  function opt(label, key, values, names, start) {
    return { kind: "opt", label: label, key: key, values: values, names: names, start: start };
  }
  function page() {
    if (tab === 0) return [
      opt("قەبارەی وێنە", "zoom", ["fit", "fill", "zoom"], ["Fit", "Fill", "Zoom"], "fit"),
      opt("کردنەوەی دوایین کەناڵ لە کاتی کردنەوەی ئەپ", "resume", [false, true], ["نەخێر", "بەڵێ"], true),
      opt("ماوەی دەرکەوتنی کارتی کەناڵ", "info_s", [3, 5, 8], ["٣ چرکە", "٥ چرکە", "٨ چرکە"], 5),
      opt("کاتژمێری ١٢ کاتژمێری", "clock12", [false, true], ["نەخێر", "بەڵێ"], false)
    ];
    if (tab === 1) {
      var ex = Store.get("expires", ""), d = Api.daysLeft(ex), code = Store.get("code", ""), url = Store.get("url", "");
      return [
        { kind: "kv", k: url ? "لینک" : "کۆد", v: url || code || "—" },
        { kind: "kv", k: "بەسەرچوون", v: ex === "none" ? "بێ بەسەرچوون" : d === null ? "—" : d < 0 ? "بەسەرچووە" : ex + "  (" + Card.ku(d) + " ڕۆژ ماوە)" },
        { kind: "kv", k: "ئەم ئامێرە", v: Api.device().substring(0, 8) },
        { kind: "btn", y: true, label: "نوێکردنەوەی لیستی کەناڵەکان", run: function () { Main.close(); Main.load(); } },
        { kind: "btn", label: "گۆڕینی کۆدی چالاککردن", run: function () { Main.close(); Main.askCode("", true); } }
      ];
    }
    return [
      { kind: "kv", k: "ئەپ", v: "Hawez HD · " + VERSION },
      { kind: "kv", k: "ئامێر", v: "LG webOS · " + Api.device().substring(0, 8) },
      { kind: "note", t: "ئەم ئەپە هیچ کەناڵێک لەخۆ ناگرێت؛ تەنها ئەو لیستە پەخش دەکات کە بە کۆد یان لینک دەیدەیت." },
      { kind: "note", t: "دڵخواز: دوگمەی زەرد لەسەر کەناڵێک. ژمارەی کەناڵ بە دوگمەی ژمارەکان، 0 بۆ کەناڵی پێشوو." }
    ];
  }

  function draw() {
    items = page();
    var tabs = TABS.map(function (t, i) {
      return '<span class="tab' + (i === tab ? " on" : "") + (at === -1 && i === tab ? " focus" : "") + '" data-t="' + i + '">' + t + "</span>";
    }).join("");
    var h = "";
    items.forEach(function (it, i) {
      var f = i === at ? " focus" : "";
      if (it.kind === "opt") {
        var now = Store.get(it.key, it.start);
        h += '<div class="opt' + f + '" data-i="' + i + '"><span class="l">' + it.label + '</span><div class="sg">' +
          it.names.map(function (n, j) { return '<b class="' + (it.values[j] === now ? "on" : "") + '" data-j="' + j + '">' + n + "</b>"; }).join("") + "</div></div>";
      } else if (it.kind === "kv") {
        h += '<div class="kv"><span>' + it.k + "</span><b>" + Card.esc(it.v) + "</b></div>";
      } else if (it.kind === "btn") {
        h += '<div class="sbtn' + (it.y ? " y" : "") + f + '" data-i="' + i + '">' + it.label + "</div>";
      } else {
        h += '<div class="note">' + it.t + "</div>";
      }
    });
    layer.innerHTML = '<div class="set"><div class="top"><b>ڕێکخستن</b><div class="tabs"><div>' + tabs + '</div></div>' +
      '<span class="clock">' + Card.clock().t + '</span></div><div class="page"><div class="title">' + TABS[tab] + "</div>" + h + "</div>" +
      '<div class="keys2">◀ ▶ بەشەکان   ·   ▲ ▼ جووڵە   ·   OK هەڵبژاردن   ·   BACK گەڕانەوە   ·   Hawez HD ' + VERSION + "</div></div>";
  }

  // The lines the remote can stand on (choices and buttons).
  function stops() {
    var s = [];
    items.forEach(function (it, i) { if (it.kind === "opt" || it.kind === "btn") s.push(i); });
    return s;
  }
  function choose(it, d) {
    var now = Store.get(it.key, it.start), j = it.values.indexOf(now);
    j = Math.max(0, Math.min(it.values.length - 1, (j < 0 ? 0 : j) + d));
    Store.set(it.key, it.values[j]);
    Main.applySettings();
  }

  draw();
  // The Magic Remote's pointer: a tab opens its section, a choice is chosen, a button is pressed; standing on a
  // line stands the remote's focus on it.
  function attr(t, a) {
    for (; t && t !== layer; t = t.parentNode) if (t.getAttribute && t.getAttribute(a) !== null) return t.getAttribute(a);
    return null;
  }
  layer.onclick = function (e) {
    var t = attr(e.target, "data-t"), i = attr(e.target, "data-i"), j = attr(e.target, "data-j");
    if (t !== null) { tab = +t; at = -1; draw(); return; }
    if (i === null) return;
    var it = items[+i];
    if (it.kind === "btn") { it.run(); return; }
    if (it.kind === "opt" && j !== null) { Store.set(it.key, it.values[+j]); Main.applySettings(); }
    at = +i;
    draw();
  };
  layer.onmouseover = function (e) {
    var i = attr(e.target, "data-i");
    if (i !== null && +i !== at) { at = +i; draw(); }
  };
  Main.open({
    key: function (e) {
      var k = e.keyCode, s = stops(), p = s.indexOf(at);
      if (k === K.BACK || k === K.ESC || k === K.BLUE) { Main.close(); return true; }
      if (at === -1) {
        // The tabs read from the right, as Kurdish is.
        if (k === K.LEFT) tab = Math.min(TABS.length - 1, tab + 1);
        else if (k === K.RIGHT) tab = Math.max(0, tab - 1);
        else if ((k === K.DOWN || k === K.OK) && s.length) at = s[0];
      } else {
        var it = items[at];
        if (k === K.UP) at = p > 0 ? s[p - 1] : -1;
        else if (k === K.DOWN && p < s.length - 1) at = s[p + 1];
        else if (it.kind === "opt" && (k === K.LEFT || k === K.RIGHT)) choose(it, k === K.LEFT ? 1 : -1);
        else if (it.kind === "opt" && k === K.OK) choose(it, 1);
        else if (it.kind === "btn" && k === K.OK) { it.run(); return true; }
      }
      draw();
      return true;
    }
  });
}
