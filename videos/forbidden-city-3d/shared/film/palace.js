/**
 * Forbidden City — procedural dusk model for the `forbidden-city-3d` film + interactive demo.
 *
 * Units: metres. +x = east, +z = south (south gate at +z), y = up. Layout follows the central axis:
 *   Meridian Gate -> Inner Golden Water bridges -> Gate of Supreme Harmony -> three-tier terrace
 *   (Hall of Supreme Harmony / Hall of Central Harmony / Hall of Preserving Harmony) -> Gate of
 *   Heavenly Purity -> inner palaces -> Imperial Garden -> Gate of Divine Prowess.
 * Everything is generated from code and procedural canvas textures — no external models, photos
 * or artwork. It is a stylised architectural visualisation (proportions and roof types follow the
 * public record; bracket sets, painted beams and ridge beasts are simplified).
 */
export function createForbiddenCity(THREE, opts = {}) {
  const SNOW = opts.snow === true;
  const lerp = (a, b, t) => a + (b - a) * t;
  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mulberry32 = (a) => () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // ── procedural textures (canvas, deterministic) ──────────────────────────
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const g = c.getContext("2d");
    draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    if (rep) t.repeat.set(rep[0], rep[1]);
    return t;
  }
  const mulberry = (seed) => {
    let a = seed;
    return () => {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  // Glazed roof tiles — golden (dusk) and snow-covered.
  function drawTileTexture(g, w, h, snow) {
    const rnd = mulberry(SNOW ? 0x51a7 : 0x11a3);
    const base = snow ? "#dbe4ef" : "#d5a345";
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const pitch = w / 8;
    for (let i = 0; i < 8; i++) {
      const x = i * pitch;
      if (snow) {
        g.fillStyle = "#f6faff"; g.fillRect(x, 0, pitch * 0.44, h);
        g.fillStyle = "#b7c5d8"; g.fillRect(x + pitch * 0.5, 0, pitch * 0.25, h);
        g.fillStyle = "#94a5bc"; g.fillRect(x + pitch * 0.85, 0, pitch * 0.12, h);
      } else {
        const gr = g.createLinearGradient(x, 0, x + pitch, 0);
        gr.addColorStop(0, "#f5cc72"); gr.addColorStop(0.45, "#e2b558");
        gr.addColorStop(0.62, "#aa7c2d"); gr.addColorStop(0.84, "#7c581e"); gr.addColorStop(1, "#c2913c");
        g.fillStyle = gr; g.fillRect(x, 0, pitch, h);
      }
    }
    // horizontal tile courses
    for (let y = 0; y < h; y += h / 8) {
      g.fillStyle = snow ? "rgba(110,130,160,0.22)" : "rgba(80,52,18,0.26)";
      g.fillRect(0, y, w, 2);
    }
    // streaks and drifts
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, rw = 6 + rnd() * 26, rh = 18 + rnd() * 60;
      g.fillStyle = snow ? `rgba(255,255,255,${0.10 + rnd() * 0.22})` : `rgba(110,80,34,${0.05 + rnd() * 0.08})`;
      g.beginPath(); g.ellipse(x, y, rw, rh, 0, 0, 6.28); g.fill();
    }
  }
  const tileTex = canvasTex(256, 256, (g, w, h) => drawTileTexture(g, w, h, false));
  const snowTileTex = canvasTex(256, 256, (g, w, h) => drawTileTexture(g, w, h, true));

  // Courtyard paving / snow-covered paving.
  function drawGroundTexture(g, w, h, snow, cell) {
    const rnd = mulberry(snow ? 0x7c01 : 0x7c02);
    g.fillStyle = snow ? "#cfd8e5" : "#8b7e6e"; g.fillRect(0, 0, w, h);
    const n = cell;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const s = w / n;
      if (rnd() < 0.35) {
        g.fillStyle = snow ? `rgba(236,243,252,${0.25 + rnd() * 0.3})` : `rgba(170,150,125,${0.08 + rnd() * 0.12})`;
        g.fillRect(x * s, y * s, s, s);
      }
    }
    g.strokeStyle = snow ? "rgba(120,138,165,0.4)" : "rgba(34,28,22,0.5)";
    g.lineWidth = Math.max(1, w / 200);
    for (let i = 0; i <= n; i++) {
      const q = i * (w / n) + 0.5;
      g.beginPath(); g.moveTo(q, 0); g.lineTo(q, h); g.stroke();
      g.beginPath(); g.moveTo(0, q); g.lineTo(w, q); g.stroke();
    }
    for (let i = 0; i < (snow ? 16 : 10); i++) {
      const x = rnd() * w, y = rnd() * h, rx = 10 + rnd() * 28, ry = 7 + rnd() * 16;
      g.fillStyle = snow ? `rgba(246,250,255,${0.25 + rnd() * 0.3})` : `rgba(40,34,28,${0.08 + rnd() * 0.1})`;
      g.beginPath(); g.ellipse(x, y, rx, ry, rnd() * 3, 0, 6.28); g.fill();
    }
  }
  const pavingTex = canvasTex(256, 256, (g, w, h) => drawGroundTexture(g, w, h, false, 6), [1 / 16, 1 / 16]);
  const courtTex = canvasTex(256, 256, (g, w, h) => drawGroundTexture(g, w, h, false, 8), [1 / 8, 1 / 8]);
  const snowGroundTex = canvasTex(256, 256, (g, w, h) => drawGroundTexture(g, w, h, true, 6), [1 / 16, 1 / 16]);
  const snowCourtTex = canvasTex(256, 256, (g, w, h) => drawGroundTexture(g, w, h, true, 8), [1 / 8, 1 / 8]);

  // Outer-city ground (grass/earth or snow field outside the moat).
  const grassTex = canvasTex(256, 256, (g, w, h) => {
    const rnd = mulberry(0x9a55);
    g.fillStyle = SNOW ? "#c8d2e0" : "#4b5238"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w, y = rnd() * h, r = 6 + rnd() * 26;
      g.fillStyle = SNOW ? `rgba(238,244,252,${0.15 + rnd() * 0.25})` : `rgba(${60 + Math.floor(rnd() * 30)},${70 + Math.floor(rnd() * 30)},${44 + Math.floor(rnd() * 20)},0.35)`;
      g.beginPath(); g.ellipse(x, y, r, r * 0.6, rnd() * 3, 0, 6.28); g.fill();
    }
  }, [1 / 60, 1 / 60]);

  // Marble (railings, terraces) — subtle veining, also used as bump map.
  const marbleTex = canvasTex(256, 256, (g, w, h) => {
    const rnd = mulberry(0x0a4b1e);
    g.fillStyle = "#e3e6ea"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(150,158,172,${0.12 + rnd() * 0.2})`;
      g.lineWidth = 0.6 + rnd() * 1.8;
      g.beginPath();
      let x = rnd() * w, y = rnd() * h;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += (rnd() - 0.5) * 70; y += (rnd() - 0.5) * 70; g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(120,128,140,${rnd() * 0.12})`; g.fillRect(rnd() * w, rnd() * h, 1.5, 1.5); }
  }, [3, 3]);

  // Red brick wall (city walls, gate platforms).
  const brickTex = canvasTex(256, 256, (g, w, h) => {
    const rnd = mulberry(0xb21c);
    g.fillStyle = "#7f2b22"; g.fillRect(0, 0, w, h);
    const bh = 16, bw = 36;
    for (let row = 0; row < h / bh; row++) {
      for (let col = -1; col < w / bw + 1; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0), y = row * bh;
        g.fillStyle = `rgb(${122 + Math.floor(rnd() * 26)},${44 + Math.floor(rnd() * 18)},${36 + Math.floor(rnd() * 14)})`;
        g.fillRect(x + 1, y + 1, bw - 2, bh - 2);
      }
    }
    g.fillStyle = "rgba(30,12,8,0.35)";
    for (let y = 0; y < h; y += bh) g.fillRect(0, y, w, 2);
  }, [2, 2]);

  // Painted beam band (hexie/xuanzi style painted pattern, simplified repeating panels).
  const bandTex = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = "#1c4550"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4; i++) {
      const x = i * 128;
      g.fillStyle = "#16333d"; g.fillRect(x + 4, 4, 120, h - 8);
      g.strokeStyle = "#d2a64c"; g.lineWidth = 3; g.strokeRect(x + 4, 4, 120, h - 8);
      // coiled floral roundel
      g.strokeStyle = "#d8b055"; g.lineWidth = 2.4;
      g.beginPath(); g.arc(x + 64, h / 2, 22, 0, 6.28); g.stroke();
      g.beginPath(); g.arc(x + 64, h / 2, 13, 0, 6.28); g.stroke();
      g.fillStyle = "#2c6b78"; g.beginPath(); g.arc(x + 64, h / 2, 7, 0, 6.28); g.fill();
      // side chevrons
      g.strokeStyle = "rgba(210,166,76,0.75)"; g.lineWidth = 2;
      for (const sx of [x + 26, x + 102]) {
        g.beginPath(); g.moveTo(sx - 8, 12); g.lineTo(sx + 8, h / 2); g.lineTo(sx - 8, h - 12); g.stroke();
      }
    }
  });

  // Door / lattice facade bay (high detail: transom, four diamond-lattice leaves, skirt panels).
  const facadeCache = new Map();
  function facadeMaterial(bays) {
    if (facadeCache.has(bays)) return facadeCache.get(bays);
    const tex = canvasTex(256, 256, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, "#5c1913"); grd.addColorStop(1, "#43120e");
      g.fillStyle = grd; g.fillRect(0, 0, w, h);
      const gold = "rgba(214,172,84,";
      // outer frame
      g.strokeStyle = gold + "0.95)"; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
      // transom lattice (top band)
      g.fillStyle = "rgba(40,10,8,0.6)"; g.fillRect(8, 8, w - 16, 34);
      g.strokeStyle = gold + "0.7)"; g.lineWidth = 1.4;
      for (let x = 12; x < w - 8; x += 12) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x + 20, 40); g.stroke(); g.beginPath(); g.moveTo(x + 20, 10); g.lineTo(x, 40); g.stroke(); }
      g.strokeStyle = gold + "0.9)"; g.lineWidth = 3; g.strokeRect(8, 8, w - 16, 34);
      // four door leaves
      const leafW = (w - 24) / 4, top = 52, bot = h - 14;
      for (let i = 0; i < 4; i++) {
        const x = 12 + i * leafW;
        g.strokeStyle = gold + "0.85)"; g.lineWidth = 2.2; g.strokeRect(x + 2, top, leafW - 4, bot - top);
        // lattice window (upper 62%)
        const wy = top + 6, wh = (bot - top) * 0.6;
        g.fillStyle = "rgba(28,8,6,0.55)"; g.fillRect(x + 6, wy, leafW - 12, wh);
        g.save();
        g.beginPath(); g.rect(x + 6, wy, leafW - 12, wh); g.clip();
        g.strokeStyle = gold + "0.62)"; g.lineWidth = 1.3;
        const step = 9;
        for (let k = -wh; k < leafW + wh; k += step) {
          g.beginPath(); g.moveTo(x + 6 + k, wy); g.lineTo(x + 6 + k + wh, wy + wh); g.stroke();
          g.beginPath(); g.moveTo(x + 6 + k, wy + wh); g.lineTo(x + 6 + k + wh, wy); g.stroke();
        }
        g.restore();
        g.strokeStyle = gold + "0.75)"; g.lineWidth = 1.6; g.strokeRect(x + 6, wy, leafW - 12, wh);
        // skirt panel
        const sy = wy + wh + 8;
        g.strokeStyle = gold + "0.6)"; g.lineWidth = 1.4; g.strokeRect(x + 7, sy, leafW - 14, bot - sy - 5);
        g.strokeStyle = "rgba(200,150,66,0.5)"; g.lineWidth = 1.2;
        g.beginPath(); g.arc(x + leafW / 2, (sy + bot - 5) / 2, Math.min(leafW, bot - sy) * 0.26, 0, 6.28); g.stroke();
      }
      // sill
      g.fillStyle = "rgba(110,78,30,0.9)"; g.fillRect(0, h - 10, w, 8);
    });
    tex.repeat.set(Math.max(1, bays), 1);
    const m = new THREE.MeshStandardMaterial({
      map: tex, roughness: 0.82, metalness: 0.02, side: THREE.DoubleSide,
      emissive: new THREE.Color(SNOW ? 0xffb066 : 0x6a3a1a),
      emissiveMap: tex, emissiveIntensity: SNOW ? 0.5 : 0.12,
    });
    facadeCache.set(bays, m);
    return m;
  }

  // Gate door with rows of gilded studs.
  const doorStudTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = "#571510"; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(30,8,6,0.6)"; g.lineWidth = 2;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) {
      const x = 18 + c * 28 + (r % 2 ? 0 : 4), y = 18 + r * 26;
      const rg = g.createRadialGradient(x - 2, y - 2, 0, x, y, 7);
      rg.addColorStop(0, "#f4d27c"); rg.addColorStop(0.6, "#c99b3e"); rg.addColorStop(1, "#6d4c18");
      g.fillStyle = rg; g.beginPath(); g.arc(x, y, 6.5, 0, 6.28); g.fill();
    }
  });
  const doorStudMat = new THREE.MeshStandardMaterial({ map: doorStudTex, roughness: 0.6, metalness: 0.25 });

  // Name plaque material cache.
  const plaqueCache = new Map();
  function plaqueMaterial(text) {
    if (plaqueCache.has(text)) return plaqueCache.get(text);
    const tex = canvasTex(512, 144, (g, w, h) => {
      g.fillStyle = "#0e2038"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "#c99f43"; g.lineWidth = 9; g.strokeRect(7, 7, w - 14, h - 14);
      g.strokeStyle = "#8b6a24"; g.lineWidth = 3; g.strokeRect(18, 18, w - 36, h - 36);
      g.fillStyle = "#e8c56b";
      g.font = "700 84px 'Noto Serif CJK SC', 'Songti SC', serif";
      g.textAlign = "center"; g.textBaseline = "middle";
      g.fillText(text, w / 2, h / 2 + 4);
    });
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, metalness: 0.15 });
    plaqueCache.set(text, m);
    return m;
  }

  // Contact-shadow decal (soft radial dark blob under buildings / platforms).
  const aoTex = canvasTex(128, 128, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h / 2, w * 0.12, w / 2, h / 2, w * 0.5);
    rg.addColorStop(0, "rgba(0,0,0,0.62)");
    rg.addColorStop(0.55, "rgba(0,0,0,0.36)");
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  });
  aoTex.wrapS = aoTex.wrapT = THREE.ClampToEdgeWrapping;

  // ── materials ──────────────────────────────────────────────────────────────
  const std = (color, roughness = 0.86, metalness = 0, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const mats = {
    tiles: SNOW
      ? new THREE.MeshStandardMaterial({ map: snowTileTex, bumpMap: snowTileTex, bumpScale: 0.22, color: 0xffffff, roughness: 0.8, metalness: 0.03, envMapIntensity: 0.4, side: THREE.DoubleSide })
      : new THREE.MeshStandardMaterial({ map: tileTex, bumpMap: tileTex, bumpScale: 0.22, color: 0xffffff, roughness: 0.32, metalness: 0.32, envMapIntensity: 0.9, side: THREE.DoubleSide }),
    ridge: SNOW ? std(0xb98f45, 0.5, 0.22) : std(0xc79a3d, 0.38, 0.35),
    gable: SNOW ? std(0x6e2119, 0.9) : std(0x74221b, 0.9),
    wallRed: SNOW ? std(0x8d2b22, 0.9) : std(0x8f2c22, 0.9),
    wallBrick: new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 0.2, color: 0xffffff, roughness: 0.93 }),
    wallDark: SNOW ? std(0x6d211a, 0.92) : std(0x6f2119, 0.92),
    column: SNOW ? std(0x9c2c1c, 0.6, 0.05) : std(0x9b2c1d, 0.62, 0.05),
    stone: new THREE.MeshStandardMaterial({ map: marbleTex, bumpMap: marbleTex, bumpScale: 0.1, color: SNOW ? 0xffffff : 0xfff8ee, roughness: 0.8, envMapIntensity: 0.3 }),
    stoneDark: new THREE.MeshStandardMaterial({ map: marbleTex, bumpMap: marbleTex, bumpScale: 0.1, color: SNOW ? 0xb9c1cd : 0xb8afa0, roughness: 0.86, envMapIntensity: 0.25 }),
    teal: std(0x1c4550, 0.74),
    gold: std(0xc89a3e, 0.4, 0.35, { envMapIntensity: 1.1 }),
    bronze: std(0x7a6238, 0.42, 0.85, { envMapIntensity: 1.2 }),
    bronzeDark: std(0x4b3d26, 0.5, 0.75, { envMapIntensity: 1.1 }),
    gilded: std(0xd0a343, 0.35, 0.9, { envMapIntensity: 1.3 }),
    lanternRed: new THREE.MeshStandardMaterial({ color: 0xc22a1d, roughness: 0.6, emissive: 0xff5a28, emissiveIntensity: SNOW ? 1.25 : 0.22 }),
    trunk: std(0x3a2d26, 0.95),
    leafA: SNOW ? std(0x3c5a4a, 0.95) : std(0x3c5a3f, 0.95),
    leafB: SNOW ? std(0x4a6c58, 0.95) : std(0x4a6a47, 0.95),
    snowCap: std(0xdde7f2, 0.82),
    crown: SNOW ? std(0x2a4038, 0.95) : std(0x2c452f, 0.95),
    crown2: SNOW ? std(0xdde7f2, 0.82) : std(0x3a5737, 0.95),
    hill: SNOW ? std(0x98a5b5, 0.95) : std(0x364432, 0.97),
    hillRock: SNOW ? std(0x8d99a8, 0.96) : std(0x4a4a44, 0.96),
    context: SNOW ? std(0x515b72, 0.96) : std(0x39363f, 0.96),
    water: SNOW
      ? new THREE.MeshStandardMaterial({ color: 0x2c4258, roughness: 0.35, metalness: 0.1, emissive: 0x182a3c, emissiveIntensity: 0.4 })
      : new THREE.MeshStandardMaterial({ color: 0x213c50, roughness: 0.22, metalness: 0.12, emissive: 0x0d1f2e, emissiveIntensity: 0.55 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x120b0a, roughness: 0.95, side: THREE.DoubleSide }),
    doorStud: doorStudMat,
    ground: new THREE.MeshStandardMaterial({ map: SNOW ? snowGroundTex : pavingTex, bumpMap: SNOW ? snowGroundTex : pavingTex, bumpScale: 0.08, color: 0xffffff, roughness: SNOW ? 0.92 : 0.94 }),
    groundCourt: new THREE.MeshStandardMaterial({ map: SNOW ? snowCourtTex : courtTex, bumpMap: SNOW ? snowCourtTex : courtTex, bumpScale: 0.06, color: SNOW ? 0xffffff : 0xe2d3bd, roughness: 0.94 }),
    outer: new THREE.MeshStandardMaterial({ map: grassTex, bumpMap: grassTex, bumpScale: 0.06, color: 0xffffff, roughness: 0.97 }),
    band: new THREE.MeshStandardMaterial({ map: bandTex, roughness: 0.7, metalness: 0.12 }),
    contactShadow: new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: SNOW ? 0.75 : 0.9, depthWrite: false }),
    snow: new THREE.MeshStandardMaterial({ color: 0xf0f5fc, roughness: 0.85 }),
  };
  const bandMatCache = new Map();
  function bandMaterial(bays) {
    const key = Math.max(2, Math.round(bays));
    if (bandMatCache.has(key)) return bandMatCache.get(key);
    const tex = bandTex.clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(2, Math.round(key * 0.8)), 1);
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, metalness: 0.12, emissive: SNOW ? 0x0a1a1e : 0x000000, emissiveIntensity: SNOW ? 0.25 : 0 });
    bandMatCache.set(key, m);
    return m;
  }
  const matsMuted = {
    ...mats,
    tiles: new THREE.MeshStandardMaterial({ map: SNOW ? snowTileTex : tileTex, bumpMap: SNOW ? snowTileTex : tileTex, bumpScale: 0.18,
      color: SNOW ? 0xd6dee9 : 0x9a9ea4, roughness: SNOW ? 0.8 : 0.62, metalness: SNOW ? 0.03 : 0.15, envMapIntensity: 0.4, side: THREE.DoubleSide }),
    ridge: SNOW ? std(0x6c788a, 0.6, 0.1) : std(0x4d5054, 0.6, 0.1),
    gable: std(0x65261f, 0.9),
    wallRed: std(0x873026, 0.92),
    teal: std(0x2d4750, 0.78),
    column: std(0x8f2c20, 0.68),
  };

  // ── roof geometry (hip / gable-hip / pyramid, concave profile, lifted corners) ──
  const ROOF_PROFILE = 0.6;
  function roofSurfaces({ width, depth, height, ridge, gable = 1, eaveLift = 0.85, segU = 16, segV = 8, profile = ROOF_PROFILE, tileU = 1.65, tileV = 2.0 }) {
    const W = width, D = depth;
    const L = Math.max(0, ridge === undefined ? W - D : ridge);
    const vg = Math.max(0.05, Math.min(1, gable));
    const f = (v) => (1 - profile) * v + profile * v * v;
    const lift = (u, v) => eaveLift * Math.pow(sstep(0.68, 1, Math.abs(u)), 2) * Math.pow(1 - v, 3);
    const pos = [], uv = [], idx = [];
    const addGrid = (nx, ny, fn, uSpan, vLen) => {
      const base = pos.length / 3;
      for (let j = 0; j <= ny; j++) {
        const v = j / ny;
        for (let i = 0; i <= nx; i++) {
          const u = (i / nx) * 2 - 1;
          const p = fn(u, v);
          pos.push(p[0], p[1], p[2]);
          uv.push((((u * 0.5 + 0.5) * uSpan) / tileU), (v * vLen) / tileV);
        }
      }
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
        const a = base + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    };
    for (const s of [1, -1]) {
      addGrid(segU, segV, (u, v) => {
        const vv = Math.min(v, 0.9995);
        const half = vv <= vg ? (W / 2 - (W / 2 - L / 2) * (vv / vg)) : L / 2;
        return [u * half, f(vv) * height + lift(u, vv), s * (D / 2) * (1 - vv)];
      }, W, Math.hypot(D / 2, height));
    }
    for (const s of [1, -1]) {
      addGrid(segU, Math.max(2, Math.round(segV * vg)), (u, v) => {
        const vv = v * vg;
        const half = W / 2 - (W / 2 - L / 2) * (vv / vg);
        return [s * half, f(vv) * height + lift(u, vv), u * (D / 2) * (1 - vv)];
      }, D, Math.hypot(W / 2, height));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  function gableWalls({ width, depth, height, ridge, gable = 1, profile = ROOF_PROFILE }) {
    const W = width, D = depth;
    const L = Math.max(0, ridge === undefined ? W - D : ridge);
    const vg = Math.max(0.05, Math.min(1, gable));
    if (vg >= 0.999) return null;
    const f = (v) => (1 - profile) * v + profile * v * v;
    const zg = (D / 2) * (1 - vg), yg = f(vg) * height;
    const n = 12;
    const pos = [], idx = [];
    for (const sx of [1, -1]) {
      const x = sx * (L / 2 - 0.015);
      const base = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const z = lerp(-zg, zg, i / n);
        const vv = 1 - Math.abs(z) / (D / 2);
        pos.push(x, yg, z);
        pos.push(x, f(vv) * height, z);
      }
      for (let i = 0; i < n; i++) {
        const a = base + i * 2, b = a + 1, c = a + 2, d = a + 3;
        idx.push(a, b, c, b, d, c);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function roofGroup(opts, m) {
    const { width, depth, height, ridge, gable = 1, eaveLift = 0.85, ridgeH = 0.75, ridgeW = 0.85,
      profile = ROOF_PROFILE, beasts = 0, chiwen = true } = opts;
    const g = new THREE.Group();
    const shell = new THREE.Mesh(roofSurfaces({ ...opts }), m.tiles);
    shell.castShadow = true; g.add(shell);
    const W = width, D = depth;
    const L = Math.max(0, ridge === undefined ? W - D : ridge);
    const vg = Math.max(0.05, Math.min(1, gable));
    if (vg < 0.999) {
      const gg = gableWalls({ ...opts });
      if (gg) { const gm = new THREE.Mesh(gg, m.gable); gm.castShadow = true; g.add(gm); }
    }
    if (L > 0.5) {
      const rm = new THREE.Mesh(new THREE.BoxGeometry(L + 0.9, ridgeH, ridgeW), m.ridge);
      rm.position.set(0, height + ridgeH * 0.34, 0); rm.castShadow = true; g.add(rm);
      // ridge-end ornaments (owl-tail dragon heads, simplified)
      for (const s of [1, -1]) {
        const grp = new THREE.Group();
        const upright = new THREE.Mesh(new THREE.BoxGeometry(1.05, ridgeH * 2.0, ridgeW * 1.1), m.ridge);
        upright.position.set(0, ridgeH * 0.6, 0); grp.add(upright);
        const head = new THREE.Mesh(new THREE.BoxGeometry(1.35, ridgeH * 0.85, ridgeW * 1.25), m.ridge);
        head.position.set(-s * 0.25, ridgeH * 1.55, 0); head.rotation.z = s * 0.28; grp.add(head);
        const tail = new THREE.Mesh(new THREE.BoxGeometry(0.5, ridgeH * 1.3, ridgeW), m.ridge);
        tail.position.set(s * 0.55, ridgeH * 1.25, 0); tail.rotation.z = -s * 0.5; grp.add(tail);
        grp.position.set(s * (L / 2 + 0.35), height + ridgeH * 0.35, 0);
        g.add(grp);
      }
    }
    // hip ridges along the corner lines + guardian beasts near the eave corners
    const f = (v) => (1 - profile) * v + profile * v * v;
    const vMax = vg < 0.999 ? vg : 1;
    const n = 6;
    const beastPos = [];
    for (const sx of [1, -1]) for (const sz of [1, -1]) {
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const v = (i / n) * Math.min(0.995, vMax);
        const half = v <= vg ? (W / 2 - (W / 2 - L / 2) * (v / vg)) : L / 2;
        const y = f(v) * height + eaveLift * Math.pow(1 - v, 3) + 0.26;
        pts.push(new THREE.Vector3(sx * half, y, sz * (D / 2) * (1 - v)));
      }
      if (vg < 0.999) pts.push(new THREE.Vector3(sx * (L / 2), height + 0.26, 0));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.15, 5, false), m.ridge);
      g.add(tube);
      if (beasts > 0) {
        for (let k = 0; k < beasts; k++) {
          const v = Math.min(vMax * 0.92, 0.05 + k * 0.032);
          const half = v <= vg ? (W / 2 - (W / 2 - L / 2) * (v / vg)) : L / 2;
          const y = f(v) * height + eaveLift * Math.pow(1 - v, 3) + 0.42;
          beastPos.push([sx * half, y, sz * (D / 2) * (1 - v), 0.9 - k * 0.035]);
        }
      }
    }
    if (beastPos.length) {
      const bg = new THREE.BoxGeometry(0.34, 0.5, 0.26);
      const bm = new THREE.InstancedMesh(bg, m.ridge, beastPos.length);
      const dm = new THREE.Object3D();
      beastPos.forEach((p, i) => {
        dm.position.set(p[0], p[1], p[2]); dm.scale.setScalar(p[3]);
        dm.rotation.set(0, Math.atan2(p[0], p[2]), 0);
        dm.updateMatrix(); bm.setMatrixAt(i, dm.matrix);
      });
      bm.instanceMatrix.needsUpdate = true; g.add(bm);
    }
    if (L < 0.5) {
      const fin = new THREE.Group();
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.35, 1.0, 12), m.ridge);
      seat.position.y = 0.5; fin.add(seat);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), m.ridge);
      ball.position.y = 1.7; fin.add(ball);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3, 10), m.ridge);
      spike.position.y = 2.8; fin.add(spike);
      fin.position.y = height;
      g.add(fin);
    }
    return g;
  }

  function skirtGeometry({ widthOut, depthOut, widthIn, depthIn, height, eaveLift = 0.7, segU = 16, segV = 5, profile = 0.55, tileU = 1.65, tileV = 2.0 }) {
    const pos = [], uv = [], idx = [];
    const f = (v) => (1 - profile) * v + profile * v * v;
    const lift = (u, v) => eaveLift * Math.pow(sstep(0.66, 1, Math.abs(u)), 2) * Math.pow(1 - v, 2);
    const addSide = (s, alongX) => {
      const base = pos.length / 3;
      for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const xh = lerp(widthOut / 2, widthIn / 2, v);
        const zh = lerp(depthOut / 2, depthIn / 2, v);
        for (let i = 0; i <= segU; i++) {
          const u = (i / segU) * 2 - 1;
          if (alongX) pos.push(u * xh, f(v) * height + lift(u, v), s * zh);
          else pos.push(s * xh, f(v) * height + lift(u, v), u * zh);
          uv.push(((u * 0.5 + 0.5) * (alongX ? widthOut : depthOut)) / tileU, (v * 4) / tileV);
        }
      }
      for (let j = 0; j < segV; j++) for (let i = 0; i < segU; i++) {
        const a = base + j * (segU + 1) + i, b = a + 1, c = a + segU + 1, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    };
    addSide(1, true); addSide(-1, true); addSide(1, false); addSide(-1, false);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return geo;
  }

  const COL_GEO = new THREE.CylinderGeometry(1, 1, 1, 10);

  // ── hall builder ───────────────────────────────────────────────────────────
  const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  function makeHall(o) {
    const {
      x = 0, z = 0, y = 0, rotY = 0,
      W, D, wallH, baseH = 1.8, baseW, baseD,
      eave = 1.8, roof = "hip", roofH, roofLift = 0.85, ridge, gable,
      doubleEave = false, lowerH = 2.4, lowerOut = 1.5,
      steps = true, stepDir = 1,
      bays = Math.max(3, Math.round(W / 6)),
      colR = 0.5, facade = true, profile = ROOF_PROFILE,
      M = mats, wallMat = null, plaque = null, brackets = true, ao = true, beasts = null,
    } = o;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const wMat = wallMat || M.wallRed;
    const bw = baseW ?? W + eave * 2 + 2.4;
    const bd = baseD ?? D + eave * 2 + 2.4;
    if (ao) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(bw + 11, bd + 11), mats.contactShadow);
      decal.rotation.x = -Math.PI / 2; decal.position.y = 0.05; decal.renderOrder = 1;
      g.add(decal);
    }
    if (baseH > 0) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(bw, baseH, bd), mats.stone);
      base.position.y = baseH / 2; base.castShadow = true; base.receiveShadow = true; g.add(base);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.3, 0.18, bd + 0.3), mats.stoneDark);
      lip.position.y = baseH - 0.08; g.add(lip);
    }
    if (steps && baseH > 0.4) {
      const sw = Math.min(bw * 0.4, 18);
      const n = Math.max(2, Math.round(baseH / 0.45));
      for (let i = 0; i < n; i++) {
        const sh = (baseH * (n - i)) / n;
        const st = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, 0.52), mats.stone);
        st.position.set(0, sh / 2, stepDir * (bd / 2 + 0.26 + i * 0.52));
        st.castShadow = true; st.receiveShadow = true; g.add(st);
      }
    }
    const bodyH = wallH + (doubleEave ? 2.1 : 0);
    const body = new THREE.Mesh(new THREE.BoxGeometry(W, bodyH, D), wMat);
    body.position.y = baseH + bodyH / 2; body.castShadow = true; body.receiveShadow = true; g.add(body);

    if (facade) {
      const fh = Math.min(wallH * 0.7, bodyH * 0.62);
      const fp = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.95, fh), facadeMaterial(bays));
      fp.position.set(0, baseH + fh * 0.55, D / 2 + 0.07);
      g.add(fp);
    }

    // columns (front + back + sides, instanced)
    const colH = doubleEave ? wallH * 0.62 + 0.8 : bodyH + 0.4;
    const zCol = D / 2 + Math.min(eave * 0.72, 2.0);
    const spanX = W + eave * 0.6;
    const cols = [];
    for (let i = 0; i <= bays; i++) {
      const cx = -spanX / 2 + (spanX * i) / bays;
      cols.push([cx, baseH + colH / 2, zCol]);
      cols.push([cx, baseH + colH / 2, -zCol]);
    }
    const nSide = Math.max(2, Math.round(D / 6.5));
    for (const sx of [1, -1]) for (let i = 1; i < nSide; i++) {
      const cz = -zCol + (2 * zCol * i) / nSide;
      cols.push([sx * (spanX / 2), baseH + colH / 2, cz]);
    }
    const colMesh = new THREE.InstancedMesh(COL_GEO, M.column, cols.length);
    const dum = new THREE.Object3D();
    cols.forEach((c, i) => {
      dum.position.set(c[0], c[1], c[2]);
      dum.scale.set(colR, colH, colR);
      dum.rotation.set(0, 0, 0);
      dum.updateMatrix();
      colMesh.setMatrixAt(i, dum.matrix);
    });
    colMesh.instanceMatrix.needsUpdate = true;
    colMesh.castShadow = true;
    g.add(colMesh);

    // painted lintel band + gold trim
    const bandW = W + eave * 1.3, bandD = D + eave * 1.3;
    const bandY = baseH + bodyH + 0.5;
    const bandMat = M === mats ? bandMaterial(bays) : M.teal;
    const band = new THREE.Mesh(new THREE.BoxGeometry(bandW, 1.0, bandD), bandMat);
    band.position.y = bandY; band.castShadow = true; g.add(band);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(bandW + 0.28, 0.2, bandD + 0.28), M.gold);
    trim.position.y = bandY + 0.58; g.add(trim);

    // bracket sets under the eave on all four sides (instanced blocks + arms)
    if (brackets) {
      const per = 2.3;
      const nF = Math.max(3, Math.round(bandW / per));
      const nS = Math.max(2, Math.round(bandD / per));
      const pos = [];
      for (let i = 0; i < nF; i++) {
        const t = (i + 0.5) / nF - 0.5;
        pos.push([t * (bandW - 0.9), bandD / 2 - 0.28, 0]);
        pos.push([t * (bandW - 0.9), -bandD / 2 + 0.28, 0]);
      }
      for (let i = 0; i < nS; i++) {
        const t = (i + 0.5) / nS - 0.5;
        pos.push([bandW / 2 - 0.28, t * (bandD - 0.9), Math.PI / 2]);
        pos.push([-bandW / 2 + 0.28, t * (bandD - 0.9), Math.PI / 2]);
      }
      const by = bandY - 0.92;
      const blockMesh = new THREE.InstancedMesh(UNIT_BOX, M.teal, pos.length);
      const armMesh = new THREE.InstancedMesh(UNIT_BOX, M.teal, pos.length * 2);
      const dm = new THREE.Object3D();
      pos.forEach((p, i) => {
        dm.position.set(p[0], by, p[1]); dm.rotation.set(0, p[2], 0);
        dm.scale.set(0.55, 0.5, 0.55); dm.updateMatrix(); blockMesh.setMatrixAt(i, dm.matrix);
        dm.position.set(p[0], by + 0.3, p[1]); dm.scale.set(1.12, 0.24, 0.32);
        dm.updateMatrix(); armMesh.setMatrixAt(i * 2, dm.matrix);
        dm.position.set(p[0], by + 0.52, p[1]); dm.scale.set(0.32, 0.22, 1.5);
        dm.updateMatrix(); armMesh.setMatrixAt(i * 2 + 1, dm.matrix);
      });
      blockMesh.instanceMatrix.needsUpdate = true; armMesh.instanceMatrix.needsUpdate = true;
      g.add(blockMesh, armMesh);
    }

    // lower eave skirt for double-eave halls
    if (doubleEave) {
      const lowerY = baseH + wallH * 0.58;
      const outW = W + 2 * eave + 2 * lowerOut, outD = D + 2 * eave + 2 * lowerOut;
      const sg = skirtGeometry({ widthOut: outW, depthOut: outD, widthIn: W + 0.02, depthIn: D + 0.02, height: lowerH + 0.5, eaveLift: roofLift * 0.8, tileU: 1.35, tileV: 2.0 });
      const sm = new THREE.Mesh(sg, M.tiles);
      sm.position.y = lowerY; sm.castShadow = true; g.add(sm);
      const lb = new THREE.Mesh(new THREE.BoxGeometry(outW - 2.6, 0.7, outD - 2.6), bandMat);
      lb.position.y = lowerY - 0.42; g.add(lb);
    }

    // top roof
    const rW = W + 2 * eave, rD = D + 2 * eave;
    let gb = gable, rgL = ridge;
    if (roof === "pyramid") { gb = 1; rgL = 0; }
    else if (roof === "xieshan") { gb = gb ?? 0.55; rgL = rgL ?? Math.max(0, rW - rD * 0.62); }
    else { gb = 1; rgL = rgL ?? Math.max(0, rW - rD * 0.96); }
    const rH = roofH ?? (roof === "pyramid" ? rW * 0.56 : rD * 0.4);
    const beastN = beasts !== null ? beasts : (M === mats && roof !== "pyramid" && W >= 24 ? Math.max(3, Math.min(9, Math.round(D / 4.2))) : 0);
    const topY = baseH + bodyH + 1.22;
    const rgp = roofGroup({ width: rW, depth: rD, height: rH, ridge: rgL, gable: gb, eaveLift: roofLift, profile, beasts: beastN }, M);
    rgp.position.y = topY;
    g.add(rgp);

    // name plaque under the upper eave, facing local +z
    if (plaque) {
      const pw = Math.min(4.8, Math.max(2.2, W * 0.13)), ph = pw * 0.29;
      const py = baseH + bodyH - 0.92;
      const pz = D / 2 + eave * 0.5 + 0.12;
      const back = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.2, ph + 0.2, 0.1), M.gold);
      back.position.set(0, py, pz - 0.06); g.add(back);
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), plaqueMaterial(plaque));
      pm.position.set(0, py, pz); g.add(pm);
    }
    return g;
  }

  // ── stone platforms / stairs ───────────────────────────────────────────────
  function platformTiers({ x = 0, z = 0, tiers, rail = true, y = 0 }) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    let y0 = 0; const tops = [];
    const first = tiers[0];
    if (first) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(first.W + 18, first.D + 18), mats.contactShadow);
      decal.rotation.x = -Math.PI / 2; decal.position.y = 0.06; decal.renderOrder = 1; g.add(decal);
    }
    for (const t of tiers) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(t.W, t.h, t.D), mats.stone);
      m.position.y = y0 + t.h / 2; m.castShadow = true; m.receiveShadow = true; g.add(m);
      const lip = new THREE.Mesh(new THREE.BoxGeometry(t.W + 0.4, 0.16, t.D + 0.4), mats.stoneDark);
      lip.position.y = y0 + t.h - 0.07; g.add(lip);
      y0 += t.h; tops.push({ W: t.W, D: t.D, y: y0 });
    }
    if (rail) {
      const posts = [];
      const spouts = [];
      for (const s of tops) {
        const inset = 0.6, hw = s.W / 2 - inset, hd = s.D / 2 - inset;
        for (const [dx, dz, len, horiz] of [[0, 1, s.W, true], [0, -1, s.W, true], [1, 0, s.D, false], [-1, 0, s.D, false]]) {
          const rw = horiz ? len : 0.28, rd = horiz ? 0.28 : len;
          const railM = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.22, horiz ? 0.28 : rd), mats.stone);
          railM.position.set(dx ? dx * hw : 0, s.y + 0.98, dz ? dz * hd : 0); g.add(railM);
          const pan = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : 0.14, 0.58, horiz ? 0.14 : len), mats.stoneDark);
          pan.position.set(dx ? dx * hw : 0, s.y + 0.58, dz ? dz * hd : 0); g.add(pan);
        }
        for (const sx of [1, -1]) for (const sz of [1, -1]) posts.push([sx * hw, s.y + 0.86, sz * hd]);
        const nx = Math.max(2, Math.round(s.W / 4.5));
        for (let i = 1; i < nx; i++) for (const sz of [1, -1]) posts.push([-hw + (2 * hw * i) / nx, s.y + 0.86, sz * hd]);
        const nz = Math.max(2, Math.round(s.D / 4.5));
        for (let i = 1; i < nz; i++) for (const sx of [1, -1]) posts.push([sx * hw, s.y + 0.86, -hd + (2 * hd * i) / nz]);
        // marble balustrade posts with lotus finials
        const pm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 1.1, 0.34), mats.stone, posts.length);
        const capM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 8, 6), mats.stone, posts.length);
        const dd = new THREE.Object3D();
        posts.forEach((p, i) => {
          dd.position.set(p[0], p[1], p[2]); dd.updateMatrix(); pm.setMatrixAt(i, dd.matrix);
          dd.position.set(p[0], p[1] + 0.62, p[2]); dd.updateMatrix(); capM.setMatrixAt(i, dd.matrix);
        });
        pm.instanceMatrix.needsUpdate = true; capM.instanceMatrix.needsUpdate = true;
        g.add(pm, capM);
        // corner drain spouts along each tier edge
        for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
          const len = dx ? s.D : s.W;
          const n = Math.max(2, Math.round(len / 7.5));
          for (let i = 0; i < n; i++) {
            const f = (i + 0.5) / n - 0.5;
            if (dx) spouts.push([dx * (s.W / 2 + 0.22), s.y - 0.55, f * len, 0.62, 0.28, 0.34]);
            else spouts.push([f * len, s.y - 0.55, dz * (s.D / 2 + 0.22), 0.34, 0.28, 0.62]);
          }
        }
      }
      const spM = new THREE.InstancedMesh(UNIT_BOX, mats.stone, spouts.length);
      const d2 = new THREE.Object3D();
      spouts.forEach((p, i) => {
        d2.position.set(p[0], p[1], p[2]); d2.scale.set(p[3], p[4], p[5]);
        d2.updateMatrix(); spM.setMatrixAt(i, d2.matrix);
      });
      spM.instanceMatrix.needsUpdate = true; g.add(spM);
    }
    return g;
  }

  function stairsRun({ x = 0, z = 0, width, height, stepDir = 1, rotY = 0, run = null }) {
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    const r = run ?? Math.max(2.5, height * 2.1);
    const n = Math.max(3, Math.round(height / 0.4));
    for (let i = 0; i < n; i++) {
      const sh = (height * (n - i)) / n;
      const sd = r / n;
      const m = new THREE.Mesh(new THREE.BoxGeometry(width, sh, sd + 0.02), mats.stone);
      m.position.set(0, sh / 2, stepDir * (r / n) * (i + 0.5));
      m.castShadow = true; m.receiveShadow = true; g.add(m);
    }
    return g;
  }

  // ── assemble ───────────────────────────────────────────────────────────────
  const root = new THREE.Group();
  const extraLights = [];

  // 1) land, moat, palace courtyards
  {
    const land = new THREE.Shape();
    land.moveTo(-660, -760); land.lineTo(660, -760); land.lineTo(660, 760); land.lineTo(-660, 760); land.closePath();
    const moatHole = new THREE.Path();
    moatHole.moveTo(-392, -496); moatHole.lineTo(-392, 496); moatHole.lineTo(392, 496); moatHole.lineTo(392, -496); moatHole.closePath();
    land.holes.push(moatHole);
    const landGeo = new THREE.ShapeGeometry(land);
    const landMesh = new THREE.Mesh(landGeo, mats.outer);
    landMesh.rotation.x = -Math.PI / 2;
    landMesh.position.y = 0;
    landMesh.receiveShadow = true;
    root.add(landMesh);

    // water plane slightly below the land, fills the moat hole
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1700), mats.water);
    water.rotation.x = -Math.PI / 2; water.position.y = -1.1;
    root.add(water);

    // inner palace ground (inside the walls) — slightly different paving
    const inner = new THREE.Mesh(new THREE.PlaneGeometry(748, 956), mats.groundCourt);
    inner.rotation.x = -Math.PI / 2; inner.position.y = 0.02;
    inner.receiveShadow = true;
    root.add(inner);

    // central imperial pathway — lighter stone strip along the axis
    const pathMat = mats.stone.clone();
    pathMat.color = new THREE.Color(SNOW ? 0xe6edf6 : 0xe2d4bd);
    pathMat.roughness = 0.86;
    const pathRanges = [[514, 362, 8], [341, 206, 10], [22, -7, 7], [-30, -74, 6], [-230, -241, 6], [-244, -336, 4.5], [-394, -472, 5]];
    for (const [z1, z2, w] of pathRanges) {
      const len = Math.abs(z1 - z2), cz = (z1 + z2) / 2;
      const seg = new THREE.Mesh(new THREE.PlaneGeometry(w, len), pathMat);
      seg.rotation.x = -Math.PI / 2; seg.position.set(0, 0.06, cz);
      seg.receiveShadow = true;
      root.add(seg);
    }
  }

  // 2) city walls + gates
  const WALL_H = 10.5, WALL_T = 7.5;
  function wallRun(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1), cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const horiz = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : WALL_T, WALL_H, horiz ? WALL_T : len), mats.wallBrick);
    m.position.set(cx, WALL_H / 2, cz); m.castShadow = true; m.receiveShadow = true; root.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(horiz ? len : WALL_T + 0.8, 0.55, horiz ? WALL_T + 0.8 : len), mats.wallDark);
    cap.position.set(cx, WALL_H + 0.28, cz); root.add(cap);
    // crenellation along the top
    const step = 4.4, n = Math.floor(len / step);
    const cg = new THREE.BoxGeometry(horiz ? 1.7 : WALL_T * 0.6, 0.95, horiz ? WALL_T * 0.6 : 1.7);
    const im = new THREE.InstancedMesh(cg, mats.wallBrick, n);
    const dd = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const f = (i + 0.5) / n;
      dd.position.set(x1 + (x2 - x1) * f, WALL_H + 1.0, z1 + (z2 - z1) * f);
      dd.updateMatrix(); im.setMatrixAt(i, dd.matrix);
    }
    im.instanceMatrix.needsUpdate = true;
    root.add(im);
  }
  wallRun(-376.5, 480.5, -64, 480.5); wallRun(64, 480.5, 376.5, 480.5);
  wallRun(-376.5, -480.5, -42, -480.5); wallRun(42, -480.5, 376.5, -480.5);
  wallRun(-376.5, -480.5, -376.5, 480.5); wallRun(376.5, -480.5, 376.5, 480.5);

  // 3) corner towers (simplified triple-eave cross-ridge)
  function cornerTower(cx, cz) {
    const g = new THREE.Group();
    g.position.set(cx, 0, cz);
    const base = new THREE.Mesh(new THREE.BoxGeometry(26, WALL_H + 1.5, 26), mats.wallBrick);
    base.position.y = (WALL_H + 1.5) / 2; base.castShadow = true; g.add(base);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(27.4, 0.7, 27.4), mats.stoneDark);
    cap.position.y = WALL_H + 1.7; g.add(cap);
    const body = new THREE.Mesh(new THREE.BoxGeometry(11, 7.5, 11), mats.wallRed);
    body.position.y = WALL_H + 1.5 + 3.75; body.castShadow = true; g.add(body);
    // lower cross roof: two intersecting xieshan roofs
    for (const rot of [0, Math.PI / 2]) {
      const r = roofGroup({ width: 27, depth: 11, height: 4.2, ridge: 14, gable: 0.55, eaveLift: 0.9 }, mats);
      r.position.y = WALL_H + 1.5 + 6.6; r.rotation.y = rot; g.add(r);
    }
    const mid = new THREE.Mesh(new THREE.BoxGeometry(7.5, 4.2, 7.5), mats.wallRed);
    mid.position.y = WALL_H + 1.5 + 11.4; mid.castShadow = true; g.add(mid);
    for (const rot of [0, Math.PI / 2]) {
      const r = roofGroup({ width: 18, depth: 8.2, height: 3.4, ridge: 9, gable: 0.55, eaveLift: 0.8 }, mats);
      r.position.y = WALL_H + 1.5 + 12.7; r.rotation.y = rot; g.add(r);
    }
    const top = roofGroup({ width: 9.5, depth: 9.5, height: 4.4, ridge: 0, gable: 1, eaveLift: 0.8 }, mats);
    top.position.y = WALL_H + 1.5 + 15.4; g.add(top);
    root.add(g);
  }
  cornerTower(-372, -476); cornerTower(372, -476); cornerTower(372, 476); cornerTower(-372, 476);

  // 4) Meridian Gate (Wumen) — U-shaped platform, main tower + wings + corner pavilions
  {
    const gateMat = mats.wallBrick;
    const mainBlock = new THREE.Mesh(new THREE.BoxGeometry(124, 12, 34), gateMat);
    mainBlock.position.set(0, 6, 497); mainBlock.castShadow = true; mainBlock.receiveShadow = true; root.add(mainBlock);
    const mainCap = new THREE.Mesh(new THREE.BoxGeometry(125.6, 0.7, 35.6), mats.stoneDark);
    mainCap.position.set(0, 12.35, 497); root.add(mainCap);
    for (const sx of [1, -1]) {
      const wing = new THREE.Mesh(new THREE.BoxGeometry(12, 12, 62), gateMat);
      wing.position.set(sx * 56, 6, 544); wing.castShadow = true; wing.receiveShadow = true; root.add(wing);
      const wcap = new THREE.Mesh(new THREE.BoxGeometry(13, 0.7, 63), mats.stoneDark);
      wcap.position.set(sx * 56, 12.35, 544); root.add(wcap);
      // long gallery hall along each wing
      root.add(makeHall({ x: sx * 56, z: 543, y: 12.6, rotY: Math.PI / 2, W: 34, D: 8, wallH: 5.6, baseH: 0.5, eave: 1.2, roof: "xieshan", roofH: 3.4, bays: 7, steps: false, colR: 0.32 }));
      // corner pavilions (double-eave pyramids) at both ends of each wing
      for (const pz of [576, 516]) {
        root.add(makeHall({ x: sx * 56, z: pz, y: 12.6, W: 8.5, D: 8.5, wallH: 4.6, baseH: 0.45, eave: 1.25, roof: "pyramid", roofH: 4.4, doubleEave: true, lowerH: 1.6, lowerOut: 0.9, bays: 3, steps: false, colR: 0.28 }));
      }
    }
    // main tower (double-eave hip roof, nine bays)
    root.add(makeHall({ x: 0, z: 497, y: 12.6, W: 56, D: 15, wallH: 7.2, baseH: 1.0, eave: 2.2, roof: "hip", roofH: 7.2, doubleEave: true, lowerH: 2.3, lowerOut: 1.7, bays: 9, steps: false, colR: 0.42 , plaque: "午门" }));
    // south gate arches (dark openings) on the main block face
    const arch = (w, h) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2);
      s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
      s.lineTo(w / 2, 0); s.closePath();
      return new THREE.ShapeGeometry(s, 12);
    };
    for (const [ax, aw, ah] of [[0, 6.4, 8.6], [-15, 4.6, 6.6], [15, 4.6, 6.6]]) {
      const m = new THREE.Mesh(arch(aw, ah), mats.doorStud);
      m.position.set(ax, 1.2, 514.05); root.add(m);
    }
    // crenellation on main block south edge
    const n = 28, cg = new THREE.BoxGeometry(1.8, 1.0, 1.6);
    const im = new THREE.InstancedMesh(cg, gateMat, n);
    const dd = new THREE.Object3D();
    for (let i = 0; i < n; i++) { dd.position.set(-60 + (120 * (i + 0.5)) / n, 13.0, 513.4); dd.updateMatrix(); im.setMatrixAt(i, dd.matrix); }
    im.instanceMatrix.needsUpdate = true; root.add(im);
  }

  // 5) Inner Golden Water River + five bridges
  {
    const zc = (x) => 414 + 4.5 * Math.sin(x / 26) + 2 * Math.sin(x / 9 + 1);
    const halfW = 5.6;
    const shape = new THREE.Shape();
    const N = 48;
    for (let i = 0; i <= N; i++) { const x = -98 + (196 * i) / N; const z = zc(x) + halfW; if (i === 0) shape.moveTo(x, -z); else shape.lineTo(x, -z); }
    for (let i = N; i >= 0; i--) { const x = -98 + (196 * i) / N; const z = zc(x) - halfW; shape.lineTo(x, -z); }
    shape.closePath();
    const river = new THREE.Mesh(new THREE.ShapeGeometry(shape), mats.water);
    river.rotation.x = -Math.PI / 2; river.position.y = 0.09;
    root.add(river);
    // five arched bridges (centre widest)
    const archDeck = (s, L) => 0.5 + 1.35 * Math.cos((s / L) * Math.PI);
    for (const [bx, bw] of [[0, 8.4], [-10.5, 4.8], [10.5, 4.8], [-20, 4.4], [20, 4.4]]) {
      const z0 = zc(bx);
      const L = halfW * 2 + 7.2;
      const sh = new THREE.Shape();
      const N = 16;
      for (let i = 0; i <= N; i++) { const s = -L / 2 + (L * i) / N; const y = archDeck(s, L); if (i === 0) sh.moveTo(s, y); else sh.lineTo(s, y); }
      for (let i = N; i >= 0; i--) { const s = -L / 2 + (L * i) / N; sh.lineTo(s, archDeck(s, L) - 0.42); }
      sh.closePath();
      const geo = new THREE.ExtrudeGeometry(sh, { depth: bw, bevelEnabled: false, curveSegments: 6 });
      geo.rotateY(Math.PI / 2);
      geo.translate(bx - bw / 2, 0, z0);
      // shape x maps to -world z: mirror so deck ends sit at z0 ± L/2 (symmetric, fine)
      const deck = new THREE.Mesh(geo, mats.stone);
      deck.castShadow = true; deck.receiveShadow = true; root.add(deck);
      // side balustrade rails follow the arch + posts
      for (const sx of [1, -1]) {
        const pts = [];
        for (let i = 0; i <= 8; i++) { const s = -L / 2 + (L * i) / 8; pts.push(new THREE.Vector3(bx + sx * (bw / 2 - 0.14), archDeck(s, L) + 0.78, z0 + s)); }
        const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.1, 5, false), mats.stone);
        root.add(rail);
        for (let i = 0; i <= 6; i++) {
          const s = -L / 2 + (L * i) / 6;
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.95, 0.24), mats.stone);
          post.position.set(bx + sx * (bw / 2 - 0.14), archDeck(s, L) + 0.38, z0 + s);
          root.add(post);
        }
      }
    }
  }

  // 6) Gate of Supreme Harmony (Taihemen) + flanking galleries
  root.add(makeHall({ x: 0, z: 352, W: 44, D: 15, wallH: 8.2, baseH: 3.2, eave: 2.2, roof: "xieshan", roofH: 7.0, doubleEave: true, lowerH: 2.4, lowerOut: 1.7, bays: 9, colR: 0.5, steps: true , plaque: "太和门" }));
  // Zhaode / Zhendu gates flanking Taihemen
  for (const sx of [1, -1]) {
    root.add(makeHall({ x: sx * 58, z: 352, rotY: sx > 0 ? -Math.PI / 2 : Math.PI / 2, W: 18, D: 9, wallH: 5.4, baseH: 1.5, eave: 1.5, roof: "xieshan", roofH: 4.0, bays: 5, colR: 0.32, steps: true, plaque: sx > 0 ? "昭德门" : "贞度门", M: matsMuted }));
    const wing = new THREE.Mesh(new THREE.BoxGeometry(26, 5.0, 1.5), mats.wallRed);
    wing.position.set(sx * 82, 2.5, 356); wing.castShadow = true; root.add(wing);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 2.4), mats.wallDark);
    cap.position.set(sx * 82, 5.45, 356); root.add(cap);
  }
  // side galleries + Tiren / Hongyi pavilions along the Hall of Supreme Harmony plaza (east / west)
  for (const sx of [1, -1]) {
    root.add(makeHall({ x: sx * 96, z: 304, rotY: Math.PI / 2, W: 74, D: 10, wallH: 5.6, baseH: 1.4, eave: 1.4, roof: "xieshan", roofH: 3.8, bays: 14, colR: 0.34, steps: false, facade: false, M: matsMuted }));
    root.add(makeHall({ x: sx * 96, z: 246, rotY: sx > 0 ? -Math.PI / 2 : Math.PI / 2, W: 28, D: 16, wallH: 8.6, baseH: 3.0, eave: 2.2, roof: "hip", roofH: 6.6, doubleEave: true, lowerH: 2.3, lowerOut: 1.7, bays: 7, colR: 0.5, steps: true, plaque: sx > 0 ? "体仁阁" : "弘义阁" }));
  }

  // 7) three-tier marble terrace (Santai) + three great halls
  const SANTAI_Z = 114;
  root.add(platformTiers({
    x: 0, z: SANTAI_Z, rail: true,
    tiers: [{ W: 142, D: 178, h: 2.7 }, { W: 134, D: 170, h: 2.7 }, { W: 126, D: 162, h: 2.7 }],
  }));
  // stairs: south (front), north, east/west side stairs
  root.add(stairsRun({ x: 0, z: SANTAI_Z + 89, width: 26, height: 8.1, stepDir: 1 }));
  root.add(stairsRun({ x: 0, z: SANTAI_Z - 89, width: 16, height: 8.1, stepDir: -1 }));
  for (const sx of [1, -1]) root.add(stairsRun({ x: sx * 63, z: 168, width: 8, height: 8.1, stepDir: 1, rotY: Math.PI / 2 }));
  // main halls on the terrace
  root.add(makeHall({ x: 0, z: 168, y: 8.1, W: 64, D: 34, wallH: 9.6, baseH: 2.0, eave: 3.0, roof: "hip", roofH: 9.2, doubleEave: true, lowerH: 2.9, lowerOut: 2.2, bays: 11, colR: 0.6, steps: true , plaque: "太和殿" }));
  root.add(makeHall({ x: 0, z: 112, y: 8.1, W: 23, D: 23, wallH: 6.6, baseH: 1.2, eave: 2.2, roof: "pyramid", roofH: 8.6, doubleEave: true, lowerH: 2.0, lowerOut: 1.6, bays: 5, colR: 0.5, steps: false , plaque: "中和殿" }));
  root.add(makeHall({ x: 0, z: 57, y: 8.1, W: 48, D: 24, wallH: 8.4, baseH: 1.6, eave: 2.6, roof: "xieshan", roofH: 7.4, doubleEave: true, lowerH: 2.4, lowerOut: 1.9, bays: 9, colR: 0.52, steps: true , plaque: "保和殿" }));

  // 8) Qianqingmen + inner-palace terrace + the three rear palaces
  root.add(makeHall({ x: 0, z: -18, W: 30, D: 11, wallH: 6.4, baseH: 2.2, eave: 1.8, roof: "xieshan", roofH: 4.8, bays: 5, colR: 0.42, steps: true , plaque: "乾清门" }));
  for (const sx of [1, -1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(56, 5.5, 1.6), mats.wallRed);
    w.position.set(sx * 44, 2.75, -14); w.castShadow = true; root.add(w);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(56, 0.9, 2.4), mats.wallDark);
    cap.position.set(sx * 44, 5.85, -14); root.add(cap);
  }
  root.add(platformTiers({ x: 0, z: -152, rail: true, tiers: [{ W: 76, D: 150, h: 2.6 }] }));
  root.add(stairsRun({ x: 0, z: -77, width: 16, height: 2.6, stepDir: 1 }));
  root.add(stairsRun({ x: 0, z: -227, width: 12, height: 2.6, stepDir: -1 }));
  root.add(makeHall({ x: 0, z: -98, y: 2.6, W: 44, D: 20, wallH: 8.4, baseH: 1.4, eave: 2.2, roof: "hip", roofH: 7.0, doubleEave: true, lowerH: 2.3, lowerOut: 1.7, bays: 9, colR: 0.52, steps: true , plaque: "乾清宫" }));
  root.add(makeHall({ x: 0, z: -152, y: 2.6, W: 15, D: 15, wallH: 5.0, baseH: 0.9, eave: 1.6, roof: "pyramid", roofH: 5.8, bays: 3, colR: 0.4, steps: false , plaque: "交泰殿" }));
  root.add(makeHall({ x: 0, z: -204, y: 2.6, W: 42, D: 19, wallH: 8.0, baseH: 1.3, eave: 2.1, roof: "hip", roofH: 6.6, doubleEave: true, lowerH: 2.2, lowerOut: 1.6, bays: 9, colR: 0.5, steps: true , plaque: "坤宁宫" }));
  // side galleries of the rear courtyard
  for (const sx of [1, -1]) {
    root.add(makeHall({ x: sx * 62, z: -152, rotY: Math.PI / 2, W: 104, D: 9, wallH: 5.2, baseH: 1.2, eave: 1.3, roof: "xieshan", roofH: 3.2, bays: 20, colR: 0.32, steps: false, facade: false }));
  }

  // Kunningmen (gate between the rear palaces and the Imperial Garden)
  root.add(makeHall({ x: 0, z: -234.5, W: 17, D: 7.5, wallH: 4.8, baseH: 1.2, eave: 1.4, roof: "xieshan", roofH: 3.6, bays: 3, colR: 0.3, steps: true, plaque: "坤宁门" }));

  // 9) Imperial Garden: trees, pavilions, Qin'an Hall
  root.add(makeHall({ x: 0, z: -290, W: 28, D: 14, wallH: 5.8, baseH: 1.8, eave: 1.8, roof: "xieshan", roofH: 5.2, doubleEave: true, lowerH: 2.0, lowerOut: 1.3, bays: 5, colR: 0.4 , plaque: "钦安殿" }));
  for (const sx of [1, -1]) {
    root.add(makeHall({ x: sx * 34, z: -268, W: 11, D: 11, wallH: 4.2, baseH: 1.8, eave: 1.3, roof: "pyramid", roofH: 4.6, doubleEave: true, lowerH: 1.5, lowerOut: 0.9, bays: 3, colR: 0.32, steps: true, stepDir: 1 }));
    root.add(makeHall({ x: sx * 34, z: -318, W: 11, D: 11, wallH: 4.2, baseH: 1.8, eave: 1.3, roof: "pyramid", roofH: 4.6, doubleEave: true, lowerH: 1.5, lowerOut: 0.9, bays: 3, colR: 0.32, steps: true, stepDir: 1 }));
  }
  // Dui-xiu rockery + Yujing Pavilion (north-east corner of the garden)
  {
    const rndR = mulberry32(0x771c);
    for (let i = 0; i < 12; i++) {
      const rock = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mats.hillRock);
      const ang = rndR() * 6.28, rad = rndR() * 5.2;
      const sc = 2.4 + rndR() * 2.6 - rad * 0.12;
      rock.position.set(46 + Math.cos(ang) * rad, 1.2 + rndR() * 5.0 * (1 - rad / 8), -322 + Math.sin(ang) * rad * 0.8);
      rock.scale.set(sc, sc * (0.8 + rndR() * 0.5), sc * 0.9);
      rock.rotation.set(rndR() * 3, rndR() * 3, rndR() * 3);
      rock.castShadow = true; root.add(rock);
      if (SNOW) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5, 0, 6.28, 0, 1.2), mats.snowCap);
        cap.position.copy(rock.position); cap.position.y += sc * 0.55;
        cap.scale.set(sc * 0.84, sc * 0.3, sc * 0.78);
        root.add(cap);
      }
    }
    root.add(makeHall({ x: 46, z: -323, y: 9.2, W: 5.6, D: 5.6, wallH: 3.2, baseH: 0.5, eave: 1.0, roof: "pyramid", roofH: 3.8, doubleEave: true, lowerH: 1.2, lowerOut: 0.7, bays: 3, colR: 0.18, steps: false, brackets: false, ao: false }));
  }
  // garden walls
  for (const [wx, wz, wl, hz] of [[0, -242, 140, 1], [0, -338, 140, 1], [-70, -290, 96, 0], [70, -290, 96, 0]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(hz ? wl : 1.5, 4.6, hz ? 1.5 : wl), mats.wallRed);
    m.position.set(wx, 2.3, wz); m.castShadow = true; root.add(m);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(hz ? wl : 2.3, 0.8, hz ? 2.3 : wl), mats.tiles);
    cap.position.set(wx, 4.95, wz); root.add(cap);
  }

  // 9b) Shunzhenmen & north strip between the Imperial Garden and Shenwumen
  {
    root.add(makeHall({ x: 0, z: -382, W: 22, D: 9, wallH: 5.0, baseH: 1.4, eave: 1.5, roof: "xieshan", roofH: 4.0, bays: 5, colR: 0.34, steps: true, M: matsMuted , plaque: "顺贞门" }));
    for (const sx of [1, -1]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(52, 4.4, 1.4), mats.wallRed);
      w.position.set(sx * 40, 2.2, -382); w.castShadow = true; root.add(w);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(52, 0.8, 2.2), mats.wallDark);
      cap.position.set(sx * 40, 4.75, -382); root.add(cap);
    }
  }

  // 10) Gate of Divine Prowess (Shenwumen) + Donghuamen / Xihuamen
  {
    const block = new THREE.Mesh(new THREE.BoxGeometry(82, 9.5, 24), mats.wallBrick);
    block.position.set(0, 4.75, -487); block.castShadow = true; root.add(block);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(83.6, 0.7, 25.6), mats.stoneDark);
    cap.position.set(0, 9.8, -487); root.add(cap);
    root.add(makeHall({ x: 0, z: -487, y: 10.1, W: 38, D: 13, wallH: 6.4, baseH: 0.9, eave: 1.9, roof: "hip", roofH: 5.8, doubleEave: true, lowerH: 2.0, lowerOut: 1.4, bays: 7, colR: 0.42, steps: false , plaque: "神武门" }));
    const arch = (w, h) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2, 0); s.lineTo(-w / 2, h - w / 2);
      s.absarc(0, h - w / 2, w / 2, Math.PI, 0, true);
      s.lineTo(w / 2, 0); s.closePath();
      return new THREE.ShapeGeometry(s, 10);
    };
    for (const [ax, aw, ah] of [[0, 5.2, 7.0], [-12, 4.0, 5.6], [12, 4.0, 5.6]]) {
      const south = new THREE.Mesh(arch(aw, ah), mats.doorStud); south.position.set(ax, 0.6, -474.95); root.add(south);
      const north = new THREE.Mesh(arch(aw, ah), mats.doorStud); north.position.set(ax, 0.6, -499.05); north.rotation.y = Math.PI; root.add(north);
    }
    // east / west gates (smaller, rotated)
    for (const sx of [1, -1]) {
      const gb = new THREE.Mesh(new THREE.BoxGeometry(18, 8, 42), mats.wallBrick);
      gb.position.set(sx * 374, 4, 100); gb.castShadow = true; root.add(gb);
      const gc = new THREE.Mesh(new THREE.BoxGeometry(19.4, 0.6, 43.4), mats.stoneDark);
      gc.position.set(sx * 374, 8.3, 100); root.add(gc);
      root.add(makeHall({ x: sx * 374, z: 100, y: 8.6, rotY: sx > 0 ? Math.PI / 2 : -Math.PI / 2, W: 26, D: 9.5, wallH: 5.4, baseH: 0.7, eave: 1.5, roof: "xieshan", roofH: 4.4, doubleEave: true, lowerH: 1.7, lowerOut: 1.1, bays: 5, colR: 0.36, steps: false , plaque: sx > 0 ? "东华门" : "西华门" }));
      const arch2 = new THREE.Mesh(arch(4.6, 6.2), mats.doorStud);
      arch2.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
      arch2.position.set(sx * 365.02, 0.6, 100); root.add(arch2);
    }
  }

  // 11) Jingshan hill (north backdrop, simplified silhouette)
  {
    const hillGeo = new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    for (const [hx, hz, hr, hh] of [[0, -590, 112, 42], [-92, -572, 66, 26], [92, -572, 66, 26], [-38, -604, 56, 30], [42, -604, 56, 28]]) {
      const hill = new THREE.Mesh(hillGeo, mats.hill);
      hill.position.set(hx, 0, hz); hill.scale.set(hr, hh, hr * 0.75);
      root.add(hill);
    }
    root.add(makeHall({ x: 0, z: -590, y: 41.6, W: 9, D: 9, wallH: 4.2, baseH: 1.0, eave: 1.4, roof: "pyramid", roofH: 5.0, doubleEave: true, lowerH: 1.5, lowerOut: 0.9, bays: 3, colR: 0.3, steps: false }));
  }

  // 12) trees (instanced multi-cluster pines/cypresses), shrubs and planters
  {
    const rnd = mulberry32(0x51f0c7);
    const spots = [];
    for (let i = 0; i < 46; i++) {
      const x = -62 + rnd() * 124, z = -334 + rnd() * 88;
      if (Math.abs(x) < 6 && z > -300 && z < -280) continue;
      if (Math.abs(x) < 13 && z > -330 && z < -250) continue;
      spots.push([x, z, 2.6 + rnd() * 2.3]);
    }
    for (let i = 0; i < 90; i++) {
      const a2 = rnd() * Math.PI * 2, r = 130 + rnd() * 130;
      const x = Math.cos(a2) * r, z = -560 + Math.sin(a2) * r * 0.55;
      if (z > -505 && Math.abs(x) < 90) continue;
      spots.push([x, z, 4.0 + rnd() * 3.5]);
    }
    for (let i = 0; i < 22; i++) {
      const x = -140 + rnd() * 280, z = -420 + rnd() * 72;
      if (Math.abs(x) < 8 && z < -372) continue;
      spots.push([x, z, 3.4 + rnd() * 2.8]);
    }
    for (const sx of [1, -1]) {
      for (let i = 0; i < 34; i++) {
        const x = sx * (462 + rnd() * 110), z = -600 + rnd() * 1200;
        spots.push([x, z, 4.2 + rnd() * 3.4]);
      }
      for (let i = 0; i < 10; i++) {
        spots.push([sx * (285 + rnd() * 60), (i % 2 ? 1 : -1) * (330 + rnd() * 90), 3.2 + rnd() * 2.4]);
      }
    }
    const N = spots.length;
    const trunkMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.34, 1, 7), mats.trunk, N);
    const branchMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.13, 1, 5), mats.trunk, N * 2);
    const blobGeo = new THREE.IcosahedronGeometry(1, 1);
    const leafInstMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 });
    const blobMesh = new THREE.InstancedMesh(blobGeo, leafInstMat, N * 4);
    const snowMesh = SNOW ? new THREE.InstancedMesh(blobGeo, mats.snowCap, N * 2) : null;
    const dm = new THREE.Object3D();
    const col = new THREE.Color();
    const palette = SNOW ? [0x3a5747, 0x46654f, 0x4f7358, 0x34503f] : [0x3d5c3f, 0x4a6b46, 0x557a4f, 0x34543a];
    let bi = 0, si = 0;
    spots.forEach((sp, i) => {
      const [x, z, sc] = sp;
      const th = sc * 1.25;
      dm.position.set(x, th / 2, z); dm.scale.set(sc * 0.3, th, sc * 0.3);
      dm.rotation.set(0, 0, 0); dm.updateMatrix(); trunkMesh.setMatrixAt(i, dm.matrix);
      for (let b2 = 0; b2 < 2; b2++) {
        const ang = rnd() * 6.28, tilt = 0.55 + rnd() * 0.35;
        dm.position.set(x + Math.cos(ang) * sc * 0.18, th * (0.74 + b2 * 0.1), z + Math.sin(ang) * sc * 0.18);
        dm.rotation.set(Math.sin(ang) * tilt, 0, Math.cos(ang) * tilt);
        dm.scale.set(sc * 0.14, sc * 0.62, sc * 0.14);
        dm.updateMatrix(); branchMesh.setMatrixAt(i * 2 + b2, dm.matrix);
      }
      for (let k = 0; k < 4; k++) {
        const ang = rnd() * 6.28, rad = k === 0 ? 0 : sc * (0.2 + rnd() * 0.22);
        const y = th + sc * (k === 0 ? 0.28 : 0.02 + rnd() * 0.26);
        const sc2 = sc * (k === 0 ? 0.56 : 0.28 + rnd() * 0.18);
        dm.position.set(x + Math.cos(ang) * rad, y, z + Math.sin(ang) * rad);
        dm.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
        dm.scale.set(sc2, sc2 * (0.5 + rnd() * 0.22), sc2);
        dm.updateMatrix(); blobMesh.setMatrixAt(bi, dm.matrix);
        col.setHex(palette[Math.floor(rnd() * palette.length)]).multiplyScalar(0.85 + rnd() * 0.3);
        blobMesh.setColorAt(bi, col);
        bi++;
        if (snowMesh && k < 2) {
          dm.position.set(x + Math.cos(ang + 1) * sc * 0.1, y + sc2 * 0.42, z + Math.sin(ang + 1) * sc * 0.1);
          dm.scale.set(sc2 * 0.78, sc2 * 0.3, sc2 * 0.78);
          dm.rotation.set(0, rnd() * 3, 0);
          dm.updateMatrix(); snowMesh.setMatrixAt(si++, dm.matrix);
        }
      }
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    branchMesh.instanceMatrix.needsUpdate = true;
    blobMesh.instanceMatrix.needsUpdate = true;
    if (blobMesh.instanceColor) blobMesh.instanceColor.needsUpdate = true;
    trunkMesh.castShadow = true; blobMesh.castShadow = true;
    root.add(trunkMesh, branchMesh, blobMesh);
    if (snowMesh) { snowMesh.instanceMatrix.needsUpdate = true; root.add(snowMesh); }

    // low bushes in the garden
    const shrubSpots = [];
    for (let i = 0; i < 90; i++) {
      const x = -60 + rnd() * 120, z = -336 + rnd() * 92;
      if (Math.abs(x) < 16 && z > -302 && z < -278) continue;
      if (rnd() < 0.5) shrubSpots.push([x, z, 0.6 + rnd() * 0.8]);
    }
    const shrubMesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mats.leafB, shrubSpots.length);
    shrubSpots.forEach((sp, i) => {
      dm.position.set(sp[0], sp[2] * 0.55, sp[1]);
      dm.scale.set(sp[2], sp[2] * 0.75, sp[2]);
      dm.rotation.set(0, rnd() * 3, 0); dm.updateMatrix(); shrubMesh.setMatrixAt(i, dm.matrix);
    });
    shrubMesh.instanceMatrix.needsUpdate = true; root.add(shrubMesh);

    // stone planters with miniature pines
    const planterSpots = [[-24, -262], [24, -262], [-24, -302], [24, -302], [32, -290], [-32, -290], [8, -246], [-8, -328]];
    for (const [px, pz] of planterSpots) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.8, 2.2), mats.stone);
      box.position.set(px, 0.4, pz); box.castShadow = true; root.add(box);
      const soil = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 1.8), mats.trunk);
      soil.position.set(px, 0.84, pz); root.add(soil);
      const potTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 5), mats.trunk);
      potTrunk.position.set(px, 1.6, pz); root.add(potTrunk);
      const potCrown = new THREE.Mesh(blobGeo, mats.leafA);
      potCrown.position.set(px, 2.5, pz); potCrown.scale.set(0.85, 0.6, 0.85); potCrown.castShadow = true; root.add(potCrown);
      if (SNOW) {
        const cap = new THREE.Mesh(blobGeo, mats.snowCap);
        cap.position.set(px, 2.86, pz); cap.scale.set(0.7, 0.28, 0.7); root.add(cap);
      }
    }
  }

  // 13) side palace compounds (six eastern/western palaces, Wenhua / Wuying halls) — muted grey roofs
  {
    const sideHall = (x, z, W, D, opt = {}) => root.add(makeHall({
      x, z, W, D, wallH: opt.wallH ?? 4.6, baseH: opt.baseH ?? 1.2, eave: 1.3,
      roof: opt.roof ?? "xieshan", roofH: opt.roofH ?? Math.min(4.2, D * 0.42),
      bays: Math.max(3, Math.round(W / 5)), colR: 0.3, steps: opt.steps ?? true, M: matsMuted,
      doubleEave: opt.doubleEave ?? false, facades: false,
    }));
    // east / west six palaces (pairs of courtyard halls)
    for (const sx of [1, -1]) {
      for (const cx of [152, 214]) for (let i = 0; i < 3; i++) {
        const cz = -34 - i * 68;
        // courtyard walls (hollow rectangle)
        const wallAt = (w, d, ox, oz) => {
          const m = new THREE.Mesh(new THREE.BoxGeometry(w, 4.2, d), matsMuted.wallRed);
          m.position.set(sx * cx + ox, 2.1, cz - 14 + oz);
          root.add(m);
        };
        wallAt(52, 1.3, 0, 26.5); wallAt(52, 1.3, 0, -26.5); wallAt(1.3, 54, 25.5, 0); wallAt(1.3, 54, -25.5, 0);
        // main hall + rear hall + east/west side halls + gate
        sideHall(sx * cx, cz + 6, 30, 10, { wallH: 4.4, doubleEave: sx > 0 && i === 1 });
        sideHall(sx * cx, cz - 22, 24, 9, { wallH: 4.0, roof: "pyramid", roofH: 4.2, baseH: 0.9, steps: false });
        for (const ox of [-19, 19]) {
          root.add(makeHall({ x: sx * cx + ox, z: cz - 8, rotY: ox > 0 ? -Math.PI / 2 : Math.PI / 2, W: 16, D: 6, wallH: 3.6, baseH: 0.8, eave: 1.0, roof: "xieshan", roofH: 3.0, bays: 3, colR: 0.24, steps: false, M: matsMuted, ao: false, brackets: false }));
        }
        root.add(makeHall({ x: sx * cx, z: cz + 26.5, W: 10, D: 5, wallH: 3.4, baseH: 0.6, eave: 0.9, roof: "xieshan", roofH: 2.6, bays: 3, colR: 0.2, steps: false, M: matsMuted, ao: false, brackets: false }));
      }
      // Wenhua / Wuying halls (south-east / south-west)
      sideHall(sx * 208, 292, 34, 15, { wallH: 6.0, baseH: 2.0, doubleEave: true, roofH: 5.2 });
      sideHall(sx * 208, 342, 26, 11, { wallH: 5.0, baseH: 1.6, roof: "xieshan", roofH: 4.0 });
      // north-east / north-west compounds near Shenwumen
      sideHall(sx * 190, -300, 30, 12, { wallH: 4.8, baseH: 1.4 });
      sideHall(sx * 130, -380, 24, 10, { wallH: 4.4, baseH: 1.2 });
    }
    // a few loges along the outer court (south-east / south-west)
    for (const sx of [1, -1]) {
      sideHall(sx * 150, 330, 40, 12, { wallH: 4.6, baseH: 1.2, roofH: 4.0 });
    }
    // larger side-palace compounds (Cining / Ningshou / Shoukang / Shou'an style)
    for (const sx of [1, -1]) for (const [cz, dbl] of [[120, true], [222, false]]) {
      const hx = sx * 214;
      const wallAt = (w, d, ox, oz) => {
        const wm = new THREE.Mesh(new THREE.BoxGeometry(w, 4.4, d), matsMuted.wallRed);
        wm.position.set(hx + ox, 2.2, cz + oz); root.add(wm);
      };
      wallAt(62, 1.4, 0, 34); wallAt(62, 1.4, 0, -34); wallAt(1.4, 70, 31, 0); wallAt(1.4, 70, -31, 0);
      root.add(makeHall({ x: hx, z: cz + 12, W: 38, D: 14, wallH: 6.6, baseH: 2.0, eave: 1.9, roof: "hip", roofH: 5.4, doubleEave: dbl, lowerH: 2.0, lowerOut: 1.3, bays: 7, colR: 0.4, steps: true }));
      sideHall(hx, cz - 22, 28, 11, { wallH: 5.0, baseH: 1.4, roof: "xieshan", roofH: 4.2 });
      for (const ox of [-24, 24]) {
        root.add(makeHall({ x: hx + ox, z: cz - 4, rotY: ox > 0 ? -Math.PI / 2 : Math.PI / 2, W: 24, D: 7, wallH: 4.0, baseH: 0.9, eave: 1.1, roof: "xieshan", roofH: 3.2, bays: 5, colR: 0.26, steps: false, facade: false, M: matsMuted, ao: false, brackets: false }));
      }
    }
  }

  // 14) bronze / stone props, guardian lions, lanterns, miniature golden shrines
  {
    const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; return m; };

    // guardian lions: Taihemen (bronze) and Qianqingmen (gilded)
    function lion(x, z, sc, mat) {
      const g = new THREE.Group(); g.position.set(x, 0, z);
      g.add(part(new THREE.BoxGeometry(2.3 * sc, 1.3 * sc, 2.9 * sc), mats.stone, 0, 0.65 * sc, 0));
      g.add(part(new THREE.BoxGeometry(2.7 * sc, 0.24 * sc, 3.3 * sc), mats.stoneDark, 0, 1.42 * sc, 0));
      g.add(part(new THREE.SphereGeometry(0.72 * sc, 12, 8), mat, 0, 2.35 * sc, -0.35 * sc));
      const chest = part(new THREE.SphereGeometry(0.66 * sc, 12, 8), mat, 0, 2.85 * sc, 0.3 * sc);
      chest.scale.set(0.92, 1.12, 0.9); g.add(chest);
      g.add(part(new THREE.SphereGeometry(0.56 * sc, 12, 8), mat, 0, 3.6 * sc, 0.42 * sc));
      g.add(part(new THREE.SphereGeometry(0.34 * sc, 10, 6), mat, 0, 3.48 * sc, 0.86 * sc));
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 1.5;
        g.add(part(new THREE.SphereGeometry(0.17 * sc, 8, 5), mat, Math.cos(a) * 0.46 * sc, 3.62 * sc + Math.sin(i * 1.3) * 0.16 * sc, 0.06 * sc + Math.sin(a) * 0.28 * sc));
      }
      for (const sx of [1, -1]) {
        g.add(part(new THREE.BoxGeometry(0.27 * sc, 1.3 * sc, 0.32 * sc), mat, sx * 0.34 * sc, 2.1 * sc, 0.75 * sc));
        g.add(part(new THREE.BoxGeometry(0.32 * sc, 0.24 * sc, 0.5 * sc), mat, sx * 0.34 * sc, 1.52 * sc, 0.85 * sc));
      }
      root.add(g);
    }
    lion(16.5, 369, 1.0, mats.bronze); lion(-16.5, 369, 1.0, mats.bronze);
    lion(10.5, -4, 0.74, mats.gilded); lion(-10.5, -4, 0.74, mats.gilded);

    // bronze water vats with snow lids in snow mode
    function vat(x, z, y, sc) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      g.add(part(new THREE.CylinderGeometry(1.5 * sc, 1.6 * sc, 0.22 * sc, 18), mats.stoneDark, 0, 0.11 * sc, 0));
      const pts = [[1.0, 0.1], [1.4, 0.32], [1.62, 0.85], [1.66, 1.35], [1.52, 1.72], [1.38, 1.86]].map(([r, h]) => new THREE.Vector2(r * sc, h * sc));
      const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 18), mats.bronze); body.castShadow = true; g.add(body);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.4 * sc, 0.09 * sc, 6, 22), mats.bronze);
      rim.rotation.x = Math.PI / 2; rim.position.y = 1.9 * sc; g.add(rim);
      for (const sx of [1, -1]) g.add(part(new THREE.BoxGeometry(0.16 * sc, 0.5 * sc, 0.72 * sc), mats.bronze, sx * 1.52 * sc, 1.72 * sc, 0));
      if (SNOW) {
        const lid = new THREE.Mesh(new THREE.SphereGeometry(1.34 * sc, 14, 6), mats.snowCap);
        lid.scale.set(1, 0.2, 1); lid.position.y = 1.96 * sc; g.add(lid);
      }
      root.add(g);
    }
    vat(27.5, 191, 8.1, 1.12); vat(-27.5, 191, 8.1, 1.12);
    vat(28, 338, 0, 1.0); vat(-28, 338, 0, 1.0);
    vat(15.5, -80, 2.6, 0.95); vat(-15.5, -80, 2.6, 0.95);
    vat(22, -462, 0, 0.95); vat(-22, -462, 0, 0.95);

    // sundial + jialiang on the terrace
    {
      const g = new THREE.Group(); g.position.set(18.5, 8.1, 190.5);
      g.add(part(new THREE.BoxGeometry(2.0, 1.05, 2.0), mats.stone, 0, 0.52, 0));
      g.add(part(new THREE.BoxGeometry(1.55, 0.3, 1.55), mats.stoneDark, 0, 1.2, 0));
      const dial = new THREE.Group(); dial.position.y = 2.45; dial.rotation.x = 0.5; dial.rotation.z = 0.16;
      dial.add(part(new THREE.CylinderGeometry(1.15, 1.15, 0.14, 26), mats.bronze, 0, 0, 0));
      dial.add(part(new THREE.BoxGeometry(1.7, 0.22, 0.22), mats.bronzeDark, 0, 0.1, 0));
      dial.add(part(new THREE.BoxGeometry(0.1, 1.5, 0.12), mats.bronzeDark, 0, 0.75, 0));
      g.add(dial); root.add(g);
    }
    {
      const g = new THREE.Group(); g.position.set(-18.5, 8.1, 190.5);
      g.add(part(new THREE.BoxGeometry(2.2, 1.2, 2.2), mats.stone, 0, 0.6, 0));
      for (const sx of [1, -1]) for (const sz of [1, -1]) g.add(part(new THREE.BoxGeometry(0.16, 1.0, 0.16), mats.stoneDark, sx * 0.78, 1.7, sz * 0.78));
      g.add(part(new THREE.BoxGeometry(2.2, 0.2, 2.2), mats.stoneDark, 0, 2.28, 0));
      g.add(part(new THREE.CylinderGeometry(0.62, 0.78, 0.85, 14), mats.bronze, 0, 1.9, 0));
      root.add(g);
    }

    // bronze turtle & crane pairs
    function turtle(x, z, y) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      const body = part(new THREE.SphereGeometry(0.62, 12, 8), mats.bronze, 0, 0.62, 0); body.scale.set(1.05, 0.5, 1.4); g.add(body);
      const shell = part(new THREE.SphereGeometry(0.58, 12, 8), mats.bronzeDark, 0, 0.82, 0); shell.scale.set(1.05, 0.42, 1.3); g.add(shell);
      g.add(part(new THREE.SphereGeometry(0.28, 10, 6), mats.bronze, 0, 0.95, 0.92));
      for (const sx of [1, -1]) for (const sz of [1, -1]) g.add(part(new THREE.BoxGeometry(0.24, 0.34, 0.3), mats.bronzeDark, sx * 0.55, 0.22, sz * 0.62));
      root.add(g);
    }
    function crane(x, z, y, rot) {
      const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = rot;
      const body = part(new THREE.SphereGeometry(0.42, 12, 8), mats.bronze, 0, 1.75, 0); body.scale.set(0.8, 0.75, 1.25); g.add(body);
      for (const sx of [1, -1]) {
        g.add(part(new THREE.CylinderGeometry(0.055, 0.07, 1.45, 6), mats.bronzeDark, sx * 0.16, 0.75, 0));
        const wing = part(new THREE.SphereGeometry(0.34, 10, 6), mats.bronzeDark, sx * 0.34, 1.8, -0.1); wing.scale.set(0.35, 0.8, 1.15); g.add(wing);
      }
      const neck = part(new THREE.CylinderGeometry(0.075, 0.1, 1.35, 7), mats.bronze, 0, 2.65, 0.34); neck.rotation.x = -0.42; g.add(neck);
      g.add(part(new THREE.SphereGeometry(0.16, 10, 6), mats.bronze, 0, 3.22, 0.62));
      const beak = part(new THREE.ConeGeometry(0.06, 0.5, 7), mats.bronzeDark, 0, 3.2, 0.95); beak.rotation.x = Math.PI / 2; g.add(beak);
      root.add(g);
    }
    turtle(13.2, 192, 8.1); turtle(-13.2, 192, 8.1);
    crane(16.2, 187.5, 8.1, 0.3); crane(-16.2, 187.5, 8.1, -0.3);

    // incense burners (bronze tripod censers)
    function censer(x, z, y, sc) {
      const g = new THREE.Group(); g.position.set(x, y, z);
      g.add(part(new THREE.CylinderGeometry(1.0 * sc, 1.15 * sc, 0.28 * sc, 14), mats.stone, 0, 0.14 * sc, 0));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        g.add(part(new THREE.CylinderGeometry(0.1 * sc, 0.14 * sc, 0.75 * sc, 6), mats.bronzeDark, Math.cos(a) * 0.42 * sc, 0.62 * sc, Math.sin(a) * 0.42 * sc));
      }
      const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.62 * sc, 14, 9), mats.bronze);
      bowl.scale.set(1, 0.72, 1); bowl.position.y = 1.22 * sc; bowl.castShadow = true; g.add(bowl);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.55 * sc, 0.07 * sc, 6, 18), mats.bronzeDark);
      rim.rotation.x = Math.PI / 2; rim.position.y = 1.56 * sc; g.add(rim);
      for (const sx of [1, -1]) g.add(part(new THREE.BoxGeometry(0.16 * sc, 0.42 * sc, 0.3 * sc), mats.bronzeDark, sx * 0.66 * sc, 1.58 * sc, 0));
      g.add(part(new THREE.ConeGeometry(0.4 * sc, 0.6 * sc, 10), mats.bronze, 0, 1.92 * sc, 0));
      root.add(g);
    }
    censer(31, 197, 5.4, 1.1); censer(-31, 197, 5.4, 1.1);
    censer(31, 31, 5.4, 1.1); censer(-31, 31, 5.4, 1.1);
    censer(12, 330, 0, 0.9); censer(-12, 330, 0, 0.9);

    // golden miniature shrines (Jiangshan Sheji) on the Qianqing terrace
    const goldM = { ...mats, wallRed: mats.gilded, column: mats.gilded, teal: mats.gilded, tiles: mats.gilded, ridge: mats.gilded };
    for (const sx of [1, -1]) {
      const px = sx * 10.5, pz = -86;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.5, 3.2), mats.stone);
      ped.position.set(px, 2.6 + 0.75, pz); ped.castShadow = true; root.add(ped);
      root.add(makeHall({ x: px, z: pz, y: 2.6 + 1.5, W: 2.5, D: 2.5, wallH: 2.0, baseH: 0.25, eave: 0.55, roof: "pyramid", roofH: 2.2, doubleEave: true, lowerH: 0.6, lowerOut: 0.32, bays: 3, colR: 0.08, steps: false, facade: false, brackets: false, ao: false, M: goldM }));
    }

    // palace lanterns (instanced); in snow mode they glow and cast warm point lights
    const lanternPos = [];
    for (const sx of [1, -1]) for (let i = 0; i < 8; i++) lanternPos.push([sx * 90.2, 6.4, 268 + i * 10]);
    for (const sx of [1, -1]) {
      lanternPos.push([sx * 12, 7.3, 360]);
      lanternPos.push([sx * 8, 5.4, -10.6]);
      lanternPos.push([sx * 10, 9.4, -472]);
    }
    for (const lz of [-252, -272, -298, -318, -334]) for (const sx of [1, -1]) lanternPos.push([sx * 8.5, 4.6, lz]);
    const LN = lanternPos.length;
    const lanternBody = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mats.lanternRed, LN);
    const lanternCap = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 10), mats.gold, LN * 2);
    const lanternTail = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, 6), mats.lanternRed, LN);
    const ld = new THREE.Object3D();
    lanternPos.forEach((p, i) => {
      ld.position.set(p[0], p[1], p[2]); ld.rotation.set(0, 0, 0); ld.scale.set(0.42, 0.52, 0.42); ld.updateMatrix(); lanternBody.setMatrixAt(i, ld.matrix);
      ld.position.set(p[0], p[1] + 0.5, p[2]); ld.scale.set(0.24, 0.16, 0.24); ld.updateMatrix(); lanternCap.setMatrixAt(i * 2, ld.matrix);
      ld.position.set(p[0], p[1] - 0.5, p[2]); ld.updateMatrix(); lanternCap.setMatrixAt(i * 2 + 1, ld.matrix);
      ld.position.set(p[0], p[1] - 0.82, p[2]); ld.scale.set(0.05, 0.42, 0.05); ld.updateMatrix(); lanternTail.setMatrixAt(i, ld.matrix);
    });
    lanternBody.instanceMatrix.needsUpdate = true; lanternCap.instanceMatrix.needsUpdate = true; lanternTail.instanceMatrix.needsUpdate = true;
    root.add(lanternBody, lanternCap, lanternTail);
    for (const lz of [-252, -272, -298, -318, -334]) for (const sx of [1, -1]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.1, 6), mats.trunk);
      pole.position.set(sx * 8.5, 2.05, lz); root.add(pole);
    }
    if (SNOW) {
      for (const [lx, ly, lz] of [[0, 12, 200], [0, 10, -80], [0, 9, -290], [0, 11, 430]]) {
        const pl = new THREE.PointLight(0xffb066, 300, 80, 2);
        pl.position.set(lx, ly, lz); extraLights.push(pl);
      }
    }
  }

  // ── lighting / sky / haze / environment ───────────────────────────────────
  const sunDir = (SNOW ? new THREE.Vector3(-0.80, 0.16, 0.40) : new THREE.Vector3(-0.82, 0.17, 0.36)).normalize();
  const scene = new THREE.Scene();
  scene.fog = SNOW ? new THREE.FogExp2(0xa8b5ca, 0.0008) : new THREE.FogExp2(0xc49079, 0.0005);

  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(SNOW ? 0x15223f : 0x151f4e) },
      midColor: { value: new THREE.Color(SNOW ? 0x55688f : 0x78578f) },
      horizonColor: { value: new THREE.Color(SNOW ? 0xd8b7a6 : 0xf6ab7c) },
      sunColor: { value: new THREE.Color(SNOW ? 0xffdabc : 0xffd18a) },
      cloudColor: { value: new THREE.Color(SNOW ? 0xd7dce8 : 0xf2b78f) },
      sunDir: { value: sunDir.clone() },
    },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      varying vec3 vDir;
      uniform vec3 topColor, midColor, horizonColor, sunColor, cloudColor, sunDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
      float fbm(vec2 p){ float v = 0.0, a = 0.5; for (int i = 0; i < 3; i++) { v += a * noise(p); p *= 2.07; a *= 0.5; } return v; }
      void main(){
        float h = clamp(vDir.y, 0.0, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.22, h));
        col = mix(col, topColor, smoothstep(0.16, 0.75, h));
        float sunAmt = max(dot(vDir, normalize(sunDir)), 0.0);
        col += sunColor * (pow(sunAmt, 24.0) * 0.55 + pow(sunAmt, 4.0) * 0.16);
        float glow = max(0.0, 1.0 - abs(vDir.y) * 3.2);
        col += sunColor * glow * pow(max(dot(normalize(vec2(vDir.x, vDir.z)), normalize(vec2(sunDir.x, sunDir.z))), 0.0), 6.0) * 0.35;
        // soft streaky clouds above the horizon
        vec2 q = vec2(atan(vDir.z, vDir.x) * 1.8, vDir.y * 6.5);
        float cl = fbm(q * 1.6 + vec2(3.1, 0.7));
        float clMask = smoothstep(0.03, 0.16, vDir.y) * (1.0 - smoothstep(0.24, 0.5, vDir.y));
        col = mix(col, cloudColor, smoothstep(0.52, 0.86, cl) * clMask * 0.42);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3200, 32, 16), skyMat);
  sky.frustumCulled = false;
  scene.add(sky);

  scene.add(root);
  for (const l of extraLights) scene.add(l);

  const hemi = new THREE.HemisphereLight(SNOW ? 0xc2d2ee : 0x9bb2ec, SNOW ? 0x8b97ab : 0x4a3a32, SNOW ? 1.3 : 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(SNOW ? 0xffd3b6 : 0xffc98c, SNOW ? 2.05 : 3.15);
  sun.position.copy(sunDir).multiplyScalar(700);
  sun.target.position.set(0, 0, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -320; sun.shadow.camera.right = 320;
  sun.shadow.camera.top = 380; sun.shadow.camera.bottom = -300;
  sun.shadow.camera.near = 60; sun.shadow.camera.far = 1400;
  sun.shadow.bias = -0.0012;
  scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(SNOW ? 0x8ea6d8 : 0x6f86cf, 0.55);
  fill.position.set(420, 260, -420);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(SNOW ? 0xd8e4ff : 0xffa45c, SNOW ? 0.5 : 0.55);
  rim.position.set(-500, 120, -520);
  scene.add(rim);

  // image-based lighting from the procedural sky (glazed tiles / metal / bronze reflections)
  scene.environmentIntensity = SNOW ? 0.34 : 0.22;
  if (opts.renderer) {
    try {
      const pm = new THREE.PMREMGenerator(opts.renderer);
      const envScene = new THREE.Scene();
      const envSky = new THREE.Mesh(new THREE.SphereGeometry(40, 24, 12), skyMat.clone());
      envSky.material.side = THREE.BackSide;
      envScene.add(envSky);
      const envBall = new THREE.Mesh(new THREE.SphereGeometry(1.4, 8, 8), new THREE.MeshBasicMaterial({ color: SNOW ? 0xfff0dc : 0xffd9a0 }));
      envBall.position.copy(sunDir).multiplyScalar(26);
      envScene.add(envBall);
      const ground = new THREE.Mesh(new THREE.CircleGeometry(38, 16), new THREE.MeshBasicMaterial({ color: SNOW ? 0x9aa8bd : 0x4a3d3a }));
      ground.rotation.x = -Math.PI / 2; ground.position.y = -2.5;
      envScene.add(ground);
      const rt = pm.fromScene(envScene, 0.05);
      scene.environment = rt.texture;
      pm.dispose();
    } catch { /* environment is optional */ }
  }

  // ── falling snow (camera-wrapped particle layers; positions are pure functions of t + camera) ──
  const snowFlakeTex = canvasTex(32, 32, (g, w, h) => {
    const rg = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    rg.addColorStop(0, "rgba(255,255,255,1)");
    rg.addColorStop(0.55, "rgba(244,249,255,0.85)");
    rg.addColorStop(1, "rgba(240,246,255,0)");
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
  });
  function makeSnowLayer(count, span, size, opacity, seed, speedMin, speedMax) {
    const rndS = mulberry(seed);
    const base = new Float32Array(count * 3);
    const vel = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      base[i * 3] = rndS() * span; base[i * 3 + 1] = rndS() * span; base[i * 3 + 2] = rndS() * span;
      const sp = speedMin + rndS() * (speedMax - speedMin);
      vel[i * 3] = 0.5 + rndS() * 0.5;
      vel[i * 3 + 1] = -sp;
      vel[i * 3 + 2] = 0.18 + rndS() * 0.25;
      phase[i] = rndS() * 6.28;
    }
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ map: snowFlakeTex, size, sizeAttenuation: true, transparent: true, opacity,
      depthWrite: false, color: 0xf2f7ff, fog: false, blending: THREE.NormalBlending });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    return { pts, geo, pos, base, vel, phase, span, count };
  }
  const snowLayers = SNOW ? [
    makeSnowLayer(1800, 120, 0.3, 0.8, 0x5eed01, 1.9, 3.4),
    makeSnowLayer(420, 34, 0.58, 0.62, 0x5eed02, 1.4, 2.6),
    makeSnowLayer(110, 13, 0.78, 0.38, 0x5eed03, 1.2, 2.2),
  ] : [];
  for (const L of snowLayers) scene.add(L.pts);
  function updateSnow(t, cam) {
    if (!snowLayers.length) return;
    const cx = cam ? cam.x : 0, cy = cam ? cam.y : 0, cz = cam ? cam.z : 0;
    for (const L of snowLayers) {
      const span = L.span, half = span / 2;
      for (let i = 0; i < L.count; i++) {
        const ph = L.phase[i];
        let x = L.base[i * 3] + t * L.vel[i * 3] + Math.sin(t * 0.9 + ph) * 0.6;
        let y = L.base[i * 3 + 1] + t * L.vel[i * 3 + 1];
        let z = L.base[i * 3 + 2] + t * L.vel[i * 3 + 2] + Math.cos(t * 0.7 + ph) * 0.5;
        x = cx + ((((x - cx) % span) + span) % span) - half;
        y = cy + ((((y - cy) % span) + span) % span) - half;
        z = cz + ((((z - cz) % span) + span) % span) - half;
        L.pos[i * 3] = x; L.pos[i * 3 + 1] = y; L.pos[i * 3 + 2] = z;
      }
      L.geo.attributes.position.needsUpdate = true;
    }
  }

  // ── landmarks (for interactive labels) ─────────────────────────────────────
  const landmarks = [
    { id: "wumen", zh: "午门", en: "Meridian Gate", pos: [0, 30, 500], r: 90 },
    { id: "jinshui", zh: "内金水桥", en: "Inner Golden Water Bridges", pos: [0, 4, 414], r: 40 },
    { id: "taihemen", zh: "太和门", en: "Gate of Supreme Harmony", pos: [0, 20, 352], r: 45 },
    { id: "taihedian", zh: "太和殿", en: "Hall of Supreme Harmony", pos: [0, 38, 168], r: 60 },
    { id: "zhonghedian", zh: "中和殿", en: "Hall of Central Harmony", pos: [0, 38, 112], r: 35 },
    { id: "baohedian", zh: "保和殿", en: "Hall of Preserving Harmony", pos: [0, 36, 57], r: 45 },
    { id: "qianqingmen", zh: "乾清门", en: "Gate of Heavenly Purity", pos: [0, 18, -18], r: 30 },
    { id: "qianqinggong", zh: "乾清宫", en: "Palace of Heavenly Purity", pos: [0, 32, -98], r: 45 },
    { id: "jiaotaidian", zh: "交泰殿", en: "Hall of Union", pos: [0, 28, -152], r: 28 },
    { id: "kunninggong", zh: "坤宁宫", en: "Palace of Earthly Tranquility", pos: [0, 30, -204], r: 42 },
    { id: "yuhuayuan", zh: "御花园", en: "Imperial Garden", pos: [0, 22, -290], r: 80 },
    { id: "shenwumen", zh: "神武门", en: "Gate of Divine Prowess", pos: [0, 28, -490], r: 55 },
  ];

  // camera shots (cinematic, dusk): [position, target, fov?]
  const shots = {
    axisSouth: { pos: [0, 270, 930], look: [0, 8, -70], fov: 36 },
    wumen: { pos: [92, 44, 640], look: [0, 24, 505], fov: 40 },
    bridges: { pos: [-62, 13, 465], look: [8, 9, 385], fov: 42 },
    taihedian: { pos: [-82, 48, 258], look: [0, 30, 165], fov: 40 },
    axisMid: { pos: [0, 76, 305], look: [0, 15, -30], fov: 40 },
    rear: { pos: [58, 44, -60], look: [0, 22, -172], fov: 42 },
    aerial: { pos: [500, 250, 820], look: [0, 0, -40], fov: 37 },
    gateNorth: { pos: [95, 155, -670], look: [0, 14, -468], fov: 40 },
  };

  // cinematic flight keyframes (seconds, position, look-at, fov) — shared by both locales
  const flightKeys = [
    { t: 0.0, pos: [250, 132, 905], look: [0, 28, 500], fov: 40 },
    { t: 2.5, pos: [150, 88, 760], look: [0, 26, 500], fov: 40 },
    { t: 5.0, pos: [56, 52, 618], look: [0, 22, 495], fov: 42 },
    { t: 6.0, pos: [42, 64, 572], look: [0, 20, 470], fov: 44 },
    { t: 6.9, pos: [24, 72, 518], look: [0, 14, 438], fov: 44 },
    { t: 8.0, pos: [-4, 30, 458], look: [0, 8, 408], fov: 46 },
    { t: 9.0, pos: [-8, 17, 436], look: [0, 9, 398], fov: 46 },
    { t: 10.2, pos: [-10, 27, 400], look: [0, 16, 344], fov: 44 },
    { t: 11.2, pos: [-10, 46, 372], look: [0, 14, 306], fov: 43 },
    { t: 12.2, pos: [-12, 52, 332], look: [0, 16, 252], fov: 42 },
    { t: 13.6, pos: [-32, 40, 288], look: [0, 26, 200], fov: 42 },
    { t: 15.0, pos: [-62, 36, 258], look: [0, 28, 180], fov: 41 },
    { t: 16.8, pos: [-86, 40, 212], look: [0, 30, 170], fov: 40 },
    { t: 18.6, pos: [-82, 44, 150], look: [0, 30, 130], fov: 40 },
    { t: 20.2, pos: [-56, 60, 100], look: [0, 27, 64], fov: 42 },
    { t: 21.8, pos: [-34, 52, 26], look: [0, 22, -36], fov: 43 },
    { t: 23.4, pos: [-28, 40, -46], look: [0, 22, -128], fov: 44 },
    { t: 25.2, pos: [-18, 36, -104], look: [0, 22, -196], fov: 44 },
    { t: 26.8, pos: [8, 32, -196], look: [0, 18, -300], fov: 44 },
    { t: 28.2, pos: [22, 40, -270], look: [0, 16, -400], fov: 42 },
    { t: 29.4, pos: [-4, 44, -368], look: [0, 20, -478], fov: 42 },
    { t: 30.3, pos: [0, 108, -418], look: [0, 22, -490], fov: 42 },
    { t: 30.65, pos: [0, 138, -480], look: [0, 18, -490], fov: 41 },
    { t: 31.05, pos: [0, 152, -508], look: [0, 8, -330], fov: 41 },
    { t: 31.55, pos: [-3, 178, -536], look: [0, 6, -190], fov: 40 },
    { t: 32.0, pos: [-10, 195, -555], look: [0, 6, -20], fov: 40 },
  ];

  /** Catmull-Rom sample over the flight keyframes by time. */
  function sampleFlight(t) {
    const keys = flightKeys;
    if (t <= keys[0].t) return { pos: keys[0].pos.slice(), look: keys[0].look.slice(), fov: keys[0].fov };
    const last = keys[keys.length - 1];
    if (t >= last.t) return { pos: last.pos.slice(), look: last.look.slice(), fov: last.fov };
    let i = 0;
    while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const k0 = keys[Math.max(0, i - 1)], k1 = keys[i], k2 = keys[i + 1], k3 = keys[Math.min(keys.length - 1, i + 2)];
    const u = (t - k1.t) / (k2.t - k1.t);
    const cr = (p0, p1, p2, p3) => {
      const u2 = u * u, u3 = u2 * u;
      return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
    };
    return {
      pos: [0, 1, 2].map((j) => cr(k0.pos[j], k1.pos[j], k2.pos[j], k3.pos[j])),
      look: [0, 1, 2].map((j) => cr(k0.look[j], k1.look[j], k2.look[j], k3.look[j])),
      fov: cr(k0.fov, k1.fov, k2.fov, k3.fov),
    };
  }

  /** Re-centre the sun's shadow frustum around a point of interest (keeps shadow texels tight on close shots). */
  function updateShadow(center, half = 300) {
    const c = center;
    sun.target.position.set(c.x, c.y, c.z);
    sun.position.set(c.x + sunDir.x * 700, c.y + sunDir.y * 700, c.z + sunDir.z * 700);
    const h = Math.max(60, Math.min(460, half));
    sun.shadow.camera.left = -h; sun.shadow.camera.right = h;
    sun.shadow.camera.top = h; sun.shadow.camera.bottom = -h;
    sun.shadow.camera.updateProjectionMatrix();
    sun.target.updateMatrixWorld();
  }

  return { scene, root, landmarks, shots, flightKeys, sampleFlight, sunDir, sun, updateShadow, updateSnow, mats, sky };
}
