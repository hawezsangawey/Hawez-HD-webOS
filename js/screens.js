// The windows over the picture: the code screen (ActivationScreen.kt) and «Category» beside the list
// (CategoryScreen.kt). Each one is put in #layer and takes the remote's keys while it is open (Main.open).
var K = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406,
  CH_UP: 33, CH_DOWN: 34, ESC: 27, BACKSPACE: 8 };
var layer = document.getElementById("layer");

// The code screen: a code, or the address of a list (M3U). "error" is the server's word, if it refused one.
function CodeScreen(error, canClose, done) {
  var url = false, at = 0;
  layer.innerHTML =
    '<div class="screen"><div class="glow a"></div><div class="glow b"></div><div class="box rtl">' +
      '<div class="h">H</div><h1>Hawez HD</h1>' +
      '<p id="cHint"></p><input id="cField" class="field" autocomplete="off" spellcheck="false">' +
      '<p class="err" id="cErr"></p>' +
      '<div class="btns"><div class="btn" id="cGo">چوونەژوورەوە</div><div class="btn" id="cMode"></div></div>' +
      '<div class="small">ئەم ئەپە هیچ کەناڵێک لەخۆ ناگرێت؛ تەنها ئەو لیستە پەخش دەکات کە بە کۆد یان لینک دەیدەیت.</div>' +
    "</div></div>";
  var field = document.getElementById("cField"), parts = [field, document.getElementById("cGo"), document.getElementById("cMode")];
  document.getElementById("cErr").textContent = error || "";

  function mode() {
    field.className = "field" + (url ? " url" : "");
    field.dir = "ltr";
    field.placeholder = url ? "http://…/list.m3u" : "XXXX-XXXX";
    field.value = url ? Store.get("url", "") : Store.get("code", "");
    document.getElementById("cHint").textContent = url ? "لینکی لیستەکەت (M3U) بنووسە" : "کۆدەکەت بنووسە";
    document.getElementById("cMode").textContent = url ? "بە کۆد" : "زیادکردنی لینکی M3U";
  }
  function paint() {
    for (var i = 0; i < parts.length; i++) parts[i].classList.toggle("focus", i === at);
    if (at !== 0) field.blur();
  }
  function go() {
    var v = field.value.trim();
    if (!v) { document.getElementById("cErr").textContent = url ? "لینکەکە بنووسە" : "کۆدەکە بنووسە"; return; }
    if (url && !/^https?:\/\//i.test(v)) { document.getElementById("cErr").textContent = "لینکەکە دەبێت بە http دەست پێ بکات"; return; }
    field.blur();
    Main.close();
    done(url ? "" : v.toUpperCase(), url ? v : "");
  }
  mode();
  paint();

  Main.open({
    key: function (e) {
      var k = e.keyCode;
      if (document.activeElement === field) {
        // While the TV's keyboard is up, it has the keys; OK (its Enter) sends what was written.
        if (k === K.OK) { go(); return true; }
        if (k === K.DOWN) { field.blur(); at = 1; paint(); return true; }
        if (k === K.BACK || k === K.ESC) { field.blur(); return true; }
        return false;
      }
      if (k === K.UP) at = 0;
      else if (k === K.DOWN && at === 0) at = 1;
      else if (k === K.RIGHT && at === 2) at = 1;
      else if (k === K.LEFT && at === 1) at = 2;
      else if (k === K.OK) {
        if (at === 0) field.focus();
        else if (at === 1) go();
        else { url = !url; mode(); }
      } else if ((k === K.BACK || k === K.ESC) && canClose) { Main.close(); return true; }
      else if (k === K.BACK || k === K.ESC) { Main.exit(); return true; }
      paint();
      return true;
    }
  });
  // The Magic Remote's pointer: standing on a part stands the remote's focus on it; a click presses it.
  parts.forEach(function (p, i) { p.onmouseover = function () { if (at !== i) { at = i; paint(); } }; });
  field.onclick = function () { at = 0; paint(); field.focus(); };
  parts[1].onclick = go;
  parts[2].onclick = function () { url = !url; mode(); };
}

// «Category»: five categories in sight; the one the remote stands on is big and yellow, the others fade the
// further they are from it, each with its count. ▲▼ move, ◀▶ a page, OK opens it, red or BACK closes.
function CategoryScreen() {
  var names = Main.groups(), at = Main.groupIndex();
  function count(i) { return Main.inGroup(i).length; }
  function draw() {
    var from = Math.max(0, Math.min(at - 2, names.length - 5)), h = "";
    for (var i = from; i < Math.min(names.length, from + 5); i++) {
      var d = Math.abs(i - at), op = d === 0 ? 1 : d === 1 ? 0.8 : 0.55;
      h += '<div class="it' + (i === at ? " on" : "") + '" data-i="' + i + '" style="opacity:' + op + '"><span class="i">' + (i + 1) + "</span><span>" +
        Card.esc(names[i]) + '</span><span class="c">' + count(i) + "</span></div>";
    }
    layer.innerHTML = '<div class="cat"><span class="tip">◀</span><div class="head"><b class="red" style="font-size:24px">●</b>' +
      '<b style="margin-left:12px">Category</b><span class="k">' + (Main.radioMode() ? "Radio" : "TV") + '</span></div><div class="ln"></div>' +
      h + '<div class="ft">◀ ▶ لاپەڕە · ● سوور داخستن</div></div>';
  }
  draw();
  // The pointer: a category clicked opens; the wheel moves; a click outside the card closes it.
  function itemOf(t) {
    for (; t && t !== layer; t = t.parentNode) if (t.getAttribute && t.getAttribute("data-i") !== null) return +t.getAttribute("data-i");
    return null;
  }
  layer.onclick = function (e) {
    var i = itemOf(e.target);
    if (i !== null) { Main.close(); Main.pickGroup(i); }
    else if (!e.target.closest || !e.target.closest(".cat")) Main.close();
  };
  layer.onwheel = function (e) { e.preventDefault(); at = Math.max(0, Math.min(names.length - 1, at + (e.deltaY > 0 ? 1 : -1))); draw(); };
  Main.open({
    key: function (e) {
      var k = e.keyCode, n = names.length;
      if (k === K.UP) at = (at - 1 + n) % n;
      else if (k === K.DOWN) at = (at + 1) % n;
      else if (k === K.LEFT) at = Math.max(0, at - 5);
      else if (k === K.RIGHT) at = Math.min(n - 1, at + 5);
      else if (k === K.OK) { Main.close(); Main.pickGroup(at); return true; }
      else if (k === K.RED || k === K.BACK || k === K.ESC) { Main.close(); return true; }
      else return true;
      draw();
      return true;
    }
  });
}
