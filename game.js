// Uwian Na! - walk the street, sky changes, Mama calls you home.
// All art is drawn in code as tiny pixel sprites (placeholder-quality, real-game feel).
// The sky is the timer. No clock on screen.

const W = 320, H = 180;
const WORLD = 1600;
const FEET = 150;      // y where characters stand
const params = new URLSearchParams(location.search);
// Full afternoon = 6 minutes. Add ?fast=1 to test in 40 seconds.
const RUN_MS = params.get('fast') ? 40000 : 6 * 60 * 1000;
const FONT = "'Press Start 2P', monospace";

// The 15 memories (draft from Marjie's list). A run only finds 5 or 6.
// Games (1-6) and the last-game memory (15) arrive when the mini-games are built.
const MEMORIES = {
  tumba_ang_lata: ['Tumba ang lata!', 'Natamaan mo ang lata sa unang tira.'],
  tsinelas_sa_bubong: ['Ang tsinelas sa bubong', 'Lumipad ang tsinelas mo sa bubong ni Aling Nena.'],
  isang_gabi: ['Isang gabi', 'Nakalusot ka sa tatlong linya, balik ka pa.'],
  tapak_taya_ka: ['Tapak! Taya ka!', 'Natapakan mo ang chalk line habang ngumingiti ka pa.'],
  panalo_ang_pamato: ['Panalo ang pamato', 'Tatlong card sa sahig, flick lang, panalo.'],
  naubos_ang_teks: ['Naubos ang teks', 'Isang card na lang ang natira sa iyo.'],
  hati_tayo: ['Hati tayo', 'Tatlong kamay agad sa loob ng pack ng chichirya.'],
  brain_freeze: ['Brain freeze', 'Solo mong ubos ang ice candy. Sumakit ang ulo mo.'],
  basahin_ang_karatula: ['Basahin mo ang karatula', 'Humingi ka ng utang. Bawal utang, nakasulat yan.'],
  tsinelas_ni_toto: ['Ang tsinelas ni Toto', 'Nakita mo ang tsinelas niya sa ilalim ng jeepney.'],
  pomeranian: ['Pinet mo ang Pomeranian', 'Ang lambot ng balahibo. Parang unan na may buntot.'],
  natulog_si_manong: ['Natulog si Manong', 'Walang pasahero, walang problema.'],
  ang_parol: ['Ang parol sa kanto', 'Sandali kang huminto at tumingala.'],
  tawa_ni_junjun: ['Kakaiba ang tawa ni Jun-jun', 'Nagbiro siya, pero hindi umabot sa mata ang tawa.'],
  huling_tira: ['Ang huling tira', 'Hindi tumama ang lata. Alam mong sinadya niya.'],
};

// ------------------------------------------------------------ colour helpers
const lerp = (a, b, t) => a + (b - a) * t;
function mix(a, b, t) {
  const r = lerp((a >> 16) & 255, (b >> 16) & 255, t), g = lerp((a >> 8) & 255, (b >> 8) & 255, t), bl = lerp(a & 255, b & 255, t);
  return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(bl);
}
function ramp(stops, p) {
  p = Math.min(Math.max(p, 0), 1);
  for (let i = 1; i < stops.length; i++) if (p <= stops[i][0]) {
    const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
    return mix(c0, c1, (p - t0) / (t1 - t0));
  }
  return stops[stops.length - 1][1];
}
const SKY = [[0, 0x6fc7f2], [0.125, 0xffd9a0], [0.375, 0xf8c24a], [0.625, 0xf0803c], [0.875, 0xf39ac0], [1, 0x4b3f86]];
const MULT = [[0, 0xffffff], [0.375, 0xfff2dc], [0.625, 0xffd8b0], [0.875, 0xeebdd0], [1, 0x7e72b4]];
const hex = n => '#' + n.toString(16).padStart(6, '0');
const T = (size, color = '#3a2a1a', extra = {}) => ({ fontFamily: FONT, fontSize: size + 'px', color, ...extra });

// ------------------------------------------------------------ texture factory
function tex(scene, key, w, h, fn) {
  if (scene.textures.exists(key)) return;
  const c = scene.textures.createCanvas(key, w, h), x = c.getContext();
  x.imageSmoothingEnabled = false; fn(x); c.refresh();
}
const R = (x, c, a, b, w, h) => { x.fillStyle = c; x.fillRect(a, b, w, h); };

function makePerson(scene, key, o) {
  // 14x24 character, 3 frames: 0 stand, 1 & 2 walk
  for (let f = 0; f < 3; f++) tex(scene, `${key}_${f}`, 14, 24, x => {
    const bob = f === 0 ? 0 : 0;
    if (o.pack) R(x, o.pack, 0, 9, 3, 8);
    // legs
    const l1 = f === 1 ? 3 : 4, l2 = f === 2 ? 3 : 4;
    R(x, o.pants, 4, 16, 3, l1 + 1); R(x, o.pants, 8, 16, 3, l2 + 1);
    R(x, o.skin, 4, 16 + l1 + 1, 3, 1); R(x, o.skin, 8, 16 + l2 + 1, 3, 1);
    R(x, o.shoe, 3, 16 + l1 + 2, 4, 2 - (f === 1 ? 1 : 0)); R(x, o.shoe, 8, 16 + l2 + 2, 4, 2 - (f === 2 ? 1 : 0));
    // dress extension
    if (o.dress) R(x, o.dress, 3, 14, 9, 5);
    // body + arms
    R(x, o.shirt, 3, 9 + bob, 9, 8); R(x, o.skin, 1, 10, 2, 6); R(x, o.skin, 12, 10, 2, 6);
    R(x, o.shirt, 1, 10, 2, 2); R(x, o.shirt, 12, 10, 2, 2);
    if (o.collar) R(x, o.collar, 6, 9, 3, 2);
    if (o.dots) { R(x, o.dots, 5, 12, 1, 1); R(x, o.dots, 9, 14, 1, 1); R(x, o.dots, 7, 15, 1, 1); R(x, o.dots, 10, 11, 1, 1); }
    // head
    R(x, o.skin, 3, 2, 9, 7); R(x, '#2a1a12', 5, 5, 1, 2); R(x, '#2a1a12', 9, 5, 1, 2); R(x, '#c46a5a', 6, 7, 3, 1);
    R(x, o.hair, 3, 0, 9, 3); R(x, o.hair, 2, 1, 1, 5); R(x, o.hair, 12, 1, 1, 5);
    if (o.bun) { R(x, o.hair, 5, -1, 5, 2); }
    if (o.cap) { R(x, o.cap, 3, 0, 9, 3); R(x, o.cap, 10, 2, 4, 1); }
  });
}

