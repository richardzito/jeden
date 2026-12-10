/* PROMA — „Wyciągnij pompę”: przekrój przepompowni z żurawiem słupowym / trójnogiem.
   Konfiguracja na żywo (typ, udźwig, wysięg, materiał, głębokość) i podnoszenie pompy przytrzymaniem przycisku.
   Wszystkie tekstury są osadzone (window.PROMA_TEX), więc scena działa też otwarta z pliku. */
(() => {
  'use strict';
  const root = document.querySelector('[data-crane]');
  if (!root) return;
  const fail = (err) => { if (err) console.warn('3D:', err && err.message ? err.message : err); root.classList.add('is-fallback'); root.classList.remove('is-loading'); };
  // klasyczny skrypt + dynamiczny import (import map w <head>) — działa też otwarte z pliku
  Promise.all([import('three'), import('three/addons/environments/RoomEnvironment.js')])
    .then(([THREE, env]) => { try { init(root, THREE, env.RoomEnvironment); } catch (err) { fail(err); } })
    .catch(fail);

function init(root, THREE, RoomEnvironment) {
  const canvas = root.querySelector('canvas');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const P2 = (x, z) => new THREE.Vector2(x, -z); // kształt w XZ → ExtrudeGeometry po obrocie
  const DEG = Math.PI / 180;

  // ------------------------------------------------------------------ renderer
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.75 : 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.localClippingEnabled = true;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);

  // ------------------------------------------------------------------ światło
  const sun = new THREE.DirectionalLight(0xfff4e8, 2.6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(coarse ? 1024 : 2048, coarse ? 1024 : 2048);
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.025;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xffffff, 0xe6dfd3, 0.75);
  scene.add(hemi);
  const wellLight = new THREE.PointLight(0xfff0dc, 5, 0, 2);
  scene.add(wellLight);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
  fill.position.set(6, 3, 8);
  scene.add(fill);

  // ------------------------------------------------------------------ tekstury
  const TX = window.PROMA_TEX || {};
  const loader = new THREE.TextureLoader();
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = (key, { srgb = true, rx = 1, ry = 1, clampT = false } = {}) => {
    if (!TX[key]) return null;
    const t = loader.load(TX[key], () => { dirty = true; renderer.shadowMap.needsUpdate = true; });
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = clampT ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
    t.repeat.set(rx, ry);
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };

  // ------------------------------------------------------------------ materiały
  const tConcrete = tex('concrete', { rx: 0.5, ry: 0.5 });
  const tConcreteB = tex('concrete', { srgb: false, rx: 0.5, ry: 0.5 });
  const mConcrete = new THREE.MeshStandardMaterial({ map: tConcrete, bumpMap: tConcreteB, bumpScale: 1.4, roughness: 0.92, color: 0xe4e1dc });
  const mWell = new THREE.MeshStandardMaterial({ map: tConcrete, bumpMap: tConcreteB, bumpScale: 1.4, roughness: 0.95, color: 0xbab6ad });
  const mGrass = new THREE.MeshStandardMaterial({ map: tex('grass'), roughness: 1, color: 0xf2f5ea });
  const mSoil = new THREE.MeshStandardMaterial({ map: tex('soil', { clampT: true }), roughness: 1, color: 0xcfc6ba });
  const mWaterBody = new THREE.MeshPhysicalMaterial({ color: 0x3f7678, transparent: true, opacity: 0.34, roughness: 0.1, metalness: 0, depthWrite: false });
  const tWater = tex('water', { srgb: false, rx: 0.9, ry: 0.9 });
  const mWaterTop = new THREE.MeshPhysicalMaterial({ color: 0x5d8f8c, transparent: true, opacity: 0.62, roughness: 0.04, metalness: 0, normalMap: tWater, normalScale: new THREE.Vector2(0.5, 0.5), depthWrite: false, side: THREE.DoubleSide });
  const mPaint = new THREE.MeshPhysicalMaterial({ color: 0x3b689c, roughness: 0.38, metalness: 0.25, clearcoat: 0.5, clearcoatRoughness: 0.25 });
  const mCast = new THREE.MeshStandardMaterial({ color: 0x2c343c, roughness: 0.6, metalness: 0.35 });
  const mBlack = new THREE.MeshStandardMaterial({ color: 0x141516, roughness: 0.55, metalness: 0.05 });
  const mRope = new THREE.MeshStandardMaterial({ color: 0x9aa0a5, roughness: 0.32, metalness: 0.95 });
  const mHook = new THREE.MeshStandardMaterial({ color: 0x4a5056, roughness: 0.45, metalness: 0.9 });
  const mFloat = new THREE.MeshStandardMaterial({ color: 0xf0a43a, roughness: 0.45 });
  const mCab = new THREE.MeshStandardMaterial({ color: 0xdcdfe2, roughness: 0.42, metalness: 0.15 });
  const mLabel = new THREE.MeshStandardMaterial({ color: 0xf4f4f2, roughness: 0.6 });
  const mRubber = new THREE.MeshStandardMaterial({ color: 0x232425, roughness: 0.9 });

  const tGalv = tex('galv', { rx: 3, ry: 0.6 });
  const tBrush = tex('brush', { srgb: false, rx: 3, ry: 2 });
  const METAL = {
    galv: () => new THREE.MeshPhysicalMaterial({ color: 0xc4c9cc, map: tGalv, roughness: 0.5, metalness: 1, envMapIntensity: 0.9 }),
    304: () => new THREE.MeshPhysicalMaterial({ color: 0xdadde0, roughness: 0.34, roughnessMap: tBrush, metalness: 1, anisotropy: 0.65, envMapIntensity: 1.05 }),
    316: () => new THREE.MeshPhysicalMaterial({ color: 0xe8eaec, roughness: 0.2, roughnessMap: tBrush, metalness: 1, anisotropy: 0.45, envMapIntensity: 1.15 }),
    alu: () => new THREE.MeshPhysicalMaterial({ color: 0xd2d6da, roughness: 0.42, metalness: 1, envMapIntensity: 0.95 }),
  };
  const metalCache = {};
  const metal = (k) => metalCache[k] || (metalCache[k] = METAL[k]());
  const mRails = () => metal('304');
  const mSteelProps = metal('304');

  // ------------------------------------------------------------------ pomocnicze
  const mesh = (geo, mat, { cast = true, recv = true } = {}) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = recv; return m; };
  const shapeOf = (pts) => { const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); return s; };
  const pathOf = (pts) => { const s = new THREE.Path(); pts.forEach((p, i) => (i ? s.lineTo(p.x, p.y) : s.moveTo(p.x, p.y))); return s; };
  const arc = (r, a0, a1, n = 72) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push(P2(r * Math.cos(a), r * Math.sin(a))); } return o; };
  const extrude = (shape, y0, y1) => { const g = new THREE.ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 4 }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); return g; };
  const setUV = (g, fn) => {
    const p = g.attributes.position; const n = g.attributes.normal; const uv = new Float32Array(p.count * 2);
    const a = V(); const b = V();
    for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(n, i); const r = fn(a, b); uv[i * 2] = r[0]; uv[i * 2 + 1] = r[1]; }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  };
  const uvBox = (s = 1) => (p, n) => {
    const ax = Math.abs(n.x); const ay = Math.abs(n.y); const az = Math.abs(n.z);
    if (ay >= ax && ay >= az) return [p.x * s, p.z * s];
    return ax >= az ? [p.z * s, p.y * s] : [p.x * s, p.y * s];
  };
  const uvSoil = (p, n) => {
    const ax = Math.abs(n.x); const az = Math.abs(n.z);
    if (Math.abs(n.y) > 0.5) return [p.x, p.z];
    return [(ax >= az ? p.z : p.x) / 2, 1 + p.y / 7];
  };
  // walec między dwoma punktami
  const UP = V(0, 1, 0);
  const between = (m, a, b) => {
    const d = V().subVectors(b, a); const len = d.length();
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    m.scale.set(1, Math.max(len, 1e-4), 1);
    return m;
  };
  const rod = (r, mat, seg = 12) => mesh(new THREE.CylinderGeometry(r, r, 1, seg, 1), mat);
  const rotY = (x, z, a) => [x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)];
  const disposeTree = (o) => o.traverse((c) => { if (c.geometry && !c.userData.keepGeo) c.geometry.dispose(); });

  // ------------------------------------------------------------------ wymiary stałe (metry)
  const RI = 1.0; // średnica wewnętrzna studni 2 m
  const RO = 1.16;
  const AP = 0.16; // płyta (wierzch na y = AP)
  const W = V(-Math.SQRT1_2, 0, -Math.SQRT1_2); // ku tylnej-lewej ścianie (prowadnice)
  const PP = V(Math.SQRT1_2, 0, -Math.SQRT1_2); // prostopadle
  const at = (w, p = 0) => V().addScaledVector(W, w).addScaledVector(PP, p);
  const P0 = at(0.48); // oś pompy
  const HATCH = { x0: -0.7, x1: -0.1, z0: -0.7, z1: -0.1 }; // właz 600 × 600 nad pompą i prowadnicami
  const U = V(-1, 0, 0); // kolumna żurawia stoi z lewej strony włazu, ramię w prawo (widoczne z profilu)
  const BLOCK = { x0: -2.45, x1: 1.85, z0: -1.85, z1: 1.85 };
  const APRON = { x0: -2.15, x1: 1.55, z0: -1.55, z1: 1.55 };
  const HANG = 1.14; // od haka do spodu pompy (hak 0,10 + łańcuch 0,24 + pompa z kabłąkiem 0,80)
  const R_COL = { 150: 0.038, 250: 0.0445, 400: 0.057, 650: 0.07 };

  const cfg = Object.assign({ type: 'zpr', load: 250, reach: 900, mat: '316', depth: 3.5 }, window.PROMA_CFG || {});

  // ------------------------------------------------------------------ teren + studnia (przebudowa przy zmianie głębokości)
  let site = null;
  const siteInfo = {};
  function buildSite(D) {
    if (site) { scene.remove(site); disposeTree(site); }
    site = new THREE.Group();
    const yB = -D - 0.6;
    siteInfo.D = D; siteInfo.yB = yB;
    const { x0, x1, z0, z1 } = BLOCK;

    // grunt (blok bez ćwiartki, z otworem na studnię)
    const soilPts = [P2(RO, 0), P2(x1, 0), P2(x1, z0), P2(x0, z0), P2(x0, z1), P2(0, z1), P2(0, RO), ...arc(RO, Math.PI / 2, Math.PI * 2, 96).slice(1, -1)];
    const gSoil = setUV(extrude(shapeOf(soilPts), yB, 0), uvSoil);
    site.add(mesh(gSoil, [mGrass, mSoil], { cast: false }));
    // grunt pod dnem studni
    const sector = (r) => shapeOf([P2(0, 0), ...arc(r, Math.PI / 2, Math.PI * 2, 96)]);
    site.add(mesh(setUV(extrude(sector(RO), yB, -D - 0.25), uvSoil), mSoil, { cast: false }));
    // dno + ściany studni
    site.add(mesh(setUV(extrude(sector(RO), -D - 0.25, -D), uvBox(1)), mWell));
    const ring = shapeOf([...arc(RO, Math.PI / 2, Math.PI * 2, 96), ...arc(RI, Math.PI * 2, Math.PI / 2, 96)]);
    site.add(mesh(setUV(extrude(ring, -D, 0), uvBox(1)), mWell));

    // płyta z włazem
    const { x0: a0, x1: a1, z0: b0, z1: b1 } = APRON;
    const apron = shapeOf([P2(0, 0), P2(a1, 0), P2(a1, b0), P2(a0, b0), P2(a0, b1), P2(0, b1)]);
    const H = HATCH;
    apron.holes.push(pathOf([P2(H.x0, H.z0), P2(H.x1, H.z0), P2(H.x1, H.z1), P2(H.x0, H.z1)]));
    site.add(mesh(setUV(extrude(apron, 0, AP), uvBox(1)), mConcrete));

    // rama włazu (kątownik) i otwarta klapa leżąca obok
    const frameMat = metal('304');
    const yawW = Math.atan2(-W.x, -W.z); // obrót, przy którym lokalne Z → W
    const fr = new THREE.Group();
    const hw = (H.x1 - H.x0) / 2; const hd = (H.z1 - H.z0) / 2;
    fr.position.set((H.x0 + H.x1) / 2, AP, (H.z0 + H.z1) / 2);
    [[0, hd + 0.02, hw * 2 + 0.08, 0.04], [0, -hd - 0.02, hw * 2 + 0.08, 0.04], [hw + 0.02, 0, 0.04, hd * 2], [-hw - 0.02, 0, 0.04, hd * 2]].forEach(([x, z, lx, lz]) => { const b = mesh(new THREE.BoxGeometry(lx, 0.022, lz), frameMat); b.position.set(x, 0.011, z); fr.add(b); });
    // klapa otwarta i położona na płycie za włazem
    const lid = mesh(new THREE.BoxGeometry(hw * 2 + 0.04, 0.014, hd * 2 + 0.04), metal('304'));
    lid.position.set(0, 0.009, -(hd * 2 + 0.1));
    fr.add(lid);
    [-0.18, 0.18].forEach((x) => { const hg = mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10), metal('304')); hg.rotation.z = Math.PI / 2; hg.position.set(x, 0.014, -hd - 0.05); fr.add(hg); });
    const handle = mesh(new THREE.TorusGeometry(0.05, 0.007, 8, 20, Math.PI), metal('304'));
    handle.rotation.set(-Math.PI / 2, 0, 0);
    handle.position.set(0, 0.016, -(hd * 3.4 + 0.1));
    fr.add(handle);
    site.add(fr);

    // woda
    const yW = -D + Math.min(1.5, D * 0.42);
    siteInfo.yW = yW;
    const wBody = mesh(extrude(sector(RI - 0.004), -D + 0.002, yW), mWaterBody, { cast: false, recv: false });
    wBody.renderOrder = 2;
    site.add(wBody);
    const gTop = new THREE.ShapeGeometry(sector(RI - 0.004), 4);
    gTop.rotateX(-Math.PI / 2);
    setUV(gTop, uvBox(1));
    const wTop = mesh(gTop, mWaterTop, { cast: false, recv: false });
    wTop.position.y = yW;
    wTop.renderOrder = 3;
    site.add(wTop);

    // stopa sprzęgająca + rura tłoczna
    const foot = new THREE.Group();
    const fp = at(0.87);
    foot.position.set(fp.x, -D, fp.z);
    foot.rotation.y = yawW;
    const fb = mesh(new THREE.BoxGeometry(0.26, 0.22, 0.2), mCast); fb.position.set(0, 0.11, 0); foot.add(fb);
    const fl = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 28), mCast); fl.rotation.x = Math.PI / 2; fl.position.set(0, 0.13, 0.1); foot.add(fl);
    const plate = mesh(new THREE.BoxGeometry(0.36, 0.02, 0.3), mCast); plate.position.set(0, 0.01, 0.02); foot.add(plate);
    site.add(foot);
    const rp = at(0.915);
    const riser = new THREE.CurvePath();
    riser.add(new THREE.LineCurve3(V(rp.x, -D + 0.2, rp.z), V(rp.x, -0.62, rp.z)));
    const bendEnd = V(rp.x, -0.5, rp.z).addScaledVector(W, 0.12);
    riser.add(new THREE.QuadraticBezierCurve3(V(rp.x, -0.62, rp.z), V(rp.x, -0.5, rp.z), bendEnd));
    riser.add(new THREE.LineCurve3(bendEnd, V().copy(bendEnd).addScaledVector(W, 0.25)));
    site.add(mesh(new THREE.TubeGeometry(riser, 48, 0.057, 18, false), metal('304')));
    [-D + 0.22, -1.6, -0.7].forEach((y) => { if (y < -D + 0.2 || y > -0.6) return; const c = mesh(new THREE.TorusGeometry(0.062, 0.008, 8, 24), metal('304')); c.rotation.x = Math.PI / 2; c.position.set(rp.x, y, rp.z); site.add(c); });

    // prowadnice 2 × Ø48 od stopy do wspornika pod włazem
    const railTop = -0.035;
    const railBot = -D + 0.22;
    const rails = new THREE.Group();
    [-0.075, 0.075].forEach((p) => {
      const q = at(0.8, p);
      const r = rod(0.024, mRails(), 16);
      between(r, V(q.x, railBot, q.z), V(q.x, railTop, q.z));
      rails.add(r);
    });
    const brk = mesh(new THREE.BoxGeometry(0.24, 0.025, 0.1), mRails());
    const bq = at(0.84);
    brk.position.set(bq.x, -0.03, bq.z);
    brk.rotation.y = yawW;
    rails.add(brk);
    rails.userData.mid = V(at(0.8).x, (railTop + railBot) / 2, at(0.8).z);
    site.add(rails);
    siteInfo.railMid = rails.userData.mid;

    // pływaki
    const fq = at(0.42, -0.6);
    const fBr = mesh(new THREE.BoxGeometry(0.2, 0.02, 0.05), metal('304'));
    fBr.position.set(fq.x, -0.03, fq.z);
    site.add(fBr);
    [[yW + 0.04, -0.04], [Math.min(-0.5, yW + 0.75), 0.05]].forEach(([y, o]) => {
      const fpnt = V(fq.x + o, y, fq.z - o * 0.4);
      const fl1 = mesh(new THREE.SphereGeometry(1, 20, 14), mFloat);
      fl1.scale.set(0.055, 0.085, 0.055);
      fl1.rotation.z = 0.25;
      fl1.position.copy(fpnt);
      site.add(fl1);
      site.add(between(rod(0.004, mBlack, 6), V(fq.x + o * 0.3, -0.04, fq.z), V(fpnt.x, fpnt.y + 0.08, fpnt.z)));
    });

    // wywiewka i szafka sterownicza na płycie (kontekst)
    const vent = new THREE.Group();
    vent.position.set(1.05, AP, -1.12);
    const vp = mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.7, 24), mSteelProps); vp.position.y = 0.35; vent.add(vp);
    const vc = mesh(new THREE.CylinderGeometry(0.075, 0.09, 0.08, 24), mSteelProps); vc.position.y = 0.74; vent.add(vc);
    const vtop = mesh(new THREE.SphereGeometry(0.075, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mSteelProps); vtop.position.y = 0.78; vent.add(vtop);
    site.add(vent);
    const cab = new THREE.Group();
    cab.position.set(1.08, AP, -0.55);
    cab.rotation.y = -0.35;
    [-0.18, 0.18].forEach((x) => { const post = mesh(new THREE.BoxGeometry(0.05, 0.62, 0.05), mSteelProps); post.position.set(x, 0.31, -0.02); cab.add(post); });
    const box = mesh(new THREE.BoxGeometry(0.52, 0.74, 0.26), mCab); box.position.y = 0.98; cab.add(box);
    const roof = mesh(new THREE.BoxGeometry(0.58, 0.03, 0.32), mCab); roof.position.y = 1.365; cab.add(roof);
    const door = mesh(new THREE.BoxGeometry(0.46, 0.68, 0.005), mCab); door.position.set(0, 0.98, 0.133); cab.add(door);
    const knob = mesh(new THREE.BoxGeometry(0.02, 0.09, 0.02), mBlack); knob.position.set(0.18, 0.98, 0.14); cab.add(knob);
    const sign = mesh(new THREE.BoxGeometry(0.12, 0.07, 0.003), new THREE.MeshStandardMaterial({ color: 0xf2c230, roughness: 0.5 })); sign.position.set(0, 1.2, 0.137); cab.add(sign);
    site.add(cab);

    // podłoże: cień kontaktowy + cień od słońca
    const sz = V(x1 - x0, 0, z1 - z0);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(sz.x + 2.6, sz.z + 2.6), new THREE.MeshBasicMaterial({ color: 0x0b1420, alphaMap: tex('shadow'), transparent: true, opacity: 0.42, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.set((x0 + x1) / 2, yB - 0.002, (z0 + z1) / 2);
    site.add(blob);

    scene.add(site);

    wellLight.position.set(-0.05, -D * 0.45, 0.25);
    wellLight.intensity = 3.2 + D * 0.7;
    // słońce: z przodu-lewej, z góry
    const ctr = V((x0 + x1) / 2, (yB + 2.3) / 2, (z0 + z1) / 2);
    sun.target.position.copy(ctr);
    sun.position.copy(ctr).add(V(-5, 11, 7));
    const sc = sun.shadow.camera;
    const ext = Math.max(5, (2.3 - yB) * 0.75);
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 2; sc.far = 40;
    sc.updateProjectionMatrix();
    renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ wciągarka (oś bębna = lokalne Z)
  function buildWinch(mat, side = 1) {
    const g = new THREE.Group();
    const parts = { metal: [] };
    const add = (m, isMetal = true) => { g.add(m); if (isMetal) parts.metal.push(m); return m; };
    const pl = add(mesh(new THREE.BoxGeometry(0.17, 0.26, 0.012), mat)); pl.position.z = -0.064 * side;
    [-0.05, 0.05].forEach((z) => { const d = add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 36), mat)); d.rotation.x = Math.PI / 2; d.position.z = z * side; });
    const core = add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 20), mat)); core.rotation.x = Math.PI / 2;
    const wound = mesh(new THREE.CylinderGeometry(1, 1, 0.092, 28), mRope); wound.rotation.x = Math.PI / 2; wound.scale.set(0.06, 1, 0.06); g.add(wound);
    const gear = add(mesh(new THREE.BoxGeometry(0.11, 0.15, 0.05), mat)); gear.position.set(0, -0.01, 0.083 * side);
    const brake = add(mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.02, 24), mat)); brake.rotation.x = Math.PI / 2; brake.position.set(0.02, 0.02, 0.118 * side);
    const crank = new THREE.Group(); crank.position.z = 0.135 * side; g.add(crank);
    const arm = add(mesh(new THREE.BoxGeometry(0.026, 0.19, 0.012), mat)); arm.position.y = 0.085; crank.add(arm);
    const hub = add(mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 16), mat)); hub.rotation.x = Math.PI / 2; crank.add(hub);
    const knob = mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.1, 14), mBlack); knob.rotation.x = Math.PI / 2; knob.position.set(0, 0.17, 0.05 * side); crank.add(knob);
    parts.crank = crank; parts.wound = wound; parts.group = g;
    return parts;
  }

  // ------------------------------------------------------------------ żuraw ŻPR / ŻPR/P
  function buildCrane(c) {
    const mat = metal(c.mat);
    const r = R_COL[c.load] || 0.0445;
    const portable = c.type === 'zprp';
    const reach = c.reach / 1000;
    const base = new THREE.Group();
    const C = V().copy(P0).addScaledVector(U, reach);
    base.position.set(C.x, AP, C.z);
    const out = { group: base, metal: [], C, reach };
    const add = (parent, m, isMetal = true) => { parent.add(m); if (isMetal) out.metal.push(m); return m; };

    // kielich
    const sh = portable ? 0.15 : 0.34;
    const bp = add(base, mesh(new THREE.BoxGeometry(0.26, 0.02, 0.26), mat)); bp.position.y = 0.01;
    const st = add(base, mesh(new THREE.CylinderGeometry(r * 1.32, r * 1.36, sh, 32), mat)); st.position.y = 0.02 + sh / 2;
    const ring = add(base, mesh(new THREE.TorusGeometry(r * 1.32, 0.008, 8, 32), mat)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.02 + sh;
    if (!portable) {
      const gus = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.085, 0), new THREE.Vector2(0, 0.22)]);
      const gg = new THREE.ExtrudeGeometry(gus, { depth: 0.01, bevelEnabled: false });
      gg.translate(0, 0, -0.005);
      for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; const m = add(base, mesh(gg, mat)); m.rotation.y = -a; m.position.set(Math.cos(a) * r * 1.3, 0.02, Math.sin(a) * r * 1.3); m.userData.keepGeo = i > 0; }
    }
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => { const b = add(base, mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 6), mat)); b.position.set(x * 0.1, 0.03, z * 0.1); });

    // obrotowa kolumna z wysięgnikiem
    const rot = new THREE.Group();
    const yaw0 = Math.atan2(U.z, -U.x); // lokalne +X → kierunek -U (nad pompę)
    rot.rotation.y = yaw0;
    base.add(rot);
    out.rot = rot; out.yaw0 = yaw0;
    const Hc = 1.55;
    const al = 28 * DEG;
    const d = V(Math.cos(al), Math.sin(al), 0);
    const nrm = V(-Math.sin(al), Math.cos(al), 0);
    const rb = 0.16;
    const E = V(0, Hc, 0);
    const Lr = reach / Math.cos(al);
    const path = new THREE.CurvePath();
    path.add(new THREE.LineCurve3(V(0, 0.05, 0), V(0, Hc - rb, 0)));
    path.add(new THREE.QuadraticBezierCurve3(V(0, Hc - rb, 0), E.clone(), V().copy(E).addScaledVector(d, rb)));
    path.add(new THREE.LineCurve3(V().copy(E).addScaledVector(d, rb), V().copy(E).addScaledVector(d, Lr + 0.1)));
    add(rot, mesh(new THREE.TubeGeometry(path, 80, r, 22, false), mat));
    const cap = add(rot, mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, 0.012, 22), mat));
    cap.position.copy(E).addScaledVector(d, Lr + 0.1);
    cap.quaternion.setFromUnitVectors(UP, d);
    // otwory regulacji wysięgu
    for (let i = 0; i < 4; i++) {
      const h = mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, r * 2.06, 12), mBlack, { cast: false });
      h.position.copy(E).addScaledVector(d, Lr - 0.34 - i * 0.1);
      h.rotation.x = Math.PI / 2;
      rot.add(h);
    }
    // zastrzał przy dużym udźwigu
    if (c.load >= 400) {
      const a = V(0, Hc - 0.6, 0); const b = V().copy(E).addScaledVector(d, Math.min(0.55, Lr * 0.5));
      add(rot, between(rod(r * 0.55, mat, 16), a, b));
    }
    // kołnierze wersji przenośnej (szybkie złącza)
    if (portable) {
      [0.62, Hc - 0.32].forEach((y) => { const k = add(rot, mesh(new THREE.CylinderGeometry(r * 1.24, r * 1.24, 0.07, 24), mat)); k.position.y = y; const pin = add(rot, mesh(new THREE.CylinderGeometry(0.008, 0.008, r * 3.2, 8), mat)); pin.rotation.x = Math.PI / 2; pin.position.y = y; });
    }
    // krążek na końcu
    const sR = 0.048;
    const sC = V().copy(E).addScaledVector(d, Lr - 0.03).addScaledVector(nrm, -(r + sR + 0.01));
    const sheave = new THREE.Group(); sheave.position.copy(sC); rot.add(sheave);
    [-0.024, 0.024].forEach((z) => { const s = add(sheave, mesh(new THREE.BoxGeometry(0.13, 0.12, 0.006), mat)); s.position.set(-0.01, 0.035, z); s.rotation.z = al; });
    const wheel = add(sheave, mesh(new THREE.CylinderGeometry(sR, sR, 0.024, 28), mat)); wheel.rotation.x = Math.PI / 2;
    const axle = add(sheave, mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 10), mat)); axle.rotation.x = Math.PI / 2;
    out.tipLocal = V(sC.x + sR, sC.y, 0);
    // przesunięcie: lina schodzi z krążka dokładnie nad osią pompy
    rot.position.x = 0;
    const shift = reach - out.tipLocal.x;
    sheave.position.x += shift; out.tipLocal.x += shift;

    // wciągarka na boku kolumny
    const wy = 0.98;
    const winch = buildWinch(mat, 1);
    winch.group.position.set(0, wy, r + 0.074);
    rot.add(winch.group);
    winch.metal.forEach((m) => out.metal.push(m));
    out.winch = winch;
    out.winchLocal = V(0, wy, r + 0.074);
    // lina: bęben → rolka pod kolankiem → wzdłuż wysięgnika → krążek
    const g1 = V(0, Hc - 0.26, r + 0.074);
    const g2 = V().copy(E).addScaledVector(d, 0.3).addScaledVector(nrm, -(r + 0.012));
    const g3 = V(out.tipLocal.x - sR * 1.2, sC.y + sR * 0.7, 0);
    const roller = add(rot, mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 16), mat)); roller.rotation.x = Math.PI / 2; roller.position.copy(g1).add(V(0, 0.02, 0));
    rot.add(between(rod(0.0048, mRope, 8), V(0, wy + 0.06, r + 0.074), g1));
    rot.add(between(rod(0.0048, mRope, 8), g1, g2));
    rot.add(between(rod(0.0048, mRope, 8), g2, g3));
    out.hot = { socket: V(0, 0.3, 0), winch: V(0, wy, r + 0.2), tip: V().copy(E).addScaledVector(d, Lr * 0.6) };
    out.top = Hc + Lr * Math.sin(al);
    return out;
  }

  // ------------------------------------------------------------------ trójnóg TRP 150 (aluminium)
  function buildTripod() {
    const mat = metal('alu');
    const g = new THREE.Group();
    g.position.set(P0.x, AP, P0.z);
    const out = { group: g, metal: [], reach: 0 };
    const add = (m, isMetal = true) => { g.add(m); if (isMetal) out.metal.push(m); return m; };
    const headY = 2.3;
    const head = V(0, headY, 0);
    const angs = [225, 345, 105].map((a) => a * DEG);
    const feet = angs.map((a) => V(Math.cos(a) * 0.98, 0.02, Math.sin(a) * 0.98));
    feet.forEach((f, i) => {
      const mid = V().lerpVectors(f, head, 0.52);
      add(between(rod(0.022, mat, 16), f, mid));
      add(between(rod(0.028, mat, 16), mid, head));
      const clamp = add(mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.07, 16), mat)); clamp.position.copy(mid); clamp.quaternion.setFromUnitVectors(UP, V().subVectors(head, f).normalize());
      const pad = mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.025, 20), mRubber); pad.position.copy(f).setY(0.0125); g.add(pad);
      const nxt = feet[(i + 1) % 3];
      g.add(between(rod(0.004, mHook, 6), V(f.x, 0.12, f.z), V(nxt.x, 0.12, nxt.z)));
    });
    const hb = add(mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 24), mat)); hb.position.y = headY + 0.02;
    const shv = add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.024, 24), mat)); shv.rotation.x = Math.PI / 2; shv.position.y = headY - 0.08;
    [-0.022, 0.022].forEach((z) => { const s = add(mesh(new THREE.BoxGeometry(0.06, 0.14, 0.006), mat)); s.position.set(0, headY - 0.05, z); });
    out.tipLocal = V(0, headY - 0.08, 0);
    // wciągarka na nodze 0
    const f0 = feet[0];
    const legDir = V().subVectors(head, f0).normalize();
    const wp = V().copy(f0).addScaledVector(legDir, 0.95);
    const winch = buildWinch(mat, 1);
    winch.group.position.copy(wp);
    const outward = V(f0.x, 0, f0.z).normalize();
    winch.group.position.addScaledVector(outward, 0.07);
    winch.group.lookAt(V().copy(winch.group.position).add(V(-outward.z, 0, outward.x)));
    g.add(winch.group);
    winch.metal.forEach((m) => out.metal.push(m));
    out.winch = winch;
    g.add(between(rod(0.0048, mRope, 8), V().copy(winch.group.position).add(V(0, 0.06, 0)), V(0, headY - 0.03, 0)));
    out.hot = { socket: V().copy(feet[2]).setY(0.4), winch: V().copy(winch.group.position), tip: V(0, headY, 0) };
    out.top = headY + 0.1;
    return out;
  }

  // ------------------------------------------------------------------ pompa + łańcuch + hak (zawieszenie)
  const hang = new THREE.Group(); // punkt zawieszenia (hak)
  const yawG = new THREE.Group();
  hang.add(yawG);
  scene.add(hang);
  (function buildHanging() {
    // hak
    const swivel = mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.05, 16), mHook); swivel.position.y = -0.02; yawG.add(swivel);
    const shank = mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.04, 10), mHook); shank.position.y = -0.06; yawG.add(shank);
    const hook = mesh(new THREE.TorusGeometry(0.03, 0.009, 10, 24, Math.PI * 1.55), mHook); hook.position.set(0.0, -0.105, 0); hook.rotation.z = Math.PI * 0.72; yawG.add(hook);
    const latch = mesh(new THREE.BoxGeometry(0.004, 0.04, 0.01), new THREE.MeshStandardMaterial({ color: 0xe0b42a, roughness: 0.5 })); latch.position.set(0.018, -0.08, 0); latch.rotation.z = -0.4; yawG.add(latch);
    // łańcuch AISI 316
    const linkG = new THREE.TorusGeometry(0.014, 0.0042, 8, 16);
    const links = new THREE.InstancedMesh(linkG, metal('316'), 7);
    const m4 = new THREE.Matrix4(); const q = new THREE.Quaternion(); const s = V(1, 1.7, 1);
    for (let i = 0; i < 7; i++) {
      q.setFromEuler(new THREE.Euler(0, (i % 2) * Math.PI / 2, 0));
      m4.compose(V(0, -0.13 - i * 0.036, 0), q, s);
      links.setMatrixAt(i, m4);
    }
    links.castShadow = true;
    yawG.add(links);
    // pompa (lokalne +X → prowadnice), spód na y = -HANG
    const pump = new THREE.Group();
    pump.position.y = -HANG;
    yawG.add(pump);
    const prof = [[0, 0], [0.12, 0], [0.135, 0.012], [0.145, 0.04], [0.185, 0.07], [0.198, 0.12], [0.19, 0.175], [0.155, 0.205], [0.142, 0.225], [0.142, 0.245], [0.158, 0.255], [0.158, 0.615], [0.152, 0.638], [0.125, 0.672], [0.075, 0.694], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = mesh(new THREE.LatheGeometry(prof, 56), mPaint);
    pump.add(body);
    for (let i = 0; i < 7; i++) { const rib = mesh(new THREE.TorusGeometry(0.16, 0.006, 6, 48), mPaint); rib.rotation.x = Math.PI / 2; rib.position.y = 0.3 + i * 0.045; pump.add(rib); }
    const disch = mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.16, 20), mPaint); disch.rotation.z = Math.PI / 2; disch.position.set(0.22, 0.12, 0); pump.add(disch);
    const flange = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.022, 28), mCast); flange.rotation.z = Math.PI / 2; flange.position.set(0.3, 0.12, 0); pump.add(flange);
    const claw = mesh(new THREE.BoxGeometry(0.03, 0.16, 0.22), mCast); claw.position.set(0.315, 0.2, 0); pump.add(claw);
    [-0.075, 0.075].forEach((z) => { const u = mesh(new THREE.BoxGeometry(0.06, 0.07, 0.012), mCast); u.position.set(0.33, 0.25, z + (z > 0 ? 0.03 : -0.03)); pump.add(u); });
    const bail = mesh(new THREE.TorusGeometry(0.085, 0.011, 10, 28, Math.PI), metal('316')); bail.position.y = 0.7; pump.add(bail);
    const gland = mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.05, 14), mBlack); gland.position.set(-0.06, 0.71, 0.06); pump.add(gland);
    const plate = mesh(new THREE.BoxGeometry(0.004, 0.06, 0.09), mLabel, { cast: false }); plate.position.set(-0.159, 0.46, 0); pump.add(plate);
    hang.userData.pump = pump;
  })();
  // lina od krążka do haka (zmienna długość) + kabel pompy
  const ropeDrop = rod(0.0048, mRope, 8);
  scene.add(ropeDrop);
  let cable = null;
  const cableHook = at(0.9, 0.22).setY(-0.06);

  // ------------------------------------------------------------------ stan konfiguracji
  let rig = null;
  let rigDrop = { y: 0, v: 0 }; // wejście osprzętu (opadnięcie do kielicha)
  const path = {};
  function computePath() {
    const D = siteInfo.D;
    path.y0 = -D + 0.005;
    path.yTop = AP + 0.36;
    path.crane = rig && rig.rot;
    path.swing = 0;
    path.yDrop = AP + 0.002;
    if (path.crane) {
      const vx = -U.x * rig.reach; const vz = -U.z * rig.reach;
      const ok = (x, z) => {
        if (x > HATCH.x0 - 0.24 && x < HATCH.x1 + 0.24 && z > HATCH.z0 - 0.24 && z < HATCH.z1 + 0.24) return false;
        if (z < HATCH.z0 - 0.1 && x > HATCH.x0 - 0.3 && x < HATCH.x1 + 0.3) return false; // klapa
        if (x > -0.3 && z > -0.3) return false;
        if (x < APRON.x0 + 0.25 || x > APRON.x1 - 0.25 || z < APRON.z0 + 0.25 || z > APRON.z1 - 0.25) return false;
        if (Math.hypot(x - 1.08, z + 0.55) < 0.6 || Math.hypot(x - 1.05, z + 1.12) < 0.35) return false;
        return true;
      };
      let found = -100 * DEG;
      for (let a = -70; a >= -175; a -= 5) {
        const [dx, dz] = rotY(vx, vz, a * DEG);
        if (ok(rig.C.x + dx, rig.C.z + dz)) { found = a * DEG; break; }
      }
      path.swing = found;
    }
    const travel = path.yTop - path.y0;
    const vLift = Math.max(1.05, travel / 3.1);
    path.tA = travel / vLift;
    path.tB = path.crane ? Math.abs(path.swing) / 1.35 : 0;
    path.tC = path.crane ? 0.9 : 0;
    path.max = path.tA + path.tB + path.tC;
  }
  const smooth = (u) => u * u * (3 - 2 * u);
  function poseAt(s) {
    // zwraca: pozycja spodu pompy (x,y,z), kąt obrotu wysięgnika
    let y; let sw = 0;
    if (s <= path.tA) {
      y = path.y0 + (path.yTop - path.y0) * (s / path.tA);
    } else if (s <= path.tA + path.tB) {
      y = path.yTop; sw = path.swing * smooth((s - path.tA) / path.tB);
    } else {
      y = path.yTop - (path.yTop - path.yDrop) * smooth(Math.min(1, (s - path.tA - path.tB) / Math.max(0.001, path.tC)));
      sw = path.swing;
    }
    let x = P0.x; let z = P0.z;
    if (path.crane && sw) {
      const [dx, dz] = rotY(-U.x * rig.reach, -U.z * rig.reach, sw);
      x = rig.C.x + dx; z = rig.C.z + dz;
    }
    return { x, y, z, sw };
  }

  function setRig(c, animateIn) {
    if (rig) { scene.remove(rig.group); disposeTree(rig.group); }
    rig = c.type === 'trp' ? buildTripod() : buildCrane(c);
    rig.group.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(rig.group);
    rig.baseY = rig.group.position.y;
    if (animateIn && !reduce) { rigDrop.y = c.type === 'zprp' ? 0.55 : 0.3; rigDrop.v = 0; }
    computePath();
    lift.s = 0; lift.v = 0; lift.dir = 1;
    sway.x = sway.z = sway.vx = sway.vz = 0;
    applyPose(true);
    updateLiftUI(true);
    renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ zmiana materiału: przejście „skanem” od dołu do góry
  let wipe = null;
  function swapMaterial(key) {
    if (!rig || cfg.type === 'trp') return;
    const next = metal(key);
    if (wipe) finishWipe();
    if (reduce) { rig.metal.forEach((m) => { m.material = next; }); dirty = true; renderer.shadowMap.needsUpdate = true; return; }
    const pOld = new THREE.Plane(V(0, 1, 0), 0); const pNew = new THREE.Plane(V(0, -1, 0), 0);
    const oldM = rig.metal[0].material;
    const a = oldM.clone(); a.clippingPlanes = [pOld];
    const b = next.clone(); b.clippingPlanes = [pNew];
    const sibs = [];
    rig.metal.forEach((m) => {
      m.material = a;
      const s = new THREE.Mesh(m.geometry, b);
      s.position.copy(m.position); s.quaternion.copy(m.quaternion); s.scale.copy(m.scale);
      s.castShadow = true; s.userData.keepGeo = true;
      m.parent.add(s); sibs.push(s);
    });
    wipe = { t: 0, dur: 0.85, a, b, pOld, pNew, sibs, next, y0: AP - 0.05, y1: AP + (rig.top || 2.4) + 0.15 };
  }
  function finishWipe() {
    if (!wipe) return;
    rig && rig.metal.forEach((m) => { m.material = wipe.next; });
    wipe.sibs.forEach((s) => s.parent && s.parent.remove(s));
    wipe.a.dispose(); wipe.b.dispose();
    wipe = null;
    renderer.shadowMap.needsUpdate = true;
  }

  // ------------------------------------------------------------------ podnoszenie (przytrzymaj)
  const lift = { s: 0, v: 0, hold: false, dir: 1, told: false };
  const sway = { x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, pvx: 0, pvz: 0 };
  const btn = root.querySelector('.lift__btn');
  const fillEl = root.querySelector('.lift__fill');
  const lbl = root.querySelector('.lift__lbl');
  const readout = root.querySelector('.lift__readout');
  const live = root.querySelector('.lift__live');
  const toastEl = root.querySelector('.stage__toast');
  let phase = '';
  const emit = (name, detail) => root.dispatchEvent(new CustomEvent(name, { detail, bubbles: true }));
  const fmtM = (v) => `${v < -0.005 ? '−' : v > 0.005 ? '+' : ''}${Math.abs(v).toFixed(1).replace('.', ',')} m`;

  function updateLiftUI(force) {
    if (!btn) return;
    const k = path.max ? lift.s / path.max : 0;
    fillEl && (fillEl.style.transform = `scaleX(${k.toFixed(4)})`);
    const pose = poseAt(lift.s);
    let ph;
    if (lift.s <= 0.0001) ph = 'start';
    else if (lift.s >= path.max - 0.0001) ph = 'done';
    else if (lift.s < path.tA) ph = 'up';
    else if (lift.s < path.tA + path.tB) ph = 'swing';
    else ph = 'down';
    if (readout) {
      if (ph === 'swing') readout.textContent = `Obrót ${Math.round(Math.abs(pose.sw) / DEG)}°`;
      else if (ph === 'done') readout.textContent = cfg.type === 'trp' ? 'Pompa nad włazem' : 'Pompa na płycie';
      else readout.textContent = `Pompa ${fmtM(pose.y < AP - 0.01 ? pose.y : pose.y - AP)}`;
    }
    if (ph !== phase || force) {
      phase = ph;
      const down = lift.dir < 0;
      if (lbl) lbl.textContent = ph === 'done' || (down && ph !== 'start') ? 'Przytrzymaj, aby opuścić' : 'Przytrzymaj, aby wyciągnąć pompę';
      btn.classList.toggle('is-down', down);
      root.classList.toggle('is-lifted', ph !== 'start');
      if (!force) emit('crane:phase', { phase: ph });
    }
  }

  const holdStart = () => {
    if (lift.hold) return;
    lift.hold = true;
    btn.classList.add('is-hold');
    root.classList.add('is-holding');
    if (lift.s >= path.max - 0.0001) lift.dir = -1;
    else if (lift.s <= 0.0001) lift.dir = 1;
    if (lift.s <= 0.0001 && lift.dir > 0) emit('crane:lift', {});
    kick();
  };
  const holdEnd = () => {
    if (!lift.hold) return;
    lift.hold = false;
    btn.classList.remove('is-hold');
    root.classList.remove('is-holding');
    if (lift.s > 0.15 && lift.s < path.max - 0.05 && !lift.told) {
      lift.told = true;
      showToast('Puszczasz korbę — wciągarka samohamowna trzyma ładunek.');
    }
  };
  if (btn) {
    btn.addEventListener('pointerdown', (e) => { if (e.button > 0) return; try { btn.setPointerCapture(e.pointerId); } catch (_) { /* */ } holdStart(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((t) => btn.addEventListener(t, holdEnd));
    btn.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); holdStart(); } });
    btn.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') holdEnd(); });
    btn.addEventListener('blur', holdEnd);
    btn.addEventListener('contextmenu', (e) => e.preventDefault());
    btn.addEventListener('click', (e) => e.preventDefault());
  }
  let toastT = 0;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 3400);
  }

  // ustawienie sceny dla bieżącego s
  const tmp = V();
  let lastPose = null;
  function applyPose(force) {
    if (!rig) return;
    const p = poseAt(lift.s);
    const moved = force || !lastPose || Math.abs(p.y - lastPose.y) > 1e-5 || Math.abs(p.sw - lastPose.sw) > 1e-6;
    if (rig.rot) rig.rot.rotation.y = rig.yaw0 + p.sw;
    rig.group.position.y = rig.baseY + rigDrop.y;
    rig.group.updateMatrixWorld(true);
    const tip = tmp.copy(rig.tipLocal);
    (rig.rot || rig.group).localToWorld(tip);
    const hookY = p.y + HANG;
    hang.position.set(p.x, hookY, p.z);
    yawG.rotation.y = Math.atan2(W.z, -W.x) + Math.PI + p.sw;
    hang.rotation.set(sway.x, 0, sway.z);
    // lina
    between(ropeDrop, V(p.x, hookY + 0.002, p.z), V(tip.x, tip.y, tip.z));
    ropeDrop.visible = tip.y - hookY > 0.01;
    // bęben i korba: nawijanie
    if (rig.winch) {
      const out = tip.y - hookY;
      const outMax = tip.y - (path.y0 + HANG);
      const k = Math.max(0, Math.min(1, out / Math.max(0.1, outMax)));
      const rw = 0.072 - 0.026 * k;
      rig.winch.wound.scale.set(rw, 1, rw);
      rig.winch.crank.rotation.z = -(out / 0.05) * 0.9;
    }
    if (moved) { updateCable(p); renderer.shadowMap.needsUpdate = true; }
    lastPose = p;
  }
  function updateCable(p) {
    const pump = hang.userData.pump;
    hang.updateMatrixWorld(true);
    const a = pump.localToWorld(V(-0.06, 0.73, 0.06));
    const b = cableHook;
    const mid = V().lerpVectors(a, b, 0.5);
    const span = a.distanceTo(b);
    mid.y -= Math.min(0.6, span * 0.18);
    mid.addScaledVector(W, 0.08);
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const g = new THREE.TubeGeometry(curve, 28, 0.009, 6, false);
    if (cable) { cable.geometry.dispose(); cable.geometry = g; } else { cable = mesh(g, mBlack); scene.add(cable); }
  }

  // ------------------------------------------------------------------ kamera: obrót przeciąganiem, sprężyny, pęd
  const LIM = { th0: -0.3, th1: 1.9, ph0: 0.62, ph1: 1.38 };
  const cam = { th: 0.82, ph: 1.08, di: 16, tg: V(-0.4, -1, 0), vth: 0, vph: 0, vdi: 0, vtg: V(), Tth: 0.82, Tph: 1.08, Tdi: 16, Ttg: V(-0.4, -1, 0) };
  let introUntil = 0;
  let viewW = 1; let viewH = 1;
  function frameView(first) {
    const D = siteInfo.D;
    const top = rig ? AP + (rig.top || 2.2) : 2.4;
    const yB = siteInfo.yB;
    const { x0, x1, z0, z1 } = BLOCK;
    const cs = getComputedStyle(root);
    const fitW = parseFloat(cs.getPropertyValue('--fit')) || 1;
    const fitH = parseFloat(cs.getPropertyValue('--fit-h')) || 0.9;
    cam.Ttg.set((x0 + x1) / 2 - 0.1, (yB + top) / 2 + 0.25, (z0 + z1) / 2);
    const R = 0.5 * Math.hypot(x1 - x0, top - yB, z1 - z0) * 0.8;
    const vf = camera.fov * DEG;
    const aspectEff = (viewW * fitW) / (viewH * fitH);
    const hf = 2 * Math.atan(Math.tan(vf / 2) * aspectEff);
    cam.Tdi = R / Math.sin(Math.min(vf * fitH, hf) / 2);
    void D;
    if (first) {
      cam.tg.copy(cam.Ttg);
      cam.di = cam.Tdi; cam.th = cam.Tth; cam.ph = cam.Tph;
      if (!reduce) { cam.th = cam.Tth + 0.75; cam.ph = cam.Tph - 0.28; cam.di = cam.Tdi * 1.32; cam.tg.y += 0.6; introUntil = performance.now() + 2200; }
    }
  }
  function resize() {
    const r = root.getBoundingClientRect();
    viewW = Math.max(1, r.width); viewH = Math.max(1, r.height);
    renderer.setSize(viewW, viewH, false);
    camera.aspect = viewW / viewH;
    const cs = getComputedStyle(root);
    const sx = parseFloat(cs.getPropertyValue('--shift-x')) || 0;
    const sy = parseFloat(cs.getPropertyValue('--shift-y')) || 0;
    camera.setViewOffset(viewW, viewH, -sx * viewW, -sy * viewH, viewW, viewH);
    camera.updateProjectionMatrix();
    frameView(false);
    dirty = true;
  }

  // przeciąganie
  let drag = null;
  canvas.style.touchAction = 'pan-y';
  const rubber = (v, lo, hi, dim = 0.6) => {
    if (v < lo) { const o = lo - v; return lo - (o * dim * 0.55) / (dim + 0.55 * o); }
    if (v > hi) { const o = v - hi; return hi + (o * dim * 0.55) / (dim + 0.55 * o); }
    return v;
  };
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button > 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, th: cam.Tth, ph: cam.Tph, mode: e.pointerType === 'mouse' ? 'both' : null, hist: [{ x: e.clientX, y: e.clientY, t: e.timeStamp }] };
    if (drag.mode) { try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* */ } root.classList.add('is-grab'); }
    introUntil = 0;
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x; const dy = e.clientY - drag.y;
    if (!drag.mode) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) { drag.mode = 'h'; try { canvas.setPointerCapture(e.pointerId); } catch (_) { /* */ } root.classList.add('is-grab'); }
      else if (Math.abs(dy) > 8) { drag = null; return; }
      else return;
    }
    const k = 5.2 / Math.max(500, viewW);
    cam.Tth = rubber(drag.th - dx * k, LIM.th0, LIM.th1);
    if (drag.mode === 'both') cam.Tph = rubber(drag.ph - dy * k * 0.8, LIM.ph0, LIM.ph1, 0.3);
    drag.hist.push({ x: e.clientX, y: e.clientY, t: e.timeStamp });
    if (drag.hist.length > 6) drag.hist.shift();
    root.classList.add('is-touched');
    kick();
  });
  const endDrag = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null;
    root.classList.remove('is-grab');
    if (!d.mode) return;
    const a = d.hist[0]; const b = d.hist[d.hist.length - 1];
    const fresh = e.timeStamp - b.t < 90;
    const k = 5.2 / Math.max(500, viewW);
    const vx = fresh ? ((b.x - a.x) / Math.max(1, b.t - a.t)) * 1000 : 0;
    const proj = ((vx / 1000) * 0.995) / (1 - 0.995);
    cam.Tth = Math.max(LIM.th0, Math.min(LIM.th1, cam.Tth - proj * k));
    cam.Tph = Math.max(LIM.ph0, Math.min(LIM.ph1, cam.Tph));
    kick();
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) { drag = null; root.classList.remove('is-grab'); } });

  // ------------------------------------------------------------------ punkty z opisem
  const hotWrap = root.querySelector('.stage__hot');
  const HOT = [
    { k: 'winch', t: 'Wciągarka samohamowna', s: 'Puszczasz korbę — ładunek stoi.' },
    { k: 'socket', t: 'Kielich', s: 'Na posadzce, stropie lub ścianie.' },
    { k: 'rails', t: 'Prowadnice', s: 'Pompa zjeżdża sama na stopę.' },
    { k: 'tip', t: 'Obrót 360°', s: 'Nad barierką. Bez rejestracji w UDT.' },
  ];
  const hotEls = {};
  if (hotWrap) {
    hotWrap.innerHTML = HOT.map((h) => `<button type="button" class="hs" data-k="${h.k}" aria-label="${h.t}: ${h.s}"><span class="hs__dot" aria-hidden="true"></span><span class="hs__tip" aria-hidden="true"><b>${h.t}</b>${h.s}</span></button>`).join('');
    HOT.forEach((h) => { hotEls[h.k] = hotWrap.querySelector(`[data-k="${h.k}"]`); });
    hotWrap.addEventListener('click', (e) => {
      const b = e.target.closest('.hs'); if (!b) return;
      const open = !b.classList.contains('is-open');
      hotWrap.querySelectorAll('.hs.is-open').forEach((x) => x.classList.remove('is-open'));
      b.classList.toggle('is-open', open);
      emit('crane:hotspot', { k: b.dataset.k });
    });
    document.addEventListener('pointerdown', (e) => { if (!e.target.closest('.hs')) hotWrap.querySelectorAll('.hs.is-open').forEach((x) => x.classList.remove('is-open')); });
  }
  const pv = V();
  function placeHot() {
    if (!hotWrap || !rig) return;
    const parent = rig.rot || rig.group;
    const pts = {
      winch: parent.localToWorld(pv.copy(rig.hot.winch)).clone(),
      socket: rig.rot ? rig.group.localToWorld(pv.copy(rig.hot.socket)).clone() : null,
      rails: siteInfo.railMid,
      tip: rig.rot ? parent.localToWorld(pv.copy(rig.hot.tip)).clone() : null,
    };
    for (const k in hotEls) {
      const el = hotEls[k]; const p = pts[k];
      if (!el) continue;
      if (!p) { el.classList.add('is-off'); continue; }
      pv.copy(p).project(camera);
      const vis = pv.z < 1 && Math.abs(pv.x) < 0.98 && Math.abs(pv.y) < 0.98;
      el.style.transform = `translate3d(${((pv.x + 1) / 2) * viewW}px, ${((1 - pv.y) / 2) * viewH}px, 0)`;
      el.classList.toggle('is-off', !vis);
      el.classList.toggle('is-flip', pv.x > 0.35);
    }
  }

  // ------------------------------------------------------------------ pętla
  let dirty = true;
  let running = false;
  let visible = true;
  let last = performance.now();
  const step = (x, v, T, dt, resp, damp = 1) => {
    const k = (2 * Math.PI / resp) ** 2; const c = (4 * Math.PI * damp) / resp;
    const n = Math.ceil(dt / (1 / 240));
    const h = dt / n;
    for (let i = 0; i < n; i++) { v += (-(x - T) * k - v * c) * h; x += v * h; }
    return [x, v];
  };
  function kick() { dirty = true; if (!running && visible) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function tick(now) {
    if (!visible) { running = false; return; }
    const dt = Math.min(1 / 30, (now - last) / 1000);
    last = now;
    let active = false;

    // kamera
    const intro = now < introUntil;
    const rA = intro ? 1.05 : drag ? 0.1 : 0.42;
    const rB = intro ? 1.25 : 0.7;
    [cam.th, cam.vth] = step(cam.th, cam.vth, cam.Tth, dt, rA);
    [cam.ph, cam.vph] = step(cam.ph, cam.vph, cam.Tph, dt, rA);
    [cam.di, cam.vdi] = step(cam.di, cam.vdi, cam.Tdi, dt, rB);
    ['x', 'y', 'z'].forEach((ax) => { const [x, v] = step(cam.tg[ax], cam.vtg[ax], cam.Ttg[ax], dt, rB); cam.tg[ax] = x; cam.vtg[ax] = v; });
    if (Math.abs(cam.th - cam.Tth) + Math.abs(cam.ph - cam.Tph) > 1e-4 || Math.abs(cam.vth) + Math.abs(cam.vph) > 1e-3 || Math.abs(cam.di - cam.Tdi) > 1e-3 || cam.tg.distanceTo(cam.Ttg) > 1e-3) active = true;
    const sp = Math.sin(cam.ph);
    camera.position.set(cam.tg.x + cam.di * sp * Math.sin(cam.th), cam.tg.y + cam.di * Math.cos(cam.ph), cam.tg.z + cam.di * sp * Math.cos(cam.th));
    camera.lookAt(cam.tg);

    // podnoszenie: rozpęd ~0,25 s, hamowanie samohamownej wciągarki ~0,1 s
    const want = lift.hold ? 1 : 0;
    lift.v += (want - lift.v) * Math.min(1, dt / (lift.hold ? 0.22 : 0.08));
    if (lift.v < 0.002 && !lift.hold) lift.v = 0;
    if (lift.v > 0) {
      const prev = lift.s;
      lift.s = Math.max(0, Math.min(path.max, lift.s + lift.v * lift.dir * dt * (reduce ? 1.4 : 1)));
      if (lift.s !== prev) active = true;
      if (lift.s >= path.max && lift.dir > 0) { lift.v = 0; lift.dir = -1; lift.hold && holdEndAtLimit(); }
      if (lift.s <= 0 && lift.dir < 0) { lift.v = 0; lift.dir = 1; lift.hold && holdEndAtLimit(); }
      updateLiftUI();
    }
    // wejście osprzętu
    if (Math.abs(rigDrop.y) > 1e-4 || Math.abs(rigDrop.v) > 1e-3) {
      [rigDrop.y, rigDrop.v] = step(rigDrop.y, rigDrop.v, 0, dt, cfg.type === 'zprp' ? 0.5 : 0.4, cfg.type === 'zprp' ? 0.62 : 1);
      if (rigDrop.y < 0) { rigDrop.y = 0; rigDrop.v = -rigDrop.v * 0.25; }
      active = true;
      renderer.shadowMap.needsUpdate = true;
    }
    // wahanie pompy na haku (po wyjściu ze studni)
    if (rig && rig.rot) {
      const p = poseAt(lift.s);
      const free = p.y > AP + 0.05;
      const ax = free ? (p.x - sway.px - sway.pvx * dt) / (dt * dt) : 0;
      const az = free ? (p.z - sway.pz - sway.pvz * dt) / (dt * dt) : 0;
      sway.pvx = (p.x - sway.px) / dt; sway.pvz = (p.z - sway.pz) / dt;
      sway.px = p.x; sway.pz = p.z;
      const g = 9.81 / HANG;
      const lim = (a) => Math.max(-8, Math.min(8, a));
      sway.vz += (-g * sway.z - 1.4 * sway.vz - lim(ax) * 0.5) * dt;
      sway.vx += (-g * sway.x - 1.4 * sway.vx + lim(az) * 0.5) * dt;
      sway.z = Math.max(-0.25, Math.min(0.25, sway.z + sway.vz * dt)); sway.x = Math.max(-0.25, Math.min(0.25, sway.x + sway.vx * dt));
      if (!free) { sway.x *= 0.8; sway.z *= 0.8; }
      if (Math.abs(sway.x) + Math.abs(sway.z) > 1e-4) { active = true; renderer.shadowMap.needsUpdate = true; }
    }
    // przejście materiału
    if (wipe) {
      wipe.t += dt;
      const u = Math.min(1, wipe.t / wipe.dur);
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      const h = wipe.y0 + (wipe.y1 - wipe.y0) * e;
      wipe.pOld.constant = -h; wipe.pNew.constant = h;
      renderer.shadowMap.needsUpdate = true;
      active = true;
      if (u >= 1) finishWipe();
    }
    applyPose(false);

    // woda: delikatne falowanie (gdy scena żyje)
    if (tWater && !reduce) { tWater.offset.x += dt * 0.012; tWater.offset.y += dt * 0.007; }

    renderer.render(scene, camera);
    renderer.shadowMap.needsUpdate = false;
    placeHot();
    if (!root.classList.contains('is-ready')) { root.classList.add('is-ready'); root.classList.remove('is-loading'); emit('crane:ready', {}); }
    dirty = false;
    // scena „oddycha” wodą tylko gdy coś się dzieje albo co ~1/20 s w spoczynku
    if (active || lift.hold || drag) requestAnimationFrame(tick);
    else { running = false; idleT = setTimeout(() => kick(), reduce ? 4000 : 50); }
  }
  let idleT = 0;
  function holdEndAtLimit() {
    // na końcu ruchu przycisk „puszcza” sam — kolejne przytrzymanie odwraca kierunek
    lift.hold = false;
    btn.classList.remove('is-hold');
    root.classList.remove('is-holding');
    updateLiftUI(true);
    emit('crane:phase', { phase: lift.s > 0 ? 'done' : 'start' });
    if (live) live.textContent = lift.s > 0 ? 'Gotowe. Przytrzymaj ponownie, aby opuścić pompę.' : 'Pompa z powrotem na stopie sprzęgającej.';
  }

  // widoczność: nie renderujemy poza ekranem i w ukrytej karcie
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { visible = en.isIntersecting && !document.hidden; if (visible) kick(); else clearTimeout(idleT); }, { rootMargin: '80px' }).observe(root);
  }
  document.addEventListener('visibilitychange', () => { visible = !document.hidden; if (visible) kick(); else clearTimeout(idleT); });

  // ------------------------------------------------------------------ konfiguracja z panelu
  function apply(next, first) {
    const prev = { ...cfg };
    Object.assign(cfg, next);
    if (cfg.type === 'trp') { cfg.load = 150; }
    const depthCh = first || prev.depth !== cfg.depth;
    const rigCh = first || depthCh || prev.type !== cfg.type || prev.load !== cfg.load || prev.reach !== cfg.reach;
    if (depthCh) buildSite(cfg.depth);
    if (rigCh) {
      if (wipe) finishWipe();
      setRig(cfg, !first && prev.type !== cfg.type);
      frameView(first);
    } else if (prev.mat !== cfg.mat) {
      swapMaterial(cfg.mat);
    }
    kick();
  }
  document.addEventListener('proma:cfg', (e) => apply(e.detail || {}));
  window.PROMA3D = {
    apply: (c) => apply(c), lift: () => holdStart(), release: () => holdEnd(),
    seek: (k) => { lift.s = Math.max(0, Math.min(1, k)) * path.max; lift.dir = k >= 1 ? -1 : 1; applyPose(true); updateLiftUI(true); kick(); },
    view: (th, ph) => { cam.Tth = cam.th = th; cam.Tph = cam.ph = ph; introUntil = 0; kick(); },
    state: () => ({ s: lift.s, max: path.max, phase }),
  };

  apply(cfg, true);
  if ('ResizeObserver' in window) new ResizeObserver(resize).observe(root);
  addEventListener('resize', resize);
  resize();
  frameView(true);
  kick();
}
})();
