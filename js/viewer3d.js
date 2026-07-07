/* AI Skin Market — процедурный 3D-просмотр (three.js)
   Модели собираются из примитивов, текстуры скинов рисуются на canvas. */

const SKIN_PALETTES = {
  fade:      ["#f8d34c", "#f0752f", "#c9427f", "#7b3fa0"],
  doppler:   ["#12060f", "#5a1e7a", "#b03dcb", "#3a0ca3"],
  web:       ["#3a0d0d", "#6b1111", "#a11212", "#1c0505"],
  hardened:  ["#3a5a8c", "#7b8fa6", "#c8a04b", "#2b3d5b"],
  pandora:   ["#2b0a4d", "#5a1e9e", "#8b3fd4", "#1a0530"],
  kimono:    ["#7a0f1f", "#a8203a", "#d4405c", "#4d0a14"],
  blaze:     ["#f8e04c", "#f09a2f", "#e0501f", "#8c1f0f"],
  confirmed: ["#e8e4dc", "#c03a3a", "#3a4a6b", "#1c1c1c"],
  neon:      ["#0d0d2b", "#e03a8c", "#3ad4e0", "#f8d34c"],
  asiimov:   ["#e8e4dc", "#f0752f", "#2b2b2b", "#c4c0b8"],
  hydra:     ["#0f3a3a", "#2dd4bf", "#1a6b5c", "#0a1f1f"],
  redline:   ["#1c1c1c", "#c03a3a", "#8c8c8c", "#2b2b2b"],
  serpent:   ["#2b4a1f", "#f0752f", "#c9772f", "#1a2b12"],
  howl:      ["#1c1c1c", "#f0752f", "#c03a1f", "#f8d34c"],
  beast:     ["#2dd4bf", "#e03a8c", "#8b3fd4", "#f0752f"],
  lore:      ["#c8a04b", "#8c6b2f", "#4a5d3a", "#2b1f0f"],
  shark:     ["#6b1111", "#a11212", "#3a5a8c", "#1c2b3d"],
  tranq:     ["#2b0a4d", "#8b3fd4", "#3a4a8c", "#12061f"],
  mjolnir:   ["#3a4a5c", "#7b8fa6", "#f8d34c", "#1c242e"],
};

function makeSkinTexture(pattern, seed) {
  const pal = SKIN_PALETTES[pattern] || SKIN_PALETTES.redline;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const rnd = mulberry32(seed);

  if (pattern === "fade" || pattern === "blaze") {
    const gr = g.createLinearGradient(0, 0, 512, 512);
    pal.forEach((col, i) => gr.addColorStop(i / (pal.length - 1), col));
    g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
  } else if (pattern === "doppler" || pattern === "pandora" || pattern === "tranq") {
    g.fillStyle = pal[0]; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 26; i++) {
      const gr = g.createRadialGradient(rnd() * 512, rnd() * 512, 0, rnd() * 512, rnd() * 512, 90 + rnd() * 140);
      gr.addColorStop(0, pal[1 + Math.floor(rnd() * (pal.length - 1))] + "cc");
      gr.addColorStop(1, "transparent");
      g.fillStyle = gr; g.fillRect(0, 0, 512, 512);
    }
  } else if (pattern === "web" || pattern === "shark") {
    g.fillStyle = pal[0]; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = pal[2] + "88"; g.lineWidth = 2;
    for (let i = 0; i < 14; i++) {
      const cx = rnd() * 512, cy = rnd() * 512;
      for (let r = 14; r < 90; r += 18) { g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); }
      for (let a = 0; a < 6.3; a += 0.8) { g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 90, cy + Math.sin(a) * 90); g.stroke(); }
    }
  } else if (pattern === "hardened") {
    g.fillStyle = pal[3]; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = pal[Math.floor(rnd() * 3)] + (rnd() > .5 ? "aa" : "66");
      g.beginPath(); g.ellipse(rnd() * 512, rnd() * 512, 12 + rnd() * 60, 8 + rnd() * 40, rnd() * 3, 0, 7); g.fill();
    }
  } else if (pattern === "redline" || pattern === "howl" || pattern === "kimono") {
    g.fillStyle = pal[0]; g.fillRect(0, 0, 512, 512);
    g.fillStyle = pal[1];
    for (let i = 0; i < 9; i++) {
      const x = rnd() * 512; g.save(); g.translate(x, 256); g.rotate(-0.5 + rnd());
      g.fillRect(-14 - rnd() * 10, -400, 22 + rnd() * 26, 800); g.restore();
    }
    if (pattern === "howl") {
      g.fillStyle = pal[3] + "cc";
      for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(rnd()*512, rnd()*512); for (let j=0;j<5;j++) g.lineTo(rnd()*512, rnd()*512); g.closePath(); g.fill(); }
    }
  } else if (pattern === "asiimov" || pattern === "confirmed" || pattern === "mjolnir") {
    g.fillStyle = pal[0]; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 16; i++) {
      g.fillStyle = pal[1 + Math.floor(rnd() * (pal.length - 1))];
      g.save(); g.translate(rnd() * 512, rnd() * 512); g.rotate(rnd() * 3);
      g.fillRect(0, 0, 60 + rnd() * 160, 26 + rnd() * 60); g.restore();
    }
  } else { /* serpent, neon, beast, hydra, lore и остальные — волны */
    g.fillStyle = pal[0]; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 22; i++) {
      g.strokeStyle = pal[1 + Math.floor(rnd() * (pal.length - 1))] + "bb";
      g.lineWidth = 8 + rnd() * 22; g.beginPath();
      let y = rnd() * 512; g.moveTo(-20, y);
      for (let x = 0; x <= 532; x += 64) g.quadraticCurveTo(x - 32, y + (rnd() - .5) * 160, x, y += (rnd() - .5) * 90);
      g.stroke();
    }
  }
  /* лёгкое затемнение-виньетка, чтобы металл читался */
  const vg = g.createRadialGradient(256, 256, 120, 256, 256, 380);
  vg.addColorStop(0, "transparent"); vg.addColorStop(1, "rgba(0,0,0,.28)");
  g.fillStyle = vg; g.fillRect(0, 0, 512, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  return tex;
}

