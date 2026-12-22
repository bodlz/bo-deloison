/* Deux visuels qui montent dans les marges pendant le scroll, sans prendre de place dans la page :
   - la pastille noire CHANEL, dans la marge de droite, qui tourne comme une pièce ;
   - la petite île de 8 IN ASIA (avion et blog), dans la marge de gauche. */
(function () {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var scene = document.createElement('div');
  scene.setAttribute('aria-hidden', 'true');
  scene.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:9;perspective:1200px;overflow:hidden';
  document.body.appendChild(scene);

  // ancre = la carte du site ; droite = côté de la marge ; tour = rotation en degrés pendant la montée ; taille = largeur max
  var VOLS = [
    { ancre: document.querySelector('.job.featured'), src: 'pastille.webp', droite: true, tour: 140, taille: 300, ombre: '0 20px 22px rgba(0,0,0,.22)' },
    { ancre: document.querySelector('.job.small'), src: 'ile.webp', droite: false, tour: 40, taille: 340, ombre: '0 22px 22px rgba(0,0,0,.12)' }
  ].filter(function (v) { return v.ancre; });

  VOLS.forEach(function (v) {
    var im = new Image();
    im.src = './assets/visuels/' + v.src;
    im.alt = '';
    im.style.cssText = 'position:absolute;left:0;top:0;height:auto;opacity:0;will-change:transform,opacity;filter:drop-shadow(' + v.ombre + ')';
    scene.appendChild(im);
    v.im = im;
  });

  function tick() {
    var W = innerWidth, H = innerHeight;
    VOLS.forEach(function (v) {
      var r = v.ancre.getBoundingClientRect();
      // 0 : la carte arrive en bas de l'écran ; 1 : elle ressort en haut
      var p = (H - r.top) / (H + r.height);
      if (p <= 0 || p >= 1) { v.im.style.opacity = 0; return; }
      var s = Math.sin(Math.PI * p), sens = v.droite ? 1 : -1;
      var marge = v.droite ? W - r.right : r.left, etroit = marge < 150;
      var t = etroit ? Math.min(W * 0.34, 160) : Math.min(Math.max(marge * 1.25, 220), v.taille);
      var haut = t * ((v.im.naturalHeight || 1) / (v.im.naturalWidth || 1));
      var cx = etroit ? (v.droite ? W - t * 0.15 : t * 0.15) : (v.droite ? W - marge / 2 : marge / 2);
      var x = cx - t / 2 + sens * (1 - s) * t * 0.5;
      var y = H + 30 - p * (H + haut + 60);
      v.im.style.width = t + 'px';
      v.im.style.opacity = Math.min(1, s * 1.8);
      v.im.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) rotateY(' + (sens * (p - 0.5) * v.tour) + 'deg) rotateZ(' + (sens * (0.5 - p) * 8) + 'deg)';
    });
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
