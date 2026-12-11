/* D-wrist — TEST TEMPORAIRE : choix de la cover de PAIE
   Un petit sélecteur (4 vignettes, bord droit de l'écran) remplace la cover
   partout sur le site, sans recharger. Le choix est mémorisé sur l'appareil.
   ➜ Pour arrêter le test : supprimer ce fichier et sa balise <script>
     dans index.html, puis mettre la cover choisie dans tracks.js. */

(() => {
  const ID = 'paie';
  const KEY = 'dwrist-test-cover-paie';
  const OPTIONS = ['a', 'b', 'c', 'd'].map((k) => ({ k, src: `covers/paie-${k}.jpg` }));
  const track = (typeof TRACKS !== 'undefined' ? TRACKS : []).find((t) => t.id === ID);
  if (!track) return;

  let choice = 'a';
  try { choice = localStorage.getItem(KEY) || 'a'; } catch (_) {}
  if (!OPTIONS.some((o) => o.k === choice)) choice = 'a';
  const srcOf = (k) => OPTIONS.find((o) => o.k === k).src;
  track.cover = srcOf(choice);

  function apply(k) {
    const prev = track.cover;
    choice = k;
    track.cover = srcOf(k);
    try { localStorage.setItem(KEY, k); } catch (_) {}
    // remplace toutes les images déjà affichées
    document.querySelectorAll('img').forEach((img) => {
      if (box.contains(img)) return;
      if (img.getAttribute('src') === prev || /covers\/paie(-[a-d])?\.jpg/.test(img.getAttribute('src') || '')) {
        img.src = track.cover;
      }
    });
    render();
  }

  let box;
  function render() {
    box.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.k === choice));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const css = document.createElement('style');
    css.textContent = `
      .ct{position:fixed;right:8px;top:50%;transform:translateY(-50%);z-index:9999;display:flex;flex-direction:column;gap:6px;
        padding:7px 6px;border-radius:12px;background:rgba(10,10,10,.72);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);
        border:1px solid rgba(255,255,255,.12);font:600 9px/1 Inter,system-ui,sans-serif;color:rgba(255,255,255,.6);text-align:center;letter-spacing:.08em}
      .ct button{position:relative;width:38px;height:38px;padding:0;border:2px solid transparent;border-radius:7px;overflow:hidden;cursor:pointer;background:#111}
      .ct button img{width:100%;height:100%;object-fit:cover;display:block}
      .ct button span{position:absolute;left:2px;bottom:1px;font:700 9px Inter,sans-serif;color:#fff;text-shadow:0 0 3px #000}
      .ct button.on{border-color:#fff}`;
    document.head.appendChild(css);
    box = document.createElement('div');
    box.className = 'ct';
    box.setAttribute('aria-label', 'Test de cover pour PAIE');
    box.innerHTML = 'PAIE' + OPTIONS.map((o) =>
      `<button type="button" data-k="${o.k}" aria-label="Cover ${o.k.toUpperCase()}"><img src="${o.src}" alt=""><span>${o.k.toUpperCase()}</span></button>`).join('');
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) { e.stopPropagation(); apply(b.dataset.k); }
    });
    // évite que les gestes du lecteur / carrousel réagissent au sélecteur
    ['pointerdown', 'touchstart', 'keydown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
    document.body.appendChild(box);
    render();
  });
})();
