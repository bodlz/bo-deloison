/* Objets 3D qui arrivent au scroll, posés sur le site sans changer son fond.
   Chaque objet est accroché à une carte du site : quand la carte entre à l'écran,
   l'objet arrive du fond en tournant, puis se pose à côté d'elle. */
(function () {
  if (!window.THREE) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- La toile 3D, par-dessus la page, transparente et sans bloquer les clics
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:20';
  document.body.appendChild(cv);

  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  R.outputEncoding = THREE.sRGBEncoding;
  R.toneMapping = THREE.ACESFilmicToneMapping;
  const S = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 8000);

  // Reflets de studio, pour que le métal et le brillant aient l'air réels
  const pm = new THREE.PMREMGenerator(R);
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(30, 30, 30), new THREE.MeshBasicMaterial({ color: 0x777777, side: THREE.BackSide })));
  [[0, 12, 0, 20, 1, 20, 3], [-12, 4, 6, 1, 10, 14, 2.4], [12, 6, -4, 1, 8, 10, 1.6], [0, 3, 14, 16, 6, 1, 1.4]].forEach(([x, y, z, w, h, d, k]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k) }));
    m.position.set(x, y, z); env.add(m);
  });
  S.environment = pm.fromScene(env, 0.04).texture;
  S.add(new THREE.HemisphereLight(0xffffff, 0xdddddd, 0.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4); sun.position.set(300, 600, 900); S.add(sun);

  // ---- Matières
  const M = (c, r, m = 0) => new THREE.MeshPhysicalMaterial({ color: c, roughness: r, metalness: m, clearcoat: r < 0.35 ? 1 : 0, clearcoatRoughness: 0.12 });
  const black = M(0x111111, 0.18), white = M(0xfafafa, 0.22), gold = M(0xd6b47c, 0.22, 1), alu = M(0xc9ccd1, 0.28, 0.9), dark = M(0x1c1d20, 0.3), glass = M(0x2a3b55, 0.05);

  // Logo -> texture : dessiné sur un fond (couleur au choix), avec coins arrondis ou en rond
  function logoTex(src, bg, shape, pad) {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const im = new Image();
    im.onload = () => {
      const x = c.getContext('2d');
      x.beginPath();
      if (shape === 'round') x.arc(256, 256, 256, 0, Math.PI * 2);
      else { const r = 96; x.moveTo(r, 0); x.arcTo(512, 0, 512, 512, r); x.arcTo(512, 512, 0, 512, r); x.arcTo(0, 512, 0, 0, r); x.arcTo(0, 0, 512, 0, r); }
      x.closePath(); x.fillStyle = bg; x.fill(); x.clip();
      const s = Math.min(512 * (1 - 2 * pad) / im.width, 512 * (1 - 2 * pad) / im.height);
      x.drawImage(im, (512 - im.width * s) / 2, (512 - im.height * s) / 2, im.width * s, im.height * s);
      t.needsUpdate = true;
    };
    im.src = src; return t;
  }
  const face = (tex) => new THREE.MeshPhysicalMaterial({ map: tex, transparent: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08 });
  const add = (p, g, m) => { const o = new THREE.Mesh(g, m); p.add(o); return o; };

  // Jeton rond (comme une pièce) avec le logo des deux côtés
  function coin(src, bg, rim, pad) {
    const g = new THREE.Group(), tex = logoTex(src, bg, 'round', pad);
    add(g, new THREE.CylinderGeometry(1, 1, 0.16, 96), rim).rotation.x = Math.PI / 2;
    add(g, new THREE.TorusGeometry(1, 0.08, 20, 96), rim);
    const f = add(g, new THREE.CircleGeometry(0.93, 96), face(tex)); f.position.z = 0.085;
    const b = add(g, new THREE.CircleGeometry(0.93, 96), face(tex)); b.position.z = -0.085; b.rotation.y = Math.PI;
    return g;
  }
  // Icône carrée arrondie (comme une app) avec le logo
  function tile(src, bg, pad) {
    const g = new THREE.Group(), tex = logoTex(src, bg, 'square', pad);
    const s = new THREE.Shape(), r = 0.36;
    s.moveTo(-1 + r, -1); s.lineTo(1 - r, -1); s.quadraticCurveTo(1, -1, 1, -1 + r); s.lineTo(1, 1 - r); s.quadraticCurveTo(1, 1, 1 - r, 1);
    s.lineTo(-1 + r, 1); s.quadraticCurveTo(-1, 1, -1, 1 - r); s.lineTo(-1, -1 + r); s.quadraticCurveTo(-1, -1, -1 + r, -1);
    const body = add(g, new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 6, curveSegments: 24 }), M(new THREE.Color(bg).getHex(), 0.2));
    body.position.z = -0.09;
    const f = add(g, new THREE.PlaneGeometry(2, 2), face(tex)); f.position.z = 0.16;
    const b = add(g, new THREE.PlaneGeometry(2, 2), face(tex)); b.position.z = -0.16; b.rotation.y = Math.PI;
    return g;
  }
  // Avion de ligne stylisé, nez vers la droite
  function plane() {
    const g = new THREE.Group();
    const body = add(g, new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.22, 1.9, 8, 24) : new THREE.CylinderGeometry(0.22, 0.22, 2.3, 24), white); body.rotation.z = Math.PI / 2;
    const nose = add(g, new THREE.SphereGeometry(0.22, 24, 16), white); nose.position.x = 1.15; nose.scale.set(1.5, 1, 1);
    const tailc = add(g, new THREE.ConeGeometry(0.22, 0.6, 24), white); tailc.rotation.z = Math.PI / 2; tailc.position.x = -1.4;
    const wing = add(g, new THREE.BoxGeometry(0.55, 0.05, 2.6), white); wing.position.set(0.05, -0.06, 0); wing.rotation.y = -0.25;
    const fin = add(g, new THREE.BoxGeometry(0.45, 0.6, 0.05), dark); fin.position.set(-1.3, 0.32, 0); fin.rotation.z = 0.35;
    const stab = add(g, new THREE.BoxGeometry(0.3, 0.04, 0.9), white); stab.position.set(-1.35, 0.05, 0);
    [-0.75, 0.75].forEach(z => { const e = add(g, new THREE.CylinderGeometry(0.1, 0.1, 0.38, 20), alu); e.rotation.z = Math.PI / 2; e.position.set(0.18, -0.2, z); });
    for (let i = 0; i < 8; i++) { const w = add(g, new THREE.SphereGeometry(0.035, 10, 8), glass); w.position.set(0.75 - i * 0.2, 0.08, 0.2); const w2 = w.clone(); w2.position.z = -0.2; g.add(w2); }
    const cock = add(g, new THREE.SphereGeometry(0.12, 16, 12), glass); cock.position.set(1.32, 0.08, 0); cock.scale.set(1, 0.5, 1.4);
    g.scale.setScalar(0.85);
    return g;
  }
  // Petit ordinateur portable ouvert, avec le logo sur l'écran
  function laptop(src) {
    const g = new THREE.Group();
    const base = add(g, new THREE.BoxGeometry(2, 0.08, 1.35), alu); base.position.y = -0.04;
    const pad = add(g, new THREE.BoxGeometry(0.6, 0.005, 0.38), M(0xb9bcc2, 0.35, 0.8)); pad.position.set(0, 0.002, 0.38);
    const keys = add(g, new THREE.BoxGeometry(1.7, 0.006, 0.55), dark); keys.position.set(0, 0.003, -0.18);
    const lid = new THREE.Group(); lid.position.set(0, 0, -0.66); lid.rotation.x = -0.28; g.add(lid);
    const shell = add(lid, new THREE.BoxGeometry(2, 1.3, 0.05), alu); shell.position.set(0, 0.65, -0.02);
    const bez = add(lid, new THREE.PlaneGeometry(1.92, 1.22), black); bez.position.set(0, 0.65, 0.006);
    const scr = add(lid, new THREE.PlaneGeometry(1.78, 1.08), face(logoTex(src, '#ffffff', 'square', 0.16))); scr.position.set(0, 0.66, 0.01);
    g.scale.setScalar(0.95);
    return g;
  }

  // ---- Ce qui arrive, et à quelle carte c'est accroché
  const cards = {
    chanel: document.querySelector('.job.featured'),
    pn: document.querySelectorAll('.job')[1],
    asia: document.querySelector('.job.small'),
    esme: document.querySelectorAll('.school')[0],
    ist: document.querySelectorAll('.school')[1],
  };
  const items = [
    { el: cards.chanel, o: coin('./assets/Chanel.png', '#ffffff', black, 0.14), from: [1.1, -0.3], spin: 2 },
    { el: cards.pn, o: tile('./assets/Papernest.png', '#5b4ff0', 0), from: [1.1, 0.4], spin: 2 },
    { el: cards.asia, o: plane(), from: [-1.4, 0.5], spin: 0, plane: true },
    { el: cards.esme, o: tile('./assets/ESME_Sudria.png', '#ffffff', 0.1), from: [1.1, -0.4], spin: 2 },
    { el: cards.ist, o: laptop('./assets/IST_Lisbon.png'), from: [1.2, 0.3], spin: 1, laptop: true },
  ].filter(i => i.el);
  items.forEach(i => S.add(i.o));

  let W = 0, H = 0, dist = 0;
  function size() {
    W = innerWidth; H = innerHeight; R.setSize(W, H, false);
    cam.aspect = W / H; dist = (H / 2) / Math.tan(THREE.MathUtils.degToRad(15));
    cam.position.set(0, 0, dist); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  }
  addEventListener('resize', size); size();

  const clamp = (v) => Math.min(Math.max(v, 0), 1);
  const outBack = (t) => { const c = 1.5; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const outCubic = (t) => 1 - Math.pow(1 - t, 3);

  function frame(now) {
    const T = now / 1000, small = W < 820, size = small ? 80 : 120;
    items.forEach((it, k) => {
      const r = it.el.getBoundingClientRect();
      const on = r.bottom > -250 && r.top < H + 250;
      it.o.visible = on; if (!on) return;
      // 0 = la carte arrive en bas de l'écran, 1 = elle est bien installée
      const t = reduce ? 1 : clamp((H * 0.98 - r.top) / (H * 0.55));
      const e = outBack(t), c = outCubic(t);
      // Où l'objet se pose : dans la marge à droite s'il y a la place, sinon sur le coin de la carte
      const room = W - r.right;
      const px = room > size * 1.5 ? r.right + room / 2 : r.right - size * 0.45;
      const py = r.top + (room > size * 1.5 ? Math.min(r.height * 0.35, 160) : size * 0.15);
      const x = px - W / 2 + (1 - c) * it.from[0] * W * 0.5;
      const y = H / 2 - py + (1 - c) * it.from[1] * H;
      const z = -(1 - c) * 2200 + (reduce ? 0 : Math.sin(T * 1.3 + k) * 8);
      it.o.position.set(x, y, z);
      const s = size / 2 * (it.laptop ? 1.25 : it.plane ? 1.5 : 1);
      it.o.scale.setScalar(s * (0.6 + 0.4 * e));
      const sway = reduce ? 0 : Math.sin(T * 0.9 + k) * 0.18;
      if (it.plane) {
        it.o.rotation.set(0.25 + (1 - c) * 0.3, -0.35 + sway * 0.5, (1 - c) * -0.5 + Math.sin(T * 1.6) * 0.05);
      } else if (it.laptop) {
        it.o.rotation.set(0.45 - (1 - c) * 0.8, -0.5 + (1 - e) * Math.PI * it.spin + sway, 0);
      } else {
        it.o.rotation.set((1 - c) * 0.9, (1 - e) * Math.PI * it.spin - 0.35 + sway, (1 - c) * 0.4);
      }
    });
    R.render(S, cam);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