function makeAssets(s) {
  // ---- people
  makePerson(s, 'pl', { skin: '#c8895b', hair: '#1c120c', shirt: '#f4f4ee', collar: '#2b4a8c', pants: '#27407a', shoe: '#e8c24a', pack: '#c2362c' });
  makePerson(s, 'mama', { skin: '#c8895b', hair: '#1c120c', shirt: '#e86b9a', dots: '#fff0f5', pants: '#e86b9a', dress: '#e86b9a', shoe: '#3a7bd5', bun: true });
  makePerson(s, 'k1', { skin: '#b9794e', hair: '#16100c', shirt: '#e2572a', pants: '#2d5d4a', shoe: '#e24a4a', cap: '#2a7de1' });
  makePerson(s, 'k2', { skin: '#d49a6a', hair: '#2a1510', shirt: '#33a38f', pants: '#8a5ad0', shoe: '#f2f2ee' });
  makePerson(s, 'k3', { skin: '#b9794e', hair: '#1c120c', shirt: '#7b6cd9', pants: '#444c5c', shoe: '#3a3a3a' });
  makePerson(s, 'tindera', { skin: '#c8895b', hair: '#5a4a48', shirt: '#7ab0d8', dots: '#ffffff', pants: '#7ab0d8', dress: '#7ab0d8', shoe: '#8a5a3c', bun: true });
  makePerson(s, 'manong', { skin: '#a8693e', hair: '#222', shirt: '#d8c64a', pants: '#3b4a6a', shoe: '#444', cap: '#c43a2c' });

  // ---- dog (Pomeranian) 2 frames
  for (let f = 0; f < 2; f++) tex(s, 'dog_' + f, 20, 14, x => {
    R(x, '#f0a24a', 3, 4, 12, 8); R(x, '#f0a24a', 2, 6, 14, 5); R(x, '#f7c07a', 4, 5, 10, 3);
    R(x, '#f0a24a', 12, 1, 7, 7); R(x, '#f0a24a', 12, 0, 2, 2); R(x, '#f0a24a', 17, 0, 2, 2);
    R(x, '#f7d9a8', 15, 5, 4, 3); R(x, '#222', 15, 3, 1, 1); R(x, '#222', 18, 5, 2, 1);
    R(x, '#e8913a', 4, 11, 2, 3); R(x, '#e8913a', 11, 11, 2, 3);
    R(x, '#f0a24a', 0, f ? 2 : 4, 4, 5); R(x, '#f7c07a', 0, f ? 3 : 5, 2, 3);
  });
  // ---- chicken
  tex(s, 'chick', 12, 11, x => {
    R(x, '#8a4a22', 2, 3, 8, 5); R(x, '#a85c2a', 3, 2, 6, 3); R(x, '#8a4a22', 0, 3, 3, 3);
    R(x, '#8a4a22', 8, 0, 3, 4); R(x, '#d92b2b', 9, -1, 2, 2); R(x, '#f4b400', 11, 2, 2, 1); R(x, '#222', 10, 1, 1, 1);
    R(x, '#f4b400', 4, 8, 1, 3); R(x, '#f4b400', 7, 8, 1, 3);
  });
  // ---- cloud, sun
  tex(s, 'cloud', 44, 14, x => { R(x, '#ffffff', 6, 6, 32, 8); R(x, '#ffffff', 12, 2, 14, 8); R(x, '#ffffff', 22, 0, 12, 8); R(x, '#e8eef8', 6, 11, 32, 3); });
  // ---- palm tree
  tex(s, 'palm', 52, 84, x => {
    R(x, '#8a6a3c', 24, 24, 4, 60); R(x, '#6a4a28', 24, 40, 4, 2); R(x, '#6a4a28', 24, 56, 4, 2); R(x, '#6a4a28', 24, 70, 4, 2);
    const leaf = (x1, y1, x2, y2) => { x.strokeStyle = '#2f8a3c'; x.lineWidth = 3; x.beginPath(); x.moveTo(26, 22); x.quadraticCurveTo(x1, y1, x2, y2); x.stroke(); };
    leaf(10, 4, 0, 24); leaf(40, 4, 52, 24); leaf(14, 14, 4, 12); leaf(38, 14, 48, 12); leaf(26, 2, 26, 10);
    R(x, '#6a4a28', 23, 22, 6, 4);
  });
  // ---- electric pole with wires crossarm
  tex(s, 'pole', 28, 100, x => {
    R(x, '#7a6a58', 12, 6, 4, 94); R(x, '#5a4a3a', 2, 12, 24, 3); R(x, '#5a4a3a', 5, 24, 18, 3);
    [3, 9, 18, 24].forEach(px => R(x, '#d8d2c8', px, 9, 2, 3)); R(x, '#333', 8, 38, 12, 8); R(x, '#555', 9, 39, 10, 2);
  });
  // ---- house variants
  const house = (key, wall, roof, trim, w = 84, h = 74, door = '#6a4a2a') => tex(s, key, w, h, x => {
    R(x, roof, 0, 0, w, 20); for (let i = 0; i < w; i += 4) R(x, hex(mix(parseInt(roof.slice(1), 16), 0x000000, 0.18)), i, 0, 1, 20);
    R(x, hex(mix(parseInt(roof.slice(1), 16), 0, 0.3)), 0, 18, w, 3);
    [8, 34, 60].forEach(tx => { R(x, '#222', tx, 4, 5, 5); R(x, '#444', tx + 1, 5, 3, 3); }); // tire weights
    R(x, wall, 2, 21, w - 4, h - 21); R(x, trim, 2, 21, w - 4, 3); R(x, hex(mix(parseInt(wall.slice(1), 16), 0, 0.12)), 2, h - 5, w - 4, 5);
    R(x, door, 8, 36, 20, h - 36 - 5); R(x, hex(mix(parseInt(door.slice(1), 16), 0xffffff, 0.2)), 10, 38, 7, 14); R(x, '#d8c24a', 24, 56, 2, 2);
    R(x, '#8fd0e8', 40, 34, 28, 22); R(x, '#222', 53, 34, 2, 22); R(x, '#222', 40, 44, 28, 2); R(x, trim, 38, 32, 32, 2); R(x, trim, 38, 56, 32, 3);
    for (let i = 0; i < 4; i++) R(x, '#4a4a4a', 42 + i * 7, 34, 1, 22); // window grill
    R(x, '#c9c3b6', 6, h - 5, 26, 5);
  });
  house('h1', '#f1d9a8', '#9a9fa6', '#c2362c');
  house('h2', '#9fd1c0', '#b0613c', '#f4f0e0', 84, 74, '#3a5a8c');
  house('h3', '#f2b6b6', '#8a8f96', '#fff4d6', 84, 74, '#5a3a22');
  house('h4', '#bcd4f0', '#a05a3a', '#e8a63a', 84, 74, '#7a4a2a');
  // ---- sari-sari store
  tex(s, 'store', 116, 84, x => {
    R(x, '#8a8f96', 0, 0, 116, 14); for (let i = 0; i < 116; i += 4) R(x, '#6e747b', i, 0, 1, 14);
    R(x, '#f4d46a', 2, 14, 112, 70); R(x, '#d9ae3a', 2, 14, 112, 3); R(x, '#c2362c', 2, 79, 112, 5);
    for (let i = 0; i < 112; i += 8) { R(x, (i / 8) % 2 ? '#f6f2e6' : '#d83a2c', 2 + i, 17, 8, 9); }
    R(x, '#a82a20', 2, 26, 112, 2);
    R(x, '#4a2c1a', 12, 32, 92, 40); R(x, '#2a1a10', 14, 34, 88, 36);
    for (let i = 0; i < 4; i++) { R(x, '#6a4a2a', 14, 41 + i * 8, 88, 1); }
    const cols = ['#e2572a', '#33a38f', '#7b6cd9', '#f4b400', '#d4537e', '#2a7de1'];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 11; i++) { R(x, cols[(i + r * 2) % 6], 16 + i * 8, 35 + r * 8, 5, 6); R(x, '#fff', 17 + i * 8, 36 + r * 8, 2, 1); }
    R(x, '#7a5230', 8, 64, 100, 10); R(x, '#a06a3a', 8, 64, 100, 2); R(x, '#222', 12, 32, 2, 32); R(x, '#222', 102, 32, 2, 32);
    R(x, '#6a4a2a', 96, 42, 14, 38);
  });
  // ---- jeepney (faces right, flip for left)
  tex(s, 'jeep', 132, 46, x => {
    R(x, '#e8e4d8', 6, 6, 104, 3); // roof
    R(x, '#d8362c', 4, 9, 108, 22); R(x, '#f4c20d', 4, 22, 108, 4); R(x, '#2a5ac8', 4, 26, 108, 6);
    R(x, '#3a2a1a', 4, 9, 108, 1);
    for (let i = 0; i < 6; i++) { R(x, '#9ed8f0', 12 + i * 15, 12, 11, 9); R(x, '#fff', 13 + i * 15, 13, 3, 2); }
    R(x, '#d8362c', 110, 14, 18, 18); R(x, '#8fd0e8', 112, 15, 10, 9); R(x, '#f4c20d', 110, 24, 18, 3); R(x, '#2a5ac8', 110, 27, 18, 5);
    R(x, '#c8c8c8', 126, 20, 5, 12); R(x, '#222', 127, 22, 3, 2); R(x, '#222', 127, 26, 3, 2);
    R(x, '#f4f4f0', 108, 2, 22, 6); R(x, '#2a5ac8', 109, 3, 20, 4);
    R(x, '#d8362c', 8, 2, 44, 4); R(x, '#f4c20d', 54, 2, 4, 4); // roof rack bits
    R(x, '#8a8a8a', 10, 31, 108, 3);
    [22, 94].forEach(cx => { x.fillStyle = '#1a1a1a'; x.beginPath(); x.arc(cx, 37, 9, 0, 7); x.fill(); x.fillStyle = '#c8c8c8'; x.beginPath(); x.arc(cx, 37, 4, 0, 7); x.fill(); R(x, '#888', cx - 1, 36, 2, 2); });
    R(x, '#f4c20d', 40, 15, 6, 6); R(x, '#222', 41, 16, 4, 1);
  });
  // ---- parol (Christmas star lantern) 2 colours
  const parol = (key, c1, c2) => tex(s, key, 26, 34, x => {
    x.fillStyle = c1; x.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; x.lineTo(13 + Math.cos(a) * r, 13 + Math.sin(a) * r); }
    x.closePath(); x.fill(); R(x, c2, 11, 11, 4, 4);
    x.fillStyle = c2; [[13, 24], [10, 22], [16, 22]].forEach(p => R(x, c2, p[0] - 1, p[1], 1, 8));
  });
  parol('parol1', '#f4c20d', '#d8362c'); parol('parol2', '#d8362c', '#f4c20d'); parol('parol3', '#3ad4c0', '#f4f0e0');
  // ---- banderitas
  tex(s, 'bander', 48, 12, x => {
    R(x, '#3a2a1a', 0, 0, 48, 1);
    ['#d8362c', '#f4c20d', '#2a7de1', '#33a38f'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.moveTo(i * 12 + 1, 1); x.lineTo(i * 12 + 11, 1); x.lineTo(i * 12 + 6, 11); x.fill(); });
  });
  // ---- basketball hoop
  tex(s, 'hoop', 40, 90, x => {
    R(x, '#6a5a48', 6, 22, 3, 68); R(x, '#d8c8a0', 10, 2, 28, 20); R(x, '#8a6a3a', 10, 2, 28, 2); R(x, '#8a6a3a', 10, 20, 28, 2); R(x, '#8a6a3a', 10, 2, 2, 20); R(x, '#8a6a3a', 36, 2, 2, 20);
    R(x, '#c2362c', 18, 12, 12, 2); R(x, '#d83a2c', 14, 14, 20, 2);
    x.strokeStyle = '#ddd'; x.lineWidth = 1; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(15 + i * 5, 16); x.lineTo(18 + i * 4, 24); x.stroke(); }
  });
  // ---- misc ground items
  tex(s, 'tsinelas', 12, 6, x => { R(x, '#33a38f', 1, 1, 10, 4); R(x, '#fff', 2, 2, 8, 2); R(x, '#222', 5, 0, 2, 2); });
  tex(s, 'can', 8, 12, x => { R(x, '#b8bec6', 0, 0, 8, 12); R(x, '#d8e0e8', 1, 0, 2, 12); R(x, '#d8362c', 0, 4, 8, 3); R(x, '#888', 0, 0, 8, 1); });
  tex(s, 'coin', 8, 8, x => { R(x, '#f4c20d', 1, 0, 6, 8); R(x, '#f4c20d', 0, 1, 8, 6); R(x, '#d99a0a', 3, 2, 2, 4); R(x, '#fff3a0', 1, 1, 2, 1); });
  tex(s, 'heart', 9, 8, x => { R(x, '#ff4a6e', 1, 0, 3, 2); R(x, '#ff4a6e', 5, 0, 3, 2); R(x, '#ff4a6e', 0, 1, 9, 3); R(x, '#ff4a6e', 1, 4, 7, 1); R(x, '#ff4a6e', 2, 5, 5, 1); R(x, '#ff4a6e', 3, 6, 3, 1); R(x, '#ff4a6e', 4, 7, 1, 1); });
  tex(s, 'polaroid', 12, 14, x => { R(x, '#fffdf0', 0, 0, 12, 14); R(x, '#7ac0e0', 1, 1, 10, 8); R(x, '#f4c20d', 7, 2, 3, 3); R(x, '#33a38f', 1, 7, 10, 2); R(x, '#8a6a3a', 0, 0, 12, 1); });
  tex(s, 'dust', 4, 4, x => { R(x, '#e8dcc0', 1, 0, 2, 4); R(x, '#e8dcc0', 0, 1, 4, 2); });
  tex(s, 'glow', 32, 32, x => { const g = x.createRadialGradient(16, 16, 1, 16, 16, 16); g.addColorStop(0, 'rgba(255,230,150,0.9)'); g.addColorStop(1, 'rgba(255,230,150,0)'); x.fillStyle = g; x.fillRect(0, 0, 32, 32); });
  tex(s, 'sun', 40, 40, x => { R(x, '#fff3b0', 10, 0, 20, 40); R(x, '#fff3b0', 0, 10, 40, 20); R(x, '#fff3b0', 4, 4, 32, 32); R(x, '#fffbe0', 12, 6, 12, 8); });
  // ---- ground tiles
  tex(s, 'road', 64, 60, x => {
    R(x, '#6e6a68', 0, 0, 64, 60); for (let i = 0; i < 80; i++) R(x, i % 3 ? '#7a7674' : '#5c5856', (i * 37) % 64, (i * 53) % 60, 2, 1);
    R(x, '#8a8684', 6, 40, 14, 1); R(x, '#8a8684', 40, 22, 10, 1); R(x, '#4a4644', 30, 50, 8, 1);
  });
  tex(s, 'walk', 64, 20, x => {
    R(x, '#cfc6b2', 0, 0, 64, 20); R(x, '#b8ae98', 0, 0, 64, 2); R(x, '#a89e88', 31, 2, 2, 18); R(x, '#a89e88', 0, 17, 64, 3);
    for (let i = 0; i < 12; i++) R(x, '#bfb5a0', (i * 29) % 64, 4 + (i * 7) % 12, 2, 1);
  });
  tex(s, 'hill', 400, 70, x => {
    x.fillStyle = '#6a9a6a'; x.beginPath(); x.moveTo(0, 70);
    for (let i = 0; i <= 400; i += 10) x.lineTo(i, 30 + Math.sin(i / 55) * 16 + Math.sin(i / 23) * 5);
    x.lineTo(400, 70); x.fill();
  });
  tex(s, 'skyline', 200, 50, x => {
    const cs = ['#7d8aa0', '#8f7a8a', '#6e8a8a'];
    for (let i = 0; i < 10; i++) { const hh = 22 + ((i * 17) % 22), ww = 18 + (i % 3) * 3; R(x, cs[i % 3], i * 20, 50 - hh, ww, hh); R(x, '#5a6270', i * 20 - 1, 50 - hh - 3, ww + 2, 4); R(x, '#d8e0f0', i * 20 + 4, 50 - hh + 6, 4, 4); R(x, '#d8e0f0', i * 20 + 10, 50 - hh + 12, 4, 4); }
  });
}

