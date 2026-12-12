// Hawez HD for LG webOS: what holds the app together (MainActivity.kt). The list and the picture, the
// categories, radio or TV, favourites, the remote's keys, and the windows over them.
var Main = (function () {
  var all = [], groups = [], gi = 0, shown = [], playing = null, prev = null, radio = false, win = null;
  var digits = "", digitTimer = null, toastTimer = null;
  var ALL_TV = "All Channels", ALL_RADIO = "All Radios", FAV = "★ دڵخوازەکان";

  function favs() { return Store.get("favs", []); }
  function isFav(c) { return !!c && favs().indexOf(c.url) >= 0; }

  function toast(s) {
    var t = document.getElementById("toast");
    t.textContent = s;
    t.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add("hidden"); }, 3500);
  }

  // The windows over the picture: one at a time, with the remote's keys.
  function open(w) { win = w; }
  function close() { win = null; layer.innerHTML = ""; layer.onclick = layer.onmouseover = layer.onwheel = null; }

  // Back to the TV's Home, as LG asks of an app's first page (webOS.platformBack, without its library).
  function exit() {
    try { if (window.PalmSystem && PalmSystem.platformBack) return PalmSystem.platformBack(); } catch (e) {}
    try { if (window.webOS && webOS.platformBack) return webOS.platformBack(); } catch (e) {}
    window.close();
  }

  function askCode(error, canClose) {
    CodeScreen(error, canClose && all.length > 0, function (code, url) {
      Store.set("code", code);
      Store.set("url", url);
      load();
    });
  }

  // The list of the code (or of the address): kept, so the next start has the channels at once.
  function load() {
    var src = Store.get("url", "") || Store.get("code", "");
    if (!src) return start();
    Api.list(src, function (err, text, ex) {
      if (err === "code") { Store.set("m3u", ""); setData(""); return askCode(text, false); }
      if (err) { if (!all.length) toast("ئینتەرنێت نییە یان سێرڤەر وەڵام ناداتەوە، دووبارە هەوڵ دەدرێتەوە"); setTimeout(load, 15000); return; }
      Store.set("expires", ex || "");
      try { Store.set("m3u", text); } catch (e) {}
      setData(text);
      var d = Api.daysLeft(ex);
      if (d !== null && d >= 0 && d <= 5) toast("بەشداریکردنەکەت " + Card.ku(d) + " ڕۆژی ماوە");
    });
  }
  // A TV with no code yet asks the server for its own (Join.kt); when it gives none, the code screen.
  function start() {
    Api.join(function (code, msg) {
      if (code) { Store.set("code", code); Store.set("url", ""); load(); }
      else askCode(msg, false);
    });
  }

  function setData(text) {
    all = M3u.order(M3u.parse(text, "Other").channels);
    if (playing) playing = all.filter(function (c) { return c.url === playing.url; })[0] || playing;
    rebuild();
  }

  function inMode() { return all.filter(function (c) { return !!c.radio === radio; }); }
  function rebuild() {
    var list = inMode(), seen = [];
    list.forEach(function (c) { if (seen.indexOf(c.group) < 0) seen.push(c.group); });
    groups = [radio ? ALL_RADIO : ALL_TV].concat(list.some(isFav) ? [FAV] : []).concat(seen);
    gi = Math.min(gi, groups.length - 1);
    apply();
  }
  function inGroup(i) {
    var list = inMode(), g = groups[i];
    if (i === 0) return list;
    if (g === FAV) return list.filter(isFav);
    return list.filter(function (c) { return c.group === g; });
  }
  function apply() {
    shown = inGroup(gi);
    var i = playing ? indexOf(playing) : -1;
    List.place(i >= 0 ? i : 0);
    if (List.open()) List.draw();
    autoplay();
  }
  function indexOf(c) {
    for (var i = 0; i < shown.length; i++) if (shown[i].url === c.url) return i;
    return -1;
  }
  function pickGroup(i) { gi = i; apply(); List.show(); }

  // The channel watched last, when Settings say so; else the first.
  function autoplay() {
    if (playing || !shown.length) return;
    var last = Store.get("resume", true) ? Store.get("last", "") : "";
    var c = shown.filter(function (x) { return x.url === last; })[0] || shown[0];
    play(c, !List.open());
  }

  function play(c, card) {
    if (!c) return;
    if (playing && playing.url !== c.url) prev = playing;
    playing = c;
    Store.set("last", c.url);
    Player.play(c);
    var radioBox = document.getElementById("radioName");
    if (radioBox) radioBox.parentNode.removeChild(radioBox);
    if (c.radio) {
      var d = document.createElement("div");
      d.id = "radioName";
      d.className = "radio";
      d.textContent = c.name;
      document.body.insertBefore(d, document.getElementById("mark"));
    }
    if (List.open()) List.draw();
    if (card) Card.show();
  }
  function step(d) {
    if (!shown.length) return;
    var i = playing ? indexOf(playing) : -1;
    play(shown[i < 0 ? 0 : (i + d + shown.length) % shown.length], true);
  }
  function full(on) {
    if (on) { List.hide(); Card.show(); }
    else { Card.hide(); var i = playing ? indexOf(playing) : -1; if (i >= 0) List.place(i); List.show(); }
  }

  function toggleRadio() {
    if (!radio && !all.some(function (c) { return c.radio; })) return toast("هیچ ڕادیۆیەک لە لیستەکەدا نییە");
    radio = !radio;
    gi = 0;
    document.getElementById("chipGreen").textContent = radio ? "TV" : "Radio&TV";
    rebuild();
    List.show();
    toast(radio ? "ڕادیۆ" : "تیڤی");
  }
  function toggleFav(c) {
    if (!c) return;
    var f = favs(), i = f.indexOf(c.url);
    if (i >= 0) f.splice(i, 1); else f.push(c.url);
    Store.set("favs", f);
    toast(i >= 0 ? "لە دڵخوازەکان لابرا" : "★ زیادکرا بۆ دڵخوازەکان");
    var name = groups[gi];
    rebuild();
    var k = groups.indexOf(name);
    if (k >= 0 && k !== gi) { gi = k; apply(); }
  }

  // Number keys: the channel of that number, a moment after the last one; 0 alone goes back to the one before.
  function digit(n) {
    digits += n;
    toast(digits);
    clearTimeout(digitTimer);
    digitTimer = setTimeout(function () {
      var v = parseInt(digits, 10);
      digits = "";
      if (v === 0) { if (prev) play(prev, true); return; }
      if (v >= 1 && v <= shown.length) { full(true); play(shown[v - 1], true); }
    }, 1500);
  }

  function applySettings() {
    Player.zoom(Store.get("zoom", "fit"));
  }

  // OK on the list: the channel the list stands on plays; the one already playing fills the screen.
  function listOk() { var c = List.current(); if (c && playing && c.url === playing.url) full(true); else play(c, false); }

  document.addEventListener("keydown", function (e) {
    if (win) { if (win.key(e)) e.preventDefault(); return; }
    if (press(e.keyCode)) e.preventDefault();
  });

  // A key of the remote, pressed or clicked with the Magic Remote's pointer; true when the app used it.
  // BACK on the whole picture (the app's first page) goes to the TV's Home, as LG asks; on the list, to the picture.
  function press(k) {
    var used = true;
    if (k >= 48 && k <= 57) digit(k - 48);
    else if (k === K.RED) { if (!List.open()) full(false); CategoryScreen(); }
    else if (k === K.GREEN) toggleRadio();
    else if (k === K.YELLOW) toggleFav(List.open() ? List.current() : playing);
    else if (k === K.BLUE) SettingsScreen();
    else if (List.open()) {
      if (k === K.UP) List.move(-1);
      else if (k === K.DOWN) List.move(1);
      else if (k === K.CH_UP) List.page(-1);
      else if (k === K.CH_DOWN) List.page(1);
      else if (k === K.LEFT || k === K.RIGHT) { gi = (gi + (k === K.LEFT ? -1 : 1) + groups.length) % groups.length; List.place(0); apply(); }
      else if (k === K.OK) listOk();
      else if (k === K.BACK || k === K.ESC) { if (playing) full(true); else exit(); }
      else used = false;
    } else {
      if (k === K.UP || k === K.CH_UP) step(1);
      else if (k === K.DOWN || k === K.CH_DOWN) step(-1);
      else if (k === K.OK) full(false);
      else if (k === K.BACK || k === K.ESC) exit();
      else if (k === K.LEFT || k === K.RIGHT) Card.show();
      else used = false;
    }
    return used;
  }

  // The Magic Remote's pointer: the colour chips and ◀ ▶ of the list, the keys on the channel card, and a click on
  // the picture (which opens the list, as OK does).
  var chips = document.querySelectorAll("#list .chip"), arrows = document.querySelectorAll("#list .grp span");
  [K.RED, K.GREEN, K.YELLOW, K.BLUE].forEach(function (k, i) { if (chips[i]) chips[i].onclick = function () { press(k); }; });
  if (arrows[0]) arrows[0].onclick = function () { press(K.LEFT); };
  if (arrows[1]) arrows[1].onclick = function () { press(K.RIGHT); };
  document.addEventListener("click", function (e) {
    if (win) return;
    for (var t = e.target; t && t !== document.body; t = t.parentNode) {
      if (t.getAttribute && t.getAttribute("data-k")) return press(+t.getAttribute("data-k"));
      if (t.id === "list" || t.id === "toast") return;
    }
    if (!List.open()) full(false);
  });

  // Away from the app (another app, or the TV's home), the stream stops; back again, it plays.
  document.addEventListener("visibilitychange", function () {
    if (document.hidden) Player.stop();
    else if (playing) Player.play(playing);
  });

  Player.meters(function (s, q) { List.meters(s, q); Card.meters(s, q); });

  function boot() {
    applySettings();
    var kept = Store.get("m3u", "");
    // As on Android, the app opens on the whole picture; OK brings the list.
    if (kept) setData(kept);
    if (Store.get("url", "") || Store.get("code", "")) load(); else start();
  }

  return {
    boot: boot, load: load, askCode: askCode, open: open, close: close, exit: exit, toast: toast, applySettings: applySettings,
    shown: function () { return shown; }, playing: function () { return playing; }, previous: function () { return prev; },
    isFav: isFav, radioMode: function () { return radio; }, groups: function () { return groups; },
    groupIndex: function () { return gi; }, groupName: function () { return groups[gi] || ""; },
    inGroup: inGroup, pickGroup: pickGroup, listOk: listOk
  };
})();

Main.boot();
