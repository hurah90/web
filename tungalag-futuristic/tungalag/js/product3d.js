/* Тунгалаг: бүтээгдэхүүний 3D үзүүлэлт (three.js, процедураар зурсан загварууд).
   Product3D.create(canvas, {preserve}) → { show(id), setPose(yaw,pitch,zoom), auto, resize() } */
(function (global) {
  const T = global.THREE;
  if (!T) return;

  /* ---------- Материал ---------- */
  const M = {
    white: new T.MeshStandardMaterial({ color: 0xf1f4f6, roughness: 0.32, metalness: 0.0 }),
    shell: new T.MeshStandardMaterial({ color: 0xe6ecf0, roughness: 0.4, metalness: 0.0 }),
    blue: new T.MeshStandardMaterial({ color: 0x0b5fff, roughness: 0.35, metalness: 0.05 }),
    navy: new T.MeshStandardMaterial({ color: 0x0b2a5c, roughness: 0.4, metalness: 0.1 }),
    dark: new T.MeshStandardMaterial({ color: 0x10181c, roughness: 0.45, metalness: 0.3 }),
    steel: new T.MeshStandardMaterial({ color: 0x8e9aa0, roughness: 0.35, metalness: 0.9 }),
    chrome: new T.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.08, metalness: 1.0 }),
    tube: new T.MeshStandardMaterial({ color: 0x2f7dff, roughness: 0.3, metalness: 0.0 }),
    tubeW: new T.MeshStandardMaterial({ color: 0xdfe8ee, roughness: 0.3, metalness: 0.0 }),
    glass: new T.MeshPhysicalMaterial({ color: 0xdff4ff, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, side: T.DoubleSide, clearcoat: 1, depthWrite: false }),
    water: new T.MeshStandardMaterial({ color: 0x57b9ff, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false }),
    pleat: new T.MeshStandardMaterial({ color: 0xf4f6f4, roughness: 0.85, metalness: 0 }),
    carbon: new T.MeshStandardMaterial({ color: 0x1b2023, roughness: 0.7, metalness: 0.1 }),
    ctoMat: new T.MeshStandardMaterial({ color: 0xcfd4d6, roughness: 0.75, metalness: 0 }),
    green: new T.MeshStandardMaterial({ color: 0x4fc79a, roughness: 0.3, transparent: true, opacity: 0.85 }),
    uv: new T.MeshStandardMaterial({ color: 0x1a0f33, roughness: 0.3, metalness: 0.5, emissive: 0x8a5bff, emissiveIntensity: 1.6 }),
    cyanGlow: new T.MeshBasicMaterial({ color: 0x2fe8ff, toneMapped: false }),
  };

  /* ---------- Туслах ---------- */
  const sh = o => { o.castShadow = true; o.receiveShadow = true; return o; };
  const cyl = (rt, rb, h, m, seg = 56) => sh(new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg), m));
  const put = (o, x, y, z) => { o.position.set(x, y, z); return o; };
  const lathe = (pts, m, seg = 72) => sh(new T.Mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), seg), m));
  const tube = (pts, r, m) => {
    const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])));
    return sh(new T.Mesh(new T.TubeGeometry(c, 80, r, 14, false), m));
  };
  function rbox(w, h, d, r, m, bevel) {
    bevel = bevel || 0.06;
    const s = new T.Shape(), x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
    const depth = Math.max(0.01, d - 2 * bevel);
    const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 18 });
    g.translate(0, 0, -depth / 2);
    return sh(new T.Mesh(g, m));
  }
  // Сав хэлбэрийн профиль (дугуй ёроол, дугуй орой)
  function capsuleProfile(R, H, dome) {
    const pts = [], n = 14;
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([R * Math.sin(a), dome - dome * Math.cos(a)]); }
    for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push([R * Math.cos(a), H - dome + dome * Math.sin(a)]); }
    return pts;
  }

  /* ---------- Хэсгүүд ---------- */
  function housing(x, z, o) {
    o = o || {};
    const r = o.r || 0.5, h = o.h || 2.3, g = new T.Group();
    g.add(put(lathe([[0, 0], [r * 0.72, 0], [r * 0.94, 0.07], [r, 0.22], [r, h], [0.0001, h]], o.body || M.white), 0, 0, 0));
    g.add(put(cyl(r * 1.1, r * 1.1, 0.36, o.cap || M.blue), 0, h + 0.18, 0));
    g.add(put(cyl(r * 1.1, r * 1.1, 0.05, M.dark), 0, h - 0.02, 0));
    g.add(put(cyl(r + 0.004, r + 0.004, h * 0.22, M.navy), 0, h * 0.5, 0));
    g.add(put(cyl(0.11, 0.11, 0.26, M.chrome, 24), 0, h + 0.49, 0));
    g.add(put(cyl(0.16, 0.16, 0.06, M.steel, 24), 0, h + 0.38, 0));
    g.position.set(x, 0, z);
    return g;
  }
  function faucet(x, z) {
    const g = new T.Group();
    g.add(put(cyl(0.9, 0.95, 0.16, M.steel), 0, 0.08, 0)); // тавцан
    g.add(put(cyl(0.3, 0.34, 0.12, M.chrome), 0, 0.22, 0));
    g.add(put(cyl(0.12, 0.14, 1.5, M.chrome, 32), 0, 1.0, 0));
    g.add(tube([[0, 1.7, 0], [0, 2.05, 0], [0.18, 2.3, 0], [0.55, 2.38, 0], [0.9, 2.2, 0], [1.0, 1.95, 0]], 0.1, M.chrome));
    g.add(put(cyl(0.08, 0.1, 0.34, M.chrome, 24), 1.0, 1.78, 0));
    const lever = rbox(0.5, 0.12, 0.14, 0.05, M.chrome, 0.03); lever.position.set(-0.25, 1.35, 0); lever.rotation.z = 0.18; g.add(lever);
    g.position.set(x, 0, z);
    return g;
  }
  function tank(x, z, R, H) {
    const g = new T.Group();
    g.add(lathe(capsuleProfile(R, H, R * 0.55), M.shell));
    g.add(put(cyl(R * 1.001, R * 1.001, H * 0.18, M.blue), 0, H * 0.28, 0));
    g.add(put(cyl(R * 0.62, R * 0.7, 0.14, M.navy), 0, 0.07, 0));
    g.add(put(cyl(0.12, 0.12, 0.3, M.chrome, 24), 0, H + 0.1, 0));
    g.add(put(cyl(0.22, 0.22, 0.12, M.blue), 0, H + 0.02, 0));
    g.position.set(x, 0, z);
    return g;
  }
  function backRail(w, y, z) { const b = rbox(w, 0.16, 0.14, 0.05, M.steel, 0.03); b.position.set(0, y, z); return b; }

  /* ---------- Загварууд ---------- */
  const builders = {
    ro5() {
      const g = new T.Group();
      [-2.3, -1.15, 0].forEach(x => g.add(housing(x, 0, { h: 2.2 })));
      // мембраны нарийн урт хайрцаг
      g.add(housing(1.25, 0, { r: 0.3, h: 2.9, cap: M.navy, body: M.shell }));
      // пост нүүрс
      g.add(housing(2.0, 0, { r: 0.22, h: 1.5, cap: M.blue }));
      g.add(tank(4.1, 0.1, 0.95, 2.7));
      g.add(faucet(-4.5, 1.9));
      g.add(backRail(7.8, 2.6, -0.62)); g.add(backRail(7.8, 0.5, -0.62));
      // хоолой
      g.add(tube([[-2.3, 2.95, 0], [-2.3, 3.4, 0], [-1.15, 3.4, 0], [-1.15, 2.95, 0]], 0.045, M.tubeW));
      g.add(tube([[-1.15, 2.95, 0], [-1.15, 3.55, 0], [0, 3.55, 0], [0, 2.95, 0]], 0.045, M.tubeW));
      g.add(tube([[0, 2.95, 0], [0, 3.7, 0], [1.25, 3.7, 0], [1.25, 3.6, 0]], 0.045, M.tubeW));
      g.add(tube([[1.25, 3.58, 0], [1.6, 3.9, 0], [2.0, 3.9, 0], [2.0, 2.2, 0]], 0.045, M.tube));
      g.add(tube([[2.0, 2.2, 0], [2.0, 4.0, 0.1], [3.2, 4.0, 0.3], [4.1, 3.2, 0.1]], 0.05, M.tube));
      g.add(tube([[2.0, 2.0, 0], [2.4, 1.0, 1.0], [-2.0, 0.6, 2.0], [-4.5, 0.4, 1.9]], 0.05, M.tube));
      return g;
    },
    ro7() {
      const g = new T.Group();
      [-3.5, -2.35, -1.2].forEach(x => g.add(housing(x, 0, { h: 2.2 })));
      g.add(housing(0.05, 0, { r: 0.3, h: 2.9, cap: M.navy, body: M.shell }));
      g.add(housing(1.0, 0, { r: 0.3, h: 2.0, cap: M.blue, body: M.green }));          // эрдэсжүүлэгч
      // UV дэнлүү
      const uvg = new T.Group();
      uvg.add(cyl(0.3, 0.3, 2.5, M.dark)); uvg.children[0].position.y = 1.25;
      uvg.add(put(cyl(0.12, 0.12, 2.0, M.uv, 24), 0, 1.35, 0.27));
      uvg.add(put(cyl(0.34, 0.34, 0.3, M.navy), 0, 2.65, 0));
      uvg.position.set(1.95, 0, 0); g.add(uvg);
      g.add(tank(4.75, 0.1, 0.95, 2.7));
      g.add(faucet(-6.0, 1.9));
      g.add(backRail(10.4, 2.8, -0.62)); g.add(backRail(10.4, 0.5, -0.62));
      g.add(tube([[-3.5, 2.95, 0], [-3.5, 3.4, 0], [-2.35, 3.4, 0], [-2.35, 2.95, 0]], 0.045, M.tubeW));
      g.add(tube([[-2.35, 2.95, 0], [-2.35, 3.55, 0], [-1.2, 3.55, 0], [-1.2, 2.95, 0]], 0.045, M.tubeW));
      g.add(tube([[-1.2, 2.95, 0], [-1.2, 3.7, 0], [0.05, 3.7, 0], [0.05, 3.6, 0]], 0.045, M.tubeW));
      g.add(tube([[0.05, 3.58, 0], [0.4, 3.95, 0], [1.0, 3.95, 0], [1.0, 2.7, 0]], 0.045, M.tube));
      g.add(tube([[1.0, 2.7, 0], [1.2, 4.05, 0], [1.95, 4.05, 0], [1.95, 2.9, 0]], 0.045, M.tube));
      g.add(tube([[1.95, 2.9, 0], [2.4, 4.1, 0.1], [3.8, 4.1, 0.3], [4.75, 3.2, 0.1]], 0.05, M.tube));
      g.add(tube([[1.95, 2.0, 0.3], [2.4, 1.0, 1.0], [-2.0, 0.6, 2.0], [-6.0, 0.4, 1.9]], 0.05, M.tube));
      return g;
    },
    t4() {
      const g = new T.Group();
      const body = rbox(3.4, 3.6, 2.7, 0.42, M.white, 0.12); body.position.set(0, 1.8 + 0.2, 0); g.add(body);
      g.add(put(rbox(3.0, 0.5, 2.3, 0.2, M.dark, 0.06), 0, 0.25, 0));                      // тавиур
      // дээд сав (тунгалаг, усан дотортой)
      const tank = rbox(3.0, 1.55, 2.3, 0.3, M.glass, 0.1); tank.position.set(0, 4.35, 0); g.add(tank);
      const wat = rbox(2.84, 1.05, 2.14, 0.26, M.water, 0.08); wat.position.set(0, 4.15, 0); g.add(wat);
      const lid = rbox(3.1, 0.22, 2.4, 0.2, M.white, 0.06); lid.position.set(0, 5.25, 0); g.add(lid);
      g.add(put(cyl(0.2, 0.2, 0.1, M.blue, 32), 0, 5.4, 0));
      // дэлгэц
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
      const c = cv.getContext('2d');
      c.fillStyle = '#031318'; c.fillRect(0, 0, 512, 256);
      c.fillStyle = '#2fe8ff'; c.font = '500 34px monospace'; c.fillText('TDS', 36, 80);
      c.font = '700 120px sans-serif'; c.fillText('12', 36, 205);
      c.font = '500 34px monospace'; c.fillText('ppm', 214, 205);
      c.fillStyle = '#2fe8ff'; c.fillRect(350, 60, 126, 6); c.fillRect(350, 100, 90, 6);
      const tex = new T.CanvasTexture(cv); tex.anisotropy = 8;
      const scr = new T.Mesh(new T.PlaneGeometry(2.1, 1.05), new T.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 1.4, roughness: 0.2 }));
      scr.position.set(0, 2.55, 1.5); g.add(scr);
      const bezel = rbox(2.3, 1.2, 0.1, 0.15, M.dark, 0.03); bezel.position.set(0, 2.55, 1.38); g.add(bezel);
      // цорго
      g.add(put(cyl(0.16, 0.16, 0.5, M.chrome, 32), 0, 1.45, 1.1));
      const spout = cyl(0.1, 0.12, 0.55, M.chrome, 24); spout.rotation.x = Math.PI / 2; spout.position.set(0, 1.55, 1.35); g.add(spout);
      // аяга
      const glassCup = lathe([[0, 0.02], [0.3, 0.02], [0.38, 0.9], [0.0001, 0.9]], M.glass);
      const cupWater = lathe([[0, 0.05], [0.29, 0.05], [0.35, 0.55], [0.0001, 0.55]], M.water);
      const cup = new T.Group(); cup.add(glassCup, cupWater); cup.position.set(0.0, 0.5, 1.55); g.add(cup);
      return g;
    },
    jug() {
      const g = new T.Group();
      const prof = [[0, 0.04], [1.0, 0.04], [1.18, 0.2], [1.3, 3.2], [0.0001, 3.2]];
      g.add(lathe(prof, M.glass));
      g.add(lathe([[0, 0.12], [0.95, 0.12], [1.12, 0.22], [1.2, 1.55], [0.0001, 1.55]], M.water));
      // оройн сав ба шүүлтүүрийн хэсэг
      g.add(put(lathe([[0, 0], [0.82, 0], [1.05, 0.12], [1.15, 1.2], [0.0001, 1.2]], M.white), 0, 3.25, 0));
      g.add(put(lathe([[0, 0.9], [0.88, 1.15], [0.95, 1.2], [0.0001, 1.2]], M.shell), 0, 3.25, 0));
      g.add(put(cyl(0.62, 0.62, 0.5, M.blue, 48), 0, 3.0, 0));
      g.add(put(cyl(0.3, 0.3, 0.16, M.white, 32), 0, 4.42, 0));
      g.add(put(cyl(0.2, 0.2, 0.08, M.dark, 32), 0, 4.5, 0));
      // бариул
      const h = new T.Mesh(new T.TorusGeometry(1.0, 0.16, 18, 48, Math.PI), M.white); sh(h);
      h.rotation.z = -Math.PI / 2; h.position.set(1.28, 2.2, 0); h.scale.set(1, 0.72, 1); g.add(h);
      g.add(put(cyl(0.17, 0.17, 0.4, M.white, 24), 1.27, 3.38, 0)); g.children[g.children.length - 1].rotation.z = Math.PI / 2;
      // ёроол дээрх ногоон тэмдэг
      g.add(put(cyl(1.31, 1.31, 0.12, M.navy, 56), 0, 0.12, 0));
      g.children[g.children.length - 1].scale.set(0.8, 1, 0.8);
      return g;
    },
    kit() {
      const g = new T.Group();
      const cart = (x, z, bodyMat, capMat, pleated) => {
        const c = new T.Group(), h = 3.0, r = 0.55;
        if (pleated) {
          const s = new T.Shape(), n = 28;
          for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2, rr = i % 2 ? r * 0.88 : r; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; i ? s.lineTo(px, py) : s.moveTo(px, py); }
          const geo = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
          c.add(sh(new T.Mesh(geo, bodyMat)));
        } else c.add(put(cyl(r, r, h, bodyMat, 64), 0, h / 2, 0));
        c.add(put(cyl(r * 1.04, r * 1.04, 0.14, capMat), 0, 0.07, 0));
        c.add(put(cyl(r * 1.04, r * 1.04, 0.14, capMat), 0, h - 0.07, 0));
        c.add(put(cyl(0.12, 0.12, 0.12, M.dark, 24), 0, h + 0.06, 0));
        c.position.set(x, 0, z); return c;
      };
      g.add(cart(-1.5, 0.15, M.pleat, M.blue, true));    // PP
      g.add(cart(0, -0.15, M.carbon, M.dark, false));      // GAC
      g.add(cart(1.5, 0.15, M.ctoMat, M.navy, false));     // CTO
      // жижиг шошго
      [-1.5, 0, 1.5].forEach((x, i) => {
        const lab = rbox(0.6, 0.7, 0.03, 0.06, M.blue, 0.01);
        lab.position.set(x, 1.5, (i === 1 ? -0.15 : 0.15) + 0.58); lab.visible = i !== 0;
        g.add(lab);
      });
      return g;
    },
  };

  /* ---------- Орчин (студи) ---------- */
  function makeEnv(renderer) {
    const s = new T.Scene(); s.background = new T.Color(0x0a1217);
    const panel = (w, h, x, y, z, k, col) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(col || 0xffffff).multiplyScalar(k), side: T.DoubleSide, toneMapped: false }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
    };
    panel(16, 9, -11, 9, 8, 5);
    panel(10, 12, 13, 5, -5, 3, 0xbfe6ff);
    panel(26, 3, 0, 15, 0, 3.5);
    panel(9, 5, 0, 3, -13, 2.5, 0xffe3c4);
    panel(30, 2, 0, -10, 6, 0.6, 0x2fe8ff);
    const pm = new T.PMREMGenerator(renderer);
    const tex = pm.fromScene(s, 0.02).texture; pm.dispose(); return tex;
  }

  /* ---------- Үзүүлэгч ---------- */
  function create(canvas, opts) {
    opts = opts || {};
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: !!opts.preserve });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const scene = new T.Scene();
    scene.environment = makeEnv(renderer);
    const camera = new T.PerspectiveCamera(28, 4 / 3, 0.1, 200);

    const key = new T.DirectionalLight(0xffffff, 1.6);
    key.position.set(6, 12, 8); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.camera.left = -9; key.shadow.camera.right = 9; key.shadow.camera.top = 9; key.shadow.camera.bottom = -9; key.shadow.bias = -0.0004;
    scene.add(key);
    scene.add(new T.HemisphereLight(0xcfe9ff, 0x10202a, 0.35));

    // тавцан
    const stage = new T.Group(); scene.add(stage);
    const disc = new T.Mesh(new T.CylinderGeometry(7.6, 7.8, 0.3, 96), new T.MeshStandardMaterial({ color: 0x050b0e, roughness: 0.8, metalness: 0.05 }));
    disc.position.y = -0.15; disc.receiveShadow = true; stage.add(disc);
    const ring = new T.Mesh(new T.RingGeometry(7.45, 7.55, 128), T.MeshBasicMaterial ? new T.MeshBasicMaterial({ color: 0x2fe8ff, toneMapped: false, side: T.DoubleSide }) : M.cyanGlow);
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.005; stage.add(ring);
    const ring2 = new T.Mesh(new T.RingGeometry(5.9, 5.93, 128), new T.MeshBasicMaterial({ color: 0x2fe8ff, toneMapped: false, transparent: true, opacity: 0.35, side: T.DoubleSide }));
    ring2.rotation.x = -Math.PI / 2; ring2.position.y = 0.006; stage.add(ring2);

    const api = { auto: true, yaw: 0.6, pitch: 0.2, zoom: 1, id: null, size: 8 };
    let model = null, targetY = 1.5, fitH = 6, fitV = 4;

    function frame() {
      const asp = camera.aspect, vh = camera.fov * Math.PI / 360;
      const hh = Math.atan(Math.tan(vh) * asp);
      const dist = Math.max((fitH) / Math.tan(hh), (fitV) / Math.tan(vh)) / api.zoom;
      const cp = Math.cos(api.pitch), sp = Math.sin(api.pitch);
      camera.position.set(Math.sin(api.yaw) * cp * dist, targetY + sp * dist, Math.cos(api.yaw) * cp * dist);
      camera.lookAt(0, targetY, 0);
    }
    function render() { frame(); renderer.render(scene, camera); }

    api.show = function (id) {
      if (!builders[id]) id = 'ro5';
      if (model) { scene.remove(model); model.traverse(o => { if (o.geometry) o.geometry.dispose(); }); }
      const g = builders[id](); model = new T.Group(); model.add(g); scene.add(model);
      const box = new T.Box3().setFromObject(g), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3());
      const maxDim = Math.max(size.x, size.y * 1.25, size.z);
      const target = id === 'ro7' ? 9.2 : id === 'ro5' ? 8.2 : id === 'kit' ? 6.2 : 5.6;
      const k = target / maxDim;
      g.position.set(-ctr.x, -box.min.y, -ctr.z);
      model.scale.setScalar(k);
      targetY = size.y * k * 0.42;
      const fp = Math.hypot(size.x, size.z) * k * 0.5;
      const R = Math.max(3.2, fp * 1.2);
      stage.scale.setScalar(R / 7.6);
      fitH = R * 1.1;
      fitV = size.y * k * 0.55 + 0.7 + R * 0.28;
      api.id = id; render();
    };
    api.setPose = function (yaw, pitch, zoom) { api.yaw = yaw; api.pitch = pitch; api.zoom = zoom || 1; render(); };
    api.resize = function () {
      const w = canvas.clientWidth || 800, h = canvas.clientHeight || 600;
      renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); render();
    };
    api.render = render;

    // Чирж эргүүлэх
    let drag = false, lx = 0, ly = 0, last = performance.now(), idle = 0;
    canvas.style.touchAction = 'pan-y';
    canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); api.auto = false; });
    canvas.addEventListener('pointermove', e => {
      if (!drag) return;
      api.yaw -= (e.clientX - lx) * 0.009; api.pitch = Math.min(1.1, Math.max(0.02, api.pitch + (e.clientY - ly) * 0.006));
      lx = e.clientX; ly = e.clientY;
    });
    const up = () => { drag = false; idle = 0; };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); api.zoom = Math.min(1.8, Math.max(0.7, api.zoom * (e.deltaY > 0 ? 0.94 : 1.06))); }, { passive: false });

    api.visible = true;
    if (!opts.still) {
      const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      (function loop(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (api.visible && model) {
          if (!drag) { idle += dt; if (!api.auto && idle > 4) api.auto = true; }
          if (api.auto && !drag && !reduce) api.yaw += dt * 0.35;
          render();
        }
        requestAnimationFrame(loop);
      })(last);
      if ('IntersectionObserver' in window) new IntersectionObserver(es => { api.visible = es.some(x => x.isIntersecting); }, { threshold: 0.05 }).observe(canvas);
      if ('ResizeObserver' in window) new ResizeObserver(() => api.resize()).observe(canvas);
    }
    api.resize();
    return api;
  }

  global.Product3D = { create, ids: Object.keys(builders) };
})(window);