// ------------------------------------------------------------ Title scene
class TitleScene extends Phaser.Scene {
  constructor() { super('Title'); }
  create() {
    makeAssets(this);
    this.sky = this.add.graphics(); this.p = 0.12;
    this.paintSky(this.p);
    this.add.image(0, 70, 'hill').setOrigin(0).setTint(0x7aa87a);
    this.add.image(400, 70, 'hill').setOrigin(0).setFlipX(true).setTint(0x7aa87a);
    this.add.image(60, 70, 'palm').setOrigin(0.5, 1);
    this.add.image(270, 76, 'palm').setOrigin(0.5, 1);
    this.add.image(0, 132, 'walk').setOrigin(0).setDisplaySize(W, 20);
    this.add.tileSprite(0, 152, W, 28, 'road').setOrigin(0);
    for (let i = 0; i < 3; i++) this.add.image(54 + i * 100, 36 + (i % 2) * 6, 'parol' + (i + 1)).setOrigin(0.5, 0);
    this.add.image(0, 24, 'bander').setOrigin(0).setDisplaySize(W + 10, 12);
    this.jeep = this.add.image(-140, 148, 'jeep').setOrigin(0.5, 1);
    this.tweens.add({ targets: this.jeep, x: W + 150, duration: 9000, repeat: -1, repeatDelay: 1500 });
    this.cloud = this.add.image(40, 26, 'cloud'); this.tweens.add({ targets: this.cloud, x: 300, duration: 30000, repeat: -1 });
    // kids
    const k1 = this.add.image(120, 150, 'k1_0').setOrigin(0.5, 1); const k2 = this.add.image(190, 150, 'pl_0').setOrigin(0.5, 1).setFlipX(true);
    [k1, k2].forEach((k, i) => this.tweens.add({ targets: k, y: 148, yoyo: true, repeat: -1, duration: 400 + i * 120 }));
    // logo
    const logo = this.add.text(W / 2, 62, 'UWIAN NA!', T(26, '#ffd43b', { stroke: '#b3261e', strokeThickness: 6 })).setOrigin(0.5);
    this.add.text(W / 2 + 2, 64, 'UWIAN NA!', T(26, '#3a1a14')).setOrigin(0.5).setDepth(-1);
    this.tweens.add({ targets: logo, y: 58, yoyo: true, repeat: -1, duration: 1100, ease: 'Sine.inOut' });
    this.add.text(W / 2, 92, 'isang hapon bago dumilim', T(7, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setOrigin(0.5);
    const btn = this.add.text(W / 2, 120, 'TAP TO PLAY', T(10, '#3a2a1a', { backgroundColor: '#fff3b0', padding: { x: 8, y: 6 } })).setOrigin(0.5).setY(112).setInteractive({ useHandCursor: true });
    this.tweens.add({ targets: btn, scale: 1.08, yoyo: true, repeat: -1, duration: 500 });
    this.add.text(W / 2, 170, 'PHP 20 + one afternoon', T(6, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 2 })).setOrigin(0.5);
    const go = () => this.scene.start('Street');
    btn.on('pointerup', go); this.input.keyboard.once('keydown-SPACE', go); this.input.keyboard.once('keydown-ENTER', go);
  }
  paintSky(p) {
    const top = ramp(SKY, p), hor = mix(top, 0xffe9c0, 0.45);
    this.sky.clear();
    for (let i = 0; i < 8; i++) { this.sky.fillStyle(mix(top, hor, i / 7), 1); this.sky.fillRect(0, i * 14, W, 15); }
  }
}

// ------------------------------------------------------------ Street scene
class StreetScene extends Phaser.Scene {
  constructor() { super('Street'); }

