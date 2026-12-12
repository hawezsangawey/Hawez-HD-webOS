// The picture: webOS plays HLS (.m3u8) and most live streams in its own <video>. In a computer's browser, for
// testing, hls.js is used when it is on the page. S and Q are worked out every second: S from how much of the
// stream is waiting ahead, Q from the frames dropped.
var Player = (function () {
  var v = document.getElementById("video"), hls = null, now = null, tries = 0, onMeters = function () {};
  var lastDropped = 0, lastTotal = 0;

  function native() { return !!(v.canPlayType("application/vnd.apple.mpegurl") || v.canPlayType("application/x-mpegURL")); }

  function play(c) {
    now = c;
    tries = 0;
    start();
  }
  function start() {
    if (!now) return;
    stopHls();
    var u = now.url;
    lastDropped = lastTotal = 0;
    if (/\.m3u8(\?|$)/i.test(u) && !native() && window.Hls && Hls.isSupported()) {
      hls = new Hls({ lowLatencyMode: false });
      hls.loadSource(u);
      hls.attachMedia(v);
      hls.on(Hls.Events.ERROR, function (e, d) { if (d.fatal) failed(); });
    } else {
      v.src = u;
    }
    var p = v.play();
    if (p && p.catch) p.catch(function () {});
  }
  function stopHls() { if (hls) { try { hls.destroy(); } catch (e) {} hls = null; } }
  function stop() { now = null; stopHls(); v.removeAttribute("src"); try { v.load(); } catch (e) {} }

  // A stream that stops: tried again twice, three seconds apart, then the viewer is told.
  function failed() {
    if (!now) return;
    if (tries++ < 2) { setTimeout(start, 3000); return; }
    Main.toast("ئەم کەناڵە ئێستا کار ناکات، کەناڵێکی تر تاقی بکەرەوە");
  }
  v.addEventListener("error", failed);
  v.addEventListener("playing", function () { tries = 0; });

  function zoom(z) { v.className = z === "fill" || z === "zoom" ? z : ""; }

  // The height of the picture as the card names it.
  function size() {
    var h = v.videoHeight || 0;
    if (!h) return "";
    return h >= 2000 ? "4K" : h >= 1000 ? "FHD" : h >= 700 ? "HD" : "SD";
  }

  setInterval(function () {
    if (!now) return onMeters(0, 0);
    var ahead = 0;
    try { if (v.buffered.length) ahead = v.buffered.end(v.buffered.length - 1) - v.currentTime; } catch (e) {}
    var s = v.readyState >= 3 ? Math.max(10, Math.min(100, Math.round(ahead * 12))) : 0;
    var q = s ? 100 : 0;
    if (s && v.getVideoPlaybackQuality) {
      var pq = v.getVideoPlaybackQuality(), d = pq.droppedVideoFrames - lastDropped, t = pq.totalVideoFrames - lastTotal;
      lastDropped = pq.droppedVideoFrames;
      lastTotal = pq.totalVideoFrames;
      if (t > 0) q = Math.max(0, Math.round(100 - (d / t) * 300));
    }
    onMeters(s, q);
  }, 1000);

  return {
    play: play, stop: stop, zoom: zoom, size: size,
    fps: function () { return 0; },
    meters: function (f) { onMeters = f; },
    channel: function () { return now; }
  };
})();