/* ---------- сборка моделей ---------- */
function matSkin(tex)  { return new THREE.MeshStandardMaterial({ map: tex, metalness: 0.55, roughness: 0.38 }); }
function matDark()     { return new THREE.MeshStandardMaterial({ color: 0x15181e, metalness: 0.6, roughness: 0.45 }); }
function matGrip()     { return new THREE.MeshStandardMaterial({ color: 0x241d16, metalness: 0.2, roughness: 0.8 }); }

function box(w, h, d, m, x = 0, y = 0, z = 0, rz = 0) {
  const g = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  g.position.set(x, y, z); g.rotation.z = rz; return g;
}
function cyl(r1, r2, len, m, x = 0, y = 0, z = 0) {
  const g = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, len, 24), m);
  g.rotation.z = Math.PI / 2; g.position.set(x, y, z); return g;
}

function buildKnife(skin) {
  const grp = new THREE.Group();
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(2.6, 0.34); s.quadraticCurveTo(3.4, 0.42, 3.9, 0.1);
  s.quadraticCurveTo(3.2, -0.16, 2.4, -0.2); s.lineTo(0, -0.34); s.closePath();
  const blade = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.09, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 2 }), matSkin(skin));
  blade.position.set(-0.6, 0, -0.045);
  grp.add(blade);
  grp.add(box(1.5, 0.42, 0.24, matGrip(), -1.45, -0.05));
  grp.add(cyl(0.09, 0.09, 0.3, matDark(), -0.68, 0.02));
  return grp;
}

function buildGloves(skin) {
  const grp = new THREE.Group();
  const palm = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.9, 0.62), matSkin(skin));
  palm.geometry.translate(0, -0.2, 0);
  grp.add(palm);
  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.72, 3, 8), matSkin(skin));
    f.position.set(-0.55 + i * 0.37, 1.06, 0); grp.add(f);
  }
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.17, 0.55, 3, 8), matSkin(skin));
  thumb.position.set(0.86, 0.2, 0.1); thumb.rotation.z = -0.7; grp.add(thumb);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.6, 18), matGrip());
  cuff.position.y = -1.35; grp.add(cuff);
  grp.scale.setScalar(0.9);
  return grp;
}

function buildPistol(skin) {
  const grp = new THREE.Group();
  grp.add(box(2.3, 0.55, 0.34, matSkin(skin), 0, 0.42));            // затвор
  grp.add(box(2.0, 0.3, 0.3, matDark(), 0.02, 0.05));               // рамка
  grp.add(box(0.5, 1.15, 0.3, matGrip(), -0.72, -0.62, 0, 0.18));   // рукоять
  grp.add(cyl(0.075, 0.075, 0.5, matDark(), 1.3, 0.42));            // ствол
  grp.add(box(0.55, 0.34, 0.12, matDark(), -0.05, -0.32));          // спусковая скоба
  return grp;
}

