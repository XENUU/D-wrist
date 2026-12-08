/* ==========================================================================
   D-wrist — Script principal
   --------------------------------------------------------------------------
   1. Utilitaires
   2. Carrousel (physique ressort + inertie, drag, swipe, molette, clavier)
   3. Lecteur audio (lecture, progression, morceau précédent / suivant)
   4. Paroles synchronisées (parse LRC, ligne active, auto-scroll)
   5. Transitions FLIP entre accueil et page musique
   6. Routing par hash (#slug) + démarrage
   ========================================================================== */

(function () {
  'use strict';

  /* ========================================================================
     1. UTILITAIRES
     ======================================================================== */

  const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOTION = REDUCED ? 0.01 : 1; // multiplicateur des durées

  // Les données viennent de tracks.js (chargé avant ce fichier)
  const TRACK_LIST = (typeof TRACKS !== 'undefined' && Array.isArray(TRACKS)) ? TRACKS : [];

  const $ = (sel) => document.querySelector(sel);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const easeOutQuint = (p) => 1 - Math.pow(1 - p, 5); // proche de cubic-bezier(0.22,1,0.36,1)

  const dom = {
    home: $('#home'),
    carousel: $('#carousel'),
    track: $('#carouselTrack'),
    caption: $('#caption'),
    captionTitle: $('#captionTitle'),
    captionArtist: $('#captionArtist'),
    hint: $('#hint'),
    logo: $('#home .logo'),
    logoImg: $('#home .logo-img'),

    player: $('#player'),
    backBtn: $('#backBtn'),
    playerHead: $('#playerHead'),
    playerCover: $('#playerCover'),
    playerMeta: $('#playerMeta'),
    playerTitle: $('#playerTitle'),
    playerArtist: $('#playerArtist'),
    lyrics: $('#lyrics'),
    lyricsInner: $('#lyricsInner'),
    controls: $('#controls'),
    progress: $('#progress'),
    progressFill: $('#progressFill'),
    progressThumb: $('#progressThumb'),
    timeCurrent: $('#timeCurrent'),
    timeTotal: $('#timeTotal'),
    playBtn: $('#playBtn'),
    prevBtn: $('#prevBtn'),
    nextBtn: $('#nextBtn'),

    audio: $('#audio'),
    backdropImg: $('#backdropImg'),
    flashes: $('#flashes'),
    sparkles: $('#sparkles'),
    hudCash: $('#hudCash'),
    beams: document.querySelectorAll('.bw'),
    bloom: $('#bloom'),
    toast: $('#toast'),

    menu: $('#menu'),
    menuAlbumVis: $('#menuAlbumVis'),
    menuAlbumMeta: $('#menuAlbumMeta'),
    menuCarVis: $('#menuCarVis'),

    album: $('#album'),
    albumScroll: $('#albumScroll'),
    albumArt: $('#albumArt'),
    albumTitle: $('#albumTitle'),
    albumSub: $('#albumSub'),
    albumPlay: $('#albumPlay'),
    albumEdit: $('#albumEdit'),
    albumTools: $('#albumTools'),
    albumStatus: $('#albumStatus'),
    albumReset: $('#albumReset'),
    albumExport: $('#albumExport'),
    albumLock: $('#albumLock'),
    tracklist: $('#tracklist'),
    tracklistOut: $('#tracklistOut'),
    albumOut: $('#albumOut'),
    lock: $('#lock'),
    lockForm: $('#lockForm'),
    lockInput: $('#lockInput'),
    lockCancel: $('#lockCancel'),
    mini: $('#mini'),
    miniProgress: $('#miniProgress'),
    miniFill: $('#miniFill'),
    miniCover: $('#miniCover'),
    miniTitle: $('#miniTitle'),
    miniTime: $('#miniTime'),
    miniPrev: $('#miniPrev'),
    miniPlay: $('#miniPlay'),
    miniNext: $('#miniNext'),
    miniLyrics: $('#miniLyrics'),
    miniRepeat: $('#miniRepeat'),
    miniOpen: $('#miniOpen'),
    np: $('#np'),
    npBg: $('#npBg'),
    npClose: $('#npClose'),
    npAlbum: $('#npAlbum'),
    npCover: $('#npCover'),
    npTitle: $('#npTitle'),
    npArtist: $('#npArtist'),
    npProgress: $('#npProgress'),
    npFill: $('#npFill'),
    npThumb: $('#npThumb'),
    npCur: $('#npCur'),
    npDur: $('#npDur'),
    npShuffle: $('#npShuffle'),
    npPrev: $('#npPrev'),
    npPlay: $('#npPlay'),
    npNext: $('#npNext'),
    npScroll: $('#npScroll'),
    mood: $('.mood'),
    npLine: $('#npLine'),
    npCard: $('#npCard'),
    npCardPanel: $('#npCardPanel'),
    npCardBox: $('#npCardBox'),
    npCardInner: $('#npCardInner'),
  };

  const audio = dom.audio;

  // État global de l'application
  const state = {
    view: null,              // 'menu' | 'home' | 'album' | 'player'
    current: -1,             // index du morceau chargé dans le lecteur
    queue: null,             // ordre de lecture (index) ; null = ordre du carrousel
    fromMini: false,         // paroles ouvertes depuis le mini-lecteur (ne relance pas la lecture)
    repeat: 'off',           // album : 'off' (s'arrête à la fin) | 'all' (recommence) | 'one' (boucle le morceau)
    shuffle: false,          // album : lecture aléatoire
    order: null,             // ordre mélangé de state.queue (si shuffle)
    npOpen: false,           // lecteur plein écran ouvert
    reopenNp: false,         // rouvrir le lecteur plein écran en revenant des paroles
    navigatedFromHome: false,// vrai si on est arrivé sur le lecteur depuis le carrousel
    booted: false,
  };

  /** Formate des secondes en m:ss */
  function formatTime(sec) {
    if (!isFinite(sec) || sec < 0) sec = 0;
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return m + ':' + String(s).padStart(2, '0');
  }

  function escapeXml(str) {
    return String(str).replace(/[<>&'"]/g, (c) => ({
      '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
    }[c]));
  }

  /** Cover de remplacement monochrome (SVG généré) si l'image est absente */
  const placeholderCache = new Map();
  function placeholderCover(track) {
    if (placeholderCache.has(track.id)) return placeholderCache.get(track.id);
    const svg =
      `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 600 600'>` +
      `<defs><radialGradient id='g' cx='28%' cy='22%' r='95%'>` +
      `<stop offset='0' stop-color='#dcdcdc'/><stop offset='.42' stop-color='#3b3b3b'/><stop offset='1' stop-color='#050505'/>` +
      `</radialGradient><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/>` +
      `<feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncA type='table' tableValues='0 .4'/></feComponentTransfer></filter></defs>` +
      `<rect width='600' height='600' fill='url(#g)'/><rect width='600' height='600' filter='url(#n)'/>` +
      `<text x='50%' y='86%' text-anchor='middle' font-family='Georgia,serif' font-size='40' letter-spacing='6' fill='#f2f2f2'>` +
      `${escapeXml(track.title.toUpperCase())}</text></svg>`;
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    placeholderCache.set(track.id, uri);
    return uri;
  }

  /** Affecte la cover d'un morceau à une <img>, avec repli automatique */
  function setCover(img, track) {
    img.onerror = () => {
      img.onerror = null;
      img.src = placeholderCover(track);
    };
    img.src = track.cover || placeholderCover(track);
  }

  /** Petit message temporaire en bas de l'écran */
  let toastTimer = 0;
  function toast(message) {
    dom.toast.textContent = message;
    dom.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => dom.toast.classList.remove('is-visible'), 3000);
  }

  function hideHint() {
    dom.hint.classList.add('is-hidden');
  }

  /* ========================================================================
     2. CARROUSEL
     ------------------------------------------------------------------------
     La position est un nombre flottant `pos` (0 = 1er morceau, 1 = 2e...).
     Un ressort amorti ramène `pos` vers `target` (entier = snap), ce qui
     donne naturellement l'inertie quand on lâche avec de la vitesse.
     Chaque frame, on calcule transform/opacity de chaque cover.
     ======================================================================== */

  const car = {
    items: [],      // { el, blur, shade, visible }
    pos: 0,         // position actuelle (flottante)
    target: 0,      // position visée
    vel: 0,         // vitesse (index / seconde)
    size: 300,      // taille d'une cover en px
    step: 220,      // distance en px entre la cover centrale et sa voisine
    raf: 0,
    lastT: 0,
    active: -1,     // index de la cover centrée
    pointer: null,  // infos du drag en cours
    wheelTimer: 0,
  };

  const SPRING_K = 180;                          // raideur
  const SPRING_C = 2 * Math.sqrt(SPRING_K);      // amortissement critique (pas de rebond)

  function buildCarousel() {
    if (!TRACK_LIST.length) {
      dom.track.innerHTML = '<p class="carousel-empty">Aucun morceau pour le moment.</p>';
      return;
    }
    const frag = document.createDocumentFragment();
    TRACK_LIST.forEach((track, i) => {
      const el = document.createElement('div');
      el.className = 'c-item';
      el.dataset.index = i;
      el.setAttribute('role', 'button');
      el.setAttribute('aria-label', `${track.title} — ${track.artist || 'D-wrist'}`);
      el.innerHTML =
        '<div class="c-cover">' +
          '<img class="c-img" alt="" draggable="false" decoding="async">' +
          '<img class="c-img c-img--blur" alt="" draggable="false" decoding="async" aria-hidden="true">' +
          '<span class="c-shade"></span>' +
        '</div>';
      const [sharp, blur] = el.querySelectorAll('img');
      setCover(sharp, track);
      setCover(blur, track);
      frag.appendChild(el);
      car.items.push({
        el,
        cover: el.firstElementChild,
        img: sharp,
        blur,
        shade: el.querySelector('.c-shade'),
        visible: true,
      });
    });
    dom.track.appendChild(frag);
  }

  /**
   * Calcule la taille et la position des covers selon l'écran.
   * On mesure l'espace réellement libre entre le bas du logo et le petit
   * texte d'aide en bas, on y réserve la place du titre, puis on centre la
   * cover dans ce qui reste → le logo ne chevauche jamais les covers.
   */
  function layoutCarousel() {
    const w = dom.carousel.clientWidth;
    const h = dom.carousel.clientHeight;
    if (!w || !h) return; // vue cachée

    const homeTop = dom.home.getBoundingClientRect().top;
    const logoBottom = dom.logo.getBoundingClientRect().bottom - homeTop;
    const hintTop = dom.hint.getBoundingClientRect().top - homeTop;

    const gapTop = clamp(h * 0.035, 12, 40);       // logo ↔ cover
    const gapCaption = clamp(h * 0.025, 12, 26);   // cover ↔ titre
    const captionH = Math.max(dom.caption.offsetHeight, 56);
    const zoneTop = logoBottom + gapTop;
    const zoneBottom = hintTop - 10 - captionH - gapCaption;
    const avail = zoneBottom - zoneTop;

    car.size = Math.round(clamp(Math.min(w * 0.66, avail, 440), 110, 440));
    car.step = car.size * (w >= 900 ? 0.92 : 0.74);

    // Centre la cover dans la zone libre (sans remonter sous le logo)
    const coverTop = Math.max(zoneTop, zoneTop + (avail - car.size) / 2);
    dom.home.style.setProperty('--cover-size', car.size + 'px');
    dom.home.style.setProperty('--center-y', (coverTop + car.size / 2).toFixed(1) + 'px');
    dom.home.style.setProperty('--caption-y', (coverTop + car.size + gapCaption).toFixed(1) + 'px');
  }

  function relayoutHome() {
    if (state.view !== 'home') return;
    layoutCarousel();
    renderCarousel();
  }

  /** Applique les transformations de chaque cover selon `car.pos` */
  function renderCarousel() {
    const { items, pos, step } = car;
    if (!items.length) return;

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const o = i - pos;          // décalage par rapport au centre
      const a = Math.abs(o);

      // Les covers trop loin sont masquées (et on ne les calcule pas)
      const show = a < 3.2;
      if (show !== it.visible) {
        it.el.style.visibility = show ? '' : 'hidden';
        it.visible = show;
      }
      if (!show) continue;

      // Position horizontale : espacement normal jusqu'à la voisine, puis resserré
      const x = Math.sign(o) * (a <= 1 ? a * step : step + (a - 1) * step * 0.62);
      // Échelle : 1 au centre, 0.72 pour les voisines, plus petit ensuite
      const scale = a <= 1 ? 1 - a * 0.28 : Math.max(0.4, 0.72 - (a - 1) * 0.14);

      it.el.style.transform = `translate3d(${x.toFixed(2)}px,0,0) scale(${scale.toFixed(4)})`;
      it.el.style.opacity = a <= 2 ? '1' : Math.max(0, 1 - (a - 2) * 0.9).toFixed(3);
      it.el.style.zIndex = String(100 - Math.round(a * 10));
      it.blur.style.opacity = Math.min(1, a).toFixed(3);              // flou
      it.shade.style.opacity = (Math.min(a, 2.2) * 0.3).toFixed(3);   // assombrissement
    }

    const active = clamp(Math.round(pos), 0, items.length - 1);
    if (active !== car.active) setActive(active, true);
  }

  /** Met à jour le titre sous la cover centrale */
  function setActive(i, animate) {
    const prev = car.active;
    car.active = i;
    if (car.items[prev]) car.items[prev].el.classList.remove('is-active');
    car.items[i].el.classList.add('is-active');

    const track = TRACK_LIST[i];
    dom.captionTitle.textContent = track.title;
    dom.captionArtist.textContent = track.artist || 'D-wrist';

    if (animate && prev !== -1) {
      dom.caption.animate(
        [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 480 * MOTION, easing: EASE }
      );
    }
  }

  /** Boucle d'animation : intègre le ressort tant qu'il n'est pas au repos */
  function tick(now) {
    const dt = Math.min(0.032, (now - car.lastT) / 1000 || 0.016);
    car.lastT = now;

    if (!car.pointer || !car.pointer.dragging) {
      const force = (car.target - car.pos) * SPRING_K - car.vel * SPRING_C;
      car.vel += force * dt;
      car.pos += car.vel * dt;

      // Au repos → on arrête la boucle
      if (Math.abs(car.target - car.pos) < 0.0004 && Math.abs(car.vel) < 0.002) {
        car.pos = car.target;
        car.vel = 0;
        renderCarousel();
        car.raf = 0;
        return;
      }
    }
    renderCarousel();
    car.raf = requestAnimationFrame(tick);
  }

  function kick() {
    if (!car.raf) {
      car.lastT = performance.now();
      car.raf = requestAnimationFrame(tick);
    }
  }

  /** Va vers un morceau avec animation */
  function goTo(i) {
    if (!car.items.length) return;
    car.target = clamp(Math.round(i), 0, car.items.length - 1);
    kick();
  }

  /** Place le carrousel sur un morceau instantanément */
  function jumpTo(i) {
    if (!car.items.length) return;
    cancelAnimationFrame(car.raf);
    car.raf = 0;
    car.pos = car.target = clamp(Math.round(i), 0, car.items.length - 1);
    car.vel = 0;
    if (car.active !== car.pos) setActive(car.pos, false);
    renderCarousel();
  }

  /** Résistance élastique au-delà du premier / dernier morceau */
  function rubber(v) {
    const max = car.items.length - 1;
    if (v < 0) return v * 0.3;
    if (v > max) return max + (v - max) * 0.3;
    return v;
  }

  function openTrack(i) {
    const track = TRACK_LIST[i];
    if (!track) return;
    state.queue = null; // depuis le carrousel : on enchaîne dans l'ordre du carrousel
    state.navigatedFromHome = true;
    location.hash = encodeURIComponent(track.id); // → hashchange → route()
  }

  function onItemClick(i) {
    // Cover centrale (ou presque centrée) → ouvre le morceau ; sinon → on la centre
    if (i === car.active && Math.abs(car.pos - i) < 0.2) openTrack(i);
    else goTo(i);
    hideHint();
  }

  /* ---- Drag souris / swipe tactile (Pointer Events) ---- */
  function onPointerDown(e) {
    if (state.view !== 'home' || !car.items.length) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    car.pointer = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      pos0: car.pos,
      dragging: false,
      samples: [],
    };
    if (e.pointerType === 'mouse') e.preventDefault(); // pas de sélection de texte
  }

  function onPointerMove(e) {
    const p = car.pointer;
    if (!p || e.pointerId !== p.id) return;
    const dx = e.clientX - p.x0;
    const dy = e.clientY - p.y0;

    if (!p.dragging) {
      // Geste vertical → on laisse tomber
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { car.pointer = null; return; }
      if (Math.abs(dx) < 6) return;
      // Début du drag : on « attrape » le carrousel là où il est
      p.dragging = true;
      p.x0 = e.clientX;
      p.pos0 = car.pos;
      car.vel = 0;
      try { dom.carousel.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
      dom.carousel.classList.add('is-dragging');
      hideHint();
    }

    car.pos = rubber(p.pos0 - (e.clientX - p.x0) / car.step);

    // Échantillons des 100 dernières ms pour calculer la vitesse au lâcher
    p.samples.push({ t: e.timeStamp, x: e.clientX });
    while (p.samples.length > 2 && e.timeStamp - p.samples[0].t > 100) p.samples.shift();
    kick();
  }

  function onPointerUp(e) {
    const p = car.pointer;
    if (!p || e.pointerId !== p.id) return;
    car.pointer = null;

    if (p.dragging) {
      dom.carousel.classList.remove('is-dragging');
      const s = p.samples;
      let v = 0;
      if (s.length >= 2 && e.timeStamp - s[s.length - 1].t < 80) {
        const dt = (s[s.length - 1].t - s[0].t) / 1000;
        if (dt > 0) v = -((s[s.length - 1].x - s[0].x) / dt) / car.step; // index / s
      }
      car.vel = v;
      // Projection inertielle : où le carrousel s'arrêterait, puis snap
      goTo(car.pos + v * 0.22);
    } else if (e.type === 'pointerup') {
      // Pas de mouvement → c'est un clic
      const itemEl = e.target.closest('.c-item');
      if (itemEl) onItemClick(Number(itemEl.dataset.index));
    }
  }

  /* ---- Molette / trackpad horizontal ---- */
  function onWheel(e) {
    if (state.view !== 'home' || !car.items.length) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (!delta) return;
    e.preventDefault();
    const unit = e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? 800 : 1; // lignes / pages → px
    const max = car.items.length - 1;
    car.target = clamp(car.target + (delta * unit * 1.2) / car.step, -0.25, max + 0.25);
    kick();
    hideHint();
    // Dès que la molette s'arrête → snap sur le morceau le plus proche
    clearTimeout(car.wheelTimer);
    car.wheelTimer = setTimeout(() => goTo(car.target), 130);
  }

  function initCarouselEvents() {
    dom.carousel.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
    dom.home.addEventListener('wheel', onWheel, { passive: false });
    // Empêche le « fantôme » de drag natif des images
    dom.carousel.addEventListener('dragstart', (e) => e.preventDefault());
  }

  /* ========================================================================
     3. LECTEUR AUDIO
     ======================================================================== */

  let loopRaf = 0;
  let seeking = false;
  let seekRatio = 0;
  let lastTimeText = '';

  /** Charge un morceau dans le lecteur (sans changer de vue) */
  function loadTrack(i, { autoplay = false } = {}) {
    const track = TRACK_LIST[i];
    if (!track) return;

    if (i !== state.current) {
      state.current = i;

      if (track.audio) {
        audio.src = track.audio; // preload="metadata" : seule la durée est chargée
      } else {
        audio.removeAttribute('src');
        audio.load();
      }

      setCover(dom.playerCover, track);
      setCover(dom.backdropImg, track);
      dom.backdropImg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 * MOTION, easing: EASE });

      dom.playerTitle.textContent = track.title;
      dom.playerArtist.textContent = track.artist || 'D-wrist';
      dom.playerCover.alt = `Cover de ${track.title}`;

      applyMood();
      buildLyrics(track.lyrics);
      indexStageCues();
      updateStagePhase(-1);
      updateCash(-1, true);
      lastTimeText = '';
      renderProgress(0);
      dom.timeTotal.textContent = '0:00';
      updateMediaSession(track);
      updateMini();
    }

    document.title = `${track.title} — ${track.artist || 'D-wrist'}`;
    if (autoplay) play();
    updatePlayButton();
  }

  /* ==========================================================================
     AMBIANCE PAR MORCEAU
     ========================================================================== */

  /** Pose data-mood sur <body> selon le morceau chargé (le CSS fait le reste) */
  function applyMood() {
    const track = TRACK_LIST[state.current];
    const mood = track && track.mood;
    if (mood) document.body.dataset.mood = mood;
    else delete document.body.dataset.mood;
    startShow();
  }

  /* ---------- HUD : compteur de cash ----------
     Chaque « cash » chanté jusqu'à la ligne en cours ajoute 25k $.
     Calculé depuis le début : reste juste si on avance ou recule. */
  const CASH_STEP = 25000;
  let cashShown = 0;
  let cashRaf = 0;

  function cashUpTo(idx) {
    let n = 0;
    for (let i = 0; i <= idx && i < lyr.lines.length; i++) {
      n += (lyr.lines[i].el.textContent.match(/cash/gi) || []).length;
    }
    return n * CASH_STEP;
  }

  function formatCash(v) {
    return '$' + Math.round(v / 1000) + 'k';
  }

  function updateCash(idx, instant) {
    const target = cashUpTo(idx);
    cancelAnimationFrame(cashRaf);
    if (instant || REDUCED || target <= cashShown) {
      cashShown = target;
      dom.hudCash.textContent = formatCash(target);
      return;
    }
    const from = cashShown;
    const t0 = performance.now();
    dom.hudCash.classList.add('is-up');
    const step = (now) => {
      const k = clamp((now - t0) / 700, 0, 1); // le 1er frame peut dater d'avant t0
      cashShown = from + (target - from) * (1 - Math.pow(1 - k, 3));
      dom.hudCash.textContent = formatCash(cashShown);
      if (k < 1) cashRaf = requestAnimationFrame(step);
      else dom.hudCash.classList.remove('is-up');
    };
    cashRaf = requestAnimationFrame(step);
  }

  /* ---------- Stage : flashs d'appareils photo ----------
     Pendant la lecture, un flash de temps en temps dans la « foule » (bas et
     bords de l'écran, jamais au milieu des paroles). Sur les lignes « Shoot »
     ou « photo », une rafale comme des photographes devant la scène. */
  let flashTimer = 0;

  function flashesActive() {
    const phase = document.body.dataset.stage;
    return !REDUCED && state.view === 'player' && !audio.paused &&
      (phase === 'on' || phase === 'hell');
  }

  /* ---------- Stage : la scène suit les paroles ----------
     Repères trouvés dans le texte : 1er et 2e « J'walk on the stage »,
     puis la ligne « Heaven & Hell ». Calculé à partir de la ligne en cours,
     donc ça marche aussi si on avance ou recule dans le morceau. */
  const stageCues = { first: -1, second: -1, hell: -1 };

  function indexStageCues() {
    const walks = [];
    stageCues.hell = -1;
    lyr.lines.forEach((l, i) => {
      const text = l.el.textContent;
      if (/walk on the stage/i.test(text)) walks.push(i);
      if (/heaven\s*&\s*hell/i.test(text)) stageCues.hell = i;
    });
    stageCues.first = walks.length ? walks[0] : -1;
    stageCues.second = walks.length > 1 ? walks[1] : stageCues.first;
  }

  function updateStagePhase(idx) {
    const body = document.body;
    if (body.dataset.mood !== 'stage') { delete body.dataset.stage; return; }

    let phase = 'dark';
    if (stageCues.hell >= 0 && idx >= stageCues.hell) phase = 'hell';
    else if (stageCues.second < 0 || idx >= stageCues.second) phase = 'on';
    else if (idx >= stageCues.first) phase = 'flicker';

    const prev = body.dataset.stage;
    if (phase === prev) return;
    body.dataset.stage = phase;

    // Tout s'allume : petit éclair de lumière venu d'en haut
    if (phase === 'on' && (prev === 'flicker' || prev === 'dark') && !REDUCED) {
      dom.bloom.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0 }],
        { duration: 1600, easing: 'ease-out' }
      );
    }
    if (phase !== 'on' && phase !== 'hell') stopCues();
    startShow();
  }

  /** Crée un flash à une position aléatoire de la zone autorisée */
  function spawnFlash(strong = false) {
    let x, y;
    if (Math.random() < 0.6) {           // la foule, en bas
      x = 5 + Math.random() * 90;
      y = 72 + Math.random() * 24;
    } else {                              // les bords gauche / droit
      x = Math.random() < 0.5 ? 2 + Math.random() * 10 : 88 + Math.random() * 10;
      y = 15 + Math.random() * 60;
    }
    const el = document.createElement('div');
    el.className = 'flash';
    el.style.left = x + '%';
    el.style.top = y + '%';
    el.style.setProperty('--s', Math.round((strong ? 34 : 22) + Math.random() * 30) + 'px');
    el.style.setProperty('--o', (strong ? 0.75 : 0.4 + Math.random() * 0.3).toFixed(2));
    el.addEventListener('animationend', () => el.remove());
    dom.flashes.appendChild(el);
  }

  /** Boucle : un flash toutes les 1,5 à 5 s tant que le morceau joue */
  function scheduleFlash() {
    clearTimeout(flashTimer);
    if (!flashesActive()) return;
    flashTimer = setTimeout(() => {
      if (flashesActive()) spawnFlash();
      scheduleFlash();
    }, 1500 + Math.random() * 3500);
  }

  /* ---------- Stage : régie lumière ----------
     Comme un éclairagiste en concert : toutes les 2,5 à 7 s, un « effet »
     tiré au hasard (balayage en chenillard, stroboscope, coupure, solo,
     respiration…). Chaque effet est une animation d'opacité sur les
     projecteurs ; à la fin ils reviennent tout seuls à « allumé ». */
  let cueTimer = 0;
  let cueAnims = [];

  function cueAnim(el, frames, duration, delay = 0) {
    const a = el.animate(frames, { duration, delay, easing: 'ease-in-out' });
    cueAnims.push(a);
    a.onfinish = a.oncancel = () => { cueAnims = cueAnims.filter((x) => x !== a); };
  }

  function stopCues() {
    clearTimeout(cueTimer);
    cueAnims.slice().forEach((a) => a.cancel());
  }

  const CUES = [
    // Chenillard : les projecteurs s'allument l'un après l'autre
    { w: 3, run(beams) {
      const order = Math.random() < 0.5 ? beams : beams.slice().reverse();
      order.forEach((b, i) => cueAnim(b, [
        { opacity: 1 }, { opacity: 0.08, offset: 0.12 },
        { opacity: 0.08, offset: 0.2 + i * 0.14 }, { opacity: 1, offset: 0.3 + i * 0.14 },
        { opacity: 1 },
      ], 2600));
    } },
    // Stroboscope doux sur tous les projecteurs
    { w: 2, run(beams) {
      beams.forEach((b) => cueAnim(b, [
        { opacity: 1 }, { opacity: 0.1 }, { opacity: 0.95 }, { opacity: 0.05 },
        { opacity: 0.9 }, { opacity: 0.12 }, { opacity: 1 },
      ], 1300));
    } },
    // Coupure franche, puis tout revient avec un éclair
    { w: 1, run(beams) {
      beams.forEach((b) => cueAnim(b, [
        { opacity: 1 }, { opacity: 0, offset: 0.1 }, { opacity: 0, offset: 0.55 }, { opacity: 1, offset: 0.65 }, { opacity: 1 },
      ], 1500));
      setTimeout(() => { if (lightsActive()) dom.bloom.animate(
        [{ opacity: 0 }, { opacity: 0.7, offset: 0.1 }, { opacity: 0 }], { duration: 1200, easing: 'ease-out' }); }, 900);
    } },
    // Solo : un ou deux projecteurs seulement, les autres baissent
    { w: 3, run(beams) {
      const keep = new Set([Math.floor(Math.random() * beams.length)]);
      if (Math.random() < 0.5) keep.add(Math.floor(Math.random() * beams.length));
      beams.forEach((b, i) => { if (!keep.has(i)) cueAnim(b, [
        { opacity: 1 }, { opacity: 0.06, offset: 0.12 }, { opacity: 0.06, offset: 0.85 }, { opacity: 1 },
      ], 3200 + Math.random() * 1500); });
    } },
    // Respiration lente de toute la scène
    { w: 2, run(beams) {
      beams.forEach((b) => cueAnim(b, [
        { opacity: 1 }, { opacity: 0.3 }, { opacity: 1 }, { opacity: 0.3 }, { opacity: 1 },
      ], 4200));
    } },
    // Un seul projecteur qui grésille
    { w: 3, run(beams) {
      const b = beams[Math.floor(Math.random() * beams.length)];
      cueAnim(b, [
        { opacity: 1 }, { opacity: 0.15 }, { opacity: 0.85 }, { opacity: 0.05 }, { opacity: 0.7 }, { opacity: 1 },
      ], 1100);
    } },
    // Alternance gauche / droite
    { w: 2, run(beams) {
      beams.forEach((b, i) => {
        const left = i < beams.length / 2;
        const lo = { opacity: 0.08 }, hi = { opacity: 1 };
        cueAnim(b, left ? [hi, lo, hi, lo, hi] : [hi, hi, lo, hi, lo, hi], 2400);
      });
    } },
  ];
  const CUE_TOTAL = CUES.reduce((s, c) => s + c.w, 0);

  function lightsActive() { return flashesActive(); }

  function runCue() {
    let r = Math.random() * CUE_TOTAL;
    const cue = CUES.find((c) => (r -= c.w) < 0) || CUES[0];
    cue.run(Array.from(dom.beams));
  }

  function scheduleCue() {
    clearTimeout(cueTimer);
    if (!lightsActive()) return;
    cueTimer = setTimeout(() => {
      if (lightsActive() && !cueAnims.length) runCue();
      scheduleCue();
    }, 2500 + Math.random() * 4500);
  }

  /** Lance (ou relance) flashs + régie lumière si la scène est allumée */
  function startShow() {
    scheduleFlash();
    scheduleCue();
  }

  /** Rafale de flashs (lignes « Shoot » / « photo ») */
  function flashBurst() {
    if (!flashesActive()) return;
    const n = 5 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) {
      setTimeout(() => { if (flashesActive()) spawnFlash(true); }, k * (90 + Math.random() * 120));
    }
  }

  /* ---------- Stage : scintillements « diamants » ----------
     Sur « Diamonds on me », des éclats en étoile (comme un diamant qui
     accroche le flash) sur la ligne chantée et autour. */
  function spawnGlint(x, y, size) {
    const el = document.createElement('div');
    el.className = 'glint';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.style.setProperty('--s', size + 'px');
    el.style.setProperty('--r', Math.round(Math.random() * 40 - 20) + 'deg');
    el.addEventListener('animationend', () => el.remove());
    dom.sparkles.appendChild(el);
  }

  function diamondSparkle(line, duration) {
    if (REDUCED || document.body.dataset.mood !== 'stage') return;
    line.el.classList.add('is-bling');
    const gap = 200; // ms entre deux salves d'éclats
    const count = Math.max(4, Math.floor((duration * 1000) / gap));
    for (let k = 0; k < count; k++) {
      setTimeout(() => {
        if (state.view !== 'player' || audio.paused) return;
        const r = line.el.getBoundingClientRect();
        const n = 1 + (Math.random() < 0.5 ? 1 : 0);
        for (let j = 0; j < n; j++) {
          if (Math.random() < 0.75) {           // sur les lettres
            spawnGlint(r.left + Math.random() * r.width * 0.9, r.top + Math.random() * r.height,
              26 + Math.random() * 34);
          } else {                              // un peu partout, plus petit
            spawnGlint(Math.random() * innerWidth, innerHeight * (0.15 + Math.random() * 0.7),
              14 + Math.random() * 18);
          }
        }
      }, k * gap);
    }
    setTimeout(() => line.el.classList.remove('is-bling'), duration * 1000 + 400);
  }

  function play() {
    if (!audio.getAttribute('src')) {
      toast('Aucun fichier audio pour ce morceau');
      return;
    }
    const p = audio.play();
    if (p && typeof p.catch === 'function') {
      p.catch((err) => {
        // NotSupportedError (fichier absent) est déjà signalé par l'événement "error"
        if (err && err.name === 'NotAllowedError') toast('Appuie sur ▶ pour lancer la lecture');
        updatePlayButton();
      });
    }
  }

  function togglePlay() {
    if (audio.paused) play();
    else audio.pause();
  }

  /** Morceau précédent / suivant (boucle sur la liste) */
  function changeTrack(delta, autoplay = !audio.paused) {
    if (!TRACK_LIST.length) return;
    // Lancé depuis l'album → on suit la tracklist ; sinon l'ordre du carrousel
    let q = playOrder() || TRACK_LIST.map((_, k) => k);
    let pos = q.indexOf(state.current);
    if (pos < 0) { q = TRACK_LIST.map((_, k) => k); pos = state.current; }
    const j = q[(pos + delta + q.length) % q.length];
    // Sur l'album, le mini-lecteur change de morceau sans ouvrir les paroles
    if (state.view !== 'player') { loadTrack(j, { autoplay }); return; }
    animateHeadSwap(delta);
    loadTrack(j, { autoplay });
    // On remplace l'entrée d'historique : le bouton retour ramène toujours au carrousel
    location.replace('#' + encodeURIComponent(TRACK_LIST[j].id));
  }

  /** Fin d'un morceau : enchaîne, en respectant le mode « répéter » de l'album */
  function onEnded() {
    if (!state.queue) { changeTrack(1, true); return; } // carrousel : boucle comme avant
    if (state.repeat === 'one') { audio.currentTime = 0; play(); return; }
    const q = playOrder();
    const last = q.indexOf(state.current) === q.length - 1;
    if (last && state.repeat === 'off') {
      // Fin de l'album : retour au 1er titre, en pause (comme Spotify)
      loadTrack(q[0], { autoplay: false });
      if (state.view === 'player') location.replace('#' + encodeURIComponent(TRACK_LIST[q[0]].id));
      return;
    }
    changeTrack(1, true);
  }

  function previous() {
    if (audio.currentTime > 3) audio.currentTime = 0; // comme Spotify
    else changeTrack(-1);
  }

  function seekBy(sec) {
    if (!isFinite(audio.duration)) return;
    audio.currentTime = clamp(audio.currentTime + sec, 0, audio.duration);
    syncUI(true);
  }

  function updatePlayButton() {
    const playing = !audio.paused;
    dom.playBtn.classList.toggle('is-playing', playing);
    dom.playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    dom.miniPlay.classList.toggle('is-playing', playing);
    dom.miniPlay.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    dom.npPlay.classList.toggle('is-playing', playing);
    dom.npPlay.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
  }

  /** Met à jour la barre de progression (transform uniquement) */
  function renderProgress(t) {
    const d = audio.duration;
    const ratio = isFinite(d) && d > 0 ? clamp(t / d, 0, 1) : 0;
    dom.progressFill.style.transform = `scaleX(${ratio.toFixed(5)})`;
    dom.progressThumb.style.transform = `translateX(${(ratio * 100).toFixed(3)}%)`;
    dom.miniFill.style.transform = `scaleX(${ratio.toFixed(5)})`;
    dom.npFill.style.transform = `scaleX(${ratio.toFixed(5)})`;
    dom.npThumb.style.transform = `translateX(${(ratio * 100).toFixed(3)}%)`;
    const text = formatTime(t);
    if (text !== lastTimeText) {
      lastTimeText = text;
      dom.timeCurrent.textContent = text;
      dom.miniTime.textContent = `${text} / ${formatTime(d)}`;
      dom.npCur.textContent = text;
      dom.npDur.textContent = formatTime(d);
      dom.npProgress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      dom.miniProgress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      dom.progress.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      dom.progress.setAttribute('aria-valuetext', text);
    }
  }

  /** Synchronise progression + paroles avec la position de lecture */
  function syncUI(force = false) {
    if (!seeking) renderProgress(audio.currentTime);
    updateLyrics(audio.currentTime, force);
  }

  // Boucle rAF pendant la lecture → progression et paroles parfaitement fluides
  function loop() {
    syncUI();
    loopRaf = audio.paused ? 0 : requestAnimationFrame(loop);
  }
  function startLoop() {
    if (!loopRaf) loopRaf = requestAnimationFrame(loop);
  }

  /* ---- Barre de progression cliquable + draggable ---- */
  function ratioFromEvent(e) {
    const r = dom.progress.getBoundingClientRect();
    return clamp((e.clientX - r.left) / r.width, 0, 1);
  }

  function initProgressEvents() {
    dom.progress.addEventListener('pointerdown', (e) => {
      if (!isFinite(audio.duration) || audio.duration <= 0) return;
      seeking = true;
      try { dom.progress.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
      dom.progress.classList.add('is-seeking');
      seekRatio = ratioFromEvent(e);
      renderProgress(seekRatio * audio.duration);
    });
    dom.progress.addEventListener('pointermove', (e) => {
      if (!seeking) return;
      seekRatio = ratioFromEvent(e);
      renderProgress(seekRatio * audio.duration);
    });
    const end = () => {
      if (!seeking) return;
      seeking = false;
      dom.progress.classList.remove('is-seeking');
      audio.currentTime = seekRatio * audio.duration;
      resumeAutoScroll();
      syncUI(true);
    };
    dom.progress.addEventListener('pointerup', end);
    dom.progress.addEventListener('pointercancel', end);
  }

  function initAudioEvents() {
    audio.addEventListener('play', () => { updatePlayButton(); startLoop(); startShow(); });
    audio.addEventListener('pause', updatePlayButton);
    audio.addEventListener('timeupdate', () => { if (!loopRaf) syncUI(); });
    audio.addEventListener('seeked', () => syncUI(true));
    audio.addEventListener('durationchange', () => {
      dom.timeTotal.textContent = formatTime(audio.duration);
      lastTimeText = ''; // rafraîchit aussi la durée du mini-lecteur
      syncUI(true);
    });
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', () => {
      const track = TRACK_LIST[state.current];
      if (track && track.audio && audio.getAttribute('src')) {
        toast(`Fichier audio introuvable : ${track.audio}`);
      }
      updatePlayButton();
    });

    dom.playBtn.addEventListener('click', togglePlay);
    dom.prevBtn.addEventListener('click', previous);
    dom.nextBtn.addEventListener('click', () => changeTrack(1));
  }

  /** Contrôles système (écran verrouillé, casque bluetooth...) */
  function updateMediaSession(track) {
    if (!('mediaSession' in navigator) || typeof MediaMetadata === 'undefined') return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.artist || 'D-wrist',
        artwork: track.cover ? [{ src: new URL(track.cover, location.href).href, sizes: '512x512' }] : [],
      });
    } catch (_) { /* non supporté */ }
  }

  function initMediaSession() {
    if (!('mediaSession' in navigator)) return;
    const handlers = {
      play: () => play(),
      pause: () => audio.pause(),
      previoustrack: () => previous(),
      nexttrack: () => changeTrack(1),
    };
    Object.entries(handlers).forEach(([action, fn]) => {
      try { navigator.mediaSession.setActionHandler(action, fn); } catch (_) { /* non supporté */ }
    });
  }

  /* ========================================================================
     4. PAROLES SYNCHRONISÉES (format LRC)
     ======================================================================== */

  const lyr = {
    lines: [],          // { time, el }
    active: -1,
    userScrolling: false,
    resumeTimer: 0,
    scrollRaf: 0,
  };

  /**
   * Parse un texte LRC → [{ time (s), text }] trié par temps.
   * Gère plusieurs timestamps sur une ligne : [00:12.00][00:45.00]texte
   * et la balise [offset:±ms].
   */
  function parseLRC(text) {
    if (!text || !text.trim()) return [];
    const out = [];
    let offset = 0;
    const lineRe = /^\s*((?:\[\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?\]\s*)+)(.*)$/;
    const stampRe = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g;

    text.split(/\r?\n/).forEach((raw) => {
      const off = raw.match(/^\s*\[offset:\s*([+-]?\d+)\s*\]/i);
      if (off) { offset = Number(off[1]) / 1000; return; }

      const m = raw.match(lineRe);
      if (!m) return; // métadonnées ([ti:], [ar:]...) ou ligne vide
      const content = m[2].trim();
      let s;
      stampRe.lastIndex = 0;
      while ((s = stampRe.exec(m[1]))) {
        const frac = s[3] ? Number(s[3]) / Math.pow(10, s[3].length) : 0;
        out.push({ time: Number(s[1]) * 60 + Number(s[2]) + frac, text: content });
      }
    });

    out.forEach((l) => { l.time = Math.max(0, l.time - offset); });
    out.sort((a, b) => a.time - b.time);

    // Retire les pauses (lignes vides) en tout début et les doublons de pauses
    while (out.length && !out[0].text) out.shift();
    return out.filter((l, i) => l.text || (i > 0 && out[i - 1].text));
  }

  function buildLyrics(text) {
    const parsed = parseLRC(text);
    cancelAnimationFrame(lyr.scrollRaf);
    dom.lyricsInner.textContent = '';
    dom.lyrics.scrollTop = 0;
    lyr.lines = [];
    lyr.active = -1;
    buildNpLyrics(parsed);

    const empty = parsed.length === 0;
    dom.lyrics.classList.toggle('is-empty', empty);
    if (empty) {
      const p = document.createElement('p');
      p.className = 'lyrics-empty';
      p.textContent = 'Paroles bientôt disponibles';
      dom.lyricsInner.appendChild(p);
      return;
    }

    const frag = document.createDocumentFragment();
    parsed.forEach((line, i) => {
      const el = document.createElement('p');
      el.className = 'lyric' + (line.text ? '' : ' is-gap');
      el.textContent = line.text || '♪';
      el.dataset.i = i;
      frag.appendChild(el);
      lyr.lines.push({ time: line.time, el });
    });
    dom.lyricsInner.appendChild(frag);
  }

  /** Index de la dernière ligne dont le timestamp est passé (recherche binaire) */
  function findLine(t) {
    let lo = 0;
    let hi = lyr.lines.length - 1;
    let ans = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (lyr.lines[mid].time <= t) { ans = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    return ans;
  }

  function updateLyrics(t, force = false) {
    if (!lyr.lines.length) return;
    const idx = findLine(t + 0.12); // légère avance pour coller au chant
    if (idx === lyr.active && !force) return;

    if (idx !== lyr.active) {
      lyr.active = idx;
      lyr.lines.forEach((l, i) => {
        l.el.classList.toggle('is-active', i === idx);
        l.el.classList.toggle('is-past', i < idx);
      });
      const line = lyr.lines[idx];
      updateNpLyrics(idx, force);
      updateStagePhase(idx);
      updateCash(idx, force);
      if (!force && line && /shoot|photo/i.test(line.el.textContent)) flashBurst();
      if (!force && line && /diamond/i.test(line.el.textContent)) {
        const next = lyr.lines[idx + 1];
        diamondSparkle(line, next ? next.time - line.time : 2);
      }
    }
    if (!lyr.userScrolling) scrollToActive();
  }

  /** Défilement fluide qui garde la ligne active vers le centre */
  function scrollToActive(instant = false) {
    const box = dom.lyrics;
    let top = 0;
    if (lyr.active >= 0) {
      const el = lyr.lines[lyr.active].el;
      top = el.offsetTop + el.offsetHeight / 2 - box.clientHeight * 0.42;
    }
    top = clamp(top, 0, Math.max(0, box.scrollHeight - box.clientHeight));
    if (instant || REDUCED) {
      cancelAnimationFrame(lyr.scrollRaf);
      box.scrollTop = top;
      return;
    }
    smoothScroll(box, top, 850);
  }

  function smoothScroll(box, top, duration) {
    cancelAnimationFrame(lyr.scrollRaf);
    const start = box.scrollTop;
    const delta = top - start;
    if (Math.abs(delta) < 1) return;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / duration);
      box.scrollTop = start + delta * easeOutQuint(p);
      if (p < 1) lyr.scrollRaf = requestAnimationFrame(step);
    };
    lyr.scrollRaf = requestAnimationFrame(step);
  }

  /** L'utilisateur scrolle → pause de l'auto-scroll pendant 3 s */
  function pauseAutoScroll() {
    lyr.userScrolling = true;
    cancelAnimationFrame(lyr.scrollRaf);
    clearTimeout(lyr.resumeTimer);
    lyr.resumeTimer = setTimeout(resumeAutoScroll, 3000);
  }

  function resumeAutoScroll() {
    clearTimeout(lyr.resumeTimer);
    lyr.userScrolling = false;
    if (lyr.lines.length) scrollToActive();
  }

  function initLyricsEvents() {
    // Gestes de défilement manuels (le scroll programmatique ne les déclenche pas)
    dom.lyrics.addEventListener('wheel', pauseAutoScroll, { passive: true });
    dom.lyrics.addEventListener('touchmove', pauseAutoScroll, { passive: true });

    // Clic sur une ligne → saut au timestamp
    dom.lyricsInner.addEventListener('click', (e) => {
      const el = e.target.closest('.lyric');
      if (!el) return;
      const line = lyr.lines[Number(el.dataset.i)];
      if (!line) return;
      audio.currentTime = line.time;
      lyr.userScrolling = false;
      clearTimeout(lyr.resumeTimer);
      updateLyrics(line.time, true);
      renderProgress(line.time);
      if (audio.paused) play();
    });
  }

  /* ========================================================================
     5. TRANSITIONS (technique FLIP)
     ------------------------------------------------------------------------
     First : position de la cover de départ
     Last  : position de la cover d'arrivée
     Invert + Play : une image « fantôme » en position fixe est animée de
     l'une à l'autre avec transform uniquement (translate + scale).
     ======================================================================== */

  let activeTransition = null; // { cleanup }

  /** Termine immédiatement une transition en cours (si navigation rapide) */
  function settleTransition() {
    if (!activeTransition) return;
    const t = activeTransition;
    activeTransition = null;
    t.cleanup();
  }

  function runTransition(anims, cleanup) {
    const t = {
      cleanup: () => {
        cleanup();
        anims.forEach((a) => a.cancel()); // libère les fill: 'both'
      },
    };
    activeTransition = t;
    Promise.all(anims.map((a) => a.finished))
      .then(() => {
        if (activeTransition === t) {
          activeTransition = null;
          t.cleanup();
        }
      })
      .catch(() => { /* animation annulée */ });
  }

  function makeGhost(src, rect, radius) {
    const g = new Image();
    g.className = 'flip-ghost';
    g.alt = '';
    g.decoding = 'sync';
    g.src = src;
    g.style.left = rect.left + 'px';
    g.style.top = rect.top + 'px';
    g.style.width = rect.width + 'px';
    g.style.height = rect.height + 'px';
    g.style.borderRadius = radius + 'px';
    document.body.appendChild(g);
    return g;
  }

  const radiusOf = (el) => parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;

  /** Apparition échelonnée des éléments de la page musique */
  function revealAnims(elements, delay) {
    return elements.map((el, k) => el.animate(
      [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }],
      { duration: 700 * MOTION, delay: (delay + k * 70) * MOTION, easing: EASE, fill: 'both' }
    ));
  }

  /** Changement de morceau dans le lecteur : petit glissé de l'en-tête et des paroles */
  function animateHeadSwap(dir) {
    const from = `translateX(${dir >= 0 ? 18 : -18}px)`;
    [dom.playerHead, dom.lyricsInner].forEach((el) => el.animate(
      [{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }],
      { duration: 550 * MOTION, easing: EASE }
    ));
  }

  /** Accueil → page musique */
  function showPlayer(i, animate) {
    settleTransition();
    closeNowPlaying();
    const fromHome = state.view === 'home';
    state.view = 'player';
    document.body.classList.add('is-player');
    dom.menu.hidden = true;

    // Paroles ouvertes depuis le mini-lecteur : on garde l'état lecture / pause
    loadTrack(i, { autoplay: animate && !state.fromMini });
    state.fromMini = false;
    dom.player.hidden = false;
    startShow(); // retour sur le lecteur pendant la lecture
    resumeAutoScroll();
    scrollToActive(true);

    // Arrivée directe par lien (#slug) : simple fondu, pas de FLIP
    if (!animate || !fromHome) {
      dom.home.hidden = true;
      dom.album.hidden = true;
      const anims = revealAnims([dom.backBtn, dom.playerHead, dom.lyrics, dom.controls], 60);
      runTransition(anims, () => {});
      return;
    }

    // On s'assure que la cover cliquée est bien au centre
    jumpTo(i);
    const item = car.items[i];
    const first = item.cover.getBoundingClientRect();
    const last = dom.playerCover.getBoundingClientRect();
    const r1 = radiusOf(item.cover);
    const r2 = radiusOf(dom.playerCover);

    const ghost = makeGhost(item.img.currentSrc || item.img.src, first, r1);
    item.cover.style.visibility = 'hidden';
    dom.playerCover.style.opacity = '0';

    const s = last.width / first.width;
    const dx = last.left - first.left;
    const dy = last.top - first.top;

    const anims = [
      ghost.animate([
        { transform: 'translate(0px, 0px) scale(1)', borderRadius: r1 + 'px' },
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: (r2 / s) + 'px' },
      ], { duration: 760 * MOTION, easing: EASE, fill: 'both' }),
      dom.home.animate(
        [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(0.96)' }],
        { duration: 480 * MOTION, easing: EASE, fill: 'both' }
      ),
      ...revealAnims([dom.backBtn, dom.playerMeta, dom.lyrics, dom.controls], 180),
    ];

    runTransition(anims, () => {
      ghost.remove();
      item.cover.style.visibility = '';
      dom.playerCover.style.opacity = '';
      dom.home.hidden = true;
    });
  }

  /** Page musique → accueil (animation inverse) */
  function showHome(animate) {
    settleTransition();
    closeNowPlaying();
    state.reopenNp = false;
    const fromPlayer = state.view === 'player';
    state.view = 'home';
    state.navigatedFromHome = false;
    document.body.classList.remove('is-player');
    document.title = 'D-wrist';

    const fromAlbum = !dom.album.hidden || !dom.menu.hidden;
    dom.album.hidden = true;
    dom.menu.hidden = true;
    dom.home.hidden = false;
    layoutCarousel();
    jumpTo(state.current >= 0 ? state.current : car.pos);

    if (!animate || !fromPlayer || state.current < 0 || !car.items[state.current]) {
      dom.player.hidden = true;
      if (animate && fromAlbum) runTransition([fadeIn(dom.home)], () => {});
      return;
    }

    const item = car.items[state.current];
    const first = dom.playerCover.getBoundingClientRect();
    const last = item.cover.getBoundingClientRect();
    const r1 = radiusOf(item.cover);
    const r2 = radiusOf(dom.playerCover);

    const ghost = makeGhost(dom.playerCover.currentSrc || dom.playerCover.src, last, r1);
    item.cover.style.visibility = 'hidden';
    dom.playerCover.style.opacity = '0';

    const s = first.width / last.width;
    const dx = first.left - last.left;
    const dy = first.top - last.top;

    const anims = [
      ghost.animate([
        { transform: `translate(${dx}px, ${dy}px) scale(${s})`, borderRadius: (r2 / s) + 'px' },
        { transform: 'translate(0px, 0px) scale(1)', borderRadius: r1 + 'px' },
      ], { duration: 760 * MOTION, easing: EASE, fill: 'both' }),
      dom.player.animate(
        [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }],
        { duration: 380 * MOTION, easing: EASE, fill: 'both' }
      ),
      dom.home.animate(
        [{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'scale(1)' }],
        { duration: 650 * MOTION, delay: 90 * MOTION, easing: EASE, fill: 'both' }
      ),
    ];

    runTransition(anims, () => {
      ghost.remove();
      item.cover.style.visibility = '';
      dom.playerCover.style.opacity = '';
      dom.player.hidden = true;
    });
  }

  /** Bouton retour de l'interface */
  function goHome() {
    // Si on vient du carrousel, on recule dans l'historique (cohérent avec
    // le bouton retour du navigateur) ; sinon on va simplement à l'accueil.
    if (state.navigatedFromHome) history.back();
    else location.hash = '';
  }

  /* ========================================================================
     5 bis. VUE ALBUM : tracklist verticale, ordre modifiable
     ------------------------------------------------------------------------
     La version publique vient de album.js. Après « Modifier » + mot de passe,
     on réordonne (glisser la poignée), on retire / ajoute des morceaux et on
     renomme l'album. Tout est gardé en brouillon dans ce navigateur
     (localStorage) : les visiteurs voient toujours album.js. Pour publier,
     « Enregistrer album.js » dans le dossier du site (ou télécharger).
     Le mot de passe n'est pas écrit en clair : on compare son empreinte
     SHA-256. Ce n'est qu'un verrou d'interface (site statique), mais il ne
     protège rien de sensible : la version publique ne change que par album.js.
     ======================================================================== */

  const ALBUM_SLUG = 'album';
  const HOME_SLUG = 'decouvrir';  // carrousel (la racine affiche le menu de choix)
  const ALBUM_SALT = 'd-wrist|';
  const ALBUM_HASH = '45265f0605a7fcff5a9d21dbb9cf24878b735baadb48a111b6314a777cae25eb';
  const ALBUM_DRAFT_KEY = 'dwrist-album-draft';
  const ALBUM_UNLOCK_KEY = 'dwrist-album-unlocked';

  const trackIndex = (id) => TRACK_LIST.findIndex((t) => t.id === id);
  const validIds = (ids) => (Array.isArray(ids) ? ids : [])
    .filter((id, k, arr) => trackIndex(id) >= 0 && arr.indexOf(id) === k);

  const published = (() => {
    const src = (typeof ALBUM !== 'undefined' && ALBUM) || {};
    return {
      title: String(src.title || 'Album'),
      tracks: src.tracks ? validIds(src.tracks) : TRACK_LIST.map((t) => t.id),
    };
  })();

  const album = {
    data: null,       // { title, tracks } affiché (brouillon ou publié)
    editing: false,
    drag: null,
  };

  function readDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(ALBUM_DRAFT_KEY));
      if (d && Array.isArray(d.tracks)) return { title: String(d.title || published.title), tracks: validIds(d.tracks) };
    } catch (_) { /* pas de brouillon */ }
    return null;
  }

  const sameAlbum = (a, b) => a.title === b.title && a.tracks.join('|') === b.tracks.join('|');
  const isDraft = () => !sameAlbum(album.data, published);

  function saveDraft() {
    try {
      if (isDraft()) localStorage.setItem(ALBUM_DRAFT_KEY, JSON.stringify(album.data));
      else localStorage.removeItem(ALBUM_DRAFT_KEY);
    } catch (_) { /* stockage indisponible : le brouillon vit le temps de la page */ }
  }

  function isUnlocked() {
    try { return sessionStorage.getItem(ALBUM_UNLOCK_KEY) === '1'; } catch (_) { return false; }
  }

  async function checkPassword(pw) {
    if (!window.crypto || !crypto.subtle) return false;
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ALBUM_SALT + pw));
    const hex = Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
    return hex === ALBUM_HASH;
  }

  /* ---------- Rendu ---------- */

  function albumArt() {
    const ids = album.data.tracks.slice(0, 4);
    dom.albumArt.textContent = '';
    dom.albumArt.classList.toggle('is-grid', ids.length >= 4);
    (ids.length >= 4 ? ids : ids.slice(0, 1)).forEach((id) => {
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      setCover(img, TRACK_LIST[trackIndex(id)]);
      dom.albumArt.appendChild(img);
    });
  }

  function trackRow(id, n, out) {
    const track = TRACK_LIST[trackIndex(id)];
    const li = document.createElement('li');
    li.className = 'tl-row';
    li.dataset.id = id;
    if (trackIndex(id) === state.current) li.classList.add('is-current');

    const num = document.createElement('span');
    num.className = 'tl-num';
    num.textContent = out ? '–' : String(n);

    const img = new Image();
    img.className = 'tl-cover';
    img.alt = '';
    img.loading = 'lazy';
    setCover(img, track);

    const meta = document.createElement('span');
    meta.className = 'tl-meta';
    const title = document.createElement('span');
    title.className = 'tl-title';
    title.textContent = track.title;
    const artist = document.createElement('span');
    artist.className = 'tl-artist';
    artist.textContent = track.artist || 'D-wrist';
    meta.append(title, artist);

    li.append(num, img, meta);

    if (album.editing) {
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'tl-toggle';
      toggle.dataset.action = out ? 'add' : 'remove';
      toggle.setAttribute('aria-label', out ? `Ajouter ${track.title}` : `Retirer ${track.title}`);
      toggle.innerHTML = out
        ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>'
        : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>';
      li.appendChild(toggle);

      if (!out) {
        const handle = document.createElement('button');
        handle.type = 'button';
        handle.className = 'tl-handle';
        handle.setAttribute('aria-label', `Déplacer ${track.title} (flèches haut / bas)`);
        handle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 8h14M5 12h14M5 16h14"/></svg>';
        li.appendChild(handle);
      }
    }
    return li;
  }

  function albumSubText() {
    const n = album.data.tracks.length;
    return `D-wrist · ${n} titre${n > 1 ? 's' : ''}` + (isDraft() ? ' · brouillon' : '');
  }

  function renderAlbum() {
    if (!album.data) album.data = readDraft() || { ...published, tracks: [...published.tracks] };
    const { title, tracks } = album.data;
    const draft = isDraft();

    document.body.classList.toggle('is-editing', album.editing);
    dom.albumTitle.textContent = title;
    dom.albumTitle.contentEditable = album.editing ? 'true' : 'false';
    dom.albumTitle.spellcheck = false;
    dom.albumSub.textContent = albumSubText();
    dom.albumEdit.hidden = album.editing;
    dom.albumTools.hidden = !album.editing;
    dom.albumStatus.textContent = draft
      ? 'Brouillon : visible seulement sur cet appareil. « Enregistrer album.js » dans le dossier du site pour le mettre en ligne.'
      : 'Identique à la version en ligne. Glisse les ≡ pour changer l’ordre.';
    dom.albumReset.disabled = !draft;
    albumArt();

    dom.tracklist.textContent = '';
    tracks.forEach((id, k) => dom.tracklist.appendChild(trackRow(id, k + 1, false)));

    const outIds = TRACK_LIST.map((t) => t.id).filter((id) => !tracks.includes(id));
    dom.tracklistOut.textContent = '';
    outIds.forEach((id) => dom.tracklistOut.appendChild(trackRow(id, 0, true)));
    dom.albumOut.hidden = !album.editing || !outIds.length;
  }

  function commitAlbum() {
    saveDraft();
    renderAlbum();
  }

  /* ---------- Navigation ---------- */

  function fadeIn(el) {
    return el.animate(
      [{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }],
      { duration: 600 * MOTION, easing: EASE, fill: 'both' }
    );
  }

  function showAlbum(animate) {
    settleTransition();
    state.view = 'album';
    state.navigatedFromHome = false;
    document.body.classList.remove('is-player');
    renderAlbum();
    updateMini();
    document.title = `${album.data.title} — D-wrist`;
    dom.home.hidden = true;
    dom.player.hidden = true;
    dom.menu.hidden = true;
    dom.album.hidden = false;
    if (animate) runTransition([fadeIn(dom.album)], () => {});
    if (state.reopenNp) {
      state.reopenNp = false;
      openNowPlaying();
    }
  }

  /* ---------- Menu d'accueil : choix Album / Carrousel ---------- */

  function buildMenu() {
    const add = (box, track) => {
      if (!track) return;
      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      setCover(img, track);
      box.appendChild(img);
    };
    // Album : vinyle qui sort de la pochette (grille des 4 premiers titres)
    const ids = published.tracks;
    const vinyl = document.createElement('div');
    vinyl.className = 'menu-vinyl';
    const label = document.createElement('div');
    label.className = 'menu-vinyl-label';
    add(label, TRACK_LIST[trackIndex(ids[0])]);
    vinyl.appendChild(label);
    const grid = document.createElement('div');
    grid.className = 'menu-art';
    ids.slice(0, 4).forEach((id) => add(grid, TRACK_LIST[trackIndex(id)]));
    dom.menuAlbumVis.append(vinyl, grid);
    dom.menuAlbumMeta.textContent = `${published.title} · ${ids.length} titre${ids.length > 1 ? 's' : ''}`;
    // Carrousel : les 3 premières covers en éventail
    TRACK_LIST.slice(0, 3).forEach((t) => add(dom.menuCarVis, t));
  }

  function showMenu(animate) {
    settleTransition();
    closeNowPlaying();
    state.view = 'menu';
    state.navigatedFromHome = false;
    document.body.classList.remove('is-player');
    document.title = 'D-wrist';
    dom.home.hidden = true;
    dom.player.hidden = true;
    dom.album.hidden = true;
    dom.menu.hidden = false;
    if (animate) runTransition([fadeIn(dom.menu)], () => {});
  }

  /** Lance un morceau dans le mini-lecteur, sans quitter la tracklist */
  function playFromAlbum(id) {
    const i = trackIndex(id);
    if (i < 0) return;
    state.queue = album.data.tracks.map(trackIndex);
    state.order = state.shuffle ? shuffled(state.queue, i) : null;
    if (i === state.current && !audio.paused) return;
    loadTrack(i, { autoplay: true });
    document.title = `${album.data.title} — D-wrist`;
  }

  /* ---------- Mini-lecteur ---------- */

  function updateMini() {
    const track = TRACK_LIST[state.current];
    const show = !!track;
    dom.mini.hidden = !show;
    document.body.classList.toggle('has-mini', show);
    if (!track) return;
    setCover(dom.miniCover, track);
    dom.miniTitle.textContent = track.title;
    updateNowPlaying(track);
    dom.tracklist.querySelectorAll('.tl-row').forEach((li) =>
      li.classList.toggle('is-current', li.dataset.id === track.id));
  }

  function openLyrics() {
    const track = TRACK_LIST[state.current];
    if (!track) return;
    closeNowPlaying();
    state.fromMini = true;
    state.navigatedFromHome = true; // le bouton retour du lecteur ramène à l'album
    location.hash = encodeURIComponent(track.id);
  }

  const REPEAT_KEY = 'dwrist-repeat';
  const REPEAT_LABEL = { off: 'non', all: 'l\u2019album', one: 'ce morceau' };

  function renderRepeat() {
    document.querySelectorAll('[data-repeat]').forEach((btn) => {
      btn.dataset.mode = state.repeat;
      btn.setAttribute('aria-label', `Répéter : ${REPEAT_LABEL[state.repeat]}`);
      btn.title = `Répéter : ${REPEAT_LABEL[state.repeat]}`;
    });
  }

  /* ---------- Lecture aléatoire ---------- */

  const SHUFFLE_KEY = 'dwrist-shuffle';

  /** Ordre de lecture de l'album (mélangé si aléatoire) ; null hors album */
  function playOrder() {
    if (!state.queue) return null;
    return state.shuffle && state.order ? state.order : state.queue;
  }

  /** Copie mélangée de `list`, avec `first` en tête */
  function shuffled(list, first) {
    const rest = list.filter((k) => k !== first);
    for (let k = rest.length - 1; k > 0; k--) {
      const j = Math.floor(Math.random() * (k + 1));
      [rest[k], rest[j]] = [rest[j], rest[k]];
    }
    return first >= 0 && list.includes(first) ? [first, ...rest] : rest;
  }

  function renderShuffle() {
    dom.npShuffle.classList.toggle('is-on', state.shuffle);
    dom.npShuffle.setAttribute('aria-pressed', String(state.shuffle));
    dom.npShuffle.setAttribute('aria-label', `Lecture aléatoire : ${state.shuffle ? 'oui' : 'non'}`);
    dom.npShuffle.title = `Lecture aléatoire : ${state.shuffle ? 'oui' : 'non'}`;
  }

  function toggleShuffle() {
    state.shuffle = !state.shuffle;
    state.order = state.shuffle && state.queue ? shuffled(state.queue, state.current) : null;
    try { localStorage.setItem(SHUFFLE_KEY, state.shuffle ? '1' : '0'); } catch (_) { /* rien */ }
    renderShuffle();
    toast(`Lecture aléatoire : ${state.shuffle ? 'oui' : 'non'}`);
  }

  /* ---------- Lecteur plein écran ---------- */

  /** Couleur dominante de la cover → fond dégradé (comme Spotify).
      Les pixels colorés et lumineux comptent plus que le noir et le gris,
      puis on ramène la couleur à une luminosité visible. */
  function tintFrom(img) {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 24;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, 24, 24);
      const d = g.getImageData(0, 0, 24, 24).data;
      let r = 0, gr = 0, b = 0, w = 0;
      for (let k = 0; k < d.length; k += 4) {
        const max = Math.max(d[k], d[k + 1], d[k + 2]);
        const min = Math.min(d[k], d[k + 1], d[k + 2]);
        const sat = max ? (max - min) / max : 0;
        const weight = 0.05 + sat * sat * 4 + (max / 255) * 0.3;
        r += d[k] * weight; gr += d[k + 1] * weight; b += d[k + 2] * weight; w += weight;
      }
      const col = [r / w, gr / w, b / w];
      // Luminosité cible ~ 120 : assez clair pour se voir, assez sombre pour le texte blanc
      const lum = 0.299 * col[0] + 0.587 * col[1] + 0.114 * col[2];
      const f = clamp(120 / Math.max(lum, 1), 0.5, 5);
      const out = col.map((v) => Math.round(clamp(v * f, 0, 255)));
      dom.np.style.setProperty('--np-tint', `rgb(${out.join(',')})`);
    } catch (_) {
      dom.np.style.removeProperty('--np-tint');
    }
  }

  function updateNowPlaying(track) {
    dom.npTitle.textContent = track.title;
    dom.npArtist.textContent = track.artist || 'D-wrist';
    dom.npAlbum.textContent = album.data ? album.data.title : '';
    dom.npCover.onload = () => tintFrom(dom.npCover);
    setCover(dom.npCover, track);
  }

  /* ---------- Paroles du lecteur plein écran (carte + ligne sous la cover) ---------- */

  const npLyr = { lines: [], active: -1 };

  function buildNpLyrics(parsed) {
    npLyr.lines = [];
    npLyr.active = -1;
    dom.npCardInner.textContent = '';
    dom.npLine.textContent = '';
    dom.npLine.classList.remove('is-on');
    dom.npCardBox.scrollTop = 0;
    const empty = parsed.length === 0;
    dom.np.classList.toggle('no-lyrics', empty);
    if (empty) {
      const p = document.createElement('p');
      p.className = 'np-ly-empty';
      p.textContent = 'Paroles bientôt disponibles';
      dom.npCardInner.appendChild(p);
      return;
    }
    parsed.forEach((line) => {
      const text = line.text || '♪';
      const card = document.createElement('p');
      card.className = 'np-ly' + (line.text ? '' : ' is-gap');
      card.textContent = text;
      dom.npCardInner.appendChild(card);
      npLyr.lines.push({ time: line.time, text: line.text, card });
    });
  }

  function updateNpLyrics(idx, instant) {
    if (!npLyr.lines.length) return;
    if (idx !== npLyr.active) {
      npLyr.active = idx;
      npLyr.lines.forEach((l, i) => {
        l.card.classList.toggle('is-active', i === idx);
        l.card.classList.toggle('is-past', i < idx);
      });
      // Ligne courante sous la cover (fondu enchaîné)
      const line = npLyr.lines[idx];
      const text = line && line.text && line.text !== '♪' ? line.text : '';
      dom.npLine.classList.remove('is-on');
      clearTimeout(dom.npLine._t);
      dom.npLine._t = setTimeout(() => {
        dom.npLine.textContent = text;
        dom.npLine.classList.toggle('is-on', !!text);
      }, instant ? 0 : 180);
    }
    scrollNpLyrics(instant);
  }

  /** Garde la ligne active en haut de la carte */
  function scrollNpLyrics(instant) {
    const l = npLyr.lines[npLyr.active];
    const go = (box, el, at) => {
      let top = 0;
      if (el) top = el.offsetTop - box.clientHeight * at;
      top = clamp(top, 0, Math.max(0, box.scrollHeight - box.clientHeight));
      if (Math.abs(box.scrollTop - top) < 1) return;
      box.scrollTo({ top, behavior: instant || REDUCED ? 'auto' : 'smooth' });
    };
    if (state.npOpen) go(dom.npCardBox, l && l.card, 0.18);
  }

  /** Carte « Paroles » → lecteur de paroles avec l'ambiance du morceau ;
      le retour ramène sur le lecteur plein écran */
  function openThemedLyrics() {
    state.reopenNp = true;
    openLyrics();
  }

  /* L'ambiance du morceau (couche .mood) est déplacée dans la carte « Paroles »
     du lecteur plein écran pendant qu'il est ouvert, puis remise à sa place. */
  const moodHome = { parent: null, next: null, timer: 0 };

  function moodIntoNp() {
    clearTimeout(moodHome.timer);
    if (dom.mood.parentNode === dom.npCardPanel) return;
    moodHome.parent = dom.mood.parentNode;
    moodHome.next = dom.mood.nextSibling;
    dom.npCardPanel.insertBefore(dom.mood, dom.npCardPanel.firstChild);
  }

  function moodBack() {
    if (dom.mood.parentNode !== dom.npCardPanel || !moodHome.parent) return;
    moodHome.parent.insertBefore(dom.mood, moodHome.next);
  }

  function openNowPlaying() {
    if (state.current < 0) return;
    moodIntoNp();
    state.npOpen = true;
    dom.np.inert = false;
    dom.np.setAttribute('aria-hidden', 'false');
    dom.np.classList.add('is-open');
    document.body.classList.add('np-open');
    dom.npScroll.scrollTop = 0;
    requestAnimationFrame(() => scrollNpLyrics(true));
  }

  function closeNowPlaying() {
    if (!state.npOpen) return;
    state.npOpen = false;
    dom.np.classList.remove('is-open');
    dom.np.setAttribute('aria-hidden', 'true');
    dom.np.inert = true;
    document.body.classList.remove('np-open');
    dom.np.style.transform = '';
    // On attend la fin de la descente du lecteur pour rendre l'ambiance
    clearTimeout(moodHome.timer);
    moodHome.timer = setTimeout(moodBack, 520);
  }

  /** Clic ou glisser sur une barre de progression */
  function bindSeek(el, keys = true) {
    const ratioAt = (e) => {
      const r = el.getBoundingClientRect();
      return clamp((e.clientX - r.left) / r.width, 0, 1);
    };
    let dragging = false;
    const seekTo = (e) => {
      if (!isFinite(audio.duration) || audio.duration <= 0) return;
      audio.currentTime = ratioAt(e) * audio.duration;
      syncUI(true);
    };
    el.addEventListener('pointerdown', (e) => {
      dragging = true;
      el.classList.add('is-seeking');
      try { el.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
      seekTo(e);
    });
    el.addEventListener('pointermove', (e) => { if (dragging) seekTo(e); });
    const end = () => { dragging = false; el.classList.remove('is-seeking'); };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    if (keys) el.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); seekBy(5); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); seekBy(-5); }
    });
  }

  function initNowPlaying() {
    try { state.shuffle = localStorage.getItem(SHUFFLE_KEY) === '1'; } catch (_) { /* rien */ }
    renderShuffle();
    dom.miniOpen.addEventListener('click', openNowPlaying);
    dom.npClose.addEventListener('click', closeNowPlaying);
    dom.npPlay.addEventListener('click', togglePlay);
    dom.npPrev.addEventListener('click', previous);
    dom.npNext.addEventListener('click', () => changeTrack(1));
    dom.npShuffle.addEventListener('click', toggleShuffle);
    bindSeek(dom.npProgress);
    dom.npCard.addEventListener('click', openThemedLyrics);
    dom.npCard.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openThemedLyrics(); }
    });

    initNpGestures();
  }

  /* ---------- Gestes tactiles du lecteur plein écran ----------
     Sur la cover (et la barre du haut) :
     - glisser à gauche / à droite → morceau suivant / précédent
     - glisser vers le bas → réduire le lecteur (retour à l'album)
     - glisser vers le haut → faire défiler vers la carte « Paroles »
     Ailleurs sur la page : glisser vers le bas (tout en haut) → réduire. */
  function initNpGestures() {
    const img = dom.npCover;
    const zones = [dom.np.querySelector('.np-head'), dom.np.querySelector('.np-art')];
    let g = null;

    const reset = () => {
      img.style.transition = '';
      img.style.transform = '';
      img.style.opacity = '';
    };

    /** Change de morceau : la cover part d'un côté, la nouvelle arrive de l'autre */
    function swipeTrack(dir) {
      const w = dom.np.clientWidth;
      img.style.transition = `transform ${0.22 * MOTION}s ease-in, opacity ${0.22 * MOTION}s`;
      img.style.transform = `translateX(${-dir * w * 0.8}px) rotate(${-dir * 4}deg)`;
      img.style.opacity = '0';
      setTimeout(() => {
        changeTrack(dir);
        img.style.transition = 'none';
        img.style.transform = `translateX(${dir * w * 0.6}px)`;
        void img.offsetWidth; // applique la position de départ avant l'animation d'entrée
        img.style.transition = `transform ${0.45 * MOTION}s var(--ease), opacity ${0.3 * MOTION}s`;
        img.style.transform = '';
        img.style.opacity = '';
        setTimeout(reset, 480 * MOTION);
      }, 220 * MOTION);
    }

    zones.forEach((zone) => {
      zone.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
        g = {
          id: e.pointerId, x0: e.clientX, y0: e.clientY, t0: performance.now(),
          scroll0: dom.npScroll.scrollTop, mode: null, dx: 0, dy: 0,
          canSwipe: zone.classList.contains('np-art'),
        };
        try { zone.setPointerCapture(e.pointerId); } catch (_) { /* rien */ }
      });

      zone.addEventListener('pointermove', (e) => {
        if (!g || e.pointerId !== g.id) return;
        g.dx = e.clientX - g.x0;
        g.dy = e.clientY - g.y0;
        if (!g.mode) {
          if (Math.hypot(g.dx, g.dy) < 8) return;
          if (g.canSwipe && Math.abs(g.dx) > Math.abs(g.dy)) g.mode = 'x';
          else if (g.dy > 0 && g.scroll0 <= 0) g.mode = 'close';
          else g.mode = 'scroll';
          if (g.mode === 'close') dom.np.classList.add('is-dragging');
          if (g.mode === 'x') img.style.transition = 'none';
        }
        if (g.mode === 'x') {
          img.style.transform = `translateX(${g.dx}px) rotate(${g.dx / 40}deg)`;
          img.style.opacity = String(1 - Math.min(0.5, Math.abs(g.dx) / 600));
        } else if (g.mode === 'close') {
          dom.np.style.transform = `translateY(${Math.max(0, g.dy)}px)`;
        } else {
          dom.npScroll.scrollTop = g.scroll0 - g.dy;
        }
      });

      const end = (e) => {
        if (!g || e.pointerId !== g.id) return;
        const { mode, dx, dy } = g;
        const fast = performance.now() - g.t0 < 260; // petit geste rapide = « flick »
        g = null;
        if (mode === 'x') {
          if (Math.abs(dx) > 70 || (fast && Math.abs(dx) > 30)) swipeTrack(dx < 0 ? 1 : -1);
          else {
            img.style.transition = `transform ${0.35 * MOTION}s var(--ease), opacity ${0.35 * MOTION}s`;
            img.style.transform = '';
            img.style.opacity = '';
            setTimeout(reset, 360 * MOTION);
          }
        } else if (mode === 'close') {
          dom.np.classList.remove('is-dragging');
          dom.np.style.transform = '';
          if (dy > 110 || (fast && dy > 40)) closeNowPlaying();
        }
      };
      zone.addEventListener('pointerup', end);
      zone.addEventListener('pointercancel', end);
    });

    // Reste de la page (tactile) : glisser vers le bas quand on est tout en
    // haut → réduire le lecteur ; sinon défilement normal
    let t = null;
    dom.npScroll.addEventListener('touchstart', (e) => {
      if (e.touches.length !== 1 || e.target.closest('.np-art, .np-head, .np-progress')) { t = null; return; }
      const p = e.touches[0];
      t = { x0: p.clientX, y0: p.clientY, t0: performance.now(), mode: null, dy: 0 };
    }, { passive: true });
    dom.npScroll.addEventListener('touchmove', (e) => {
      if (!t) return;
      const p = e.touches[0];
      const dx = p.clientX - t.x0;
      t.dy = p.clientY - t.y0;
      if (!t.mode) {
        if (Math.hypot(dx, t.dy) < 8) return;
        t.mode = t.dy > 0 && Math.abs(t.dy) > Math.abs(dx) && dom.npScroll.scrollTop <= 0 ? 'close' : 'native';
        if (t.mode === 'close') dom.np.classList.add('is-dragging');
      }
      if (t.mode === 'close') {
        e.preventDefault(); // pas de rebond du défilement pendant qu'on tire le lecteur
        dom.np.style.transform = `translateY(${Math.max(0, t.dy)}px)`;
      }
    }, { passive: false });
    const touchEnd = () => {
      if (!t) return;
      const { mode, dy } = t;
      const fast = performance.now() - t.t0 < 260;
      t = null;
      if (mode !== 'close') return;
      dom.np.classList.remove('is-dragging');
      dom.np.style.transform = '';
      if (dy > 110 || (fast && dy > 40)) closeNowPlaying();
    };
    dom.npScroll.addEventListener('touchend', touchEnd);
    dom.npScroll.addEventListener('touchcancel', touchEnd);
  }

  function initMini() {
    try { const r = localStorage.getItem(REPEAT_KEY); if (REPEAT_LABEL[r]) state.repeat = r; } catch (_) { /* rien */ }
    renderRepeat();
    document.querySelectorAll('[data-repeat]').forEach((btn) => btn.addEventListener('click', () => {
      state.repeat = { off: 'all', all: 'one', one: 'off' }[state.repeat];
      try { localStorage.setItem(REPEAT_KEY, state.repeat); } catch (_) { /* rien */ }
      renderRepeat();
      toast(`Répéter : ${REPEAT_LABEL[state.repeat]}`);
    }));
    dom.miniPlay.addEventListener('click', togglePlay);
    dom.miniPrev.addEventListener('click', previous);
    dom.miniNext.addEventListener('click', () => changeTrack(1));
    dom.miniLyrics.addEventListener('click', openLyrics);

    // Barre de progression : clic ou glisser pour se déplacer
    bindSeek(dom.miniProgress);
    initNowPlaying();
  }

  /* ---------- Édition ---------- */

  function startEditing() {
    album.editing = true;
    renderAlbum();
  }

  function openLock() {
    dom.lock.hidden = false;
    dom.lockInput.value = '';
    dom.lockForm.classList.remove('is-wrong');
    setTimeout(() => dom.lockInput.focus(), 30);
  }

  function closeLock() {
    dom.lock.hidden = true;
  }

  function moveTrack(id, delta) {
    const list = album.data.tracks;
    const k = list.indexOf(id);
    const j = k + delta;
    if (k < 0 || j < 0 || j >= list.length) return;
    list.splice(j, 0, list.splice(k, 1)[0]);
    commitAlbum();
    const h = dom.tracklist.querySelector(`[data-id="${CSS.escape(id)}"] .tl-handle`);
    if (h) h.focus();
  }

  async function exportAlbum() {
    const { title, tracks } = album.data;
    const head =
      '/* D-wrist — Tracklist de l\'album (vue « Album »)\n' +
      '   Généré depuis le site (Modifier → Enregistrer album.js).\n' +
      '   - title  : nom de l\'album\n' +
      '   - tracks : les « id » des morceaux (voir tracks.js), dans l\'ordre.\n' +
      '              Un morceau absent de la liste n\'apparaît pas dans l\'album. */\n\n';
    const body = 'const ALBUM = {\n' +
      `  title: ${JSON.stringify(title)},\n` +
      '  tracks: [\n' + tracks.map((id) => `    ${JSON.stringify(id)}`).join(',\n') + '\n  ]\n};\n';
    const blob = new Blob([head + body], { type: 'text/javascript' });

    // Chrome / Edge : on choisit où enregistrer → directement dans le dossier du site
    if (window.showSaveFilePicker) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: 'album.js',
          id: 'dwrist-site',
          types: [{ description: 'Tracklist', accept: { 'text/javascript': ['.js'] } }],
        });
        const w = await handle.createWritable();
        await w.write(blob);
        await w.close();
        toast(`${handle.name} enregistré`);
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return; // fenêtre annulée
        // sinon : on retombe sur le téléchargement classique
      }
    }

    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'album.js';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('album.js téléchargé');
  }

  /* Glisser-déposer à la poignée (souris + tactile) */
  function onDragStart(e) {
    const handle = e.target.closest('.tl-handle');
    if (!handle || e.button > 0) return;
    e.preventDefault();
    const li = handle.closest('.tl-row');
    handle.setPointerCapture(e.pointerId);
    album.drag = { li, handle, startY: e.clientY, pointerId: e.pointerId };
    li.classList.add('is-dragging');
  }

  function onDragMove(e) {
    const d = album.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    let dy = e.clientY - d.startY;
    const next = d.li.nextElementSibling;
    const prev = d.li.previousElementSibling;
    if (next && dy > next.offsetHeight / 2) {
      dom.tracklist.insertBefore(next, d.li);
      d.startY += next.offsetHeight;
    } else if (prev && dy < -prev.offsetHeight / 2) {
      dom.tracklist.insertBefore(d.li, prev);
      d.startY -= prev.offsetHeight;
    }
    dy = e.clientY - d.startY;
    d.li.style.transform = `translateY(${dy}px)`;

    // Défilement auto près des bords
    const box = dom.albumScroll.getBoundingClientRect();
    if (e.clientY < box.top + 60) dom.albumScroll.scrollTop -= 8;
    else if (e.clientY > box.bottom - 60) dom.albumScroll.scrollTop += 8;
  }

  function onDragEnd(e) {
    const d = album.drag;
    if (!d || e.pointerId !== d.pointerId) return;
    album.drag = null;
    d.li.classList.remove('is-dragging');
    d.li.style.transform = '';
    album.data.tracks = Array.from(dom.tracklist.children, (li) => li.dataset.id);
    commitAlbum();
  }

  function initAlbum() {
    initMini();
    dom.albumPlay.addEventListener('click', () => {
      if (album.data && album.data.tracks.length) { playFromAlbum(album.data.tracks[0]); openNowPlaying(); }
    });

    dom.albumEdit.addEventListener('click', () => {
      if (isUnlocked()) startEditing();
      else openLock();
    });

    dom.lockCancel.addEventListener('click', closeLock);
    dom.lock.addEventListener('click', (e) => { if (e.target === dom.lock) closeLock(); });
    dom.lockInput.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeLock(); });
    dom.lockForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      let ok = false;
      try { ok = await checkPassword(dom.lockInput.value); } catch (_) { ok = false; }
      if (!ok) {
        dom.lockForm.classList.remove('is-wrong');
        void dom.lockForm.offsetWidth; // relance l'animation
        dom.lockForm.classList.add('is-wrong');
        dom.lockInput.select();
        return;
      }
      try { sessionStorage.setItem(ALBUM_UNLOCK_KEY, '1'); } catch (_) { /* rien */ }
      closeLock();
      startEditing();
    });

    dom.albumLock.addEventListener('click', () => {
      album.editing = false;
      renderAlbum();
    });

    dom.albumReset.addEventListener('click', () => {
      if (!confirm('Revenir à la tracklist en ligne ? Ton brouillon sera effacé.')) return;
      album.data = { ...published, tracks: [...published.tracks] };
      commitAlbum();
    });

    dom.albumExport.addEventListener('click', exportAlbum);

    dom.albumTitle.addEventListener('input', () => {
      album.data.title = dom.albumTitle.textContent.replace(/\s+/g, ' ').trim() || 'Album';
      saveDraft();
      dom.albumSub.textContent = albumSubText();
    });
    dom.albumTitle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); dom.albumTitle.blur(); }
    });
    dom.albumTitle.addEventListener('blur', () => {
      if (album.editing) renderAlbum();
    });

    // Clic sur une ligne : lecture (hors édition) ; boutons +/− en édition
    const onListClick = (e) => {
      const row = e.target.closest('.tl-row');
      if (!row) return;
      const btn = e.target.closest('.tl-toggle');
      if (btn) {
        const id = row.dataset.id;
        if (btn.dataset.action === 'remove') album.data.tracks = album.data.tracks.filter((x) => x !== id);
        else album.data.tracks.push(id);
        commitAlbum();
        return;
      }
      if (!album.editing) { playFromAlbum(row.dataset.id); openNowPlaying(); }
    };
    dom.tracklist.addEventListener('click', onListClick);
    dom.tracklistOut.addEventListener('click', onListClick);

    dom.tracklist.addEventListener('pointerdown', onDragStart);
    dom.tracklist.addEventListener('pointermove', onDragMove);
    dom.tracklist.addEventListener('pointerup', onDragEnd);
    dom.tracklist.addEventListener('pointercancel', onDragEnd);
    dom.tracklist.addEventListener('keydown', (e) => {
      const handle = e.target.closest('.tl-handle');
      if (!handle) return;
      const id = handle.closest('.tl-row').dataset.id;
      if (e.key === 'ArrowUp') { e.preventDefault(); moveTrack(id, -1); }
      if (e.key === 'ArrowDown') { e.preventDefault(); moveTrack(id, 1); }
    });
  }

  /* ========================================================================
     6. ROUTING PAR HASH + DÉMARRAGE
     ======================================================================== */

  function currentSlug() {
    try { return decodeURIComponent(location.hash.replace(/^#/, '')); }
    catch (_) { return ''; }
  }

  function route() {
    const slug = currentSlug();
    const i = slug ? TRACK_LIST.findIndex((t) => t.id === slug) : -1;

    if (!slug) {
      if (state.view !== 'menu') showMenu(state.booted);
    } else if (slug === ALBUM_SLUG) {
      if (state.view !== 'album') showAlbum(state.booted);
    } else if (i >= 0) {
      if (state.view !== 'player') {
        showPlayer(i, state.booted);
      } else if (i !== state.current) {
        // Hash modifié à la main pendant qu'on est sur le lecteur
        animateHeadSwap(i > state.current ? 1 : -1);
        loadTrack(i, { autoplay: !audio.paused });
      }
    } else if (state.view !== 'home') {
      showHome(state.booted);
    }
  }

  function initKeyboard() {
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest('input, textarea, [contenteditable="true"]')) return;
      if (state.view === 'menu') return;
      if (state.view === 'album') {
        if (e.key === 'Escape' && state.npOpen) { closeNowPlaying(); return; }
        if (e.code === 'Space' && state.current >= 0 && !e.target.closest('button, a')) {
          e.preventDefault();
          if (!e.repeat) togglePlay();
        }
        return;
      }

      if (state.view === 'home') {
        if (e.key === 'ArrowRight') { e.preventDefault(); goTo(car.target + 1); hideHint(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(car.target - 1); hideHint(); }
        else if (e.key === 'Enter' && !e.target.closest('a, button')) { e.preventDefault(); openTrack(car.active); }
        else if (e.key === 'Escape') location.hash = '';
        return;
      }

      // Page musique
      if (e.code === 'Space') {
        e.preventDefault(); // pas de scroll ni de double-clic sur un bouton focalisé
        if (!e.repeat) togglePlay();
      } else if (e.key === 'ArrowRight' && !e.target.closest('.progress')) {
        e.preventDefault(); seekBy(5);
      } else if (e.key === 'ArrowLeft' && !e.target.closest('.progress')) {
        e.preventDefault(); seekBy(-5);
      } else if (e.key === 'Escape') {
        goHome();
      }
    });

    // Évite qu'un bouton focalisé ne soit aussi « cliqué » par la barre espace
    document.addEventListener('keyup', (e) => {
      if (state.view === 'player' && e.code === 'Space') e.preventDefault();
    });

    // Flèches sur la barre de progression focalisée
    dom.progress.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); seekBy(5); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); seekBy(-5); }
    });
  }

  function initResize() {
    let raf = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (state.view === 'home') relayoutHome();
        else if (!lyr.userScrolling) scrollToActive(true);
      });
    });
  }

  function boot() {
    buildCarousel();
    initCarouselEvents();
    initAudioEvents();
    initProgressEvents();
    initLyricsEvents();
    initKeyboard();
    initResize();
    initMediaSession();
    dom.backBtn.addEventListener('click', goHome);
    initAlbum();
    buildMenu();

    // Le logo (image ou police gothique) peut finir de charger après le
    // premier affichage : on recalcule alors la place disponible.
    if (dom.logoImg && !dom.logoImg.complete) {
      dom.logoImg.addEventListener('load', relayoutHome);
      dom.logoImg.addEventListener('error', relayoutHome);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayoutHome);

    // Premier affichage (sans animation FLIP)
    const slug = currentSlug();
    if (slug && slug !== ALBUM_SLUG && slug !== HOME_SLUG && !TRACK_LIST.some((t) => t.id === slug)) {
      // Lien vers un morceau inconnu → retour propre à l'accueil
      location.replace('#');
    }
    if (TRACK_LIST.length) jumpTo(0);
    route();
    if (state.view === null) showMenu(false);
    state.booted = true;

    window.addEventListener('hashchange', route);
  }

  boot();
})();