  create() {
    makeAssets(this);
    this.elapsed = 0; this.state = 'intro'; this.lock = false; this.memories = new Set(); this.glowObjs = [];
    this.cameras.main.setBounds(0, 0, WORLD, H);

    // sky + sun + clouds (screen-fixed)
    this.skyG = this.add.graphics().setScrollFactor(0).setDepth(-30);
    this.sun = this.add.image(250, 40, 'sun').setScrollFactor(0.05).setDepth(-29);
    this.clouds = [0, 1, 2, 3].map(i => this.add.image(i * 110, 18 + (i % 2) * 22, 'cloud').setScrollFactor(0.08 + i * 0.02).setDepth(-28).setAlpha(0.9));
    // parallax hills + skyline
    for (let x = -20; x < WORLD; x += 400) this.add.image(x, 62, 'hill').setOrigin(0).setScrollFactor(0.15).setDepth(-25).setTint(0x7aa882);
    for (let x = -40; x < WORLD * 0.6 + 200; x += 200) this.add.image(x, 82, 'skyline').setOrigin(0).setScrollFactor(0.4).setDepth(-20);
    [140, 420, 760, 1050, 1380].forEach(px => this.add.image(px, 128, 'palm').setOrigin(0.5, 1).setScrollFactor(0.7).setDepth(-15));

    // ground
    this.add.tileSprite(0, 128, WORLD, 20, 'walk').setOrigin(0).setDepth(-5);
    this.add.tileSprite(0, 148, WORLD, 32, 'road').setOrigin(0).setDepth(-5);
    this.add.rectangle(0, 148, WORLD, 2, 0x9a9488).setOrigin(0).setDepth(-4);
    // chalk: tumbang preso circle and patintero grid
    const ch = this.add.graphics().setDepth(-4).lineStyle(1, 0xffffff, 0.8);
    ch.strokeEllipse(372, 166, 44, 12);
    const gx = 640; ch.strokeRect(gx, 154, 130, 22); ch.lineBetween(gx + 43, 154, gx + 43, 176); ch.lineBetween(gx + 86, 154, gx + 86, 176); ch.lineBetween(gx, 165, gx + 130, 165);
    ch.lineStyle(1, 0xffffff, 0.6); ch.strokeRect(930, 156, 6, 6); ch.strokeRect(936, 156, 6, 6); ch.strokeRect(942, 156, 6, 6); // piko
    this.add.image(372, 167, 'can').setOrigin(0.5, 1).setDepth(10);

    // buildings (back row)
    const bs = [['h1', 70], ['h2', 235], ['h3', 420], ['h4', 590], ['h2', 1290], ['h3', 1470]];
    bs.forEach(([k, x], i) => {
      this.add.image(x, 128, k).setOrigin(0.5, 1).setDepth(-3);
      // window light (glows at dusk)
      this.addGlow(x + 12, 128 - 40, 14, 12);
      if (i % 2 === 0) this.add.image(x + 24, 128 - 56, 'parol' + ((i % 3) + 1)).setOrigin(0.5, 0).setDepth(-2);
      else this.add.image(x - 28, 128 - 56, 'parol' + ((i % 3) + 1)).setOrigin(0.5, 0).setDepth(-2);
    });
    this.add.image(1100, 128, 'store').setOrigin(0.5, 1).setDepth(-3);
    this.add.text(1100, 128 - 66, 'TINDAHAN NI ALING NENA', T(5, '#fff4d6', { backgroundColor: '#8a2a20', padding: { x: 2, y: 1 } })).setOrigin(0.5).setDepth(-2);
    this.add.text(1130, 128 - 8, 'BAWAL UTANG', T(5, '#c2362c', { backgroundColor: '#fff8e1', padding: { x: 2, y: 1 } })).setOrigin(0.5).setDepth(-2);
    this.addGlow(1100, 128 - 40, 80, 30);
    // hanging chichirya
    const cols = [0xe2572a, 0x33a38f, 0x7b6cd9, 0xf4b400, 0xd4537e, 0x2a7de1];
    for (let i = 0; i < 9; i++) { const px = this.add.rectangle(1050 + i * 12, 128 - 52, 6, 9, cols[i % 6]).setDepth(-2); this.tweens.add({ targets: px, angle: 6, yoyo: true, repeat: -1, duration: 700 + i * 60 }); }

    // poles + wires + banderitas
    this.poleX = [200, 520, 860, 1240, 1560];
    this.poleX.forEach(px => this.add.image(px, 128, 'pole').setOrigin(0.5, 1).setDepth(-2));
    const w = this.add.graphics().setDepth(-1).lineStyle(1, 0x2a2030, 1);
    const sag = (x1, y1, x2, y2, s) => { new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(x1, y1), new Phaser.Math.Vector2((x1 + x2) / 2, Math.max(y1, y2) + s), new Phaser.Math.Vector2(x2, y2)).draw(w); };
    for (let i = 0; i < this.poleX.length - 1; i++) { const a = this.poleX[i], b = this.poleX[i + 1]; sag(a - 10, 32, b - 10, 32, 14); sag(a + 10, 32, b + 10, 32, 10); sag(a - 8, 44, b + 8, 46, 20); sag(a + 6, 44, b - 6, 42, 8); }
    for (let x = 200; x < 1560; x += 340) this.add.image(x, 40, 'bander').setOrigin(0).setDisplaySize(340, 12).setDepth(-1);

    // sampayan + hoop + tsinelas lost
    this.add.rectangle(880, 128 - 28, 2, 28, 0x6b5b45).setDepth(0); this.add.rectangle(960, 128 - 28, 2, 28, 0x6b5b45).setDepth(0); this.add.rectangle(920, 128 - 26, 80, 1, 0xffffff).setDepth(0);
    [[0xe2572a, 888], [0x2a7de1, 904], [0xf4c20d, 920], [0xd4537e, 938], [0x33a38f, 950]].forEach(([c, x]) => { const cl = this.add.rectangle(x, 128 - 18, 9, 14, c).setDepth(0); this.tweens.add({ targets: cl, angle: 4, yoyo: true, repeat: -1, duration: 900 + x }); });
    this.add.image(1360, 128, 'hoop').setOrigin(0.5, 1).setDepth(-1);
    this.lostSlipper = this.add.image(1015, FEET + 14, 'tsinelas').setOrigin(0.5, 1).setDepth(6);

    // jeepney parked + driver
    this.jeep = this.add.image(930 + 100, 148 + 0, 'jeep').setOrigin(0.5, 1).setDepth(-1).setFlipX(false);
    this.jeep.x = 925; this.jeep.y = 143;

    // pomeranian wandering
    this.dog = this.add.image(520, FEET + 4, 'dog_0').setOrigin(0.5, 1).setDepth(8);
    this.dogT = 0; this.dogDir = 1;
    // chickens
    this.chickens = [250, 1210].map(x => { const c = this.add.image(x, FEET + 12, 'chick').setOrigin(0.5, 1).setDepth(7); this.tweens.add({ targets: c, y: FEET + 10, yoyo: true, repeat: -1, duration: 250 + Math.random() * 300 }); return c; });

    // NPCs (name, x, texture, lines, memory)
    this.spots = [];
    this.mama = this.npc('Mama', 150, 'mama', ['Eto na PHP 20 mo, anak. Wag mong ubusin sa chichirya ha!', 'Umuwi ka bago dumilim. Pag hindi, tsinelas ang makakausap mo.'], null, FEET);
    this.money = 20; this.hasToto = false; this.askedJunjun = false; this.storeUsed = false;
    this.npc('Jun-jun', 330, 'k1', ['Uy, ikaw taya!', 'Joke lang! Ako na naman. Daya ng sistema dito eh.', 'Tumbang preso tayo mamaya? Dala mo tsinelas mo ha.'], null, FEET - 1);
    this.npc('Bebang', 700, 'k2', ['Patintero tayo! Ako leader, bawal kumontra.', 'Ikaw sa gitna. Wag kang bibitaw sa linya ha, ha!'], null, FEET + 2);
    this.npc('Aling Nena', 1085, 'tindera', ['Hoy, wala nang utang ha. Cash is king, ako ang reyna.'], null, 122);
    this.npc('Manong Driver', 880, 'manong', ['Zzz... para po... Zzz...', 'Ay! Hindi pa ako bumabyahe, nagpapahinga lang.'], 'natulog_si_manong', FEET + 3);
    this.npc('Toto', 1400, 'k3', ['...', 'Ah, ikaw pala. Wala. Nag-sho-shoot lang ako ng bola.'], null, FEET);
    const self = this;
    const spotOf = n => this.spots.find(s => s.name === n);
    this.spots.push({ name: 'Pomeranian', get x() { return self.dog.x; }, line: ['Aw! Aw aw!', 'Ang lambot ng balahibo. Parang unan na may buntot.'], mem: 'pomeranian', pet: true });
    this.spots.push({ name: 'Tsinelas', x: 1015, pickup: true });
    this.spots.push({ name: 'Parol', x: 444, line: ['Umilaw ang parol sa kanto.', 'Amoy bibingka na yata sa malayo.'], mem: 'ang_parol' });

