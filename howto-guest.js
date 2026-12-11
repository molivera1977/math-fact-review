/* ── HOW IT WORKS = A SHORT VIDEO, FOR GUESTS ONLY ─────────────────────────────
   Marcos 12/11: "Im thinking of getting rid of the directions page in exchange for a short video" → "i want different ones
   for my students and ones for guests" → on these sites, "my kids wont probably need directions for these sites" → "Yes,
   do that" (guests only) → "Yes, push them". A student never sees any of this: the file does nothing without ?share.

   On a guest link: the first time a guest starts, howto/guests.webm (.mp4 for a browser without WebM) plays over the menu.
   It shows this site's real screens in Ava. "I'm Ready" opens when it ends (no skipping ahead); then ▶ Watch How It Works
   on the menu plays it again (✕ or Esc closes it). A guest link starts fresh every visit (share.js), so every visit
   starts with it. A teacher's 👀 Try it link (&teach=) goes straight in.

   The same file on every site that has it (Math Fact Review, QPS, Multiplication, Division); each page says:
     <script src="howto-guest.js?v=1" data-start="#guest-start" data-after="#menu-screen .student-bar" data-v="1"></script>
   data-start: what a guest taps to start ("load" = the page opens on the menu: QPS); data-after: the ▶ button goes after
   this; data-v: the ?v= on the video files. The path sites (Inference Practice …) have their own copy in script.js. */
(function () {
  if (!window.SHARE_MODE || new URLSearchParams(location.search).has('teach')) return;
  const me = document.currentScript.dataset;
  const V = me.v || '1';
  let seen = false, furthest = 0, back = null;

  const css = document.createElement('style');
  css.textContent = `
.howto-modal { position: fixed; inset: 0; z-index: 100000; display: flex; align-items: center; justify-content: center; padding: 16px; background: rgba(0,0,0,0.78); overflow: auto; }
.howto-modal[hidden], .howto-modal [hidden] { display: none !important; }
.howto-box { width: min(960px, 100%); text-align: center; }
.howto-box h2 { margin: 0 0 10px; color: #fff; font-size: 1.4rem; }
.howto-stage { position: relative; }
.howto-play { position: absolute; inset: 0; margin: auto; width: max-content; height: max-content; background: #ffb300; color: #222; border: none; border-radius: 999px; padding: 18px 34px; font: inherit; font-weight: 800; font-size: 1.5rem; cursor: pointer; box-shadow: 0 6px 24px rgba(0,0,0,0.5); }
.howto-video { display: block; width: 100%; aspect-ratio: 16 / 9; margin: 0 0 12px; border-radius: 14px; background: #0b4f45; }
.howto-wait { color: #fff; font-weight: 700; margin: 0 0 12px; font-size: 1.05rem; }
.howto-btn { background: #fff; color: #222; border: none; border-radius: 12px; padding: 13px 24px; font: inherit; font-weight: 800; font-size: 1.1rem; cursor: pointer; }
.howto-btn:disabled { opacity: 0.55; cursor: not-allowed; }
.howto-again { display: block; margin: 10px auto 14px; background: #fff; color: #0b5c50; border: 2px solid #0e7c6b; border-radius: 999px; padding: 8px 20px; font: inherit; font-weight: 800; cursor: pointer; }`;
  document.head.appendChild(css);

  const modal = document.createElement('div');
  modal.id = 'howto-modal';
  modal.className = 'howto-modal';
  modal.hidden = true;
  modal.setAttribute('role', 'dialog');
  modal.setAttribute('aria-modal', 'true');
  modal.setAttribute('aria-label', 'How It Works video');
  modal.innerHTML = '<div class="howto-box"><h2>📋 How It Works</h2>' +
    '<div class="howto-stage"><video id="howto-video" class="howto-video" playsinline preload="none" controls controlslist="nodownload noplaybackrate" disablepictureinpicture></video>' +
    '<button type="button" id="howto-play" class="howto-play" hidden>▶ Play the video</button></div>' +
    '<p id="howto-wait" class="howto-wait"></p>' +
    '<button type="button" id="howto-ready" class="howto-btn"></button></div>';
  document.body.appendChild(modal);
  const video = modal.querySelector('#howto-video'), wait = modal.querySelector('#howto-wait'), ready = modal.querySelector('#howto-ready');
  const play = modal.querySelector('#howto-play');
  video.innerHTML = `<source src="howto/guests.webm?v=${V}" type="video/webm"><source src="howto/guests.mp4?v=${V}" type="video/mp4">`;
  video.poster = `howto/guests.jpg?v=${V}`;   // the video fades in from black: its first picture shows instead

  function shut() {
    ready.disabled = !seen;
    ready.textContent = seen ? '✕ Close the video · back to the menu' : '⏳ Watch the video first…';
    wait.hidden = seen;
    wait.textContent = '▶ Watch the video to the end. Then the button opens.';
  }
  function open() {
    if (!modal.hidden) return;
    back = document.activeElement;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    shut();
    modal.hidden = false;
    video.preload = 'auto';   // load it now, even when the browser waits for a tap to play (its first frame shows)
    try { video.currentTime = 0; } catch (e) { /* not loaded yet: it starts at 0 anyway */ }
    const p = video.play();
    // the page opened by itself (QPS): the browser plays no sound before a tap, so a big ▶ Play is there to tap
    if (p && p.catch) p.catch(() => { if (modal.hidden || !video.paused) return; play.hidden = false; play.focus({ preventScroll: true }); });
    (seen ? ready : video).focus({ preventScroll: true });
  }
  function close() {
    video.pause();
    play.hidden = true;
    modal.hidden = true;
    if (back && back.isConnected) back.focus({ preventScroll: true });
  }

  // no skipping ahead the first time: a jump past what has played goes back to it
  video.addEventListener('timeupdate', () => { if (!video.seeking && video.currentTime > furthest) furthest = video.currentTime; });
  video.addEventListener('seeking', () => { if (!seen && video.currentTime > furthest + 1) video.currentTime = furthest; });
  video.addEventListener('ended', () => {
    if (seen) return;
    seen = true;
    wait.hidden = true;
    ready.disabled = false;
    ready.textContent = "✅ I'm Ready — Let's Begin!";
    ready.focus({ preventScroll: true });
  });
  ready.addEventListener('click', close);
  play.addEventListener('click', () => { video.play().catch(() => {}); });
  video.addEventListener('play', () => { play.hidden = true; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && seen && !modal.hidden) close(); });

  // ▶ Watch How It Works, on the guest's menu
  const again = document.createElement('button');
  again.type = 'button';
  again.id = 'howto-again';
  again.className = 'howto-again';
  again.textContent = '▶ Watch How It Works (the video)';
  again.addEventListener('click', open);
  const spot = document.querySelector(me.after);
  if (spot) spot.insertAdjacentElement('afterend', again);

  // the first start of the visit: the guest's start button (on the teacher link share.js's 🎒 card taps the same one)
  const start = me.start === 'load' ? '[data-guest-start]' : `${me.start}, [data-guest-start]`;
  document.addEventListener('click', e => { if (!seen && e.target.closest && e.target.closest(start)) open(); });
  if (me.start === 'load' && !window.SHARE_TEACHER) open();
})();
