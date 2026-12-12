// The channel card at the bottom of the picture, as the Android app draws it by default («کارت بە دوگمەکان»,
// InfoKeys.kt): the number with the ones above and below it, the logo, the name with LIVE and a heart for a
// favourite, the labels of the picture (lit when the channel has them), the clock and the day, the Hawez name;
// under them the category, S and Q; under a line, what the remote's keys do. It goes after a few seconds.
var Card = (function () {
  var box = document.getElementById("info"), timer = null;
  var DAYS = ["یەکشەممە", "دووشەممە", "سێشەممە", "چوارشەممە", "پێنجشەممە", "هەینی", "شەممە"];
  var s = 0, q = 0;

  function ku(n) { return String(n).replace(/[0-9]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".charAt(+d); }); }
  function two(n) { return (n < 10 ? "0" : "") + n; }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function seg(n) {
    var h = '<span class="seg">';
    for (var k = 0; k < 10; k++) h += k < Math.round(n / 10) ? "<i></i>" : '<i class="off"></i>';
    return h + "</span>";
  }
  function labelHtml(size) {
    return ["SD", "HD", "FHD", "4K"].map(function (x) {
      return '<span class="lbl' + (x === size ? " on" : "") + '">' + x + "</span>";
    }).join("");
  }
  function meterHtml() {
    return '<b style="margin-left:28px">S</b>' + seg(s) + '<span style="margin-left:12px">' + s + "%</span>" +
      '<b style="margin-left:28px">Q</b>' + seg(q) + '<span style="margin-left:12px">' + q + "%</span>";
  }
  function logo(c) {
    return c.logo ? '<img src="' + esc(c.logo) + '" onerror="this.parentNode.textContent=\'' + esc(c.name.substring(0, 4)).replace(/'/g, "") + '\'">'
      : esc(c.name.substring(0, 4));
  }

  function clock() {
    var d = new Date(), h = d.getHours();
    if (Store.get("clock12", false)) h = h % 12 || 12;
    return { t: two(h) + ":" + two(d.getMinutes()), d: DAYS[d.getDay()] + " " + ku(d.getDate() + "/" + (d.getMonth() + 1)) };
  }

  function draw() {
    var c = Main.playing();
    if (!c) return;
    var list = Main.shown(), n = list.length, i = list.indexOf(c), size = Player.size(), now = clock();
    var near = n > 1 && i >= 0 ? "▲" + two((i + 1) % n + 1) + " ▼" + two((i - 1 + n) % n + 1) : "";
    var labels = labelHtml(size);
    var prev = Main.previous();
    box.innerHTML =
      '<div class="top">' +
        '<div><div class="num">' + (i >= 0 ? two(i + 1) : "--") + '</div><div class="near">' + near + "</div></div>" +
        '<div class="logo">' + logo(c) + "</div>" +
        '<div class="mid"><div class="nm"><b>' + esc(c.name) + '</b><span class="live">LIVE</span>' +
          (Main.isFav(c) ? '<span class="heart">♥</span>' : "") + "</div>" +
          '<div class="labels" id="cl">' + labels + "</div></div>" +
        '<div class="time"><b>' + now.t + "</b><div>" + now.d + "</div></div>" +
        '<span class="sep"></span>' +
        '<div class="brand"><div class="h">H</div><b>هاوێز سەنگاوی</b></div>' +
      "</div>" +
      '<div class="foot2">' +
        '<div class="guide"><span class="k">پۆل</span><b>' + esc(c.group) + "</b></div>" +
        '<span id="cm">' + meterHtml() + "</span>" +
      "</div>" +
      '<div class="line"></div>' +
      '<div class="keys">' +
        '<span class="key" data-k="403"><span class="dot" style="background:#E5484D"></span><b>پۆلەکان</b></span>' +
        '<span class="key" data-k="404"><span class="dot" style="background:#2EB872"></span><b>' + (Main.radioMode() ? "تیڤی" : "ڕادیۆ") + "</b></span>" +
        '<span class="key" data-k="405"><span class="dot" style="background:#F5C518"></span><b>♥ دڵخواز</b></span>' +
        '<span class="key" data-k="406"><span class="dot" style="background:#2F7BF5"></span><b>ڕێکخستن</b></span>' +
        '<span style="flex:1"></span>' +
        (prev ? '<span class="back" data-k="48"><span class="cap">0</span><b style="color:#FFE066;margin-left:10px">↺</b><b style="margin-left:10px;font-size:26px">' +
          esc(prev.name) + "</b></span>" : "") +
        '<span class="hint" data-k="13"><span class="cap">OK</span><span>لیست</span></span>' +
        '<span class="hint" data-k="38"><span class="cap">▲ ▼</span><span>کەناڵ</span></span>' +
        '<span class="hint" data-k="461"><span class="cap">BACK</span><span>دەرچوون</span></span>' +
      "</div>";
  }

  function show() {
    draw();
    box.classList.remove("hidden");
    clearTimeout(timer);
    timer = setTimeout(hide, Store.get("info_s", 5) * 1000);
  }
  function hide() { clearTimeout(timer); box.classList.add("hidden"); }
  // Only S and Q are drawn again each second, so the logo does not flicker.
  function meters(a, b) {
    s = a; q = b;
    var m = document.getElementById("cm");
    if (m && !box.classList.contains("hidden")) {
      m.innerHTML = meterHtml();
      // The size of the picture is known only once it plays.
      var l = document.getElementById("cl");
      if (l) l.innerHTML = labelHtml(Player.size());
    }
  }

  return { show: show, hide: hide, meters: meters, ku: ku, esc: esc, logo: logo, two: two, clock: clock };
})();