    // Aling Nena: spend PHP 20 on yourself, share, or try for utang
    spotOf('Aling Nena').action = () => {
      if (this.storeUsed) return this.say('Aling Nena', ['Balik ka bukas, ha! Wag kang mauutang!']);
      this.say('Aling Nena', ['Ano ang bibilhin mo, iho? Tingi lang, ha.'], () => this.choose('Aling Nena', `Pera mo: PHP ${this.money}`, [
        { label: 'ICE CANDY', fn: () => this.buy(3, 'Solo mo ang ice candy. Sarap!', 'brain_freeze') },
        { label: 'IHATI', fn: () => this.buy(5, 'Binuksan mo ang chichirya at ipinasa sa barkada.', 'hati_tayo') },
        { label: 'UTANG?', fn: () => { this.storeUsed = true; this.say('Aling Nena', ['(hindi tumitingin) Basahin mo ang karatula.'], () => this.addMemory('basahin_ang_karatula')); } },
      ]));
    };
    spotOf('Bebang').action = () => this.say('Bebang', spotOf('Bebang').line, () => this.choose('Bebang', 'Patintero tayo?', [
      { label: 'LARO TAYO!', fn: () => this.playPatintero() },
      { label: 'MAMAYA', fn: () => {} },
    ]));
    // Toto: bring him his lost tsinelas (rare helping memory)
    spotOf('Toto').action = () => {
      if (this.hasToto) { this.hasToto = false; this.say('Toto', ['Ha? Yan yung tsinelas ko!', 'Salamat... hindi ko alam na nawala pala. Sige na, laro na kayo.'], () => this.addMemory('tsinelas_ni_toto')); }
      else this.say('Toto', spotOf('Toto').line);
    };
    // Jun-jun goes quiet at 5:15. If you ask what's wrong, you get a memory (and the story).
    spotOf('Jun-jun').action = () => {
      const sp = spotOf('Jun-jun');
      if (this.elapsed / RUN_MS < 0.625) return this.say('Jun-jun', sp.line, () => this.choose('Jun-jun', 'Tumbang preso tayo?', [
        { label: 'LARO TAYO!', fn: () => this.playTumbang() },
        { label: 'MAMAYA', fn: () => {} },
      ]));
      if (this.askedJunjun) return this.say('Jun-jun', ['Sige na, laro na tayo. Wag kang tumingin nang ganyan.']);
      this.say('Jun-jun', ['Uy... hehe. Wala, tahimik lang ako ngayon.'], () => this.choose('Jun-jun', 'Ano ang gagawin mo?', [
        { label: 'LARO NA', fn: () => this.say('Jun-jun', ['Sige! Tumbang preso! Joke, ikaw na ang una.'], () => this.playTumbang()) },
        { label: 'ANO BA YAN?', fn: () => { this.askedJunjun = true; this.say('Jun-jun', ['Wala, napuwing lang.', 'Hehe. Tara, laro pa tayo bago dumilim.'], () => this.addMemory('tawa_ni_junjun')); } },
      ]));
    };

    // player
    this.player = this.add.image(190, FEET, 'pl_0').setOrigin(0.5, 1).setDepth(9);
    this.shadow = this.add.ellipse(190, FEET + 1, 12, 4, 0x000000, 0.25).setDepth(5);
    this.facing = 1; this.walkT = 0; this.dustT = 0;
    this.cameras.main.startFollow(this.player, true, 0.12, 0, -20, 0);

    // lighting
    this.mult = this.add.rectangle(0, 0, W, H, 0xffffff).setOrigin(0).setScrollFactor(0).setDepth(50).setBlendMode(Phaser.BlendModes.MULTIPLY);
    this.fireflies = [];
    for (let i = 0; i < 14; i++) { const f = this.add.rectangle(Math.random() * WORLD, 100 + Math.random() * 60, 1.5, 1.5, 0xfff3a0).setDepth(55).setAlpha(0); this.fireflies.push({ o: f, ph: Math.random() * 6, bx: f.x, by: f.y }); }

