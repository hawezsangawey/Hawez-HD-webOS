// The channel list on its card (activity_main.xml): ◀ the category ▶, the four colour keys, the channels around
// the one the remote stands on, the line about it, and S and Q. Only the rows in sight are drawn, so a long list
// moves as fast as a short one.
var List = (function () {
  var card = document.getElementById("list"), rows = document.getElementById("rows");
  var at = 0, first = 0, ROWS = 7;

  function open() { return !card.classList.contains("hidden"); }
  function show() { Card.hide(); card.classList.remove("hidden"); draw(); }
  function hide() { card.classList.add("hidden"); }

  function place(i) { at = Math.max(0, Math.min(i, Main.shown().length - 1)); }

  function draw() {
    var list = Main.shown(), n = list.length, play = Main.playing(), h = "";
    // As many rows as the card has room for (a row is 88 high, with 4 above and below it).
    if (rows.clientHeight) ROWS = Math.max(3, Math.floor(rows.clientHeight / 96));
    document.getElementById("group").textContent = Main.groupName();
    if (at >= n) at = Math.max(0, n - 1);
    if (at < first) first = at;
    if (at >= first + ROWS) first = at - ROWS + 1;
    first = Math.max(0, Math.min(first, Math.max(0, n - ROWS)));
    for (var i = first; i < Math.min(n, first + ROWS); i++) {
      var c = list[i];
      h += '<div class="row' + (i === at ? " on" : "") + '" data-i="' + i + '"><span class="n">' + ("00" + (i + 1)).slice(-3) + "</span>" +
        '<span class="logo">' + Card.logo(c) + '</span><span class="name">' + Card.esc(c.name) + "</span>" +
        (Main.isFav(c) ? '<span class="fav">★</span>' : "") +
        (play && play.url === c.url ? '<span class="now">▶</span>' : "") + "</div>";
    }
    if (!n) h = '<div class="row" style="justify-content:center;direction:rtl">هیچ کەناڵێک نییە</div>';
    rows.innerHTML = h;
    var c2 = list[at];
    document.getElementById("foot").textContent = c2 ? c2.name + "  |  " + Main.groupName() + "  |  " + (at + 1) + "/" + n : "";
  }

  function move(d) {
    var n = Main.shown().length;
    if (!n) return;
    at = (at + d + n) % n;
    draw();
  }
  function page(d) {
    var n = Main.shown().length;
    if (!n) return;
    at = Math.max(0, Math.min(n - 1, at + d * ROWS));
    draw();
  }
  function current() { return Main.shown()[at]; }

  // The Magic Remote: the pointer over a row stands the list on it; a click on it is OK; the wheel moves the list.
  function rowOf(t) {
    while (t && t !== rows) { if (t.getAttribute && t.getAttribute("data-i") !== null) return +t.getAttribute("data-i"); t = t.parentNode; }
    return null;
  }
  rows.addEventListener("mouseover", function (e) { var i = rowOf(e.target); if (i !== null && i !== at) { at = i; draw(); } });
  rows.addEventListener("click", function (e) { var i = rowOf(e.target); if (i !== null) { at = i; Main.listOk(); } });
  card.addEventListener("wheel", function (e) { e.preventDefault(); move(e.deltaY > 0 ? 1 : -1); });

  function meters(s, q) {
    document.getElementById("barS").style.width = s + "%";
    document.getElementById("barQ").style.width = q + "%";
    document.getElementById("tvS").textContent = s + "%";
    document.getElementById("tvQ").textContent = q + "%";
  }

  return { open: open, show: show, hide: hide, draw: draw, move: move, page: page, place: place, current: current, meters: meters,
    index: function () { return at; } };
})();