function buildLong(skin, kind) { // rifle / smg / sniper / shotgun / mg
  const grp = new THREE.Group();
  const L = kind === "sniper" ? 4.6 : kind === "smg" ? 3.0 : 4.0;
  grp.add(box(L * 0.52, 0.5, 0.34, matSkin(skin), 0, 0.1));                      // ствольная коробка
  grp.add(cyl(0.08, 0.08, L * 0.42, matDark(), L * 0.45, 0.16));                 // ствол
  grp.add(box(L * 0.3, 0.34, 0.3, matSkin(skin), L * 0.32, 0.02));               // цевьё
  grp.add(box(L * 0.24, 0.42, 0.3, kind === "mg" ? matDark() : matSkin(skin), -L * 0.36, 0.02)); // приклад
  grp.add(box(0.34, 0.8, 0.26, matGrip(), -L * 0.14, -0.5, 0, 0.14));            // рукоять
  if (kind === "sniper") { grp.add(cyl(0.11, 0.11, 1.1, matDark(), -0.1, 0.55)); grp.add(box(0.08, 0.18, 0.08, matDark(), -0.62, 0.4)); }
  if (kind === "rifle" || kind === "smg") {                                       // магазин
    const mag = box(0.3, 0.85, 0.26, matDark(), L * 0.06, -0.55, 0, -0.35); grp.add(mag);
  }
  if (kind === "mg") grp.add(box(0.9, 0.5, 0.4, matDark(), 0.2, -0.42));          // короб
  if (kind === "shotgun") grp.add(cyl(0.09, 0.09, L * 0.4, matDark(), L * 0.42, -0.02));
  return grp;
}

function buildModel(item) {
  const tex = makeSkinTexture(item.pattern, hashCode(item.id));
  switch (item.category) {
    case "knife": return buildKnife(tex);
    case "gloves": return buildGloves(tex);
    case "pistol": return buildPistol(tex);
    case "smg": return buildLong(tex, "smg");
    case "sniper": return buildLong(tex, "sniper");
    case "shotgun": return buildLong(tex, "shotgun");
    case "mg": return buildLong(tex, "mg");
    default: return buildLong(tex, "rifle");
  }
}

/* ---------- вьювер ---------- */
function initViewer(container, item) {
  const W = container.clientWidth, H = container.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(W, H);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 60);
  cam.position.set(0, 0.7, 5.4);

  scene.add(new THREE.HemisphereLight(0x8899bb, 0x0a0c10, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 1.15); key.position.set(4, 5, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xff7a1a, 0.5); rim.position.set(-6, 2, -4); scene.add(rim);
  const fill = new THREE.DirectionalLight(0x2dd4bf, 0.25); fill.position.set(-3, -2, 5); scene.add(fill);

  const model = buildModel(item);
  const pivot = new THREE.Group();
  pivot.add(model);
  const bb = new THREE.Box3().setFromObject(model);
  const c = bb.getCenter(new THREE.Vector3());
  model.position.sub(c);
  scene.add(pivot);
  pivot.scale.setScalar(0.01); // анимация появления

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.1, 0.012, 8, 90),
    new THREE.MeshBasicMaterial({ color: 0x2a3040, transparent: true, opacity: 0.7 })
  );
  ring.rotation.x = Math.PI / 2; ring.position.y = -1.35; scene.add(ring);

  const controls = new THREE.OrbitControls(cam, renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor = 0.06;
  controls.minDistance = 2.6; controls.maxDistance = 9;
  controls.enablePan = false; controls.autoRotate = true; controls.autoRotateSpeed = 1.6;
  container.addEventListener("pointerdown", () => { controls.autoRotate = false; }, { once: true });

  let alive = true, t = 0;
  (function loop() {
    if (!alive) return;
    requestAnimationFrame(loop);
    t += 0.016;
    if (pivot.scale.x < 1) pivot.scale.setScalar(Math.min(1, pivot.scale.x + 0.05));
    pivot.position.y = Math.sin(t * 1.1) * 0.06;
    controls.update();
    renderer.render(scene, cam);
  })();

  const onResize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    cam.aspect = w / h; cam.updateProjectionMatrix(); renderer.setSize(w, h);
  };
  window.addEventListener("resize", onResize);

  return () => {
    alive = false;
    window.removeEventListener("resize", onResize);
    controls.dispose();
    renderer.dispose();
    container.innerHTML = "";
  };
}