    // UI
    this.ui = this.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.add.image(10, 10, 'coin').setScrollFactor(0).setDepth(100);
    this.walletTxt = this.add.text(18, 6, 'PHP 20', T(7, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setScrollFactor(0).setDepth(100);
    this.add.image(W - 50, 11, 'polaroid').setScrollFactor(0).setDepth(100).setScale(0.8);
    this.memTxt = this.add.text(W - 42, 6, '0', T(7, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setScrollFactor(0).setDepth(100);
    this.prompt = this.add.text(0, 0, '', T(6, '#3a2a1a', { backgroundColor: '#fffdf0', padding: { x: 3, y: 2 } })).setOrigin(0.5, 1).setDepth(30).setVisible(false);
    this.hint = this.add.text(W / 2, H - 6, 'HOLD LEFT / RIGHT TO WALK', T(6, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setOrigin(0.5, 1).setScrollFactor(0).setDepth(100).setVisible(false);
    this.toast = this.add.container(W / 2, -30).setScrollFactor(0).setDepth(120);

    // action button (phone friendly)
    this.act = this.add.text(W - 8, H - 8, 'TAP', T(8, '#3a2a1a', { backgroundColor: '#ffd43b', padding: { x: 7, y: 6 } })).setOrigin(1, 1).setScrollFactor(0).setDepth(100).setVisible(false).setInteractive({ useHandCursor: true });
    this.act.on('pointerdown', () => this.useSpot());

    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys('A,D,E,SPACE');
    this.input.keyboard.on('keydown-SPACE', () => this.advanceOrUse());
    this.input.keyboard.on('keydown-E', () => this.advanceOrUse());
    this.input.keyboard.on('keydown-ENTER', () => this.advanceOrUse());

    this.say('Mama', ['Eto, anak. PHP 20 lang yan ha.', 'Umuwi ka bago dumilim!', 'Hoy, naka-tsinelas ka ba? Joke. Sige na, laro na.'], () => {
      this.state = 'walking'; this.hint.setVisible(true); this.time.delayedCall(6000, () => this.hint.setVisible(false));
    }, 'mama_0');
  }

  addGlow(x, y, w, h) {
    const g = this.add.rectangle(x, y, w, h, 0xffd36b).setDepth(60).setAlpha(0);
    const halo = this.add.image(x, y, 'glow').setDepth(60).setAlpha(0).setDisplaySize(w * 2.2, h * 3);
    this.glowObjs.push(g, halo);
  }

  npc(name, x, key, lines, mem, y) {
    const img = this.add.image(x, y, key + '_0').setOrigin(0.5, 1).setDepth(8);
    this.tweens.add({ targets: img, y: y - 1, yoyo: true, repeat: -1, duration: 500 + Math.random() * 300 });
    if (name !== 'Mama') this.add.ellipse(x, y + 1, 12, 4, 0x000000, 0.2).setDepth(5);
    const sp = { name, x, line: lines, mem, img, key };
    this.spots.push(sp); return img;
  }

  // ------------------------------------------------------------ dialog
  say(name, lines, done, portrait) {
    this.clearDialog(); this.lock = true; this.dlgOpenAt = this.time.now;
    this.dlgLines = lines; this.dlgI = 0; this.dlgDone = done; this.dlgName = name; this.dlgObjs = [];
    const g = this.add.graphics().setScrollFactor(0).setDepth(110);
    g.fillStyle(0x3a2a1a, 1).fillRect(8, H - 58, W - 16, 52); g.fillStyle(0xfff4d6, 1).fillRect(10, H - 56, W - 20, 48);
    g.fillStyle(0xd8362c, 1).fillRect(14, H - 64, Math.max(48, name.length * 7 + 12), 12);
    this.dlgObjs.push(g);
    this.dlgObjs.push(this.add.text(20, H - 62, name, T(7, '#ffffff')).setScrollFactor(0).setDepth(111));
    this.dlgText = this.add.text(18, H - 46, '', T(7, '#3a2a1a', { wordWrap: { width: W - 40 }, lineSpacing: 4 })).setScrollFactor(0).setDepth(111);
    this.dlgObjs.push(this.dlgText);
    this.nextArrow = this.add.text(W - 20, H - 16, 'v', T(8, '#d8362c')).setScrollFactor(0).setDepth(111).setVisible(false);
    this.tweens.add({ targets: this.nextArrow, y: H - 13, yoyo: true, repeat: -1, duration: 300 });
    this.dlgObjs.push(this.nextArrow);
    this.zone = this.add.zone(0, 0, W, H).setOrigin(0).setScrollFactor(0).setDepth(105).setInteractive();
    this.zone.on('pointerup', () => this.advance());
    this.dlgObjs.push(this.zone);
    this.typeLine();
  }
  typeLine() {
    const full = this.dlgLines[this.dlgI]; this.dlgFull = full; this.dlgChars = 0; this.nextArrow.setVisible(false);
    if (this.typer) this.typer.remove();
    this.typer = this.time.addEvent({ delay: 28, repeat: full.length - 1, callback: () => { this.dlgChars++; this.dlgText.setText(full.slice(0, this.dlgChars)); if (this.dlgChars >= full.length) this.nextArrow.setVisible(true); } });
  }
  advance() {
    if (!this.dlgObjs || this.time.now - this.dlgOpenAt < 250) return;
    if (this.dlgChars < this.dlgFull.length) { this.typer.remove(); this.dlgChars = this.dlgFull.length; this.dlgText.setText(this.dlgFull); this.nextArrow.setVisible(true); return; }
    this.dlgI++;
    if (this.dlgI < this.dlgLines.length) { this.dlgOpenAt = this.time.now - 200; this.typeLine(); return; }
    const done = this.dlgDone; this.clearDialog(); this.lock = false; if (done) done();
  }
  advanceOrUse() { if (this.dlgObjs && this.dlgObjs.length) this.advance(); else this.useSpot(); }
  clearDialog() { if (this.typer) this.typer.remove(); (this.dlgObjs || []).forEach(o => o.destroy()); this.dlgObjs = []; }

  choose(name, text, options) {
    this.clearDialog(); this.lock = true; this.dlgObjs = [];
    const g = this.add.graphics().setScrollFactor(0).setDepth(110);
    g.fillStyle(0x3a2a1a, 1).fillRect(8, H - 70, W - 16, 64); g.fillStyle(0xfff4d6, 1).fillRect(10, H - 68, W - 20, 60); g.fillStyle(0xd8362c, 1).fillRect(14, H - 76, name.length * 7 + 20, 12);
    this.dlgObjs.push(g, this.add.text(20, H - 74, name, T(7, '#fff')).setScrollFactor(0).setDepth(111), this.add.text(18, H - 60, text, T(7, '#3a2a1a', { wordWrap: { width: W - 40 } })).setScrollFactor(0).setDepth(111));
    options.forEach((o, i) => {
      const b = this.add.text(W / 2 + (i - (options.length - 1) / 2) * 90, H - 22, o.label, T(7, '#3a2a1a', { backgroundColor: '#ffd43b', padding: { x: 6, y: 5 } })).setOrigin(0.5).setScrollFactor(0).setDepth(112).setInteractive({ useHandCursor: true });
      b.on('pointerup', () => { this.clearDialog(); this.lock = false; o.fn(); });
      this.dlgObjs.push(b);
    });
  }

  // ------------------------------------------------------------ interaction
  nearSpot() {
    let best = null, d = 1e9;
    this.spots.forEach(s => { const dx = Math.abs(s.x - this.player.x); if (dx < 30 && dx < d && !(s.done && s.pickup)) { best = s; d = dx; } });
    return best;
  }
  useSpot() {
    if (this.lock || this.state !== 'walking') return;
    const s = this.nearSpot(); if (!s) return;
    if (s.pet) {
      for (let i = 0; i < 5; i++) { const h = this.add.image(s.x + Phaser.Math.Between(-8, 8), FEET - 12, 'heart').setDepth(40); this.tweens.add({ targets: h, y: h.y - 22, alpha: 0, duration: 900, delay: i * 120, onComplete: () => h.destroy() }); }
      this.petting = this.time.now + 1500;
    }
    this.act.setVisible(false);
    if (s.pickup) {
      s.done = true; this.lostSlipper.destroy(); this.hasToto = true;
      return this.say('Tsinelas', ['Nakita mo ang tsinelas sa ilalim ng jeepney.', 'Pamilyar... parang kay Toto yata ito.']);
    }
    if (s.action) return s.action(s);
    this.say(s.name, s.line, () => { if (s.mem) this.addMemory(s.mem); });
  }
  playTumbang() { this.playMini('Tumbang'); }
  playPatintero() { this.playMini('Patintero'); }
  playMini(key) {
    this.lock = true; this.prompt.setVisible(false); this.act.setVisible(false);
    this.scene.pause();
    this.scene.launch(key, { p: this.elapsed / RUN_MS, done: res => {
      this.scene.stop(key); this.scene.resume(); this.lock = false;
      this.elapsed += RUN_MS * 0.05; // playing costs time: the sky keeps moving
      if (res && res.mem) this.addMemory(res.mem);
    } });
  }
  buy(cost, line, id) {
    this.storeUsed = true; this.money = Math.max(0, this.money - cost); this.walletTxt.setText('PHP ' + this.money);
    this.say('Aling Nena', [`Sige, PHP ${cost}. May sukli ka pa.`, line], () => this.addMemory(id));
  }
  addMemory(id) {
    if (this.memories.has(id)) return;
    const label = MEMORIES[id][0];
    this.memories.add(id); this.memTxt.setText(String(this.memories.size));
    const bg = this.add.rectangle(0, 0, 240, 22, 0xfff4d6).setStrokeStyle(2, 0x3a2a1a);
    const ic = this.add.image(-108, 0, 'polaroid').setScale(1);
    const t1 = this.add.text(-96, -7, 'BAGONG ALAALA!', T(5, '#d8362c')); const t2 = this.add.text(-96, 1, label, T(6, '#3a2a1a'));
    this.toast.add([bg, ic, t1, t2]);
    this.tweens.add({ targets: this.toast, y: 20, duration: 300, ease: 'Back.out', hold: 0, yoyo: false, onComplete: () => this.time.delayedCall(2200, () => this.tweens.add({ targets: this.toast, y: -30, duration: 300, onComplete: () => { this.toast.removeAll(true); } })) });
  }

  // ------------------------------------------------------------ loop
  update(_, dtMs) {
    const dt = dtMs / 1000;
    const walkingFree = this.state === 'walking' && !this.lock;
    if (this.state === 'walking' && !this.lock) this.elapsed += dtMs;
    const p = Math.min(this.elapsed / RUN_MS, 1);
    this.paintWorld(p, dt);

    // dog wander
    this.dogT += dt;
    if (this.time.now > (this.petting || 0)) { this.dog.x += this.dogDir * 8 * dt; if (this.dog.x > 610) this.dogDir = -1; if (this.dog.x < 480) this.dogDir = 1; this.dog.setFlipX(this.dogDir < 0); }
    this.dog.setTexture('dog_' + (Math.floor(this.dogT * 5) % 2));

    if (walkingFree) {
      let dir = 0;
      if (this.cursors.left.isDown || this.keys.A.isDown) dir = -1; else if (this.cursors.right.isDown || this.keys.D.isDown) dir = 1;
      const ptr = this.input.activePointer;
      if (!dir && ptr.isDown && !this.pointerOnButton(ptr)) dir = ptr.x / this.scale.displayScale.x < W / 2 ? -1 : 1;
      if (dir) {
        this.facing = dir; this.player.x = Phaser.Math.Clamp(this.player.x + dir * 62 * dt, 20, WORLD - 20);
        this.walkT += dt * 9; this.player.setTexture('pl_' + (1 + (Math.floor(this.walkT) % 2)));
        this.player.setFlipX(dir < 0);
        this.dustT += dt; if (this.dustT > 0.18) { this.dustT = 0; const d = this.add.image(this.player.x - dir * 4, FEET - 1, 'dust').setDepth(7).setAlpha(0.7); this.tweens.add({ targets: d, y: d.y - 4, alpha: 0, scale: 1.8, duration: 450, onComplete: () => d.destroy() }); }
      } else { this.player.setTexture('pl_0'); }
      this.shadow.setPosition(this.player.x, FEET + 1);

      const s = this.nearSpot();
      if (s) { this.prompt.setText(s.pet ? 'PET' : s.pickup ? 'PICK UP' : 'TALK').setPosition(s.x, (s.img ? s.img.y : FEET) - 30).setVisible(true); this.act.setText(s.pet ? 'PET' : s.pickup ? 'PICK' : 'TALK').setVisible(true); }
      else { this.prompt.setVisible(false); this.act.setVisible(false); }
      if (p >= 1) this.mamaCalls();
    } else { this.prompt.setVisible(false); this.act.setVisible(false); }
  }
  pointerOnButton(ptr) { return this.act.visible && this.act.getBounds().contains(ptr.x / this.scale.displayScale.x, ptr.y / this.scale.displayScale.y); }

  paintWorld(p, dt) {
    const top = ramp(SKY, p), hor = mix(top, p > 0.9 ? 0xff9a6a : 0xffe9c0, 0.5);
    this.skyG.clear(); for (let i = 0; i < 9; i++) { this.skyG.fillStyle(mix(top, hor, i / 8), 1); this.skyG.fillRect(0, i * 11, W, 12); }
    this.sun.setPosition(250 - p * 30, 30 + p * 85).setScale(1 + p * 0.5).setTint(p > 0.6 ? 0xffb070 : 0xffffff);
    this.clouds.forEach((c, i) => { c.x += (4 + i * 2) * dt; if (c.x > W + 40) c.x = -40; c.setTint(mix(0xffffff, ramp(SKY, Math.min(p + 0.05, 1)), 0.45)); });
    this.mult.fillColor = ramp(MULT, p);
    const night = Phaser.Math.Clamp((p - 0.62) / 0.3, 0, 1);
    this.glowObjs.forEach((g, i) => g.setAlpha(night * (i % 2 ? 0.55 : 0.9)));
    this.fireflies.forEach(f => { f.ph += dt * 2; f.o.x = f.bx + Math.sin(f.ph) * 8; f.o.y = f.by + Math.cos(f.ph * 1.3) * 5; f.o.setAlpha(night * (0.4 + 0.6 * Math.sin(f.ph * 3) ** 2)); });
  }

  // ------------------------------------------------------------ Mama's call + endings
  mamaCalls() {
    this.state = 'called'; this.lock = true; this.prompt.setVisible(false); this.act.setVisible(false);
    this.say('Mama (sa malayo)', ['UWIAN NA! Gabi na, anak!', 'Naririnig kita diyan! Wag kang magpanggap!'], () => {
      this.choose('Mama', 'Ano, uuwi ka na?', [
        { label: 'UMUWI NA', fn: () => this.end(false) },
        { label: 'DITO LANG', fn: () => this.end(true) },
      ]);
    });
  }
  end(secret) {
    this.state = 'ended'; this.lock = true;
    const dark = this.add.rectangle(0, 0, W, H, secret ? 0x2a1030 : 0x0b1030, 0).setOrigin(0).setScrollFactor(0).setDepth(130);
    this.tweens.add({ targets: dark, alpha: 0.88, duration: 900 });
    const n = this.memories.size;
    const title = secret ? 'ANG TSINELAS NI MAMA' : 'UWI NA';
    const body = secret ? 'Hindi ka umuwi...\nSumipol ang tsinelas.\nMiss! Pero ramdam mo ang hangin.' : 'Naghihintay si Mama sa pinto.\nMainit ang sinaing. Okay ang araw.';
    this.time.delayedCall(900, () => {
      this.add.text(W / 2, 30, title, T(12, '#ffd43b', { stroke: '#b3261e', strokeThickness: 4 })).setOrigin(0.5).setScrollFactor(0).setDepth(131);
      this.add.text(W / 2, 74, body, T(7, '#fff8e0', { align: 'center', lineSpacing: 6 })).setOrigin(0.5).setScrollFactor(0).setDepth(131);
      this.add.image(W / 2 - 40, 114, 'polaroid').setScrollFactor(0).setDepth(131).setScale(1.5);
      this.add.text(W / 2 - 24, 108, `${n} alaala nakolekta`, T(7, '#fff8e0')).setScrollFactor(0).setDepth(131);
      this.add.text(W / 2, 138, this.askedJunjun ? 'May alaala ka kay Jun-jun.\n(Scrapbook and goodbye scene coming soon)' : 'Blangko ang slot ni Jun-jun sa scrapbook...\n(Scrapbook and goodbye scene coming soon)', T(5, '#c8c0e0', { align: 'center' })).setOrigin(0.5).setScrollFactor(0).setDepth(131);
      const again = this.add.text(W / 2, 160, 'PLAY AGAIN', T(8, '#3a2a1a', { backgroundColor: '#ffd43b', padding: { x: 8, y: 5 } })).setOrigin(0.5).setScrollFactor(0).setDepth(131).setInteractive({ useHandCursor: true });
      again.on('pointerup', () => this.scene.start('Title'));
    });
  }
}

// ------------------------------------------------------------ Tumbang preso mini-game
// Throw the tsinelas at the can (timing meter), then run: grab your slipper and get back
// to the toe-line before the taya (Jun-jun) stands the can up and tags you.
class TumbangScene extends Phaser.Scene {
  constructor() { super('Tumbang'); }
  init(data) { this.p = data.p || 0; this.done = data.done; }
  create() {
    makeAssets(this);
    const LINE = 55, CAN = 205, GY = 150;
    Object.assign(this, { LINE, CAN, GY, throwsLeft: 3, phase: 'intro', carrying: false, meter: 0, dirM: 1, finished: false });
    // scene
    const sky = this.add.graphics(); const top = ramp(SKY, this.p), hor = mix(top, 0xffe9c0, 0.45);
    for (let i = 0; i < 9; i++) { sky.fillStyle(mix(top, hor, i / 8), 1); sky.fillRect(0, i * 11, W, 12); }
    this.add.image(-20, 62, 'hill').setOrigin(0).setTint(0x7aa882); this.add.image(380, 62, 'hill').setOrigin(0).setTint(0x7aa882);
    this.add.image(300, 128, 'h2').setOrigin(0.5, 1); this.add.image(24, 128, 'palm').setOrigin(0.5, 1).setScale(0.8);
    this.add.tileSprite(0, 128, W, 20, 'walk').setOrigin(0); this.add.tileSprite(0, 148, W, 32, 'road').setOrigin(0);
    const ch = this.add.graphics().lineStyle(1, 0xffffff, 0.85); ch.strokeEllipse(CAN, GY + 8, 40, 11); ch.lineBetween(LINE + 12, GY + 4, LINE + 12, GY + 20);
    this.add.text(LINE + 12, GY + 22, 'LINYA', T(4, '#ffffff')).setOrigin(0.5);
    this.can = this.add.image(CAN, GY + 8, 'can').setOrigin(0.5, 1);
    this.jun = this.add.image(CAN + 28, GY, 'k1_0').setOrigin(0.5, 1).setFlipX(true);
    this.pl = this.add.image(LINE, GY, 'pl_0').setOrigin(0.5, 1);
    this.slip = this.add.image(LINE + 10, GY - 8, 'tsinelas').setOrigin(0.5, 1).setVisible(false);
    this.mult = this.add.rectangle(0, 0, W, H, ramp(MULT, this.p)).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(50);
    // meter
    this.mx = 90; this.mw = 140; this.my = 22;
    this.mg = this.add.graphics().setDepth(60);
    this.add.text(W / 2, 8, 'TUMBANG PRESO', T(8, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setOrigin(0.5).setDepth(60);
    this.info = this.add.text(W / 2, 36, '', T(6, '#3a2a1a', { backgroundColor: '#fffdf0', padding: { x: 4, y: 3 } })).setOrigin(0.5).setDepth(60);
    this.lives = this.add.text(8, H - 14, '', T(7, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setDepth(60);
    this.keys = this.input.keyboard.addKeys('A,D,LEFT,RIGHT,SPACE');
    this.input.on('pointerdown', () => this.tap());
    this.input.keyboard.on('keydown-SPACE', () => this.tap());
    this.hintText('Hawakan mo ang TAP kapag nasa berde ang meter!', 'aim');
    this.refreshLives();
  }
  refreshLives() { this.lives.setText('TSINELAS: ' + 'O '.repeat(this.throwsLeft)); }
  hintText(t, ph) { this.info.setText(t); this.phase = ph || this.phase; }
  tap() {
    if (this.phase === 'aim') this.throwIt();
    else if (this.phase === 'end') this.finish();
  }
  throwIt() {
    this.phase = 'flying'; this.throwsLeft--; this.refreshLives();
    const power = this.meter, landX = this.LINE + power * 250;
    const hit = Math.abs(landX - this.CAN) <= 18, roof = landX > 262;
    this.slip.setVisible(true).setPosition(this.LINE + 10, this.GY - 20).setAngle(0);
    const sx = this.slip.x, tx = roof ? 300 : landX, ty = roof ? 62 : this.GY;
    this.tweens.addCounter({ from: 0, to: 1, duration: 750, onUpdate: tw => {
      const t = tw.getValue(); this.slip.x = lerp(sx, tx, t); this.slip.y = lerp(this.GY - 20, ty, t) - Math.sin(Math.PI * t) * 55; this.slip.angle += 22;
    }, onComplete: () => this.landed(hit, roof, tx) });
  }
  landed(hit, roof, x) {
    this.slip.setAngle(0);
    if (roof) { this.endWith('Naku! Sa bubong ni Aling Nena lumapag ang tsinelas mo!\nPati si Manong, nagtaka.', 'tsinelas_sa_bubong'); return; }
    if (hit) {
      this.tweens.add({ targets: this.can, angle: 90, x: this.CAN - 8, duration: 200 });
      this.slip.x = this.CAN - 30; this.slip.y = this.GY;
      this.hintText('TUMBA ANG LATA! Takbo! Kunin ang tsinelas, balik sa linya!', 'run');
      this.runT = 0; this.junStand = 1.4; this.junGo = false; this.canUp = false;
      this.add.text(this.CAN + 28, this.GY - 34, 'Aba, sandali!', T(5, '#3a2a1a', { backgroundColor: '#fffdf0', padding: { x: 2, y: 1 } })).setOrigin(0.5).setDepth(40).setName('wob');
      return;
    }
    this.slip.x = x; this.slip.y = this.GY;
    if (this.throwsLeft <= 0) { this.endWith('Sayang! Wala nang tsinelas.\nHindi tumama ang lata sa tatlong tira.', null); return; }
    this.hintText(x < this.CAN ? 'Kulang! Mas malakas!' : 'Sobra! Mas mahina!', 'aim');
    this.time.delayedCall(700, () => this.slip.setVisible(false));
  }
  endWith(text, mem) {
    this.phase = 'end'; this.result = { mem };
    this.add.rectangle(W / 2, H / 2, W - 40, 64, 0xfff4d6).setStrokeStyle(2, 0x3a2a1a).setDepth(70);
    this.add.text(W / 2, H / 2 - 8, text, T(6, '#3a2a1a', { align: 'center', lineSpacing: 5 })).setOrigin(0.5).setDepth(71);
    this.add.text(W / 2, H / 2 + 22, mem ? 'BAGONG ALAALA! TAP PARA TUMULOY' : 'TAP PARA TUMULOY', T(5, '#d8362c')).setOrigin(0.5).setDepth(71);
    this.meterOn = false;
  }
  finish() { if (this.finished) return; this.finished = true; if (this.done) this.done(this.result || {}); }
  update(_, dtMs) {
    const dt = dtMs / 1000;
    // meter
    this.mg.clear();
    if (this.phase === 'aim' || this.phase === 'flying') {
      if (this.phase === 'aim') { this.meter += this.dirM * 0.8 * dt; if (this.meter > 1) { this.meter = 1; this.dirM = -1; } if (this.meter < 0) { this.meter = 0; this.dirM = 1; } }
      const g = this.mg, x = this.mx, y = this.my, w = this.mw;
      g.fillStyle(0x3a2a1a, 1).fillRect(x - 2, y - 2, w + 4, 10); g.fillStyle(0xe8d8b0, 1).fillRect(x, y, w, 6);
      const cz0 = (this.CAN - 18 - this.LINE) / 250, cz1 = (this.CAN + 18 - this.LINE) / 250;
      g.fillStyle(0xd8362c, 1).fillRect(x + w * 0.83, y, w * 0.17, 6); // sobra: sa bubong
      g.fillStyle(0x4cc060, 1).fillRect(x + w * cz0, y, w * (cz1 - cz0), 6);
      g.fillStyle(0xffffff, 1).fillRect(x + w * this.meter - 1, y - 3, 3, 12);
    }
    if (this.phase !== 'run') return;
    this.runT += dt;
    let dir = 0;
    if (this.keys.A.isDown || this.keys.LEFT.isDown) dir = -1; else if (this.keys.D.isDown || this.keys.RIGHT.isDown) dir = 1;
    const ptr = this.input.activePointer; if (!dir && ptr.isDown) dir = ptr.x / this.scale.displayScale.x < W / 2 ? -1 : 1;
    this.pl.x = Phaser.Math.Clamp(this.pl.x + dir * 90 * dt, this.LINE, 280);
    if (dir) { this.pl.setFlipX(dir < 0); this.pl.setTexture('pl_' + (1 + (Math.floor(this.runT * 9) % 2))); } else this.pl.setTexture('pl_0');
    if (this.carrying) this.slip.setPosition(this.pl.x + (this.pl.flipX ? -6 : 6), this.GY - 10);
    // taya fixes can then chases
    if (!this.canUp && this.runT >= this.junStand) { this.canUp = true; this.junGo = true; this.can.setAngle(0).setX(this.CAN); const w = this.children.getByName('wob'); if (w) w.destroy(); this.hintText('Tinatayo na niya ang lata! Takbo!', 'run'); }
    if (this.junGo) { this.jun.x += Math.sign(this.pl.x - this.jun.x) * 70 * dt; this.jun.setFlipX(this.pl.x < this.jun.x); this.jun.setTexture('k1_' + (1 + (Math.floor(this.runT * 9) % 2))); }
    if (!this.carrying && Math.abs(this.pl.x - this.slip.x) < 8) { this.carrying = true; this.hintText('Hawak mo na! Balik sa linya!', 'run'); }
    if (this.junGo && Math.abs(this.pl.x - this.jun.x) < 9) { this.phase = 'x'; this.endWith('Natag ka ni Jun-jun!\n"Taya ka na! Taya! Taya!"', null); return; }
    if (this.carrying && this.pl.x <= this.LINE + 4) { this.phase = 'x'; this.endWith('Nakabalik ka sa linya!\nSi Jun-jun: "Daya mo! Ang bilis mo!"', 'tumba_ang_lata'); }
  }
}

// ------------------------------------------------------------ Patintero mini-game
// Cross all three chalk lines to the other side and come back ("isang gabi").
// Guards slide up and down their own line; they can only tag you while you stand on it.
class PatinteroScene extends Phaser.Scene {
  constructor() { super('Patintero'); }
  init(data) { this.p = data.p || 0; this.done = data.done; }
  create() {
    makeAssets(this);
    this.finished = false; this.phase = 'go'; this.leg = 'out'; this.t = 0;
    const sky = this.add.graphics(); const top = ramp(SKY, this.p), hor = mix(top, 0xffe9c0, 0.45);
    for (let i = 0; i < 9; i++) { sky.fillStyle(mix(top, hor, i / 8), 1); sky.fillRect(0, i * 11, W, 12); }
    this.add.image(-20, 46, 'hill').setOrigin(0).setTint(0x7aa882); this.add.image(380, 46, 'hill').setOrigin(0).setTint(0x7aa882);
    this.add.image(60, 100, 'h3').setOrigin(0.5, 1); this.add.image(250, 100, 'h4').setOrigin(0.5, 1);
    this.add.tileSprite(0, 100, W, 16, 'walk').setOrigin(0); this.add.tileSprite(0, 116, W, 64, 'road').setOrigin(0);
    this.X = [105, 170, 235]; this.minY = 128; this.maxY = 172;
    const ch = this.add.graphics().lineStyle(1, 0xffffff, 0.9);
    ch.strokeRect(40, 120, 240, 58); this.X.forEach(x => ch.lineBetween(x, 120, x, 178)); ch.lineBetween(40, 149, 280, 149);
    this.add.text(46, 109, 'LINYA MO', T(4, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 2 }));
    this.add.text(246, 109, 'TAGPUAN', T(4, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 2 }));
    const speeds = [62, 78, 70], tints = [0xffffff, 0xffc8a0, 0xa8d8ff], starts = [140, 160, 150];
    this.guards = this.X.map((x, i) => ({ x, spr: this.add.image(x, starts[i], 'k2_0').setOrigin(0.5, 1).setTint(tints[i]), dir: i % 2 ? 1 : -1, sp: speeds[i], flip: 0.6 + i * 0.4 }));
    this.pl = this.add.image(54, 150, 'pl_0').setOrigin(0.5, 1);
    this.add.rectangle(0, 0, W, H, ramp(MULT, this.p)).setOrigin(0).setBlendMode(Phaser.BlendModes.MULTIPLY).setDepth(50);
    this.add.text(W / 2, 8, 'PATINTERO', T(8, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 3 })).setOrigin(0.5).setDepth(60);
    this.info = this.add.text(W / 2, 28, 'Lampasan ang 3 linya, tapos balik! Iwasan ang taya.', T(5, '#3a2a1a', { backgroundColor: '#fffdf0', padding: { x: 4, y: 3 } })).setOrigin(0.5).setDepth(60);
    this.keys = this.input.keyboard.addKeys('A,D,W,S,LEFT,RIGHT,UP,DOWN,SPACE');
    this.input.on('pointerdown', () => { if (this.phase === 'end') this.finish(); });
    this.input.keyboard.on('keydown-SPACE', () => { if (this.phase === 'end') this.finish(); });
    this.add.text(8, H - 12, 'Hawakan ang screen o arrow keys para gumalaw', T(4, '#fff8e0', { stroke: '#3a2a1a', strokeThickness: 2 })).setDepth(60);
  }
  endWith(text, mem) {
    this.phase = 'end'; this.result = { mem };
    this.add.rectangle(W / 2, H / 2, W - 40, 64, 0xfff4d6).setStrokeStyle(2, 0x3a2a1a).setDepth(70);
    this.add.text(W / 2, H / 2 - 8, text, T(6, '#3a2a1a', { align: 'center', lineSpacing: 5 })).setOrigin(0.5).setDepth(71);
    this.add.text(W / 2, H / 2 + 22, mem ? 'BAGONG ALAALA! TAP PARA TUMULOY' : 'TAP PARA TUMULOY', T(5, '#d8362c')).setOrigin(0.5).setDepth(71);
  }
  finish() { if (this.finished) return; this.finished = true; if (this.done) this.done(this.result || {}); }
  update(_, dtMs) {
    if (this.phase !== 'go') return;
    const dt = dtMs / 1000; this.t += dt;
    this.guards.forEach(g => {
      g.spr.y += g.dir * g.sp * dt;
      if (g.spr.y > this.maxY) { g.spr.y = this.maxY; g.dir = -1; } if (g.spr.y < this.minY) { g.spr.y = this.minY; g.dir = 1; }
      g.flip -= dt; if (g.flip <= 0) { g.flip = 0.8 + Math.random() * 1.2; if (Math.random() < 0.35) g.dir *= -1; }
      g.spr.setTexture('k2_' + (1 + (Math.floor(this.t * 8) % 2)));
    });
    let dx = 0, dy = 0; const k = this.keys;
    if (k.A.isDown || k.LEFT.isDown) dx = -1; else if (k.D.isDown || k.RIGHT.isDown) dx = 1;
    if (k.W.isDown || k.UP.isDown) dy = -1; else if (k.S.isDown || k.DOWN.isDown) dy = 1;
    const ptr = this.input.activePointer;
    if (!dx && !dy && ptr.isDown) {
      const px = ptr.x / this.scale.displayScale.x, py = ptr.y / this.scale.displayScale.y;
      if (Math.abs(px - this.pl.x) > 4) dx = Math.sign(px - this.pl.x); if (Math.abs(py - this.pl.y) > 4) dy = Math.sign(py - this.pl.y);
    }
    const len = Math.hypot(dx, dy) || 1;
    this.pl.x = Phaser.Math.Clamp(this.pl.x + dx / len * 70 * dt, 42, 278); this.pl.y = Phaser.Math.Clamp(this.pl.y + dy / len * 70 * dt, this.minY, this.maxY);
    if (dx) this.pl.setFlipX(dx < 0);
    if (dx || dy) this.pl.setTexture('pl_' + (1 + (Math.floor(this.t * 9) % 2))); else this.pl.setTexture('pl_0');
    // tag: a guard tags you only while you are on his line
    for (const g of this.guards) if (Math.abs(this.pl.x - g.x) < 8 && Math.abs(this.pl.y - g.spr.y) < 11) { this.endWith('Tapak! Taya ka!\nNatapakan mo ang linya habang nakangiti ka pa.', 'tapak_taya_ka'); return; }
    if (this.leg === 'out' && this.pl.x >= 262) { this.leg = 'back'; this.info.setText('Nakalusot ka! Balik naman!'); }
    if (this.leg === 'back' && this.pl.x <= 52) this.endWith('Isang gabi!\nSi Bebang: "Sige na nga, ikaw na leader."', 'isang_gabi');
  }
}

function boot() {
  window.__game = new Phaser.Game({
    type: Phaser.AUTO, parent: 'game', width: W, height: H, pixelArt: true, roundPixels: true,
    backgroundColor: '#140f24',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [TitleScene, StreetScene, TumbangScene, PatinteroScene],
  });
}
// wait for the pixel font so the first screen looks right (never block longer than 1.5s)
Promise.race([document.fonts.load("8px 'Press Start 2P'"), new Promise(r => setTimeout(r, 1500))]).then(boot, boot);
