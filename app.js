{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const lim = (x, a, b) => Math.max(a, Math.min(b, x));
const suave = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const quieto = matchMedia("(prefers-reduced-motion:reduce)").matches;
const cuandoVea = (el, f, op = {}) => { const o = new IntersectionObserver(es => es.forEach(e => f(e.isIntersecting, e)), op); o.observe(el); return o; };

/* ============ Sonido: intenta sonar solo. Si el navegador no lo permite, se prende con el botón o con el primer clic en la página ============ */
let ac, rueda;
function encender() {
  if (!ac) {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    const n = ac.sampleRate * 2, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); let u = 0;
    for (let i = 0; i < n; i++) { u = (u + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.2; }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = b; s.loop = true; f.type = "bandpass"; f.frequency.value = 220; f.Q.value = .8; g.gain.value = 0;
    s.connect(f).connect(g).connect(ac.destination); s.start(); rueda = { f, g };
  }
  return ac.resume();
}
const bSon = $("#sonido"), GESTOS = ["pointerdown", "pointerup", "touchend", "click", "keydown"]; let mudo = false;
try { mudo = localStorage.getItem("sonido") === "no"; } catch {}
const pintaSon = () => { const on = !mudo && !!ac && ac.state === "running"; bSon.setAttribute("aria-pressed", on); bSon.title = on ? "Quitar sonido" : "Poner sonido"; };
const primero = e => { if (mudo || (e.target.closest && e.target.closest("#sonido"))) return; encender().then(() => { pintaSon(); if (ac.state === "running") GESTOS.forEach(n => removeEventListener(n, primero)); }).catch(() => {}); };
GESTOS.forEach(n => addEventListener(n, primero, { passive: true }));
bSon.onclick = () => { mudo = bSon.getAttribute("aria-pressed") === "true"; try { localStorage.setItem("sonido", mudo ? "no" : "si"); } catch {} if (mudo) { if (ac) ac.suspend().then(pintaSon); } else encender().then(() => { pintaSon(); clic(); }).catch(() => {}); };
if (!mudo) try { encender().then(pintaSon).catch(() => {}); } catch {}
document.addEventListener("visibilitychange", () => { if (ac && !mudo) document.hidden ? ac.suspend() : ac.resume().then(pintaSon).catch(() => {}); });
function clic(tono = 1) {
  if (!ac || ac.state !== "running") return;
  const t = ac.currentTime;
  [[1900, .05, .16], [620, .11, .22]].forEach(([hz, dur, vol], i) => {
    const o = ac.createOscillator(), g = ac.createGain(), t0 = t + i * .035;
    o.type = "triangle"; o.frequency.setValueAtTime(hz * tono, t0); o.frequency.exponentialRampToValueAtTime(hz * tono * .55, t0 + dur);
    g.gain.setValueAtTime(vol, t0); g.gain.exponentialRampToValueAtTime(.001, t0 + dur); o.connect(g).connect(ac.destination); o.start(t0); o.stop(t0 + dur);
  });
}

/* ============ Recorrido ============
   El scroll solo dice a dónde ir. La escena llega con inercia: acelera y frena suave, con tope de velocidad,
   y entre un cuadro y otro se mezclan los dos, para que nunca brinque. */
/* visible = el recorrido está en pantalla */
let visible = true;
const FINO = { desk: 1, movil: 1 }, MEDIDA = { desk: [2560, 1440], movil: [1080, 1920] };   // FINO: imágenes por cada momento del recorrido
const ULT = 652, sec = $("#inicio"), cv = $("#lienzo"), cx = cv.getContext("2d", { alpha: false });
const actos = $$(".acto").map(el => ({ el, de: +el.dataset.de, a: +el.dataset.a }));
const vN = $(".velo.noche"), vD = $(".velo.dia"), lima = $("#lima");
const RITMO = [[0, 0], [.1, 62], [.2, 124], [.29, 180], [.345, 214], [.455, 286], [.585, 374], [.675, 434], [.815, 532], [.865, 566], [.925, 606], [.965, 632], [1, ULT]];
const curva = (() => {   // interpolación monótona: el paso cambia sin escalones
  const X = RITMO.map(r => r[0]), Y = RITMO.map(r => r[1]), n = X.length, H = [], D = [], M = [];
  for (let i = 0; i < n - 1; i++) { H[i] = X[i + 1] - X[i]; D[i] = (Y[i + 1] - Y[i]) / H[i]; }
  M[0] = D[0]; M[n - 1] = D[n - 2]; for (let i = 1; i < n - 1; i++) { const a = 2 * H[i] + H[i - 1], b = H[i] + 2 * H[i - 1]; M[i] = (a + b) / (a / D[i - 1] + b / D[i]); }
  return p => { let i = 0; while (i < n - 2 && p > X[i + 1]) i++; const h = H[i], t = (p - X[i]) / h, u = 1 - t; return (1 + 2 * t) * u * u * Y[i] + t * u * u * h * M[i] + t * t * (3 - 2 * t) * Y[i + 1] - t * t * u * h * M[i + 1]; };
})();
let reposo = null, fino = 1, juego = "", fuente = [], mapas = new Map(), pidiendo = new Set(), turno = 0, ultimoDib = "", actual = 0, vel = 0, sentido = 1;
const enArchivo = location.protocol === "file:";   // abierta con doble clic: el navegador no deja usar fetch
function medir() {
  reposo = null;
  const r = cv.getBoundingClientRect(), j = r.width / r.height < 1 ? "movil" : "desk", [w0, h0] = MEDIDA[j];
  /* no tiene caso pintar más puntos de los que trae la imagen */
  const e = Math.min(devicePixelRatio || 1, 2, Math.max(1, Math.min(w0 / r.width, h0 / r.height) * 1.1)); cv.width = Math.round(r.width * e); cv.height = Math.round(r.height * e); ultimoDib = "";
  if (j !== juego) { juego = j; fino = FINO[j]; fuente = []; mapas.forEach(m => m.close && m.close()); mapas.clear(); pidiendo.clear(); cargar(++turno); }
}
/* Las imágenes se piden conforme hacen falta: al entrar solo una de cada 16 y las del principio; lo demás baja cuando la persona avanza.
   Quien se va en la primera pantalla no gasta el resto. Van en AVIF, que pesa la mitad; un navegador viejo recibe WebP. */
let faltan = new Set(), bajando = 0, tipo = "avif";
const formato = new Promise(ok => { const im = new Image(); im.onload = () => ok(im.width > 0); im.onerror = () => ok(false); im.src = "medios/prueba.avif"; }).then(si => { if (!si) tipo = "webp"; });
function siguiente() {
  for (let n = 0; n <= ULT; n += 16) if (faltan.has(n)) return n;
  if (faltan.has(ULT)) return ULT;
  const c = Math.round(actual), lejos = actual > 4 ? ULT : 90;
  for (const s of [4, 2, 1]) for (let i = 0, n = c - c % s; i <= 60; i += s, n += s * sentido) if (faltan.has(n)) return n;   // si la conexión es lenta, primero salteadas
  for (let i = 0; i <= lejos; i++) { const n = c + i * sentido; if (faltan.has(n)) return n; }
  if (actual > 4) for (let i = 0; i <= 60; i++) { const n = c - i * sentido; if (faltan.has(n)) return n; }
}
function pedir() {
  while (visible && bajando < 8) {
    const f = siguiente(); if (f === undefined) return;
    const t = turno, url = `cuadros/${juego}/${String(f).padStart(4, "0")}.${tipo}`; faltan.delete(f); bajando++;
    const ya = x => { if (t !== turno) return; bajando--; if (x) { fuente[f] = x; ultimoDib = ""; } pedir(); };
    if (enArchivo) { const im = new Image(); im.decoding = "async"; im.onload = () => ya(im); im.onerror = () => ya(); im.src = url; }
    else fetch(url).then(r => r.ok ? r.blob() : null).then(ya, () => ya());
  }
}
function cargar(t) {
  if (window.PAQUETES) return cargarPaquetes(t, juego);
  formato.then(() => { if (t !== turno) return; faltan = new Set(Array.from({ length: ULT + 1 }, (_, n) => n)); bajando = 0; pedir(); });
}
/* versión para el enlace privado: los cuadros viajan juntos en pocos archivos (ver empacar.py) */
async function cargarPaquetes(t, j) {
  let k = 0; const uno = async () => {
    while (k < window.PAQUETES) {
      while (k > 1 && actual < 4) { await new Promise(r => setTimeout(r, 150)); if (t !== turno) return; }   // lo demás, cuando empieza a bajar
      const d = await fetch(`cuadros/${j}-${k++}.json`).then(r => r.json()).catch(() => ({})); if (t !== turno) return;
      for (const [f, b] of Object.entries(d)) { fuente[f] = new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: "image/avif" }); if (f % 12 === 0) await new Promise(r => setTimeout(r)); }
      ultimoDib = "";
    }
  }; await uno();
}
/* Se descomprimen con anticipación, fuera del hilo que dibuja, solo los cuadros que vienen */
function preparar() {
  if (faltan.size) pedir();
  const mov = juego === "movil", del = mov ? 18 : 28, atras = mov ? 5 : 7, c = Math.round(actual * fino), salto = Math.abs(vel) * fino > 70 ? 2 : 1;
  for (const [n, m] of mapas) { const d = (n - c) * sentido; if (d > del * salto + 6 || d < -atras - 6) { m.close && m.close(); mapas.delete(n); } }
  for (let i = 0; i <= del * salto && pidiendo.size < 5; i++) for (const n of i <= atras ? [c + i * sentido, c - i * sentido] : [c + i * sentido]) {
    if (n < 0 || n > ULT * fino || (salto > 1 && n % 2) || !fuente[n] || mapas.has(n) || pidiendo.has(n) || pidiendo.size >= 5) continue;
    const t = turno, x = fuente[n]; pidiendo.add(n);
    (x instanceof Blob ? createImageBitmap(x) : x.decode().then(() => createImageBitmap(x))).then(m => { pidiendo.delete(n); if (t !== turno) return m.close(); mapas.set(n, m); }, () => { pidiendo.delete(n); fuente[n] = null; });
  }
  /* si todavía no baja nada cercano, al menos el más próximo que exista */
  if (!mapas.size && !pidiendo.size) { let m = -1; fuente.forEach((x, n) => { if (x && (m < 0 || Math.abs(n - c) < Math.abs(m - c))) m = n; }); if (m >= 0) { const x = fuente[m], t = turno; pidiendo.add(m); (x instanceof Blob ? createImageBitmap(x) : x.decode().then(() => createImageBitmap(x))).then(b => { pidiendo.delete(m); if (t === turno && !mapas.size) { mapas.set(m, b); ultimoDib = ""; } }, () => pidiendo.delete(m)); } }
}
const cercano = f => { let m = null, d = 1e9; for (const n of mapas.keys()) { const e = Math.abs(n - f); if (e < d) { d = e; m = n; } } return m; };
let mx = 0, my = 0, px = 0, py = 0;
addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; } }, { passive: true });
cuandoVea(sec, v => visible = v);
function pintarActos(f) {
  const alto = innerWidth / innerHeight < 1;
  for (const { el, de, a } of actos) {
    const ent = suave(de, de + 12, f), sal = suave(a - 11, a, f), op = ent * (1 - sal), vis = op < .01 ? "hidden" : "visible";
    if (vis === "hidden" && el.style.visibility === "hidden") continue;
    el.style.opacity = op; el.style.visibility = vis; el.inert = op < .5;
    const dy = (1 - ent) * 60 - sal * 60; el.style.transform = `translate3d(0,calc(${alto ? "0px" : "-50%"} + ${quieto ? 0 : dy}px),0)`;
    if (op > .01) el.classList.toggle("noche", f < 214);
  }
  const hay = Math.max(...actos.map(({ de, a }) => suave(de - 6, de + 8, f) * (1 - suave(a - 6, a + 4, f)))), dia = suave(192, 214, f);
  vN.style.opacity = hay * (1 - dia) * (f > 165 ? 1 - .3 * suave(165, 178, f) : 1); vD.style.opacity = hay * dia;
  lima.style.opacity = suave(638, 650, f);
}
function dibujar(f) {
  const x0 = f * fino; let a = Math.floor(x0), b = a + 1, k = x0 - a;
  if (!mapas.has(b) || !mapas.has(a)) { a -= a % 2; b = a + 2; k = (x0 - a) / 2; }   // al correr rápido basta una imagen sí y una no
  if (mapas.has(a) && mapas.has(b)) { if (k < .02) b = null; else if (k > .98) { a = b; b = null; } } else { a = cercano(x0); b = null; }
  if (a === null) return;
  const llave = a + "|" + (b === null ? "" : k.toFixed(2)) + "|" + px.toFixed(3) + "|" + py.toFixed(3); if (llave === ultimoDib) return; ultimoDib = llave;
  const im = mapas.get(a), aire = quieto || juego === "movil" ? 1 : 1.035, e = Math.max(cv.width / im.width, cv.height / im.height) * aire;
  const w = im.width * e, h = im.height * e, ex = (w - cv.width) / 2, ey = (h - cv.height) / 2, cxr = juego === "desk" ? lim(ex * 1.25, 0, 2 * ex) : ex;
  const x = -cxr - px * cv.width * .02, y = -ey - py * cv.height * .02;
  cx.globalAlpha = 1; cx.drawImage(im, x, y, w, h); if (b !== null) { cx.globalAlpha = k; cx.drawImage(mapas.get(b), x, y, w, h); }
}
/* La esfera rueda de verdad: cada empujón al mouse o trackpad le alarga el camino, y la fricción la va frenando siempre igual,
   como a una pelota en el piso. No hay cola lenta al final: por eso no se siente trabada, y siempre se detiene en una imagen completa.
   En momentos por segundo: TOPE = lo más rápido que corre; FRICCION = cuánto frena; ARRANQUE = qué tan pronto agarra velocidad. */
const TOPE = 62, FRICCION = 20, ARRANQUE = 230, EMPUJE = 2, ALCANCE = TOPE * TOPE / (2 * FRICCION);
let rueda3 = null, pico = 0, tRueda = 0;
const largo = () => sec.offsetHeight - innerHeight, porCuadro = () => largo() / ULT, dentro = () => { const r = sec.getBoundingClientRect(); return r.top <= 1 && r.bottom > innerHeight + 1; };
const avance = () => { const r = sec.getBoundingClientRect(); return lim(-r.top / (r.height - innerHeight), 0, 1); };
const inversa = f => { let a = 0, b = 1; for (let i = 0; i < 26; i++) { const m = (a + b) / 2; curva(m) < f ? a = m : b = m; } return (a + b) / 2; };
const altura = f => sec.offsetTop + inversa(Math.min(f, ULT)) * largo() + Math.max(0, f - ULT) * porCuadro();
function empujar(px) {
  /* al soltar, la Mac sigue mandando empujoncitos cada vez más chicos: esos no cuentan, la esfera ya va rodando sola */
  const ya = performance.now(), n = Math.abs(px); pico = ya - tRueda > 300 ? n : Math.max(n, pico * .985); tRueda = ya; if (n < pico * .3 || (rueda3 && n < 4 && Math.abs(rueda3.v) > 6)) return;
  if (!rueda3) { const f = curva(avance()); rueda3 = { f: reposo && Math.abs(scrollY - reposo.y) < 1.5 ? reposo.f : f, v: 0, meta: f, y: scrollY, t: 0 }; rueda3.meta = rueda3.f; }
  const R = rueda3, d = px / porCuadro() * EMPUJE; if (d * (R.meta - R.f) < 0) R.meta = R.f;
  R.meta = lim(R.meta + d, Math.max(0, R.f - ALCANCE), R.f + ALCANCE); R.t = ya; R.va = d > 0;
}
if (!quieto) {
  addEventListener("wheel", e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !dentro() || (scrollY <= 0 && e.deltaY < 0)) return;
    e.preventDefault(); empujar(e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1));
  }, { passive: false });
  addEventListener("keydown", e => {
    if (e.metaKey || e.ctrlKey || e.altKey || !dentro() || e.target.closest("a,button,input,textarea,summary")) return;
    const k = { ArrowDown: 150, ArrowUp: -150, PageDown: 700, PageUp: -700, " ": e.shiftKey ? -700 : 700 }[e.key]; if (!k) return; e.preventDefault(); empujar(k);
  });
  addEventListener("pointerdown", () => rueda3 = null);
}
function rodar(dt) {
  const R = rueda3; if (!R) return;
  if (Math.abs(scrollY - R.y) > 3) { rueda3 = null; return; }   // alguien movió la barra o tocó el menú: se respeta
  const sin = performance.now() - R.t, fin = sin < 120 && Math.abs(R.v) < 6 ? R.meta : (R.va ? Math.ceil(R.meta * fino - .02) : Math.floor(R.meta * fino + .02)) / fino;
  const falta = fin - R.f, quiere = Math.sign(falta) * Math.min(TOPE, Math.sqrt(2 * FRICCION * Math.abs(falta)));
  R.v = quiere * R.v >= 0 && Math.abs(quiere) < Math.abs(R.v) ? quiere : R.v + lim(quiere - R.v, -ARRANQUE * dt, ARRANQUE * dt);
  const paso = R.v * dt; if (Math.abs(paso) >= Math.abs(falta) || Math.abs(falta) < .01) { R.f += falta; R.v = 0; } else R.f += paso;
  R.y = altura(R.f); scrollTo({ top: R.y, behavior: "instant" });
  if (!R.v && sin > 300 && Math.abs(actual - R.f) < .005) { vel = 0; reposo = { f: Math.min(R.f, ULT), y: scrollY }; rueda3 = null; }
}
let tPrev = performance.now(), metaAntes = -1, parado = 0;
function tic(t) {
  const dt = Math.min(.05, Math.max(.001, (t - tPrev) / 1000)); tPrev = t; const antes = actual;
  rodar(dt);
  if (visible) {
    const r = sec.getBoundingClientRect(); let meta = rueda3 ? Math.min(rueda3.f, ULT) : reposo && Math.abs(scrollY - reposo.y) < 1.5 ? reposo.f : curva(avance());
    /* al detenerse se acomoda en un cuadro completo: a la mitad entre dos se vería doble */
    parado = !rueda3 && meta === metaAntes ? parado + dt : 0; metaAntes = meta; if (quieto || parado > .04) meta = Math.round(meta * fino) / fino;
    if (quieto) { actual = meta; vel = 0; }
    else if (rueda3) { actual += (meta - actual) * (1 - Math.exp(-dt / .03)); vel = rueda3.v; if (Math.abs(meta - actual) < .004) actual = meta; }
    else {
      let falta = meta - actual; if (Math.abs(falta) > 190) { actual = meta - Math.sign(falta) * 70; falta = meta - actual; }   // brincos con la barra o el menú
      /* resorte sin rebote, con tope: aunque bajen de golpe, la escena no se salta */
      const T = .34, w = 2 / T, sale = r.bottom < innerHeight * 1.15 ? 260 : 0, tope = 72 + Math.max(0, Math.abs(falta) - 55) * 1.1 + sale;
      const q = lim(falta, -tope * T, tope * T), z = w * dt, ex = 1 / (1 + z + .48 * z * z + .235 * z * z * z), tmp = (vel - w * q) * dt;
      vel = (vel - w * tmp) * ex; actual += q - (q - tmp) * ex;
      if (Math.abs(meta - actual) < .01 && Math.abs(vel) < .05) { actual = meta; vel = 0; } actual = lim(actual, 0, ULT);
    }
    if (actual !== antes) sentido = actual > antes ? 1 : -1;
    px += (mx - px) * (1 - Math.exp(-dt * 3.6)); py += (my - py) * (1 - Math.exp(-dt * 3.6)); if (Math.abs(mx - px) < .002) px = mx; if (Math.abs(my - py) < .002) py = my;
    preparar(); dibujar(actual); if (actual !== antes || t < 1500) pintarActos(actual);
    if (antes < 180 && actual >= 180) clic(.8); if (antes < 18 && actual >= 18) clic();
    if (antes < 500 && actual >= 500) { clic(1.5); setTimeout(() => clic(1.9), 110); }
  }
  if (rueda) { const v = visible ? Math.abs(actual - antes) / dt / 60 : 0; rueda.g.gain.setTargetAtTime(lim(v * .16, 0, .26), ac.currentTime, .09); rueda.f.frequency.setTargetAtTime(180 + v * 110, ac.currentTime, .1); }
  requestAnimationFrame(tic);
}
addEventListener("resize", () => { medir(); pintarActos(actual); }); medir(); pintarActos(0); requestAnimationFrame(tic);

/* ============ Arriba: el nombre y el sonido, solo durante el recorrido ============ */
const nav = $("#nav"), tonos = $$("[data-tono]:not(#nav)");
function menu() {
  const enR = $("#inicio").getBoundingClientRect().bottom > 60;
  let t = enR ? (actual < 205 ? "noche" : "dia") : "dia";
  if (!enR) { for (const s of tonos) if (s.getBoundingClientRect().top <= 40) t = s.dataset.tono; for (const d of $$(".demo")) { const r = d.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) t = d.dataset.t || "dia"; } }
  nav.dataset.tono = t; nav.classList.toggle("fuera", !enR);
}
addEventListener("scroll", menu, { passive: true }); setInterval(() => visible && menu(), 200);

/* ============ Distintivo: las palabras se encienden ============ */
const gr = $("[data-llenar]"); gr.innerHTML = gr.textContent.trim().split(" ").map(p => `<span>${p}</span>`).join(" ");
const pal = $$("span", gr), pasos = $("#pasos");
function llenar() {
  const r = gr.getBoundingClientRect(), p = (innerHeight * .82 - r.top) / (r.height + innerHeight * .22);
  pal.forEach((s, i) => s.classList.toggle("ya", quieto || i / pal.length < p));
  const q = pasos.getBoundingClientRect(); pasos.style.setProperty("--p", lim((innerHeight * .85 - q.top) / (q.height + innerHeight * .35), 0, 1).toFixed(4));
}
addEventListener("scroll", llenar, { passive: true }); llenar();

/* ============ Buscador de piezas ============ */
const svg = $("#circuito svg"), hu = $("#huecos"), fi = $("#ficha"), gi = $("#giros");
let giro = 0, puestas = [], sel = -1, via, L, HU, bola, sB = 0, metaB = 0, rafB = 0;
gi.innerHTML = GIROS.map((g, i) => `<button type="button" aria-pressed="${!i}">${g.n}</button>`).join("");
$$("button", gi).forEach((b, i) => b.onclick = () => { giro = i; $$("button", gi).forEach((c, j) => c.setAttribute("aria-pressed", i === j)); armar(); });
function armar() {
  const ch = matchMedia("(max-width:800px)").matches;
  const d = ch ? "M-30 40 C120 20 260 20 305 85 S90 150 80 212 S340 262 310 325 S150 372 -30 360" : "M-40 90 C120 60 200 150 360 150 S600 40 760 60 S1000 220 1160 205 S1340 110 1450 125";
  svg.setAttribute("viewBox", ch ? "0 0 390 410" : "0 0 1400 310");
  svg.innerHTML = `<path class="v" d="${d}"/>`; via = $(".v", svg); L = via.getTotalLength(); svg.innerHTML = "";
  const g = ch ? 78 : 150, cen = ch ? [.16, .46, .76] : [.2, .5, .8]; HU = cen.map(c => [L * c - g / 2, L * c + g / 2]);
  const dash = [HU[0][0], g, HU[1][0] - HU[0][1], g, HU[2][0] - HU[1][1], g, L].join(" "), a = ch ? 34 : 46;
  const capa = (cl, col, w, da, off = 0) => `<path class="${cl}" d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-dasharray="${da}" stroke-dashoffset="${off}"/>`;
  svg.innerHTML = capa("", "#0b0f0c", a, dash) + capa("", "#ffffff", a - 8, dash) + capa("", "#dfe7d0", a - 26, dash) +
    HU.map(([x], i) => `<g class="pza" data-i="${i}">${capa("", "#0b0f0c", a, `0 ${x - 2} ${g + 4} ${L}`)}${capa("", "#b9f53c", a - 8, `0 ${x - 4} ${g + 8} ${L}`)}</g>`).join("") +
    `<g id="bola"><circle r="${ch ? 19 : 25}" fill="#b9f53c" stroke="#0b0f0c" stroke-width="4"/><path d="M${ch ? -17 : -23} 0H${ch ? 17 : 23}" stroke="#0b0f0c" stroke-width="4"/></g>`;
  svg.prepend(via); via.setAttribute("fill", "none"); bola = $("#bola", svg);
  const [vw, vh] = ch ? [390, 410] : [1400, 310];
  hu.innerHTML = GIROS[giro].p.map((p, i) => { const q = via.getPointAtLength((HU[i][0] + HU[i][1]) / 2); return `<button type="button" aria-pressed="false" style="left:${q.x / vw * 100}%;top:${q.y / vh * 100}%"><i></i><span>${p.t}</span></button>`; }).join("");
  $$("button", hu).forEach((b, i) => { b.style.marginTop = "26px"; b.onclick = () => poner(i); });
  puestas = [false, false, false]; sel = -1; sB = L * .02; metaB = HU[0][0] - 24; ficha(); mover();
}
function ficha() {
  const n = puestas.filter(Boolean).length;
  if (sel < 0) { fi.innerHTML = `<div class="hoy">${GIROS[giro].p[0].hoy}</div><div><h3>¿Te suena?</h3><p>La esfera llegó al primer hueco. Tócalo para ver qué pieza le falta.</p></div>`; return; }
  const p = GIROS[giro].p[sel];
  fi.innerHTML = `<div class="hoy">${p.hoy}</div><div><h3>${p.pieza}</h3><p>${p.d}</p>${n === 3 ? `<a class="btn" href="#contacto">Quiero algo así</a>` : `<p class="nota">${n === 1 ? "Quedan dos huecos." : "Queda un hueco."}</p>`}</div>`;
  const a = $("a", fi); if (a) a.onclick = () => { const e = $("#f-negocio"); if (!e.value && giro < GIROS.length - 1) { e.value = GIROS[giro].n; previa(); } };
}
function poner(i) {
  sel = i; const nueva = !puestas[i]; puestas[i] = true;
  $$("button", hu).forEach((b, j) => { b.classList.toggle("puesta", puestas[j]); b.setAttribute("aria-pressed", j === i); });
  $$(".pza", svg)[i].classList.add("puesta"); if (nueva) setTimeout(() => clic(1 + i * .15), quieto ? 0 : 430);
  const f = puestas.indexOf(false); ficha(); if (fi.getBoundingClientRect().bottom > innerHeight) fi.scrollIntoView({ block: "end", behavior: quieto ? "auto" : "smooth" }); setTimeout(() => { metaB = f < 0 ? L * 1.02 : HU[f][0] - 24; mover(); }, quieto ? 0 : 520);
}
function mover() {
  cancelAnimationFrame(rafB); let v = 0, ta = performance.now();
  const paso = t => {
    const dt = Math.min(40, t - ta) / 1000; ta = t; const falta = metaB - sB;
    v = Math.min(v + 900 * dt, 620, Math.sqrt(Math.max(0, falta) * 1500) + 8); sB = quieto ? metaB : Math.min(metaB, sB + v * dt);
    const q = via.getPointAtLength(lim(sB, 0, L)); bola.setAttribute("transform", `translate(${q.x} ${q.y - 4}) rotate(${sB / 25 * 57.3})`);
    if (metaB - sB > .5) rafB = requestAnimationFrame(paso);
    else if (sB >= L && !quieto) { sB = -20; rafB = requestAnimationFrame(paso); v = 300; }   // circuito completo: sigue dando vueltas
  };
  rafB = requestAnimationFrame(paso);
}
armar(); let anc = innerWidth; addEventListener("resize", () => { if ((anc > 800) !== (innerWidth > 800)) armar(); anc = innerWidth; });
cuandoVea($("#circuito"), v => { if (!v) cancelAnimationFrame(rafB); else mover(); });

/* Las demos se apilan: si el teclado entra a una que quedó tapada, la trae de vuelta */
const irDemo = d => { let y = $("#demos .cab").getBoundingClientRect().bottom + scrollY + parseFloat(getComputedStyle($("#demos .cab")).marginBottom); for (const x of $$(".demo")) { if (x === d) break; y += x.offsetHeight; } scrollTo({ top: y, behavior: "instant" }); };
$$(".demo").forEach(d => d.addEventListener("focusin", e => { const s = d.nextElementSibling; if (e.target.matches(":focus-visible") && getComputedStyle(d).position === "sticky" && s && s.getBoundingClientRect().top < innerHeight * .8) irDemo(d); }));

/* ============ Demo 3: chat ============ */
const chat = $("#chat"), chips = $("#chips"), espera = ms => new Promise(r => setTimeout(r, quieto ? 0 : ms)); let ocupado = false, vistoChat = false;
chips.innerHTML = CHAT.map(c => `<button type="button">${c.p}</button>`).join("");
const globo = (cl, tx) => { const p = document.createElement("p"); p.className = cl; if (tx) p.textContent = tx; else p.innerHTML = "<i></i><i></i><i></i>"; chat.append(p); chat.scrollTo({ top: 1e5, behavior: quieto ? "auto" : "smooth" }); return p; };
async function preguntar(i) {
  if (ocupado) return; ocupado = true; const bs = $$("button", chips); bs.forEach(b => b.disabled = true);
  globo("yo", CHAT[i].p);
  for (const [k, r] of CHAT[i].r.entries()) { await espera(450); const e = globo("el esc"); await espera(700 + r.length * 9); e.remove(); globo("el" + (i === 2 && k === 1 ? " pers" : ""), r); clic(1.6); }
  ocupado = false; bs.forEach(b => b.disabled = false);
}
$$("button", chips).forEach((b, i) => b.onclick = () => preguntar(i));
globo("el", "Hola, ¿qué andas buscando?");
cuandoVea($(".cel"), v => { if (v && !vistoChat) { vistoChat = true; setTimeout(() => preguntar(0), 700); } }, { threshold: .5 });

/* ============ Demo 2: acomodo (búsqueda real por combinaciones) ============ */
const tz = $("#acomodo"), tx = tz.getContext("2d"), CH = 11;
const MODOS = [{ n: "Tu contenedor", w: 26, eti: "repetido", r: ["Tope de valor por contenedor", "No repetir lo del viaje pasado"] },
  { n: "Tu inventario", w: 28, eti: "sin venta", r: ["Tope de peso por estante", "Fuera lo que ya no se vende"] },
  { n: "Tu camión", w: 19, eti: "entregado", r: ["Tope de peso por viaje", "Fuera lo que ya se entregó"] }];
let modo = 0, CW = MODOS[0].w;
$("#modos").innerHTML = MODOS.map((m, i) => `<button type="button" aria-pressed="${!i}">${m.n}</button>`).join("");
$$("#modos button").forEach((b, i) => b.onclick = () => {
  modo = i; CW = MODOS[i].w; $$("#modos button").forEach((c, k) => c.setAttribute("aria-pressed", k === i)); tz.parentNode.dataset.modo = i; tz.style.aspectRatio = CW + "/" + CH;
  ["valor", "repetir"].forEach((id, k) => $("#r-" + id).nextSibling.textContent = MODOS[i].r[k]); tz.width = 0; acomodar();
});
const REG = [["valor", "Tope de valor por contenedor", true], ["repetir", "No repetir lo del viaje pasado", true], ["fragil", "Lo frágil siempre va arriba", false]];
$("#reglas").innerHTML = REG.map(([id, t, on]) => `<label><input type="checkbox" id="r-${id}" ${on ? "checked" : ""}>${t}</label>`).join("");
/* w, h, valor, ¿ya fue?, ¿frágil? */
const COL = ["#b9f53c", "#ff5a0a", "#f1f4ec", "#7fae5a", "#ffc09a"];
const CAJAS = [[6,4,9,0,0],[5,5,8,0,0],[4,3,4,0,1],[3,3,3,0,0],[7,3,7,1,0],[4,4,6,0,0],[2,3,2,0,1],[3,2,2,0,1],[5,3,5,0,0],[2,2,1,0,0],[6,3,6,0,0],[3,5,5,0,0],[4,2,3,0,1],[2,4,3,0,0],[5,2,3,0,1],[3,4,4,1,0],[4,5,9,1,0],[1,3,1,0,0]]
  .flatMap((c, i) => Array.from({ length: c[0] * c[1] < 9 ? 3 : 2 }, () => ({ w: c[0], h: c[1], v: c[2], ya: c[3], fr: c[4], col: COL[i % 5] })));
function intento(R) {
  const alt = new Array(CW).fill(0), tapa = new Array(CW).fill(false), pone = []; let area = 0, valor = 0;
  const lista = CAJAS.filter(c => !(R.repetir && c.ya)).map(c => ({ c, k: Math.random() * 14 + c.w * c.h * .8 - (R.fragil && c.fr ? 100 : 0) })).sort((a, b) => b.k - a.k);
  for (const { c } of lista) {
    if (R.valor && valor + c.v > CW * 3.3) continue;
    let mejor = null;
    for (let x = 0; x + c.w <= CW; x++) {
      let y = 0, mal = false; for (let i = x; i < x + c.w; i++) { y = Math.max(y, alt[i]); if (R.fragil && tapa[i]) mal = true; }
      if (mal || y + c.h > CH) continue; let aire = 0; for (let i = x; i < x + c.w; i++) aire += y - alt[i];
      if (R.fragil && aire > c.w) continue;
      const n = aire * 3 + y + Math.random() * .4; if (!mejor || n < mejor.n) mejor = { n, x, y };
    }
    if (!mejor || mejor.n > 14) continue;
    for (let i = mejor.x; i < mejor.x + c.w; i++) { alt[i] = mejor.y + c.h; if (c.fr) tapa[i] = true; }
    pone.push({ ...c, x: mejor.x, y: mejor.y }); area += c.w * c.h; valor += c.v;
  }
  return { pone, area };
}
function pintarCont(p, t = 1) {
  const r = tz.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2); if (tz.width !== Math.round(r.width * k)) { tz.width = Math.round(r.width * k); tz.height = Math.round(r.height * k); }
  const u = tz.width / CW, a = tz.height; tx.clearRect(0, 0, tz.width, a); tx.strokeStyle = "#ffffff12"; tx.lineWidth = k; for (let x = 1; x < CW; x++) { tx.beginPath(); tx.moveTo(x * u, 0); tx.lineTo(x * u, a); tx.stroke(); }
  p.forEach((c, i) => {
    const e = t >= 1 ? 1 : lim(t * (p.length + 6) / 6 - i / 6, 0, 1), y = a - (c.y + c.h) * u - (1 - e * e) * a * 1.1, x = c.x * u, w = c.w * u, h = c.h * u, q = 1.5 * k; if (!e) return;
    tx.fillStyle = c.col; tx.beginPath(); tx.roundRect ? tx.roundRect(x + q, y + q, w - 2 * q, h - 2 * q, 4 * k) : tx.rect(x + q, y + q, w - 2 * q, h - 2 * q); tx.fill();
    tx.fillStyle = "#0b0f0c22"; tx.fillRect(x + w / 2 - u * .14, y + q, u * .28, h - 2 * q);
    if (c.fr || c.ya) { tx.fillStyle = "#0b0f0c"; tx.font = `700 ${u * .72}px Bric`; tx.textAlign = "center"; tx.fillText(c.fr ? "frágil" : MODOS[modo].eti, x + w / 2, y + h / 2 + u * .25, w - 4 * q); }
  });
}
let corre = 0, ultimo = [];
function acomodar() {
  const yo = ++corre, R = Object.fromEntries(REG.map(([id]) => [id, $("#r-" + id).checked])); let n = 0, mej = { area: 0, pone: [] };
  const lote = () => {
    if (yo !== corre) return; const t0 = performance.now(); let u;
    while (performance.now() - t0 < 9 && n < 6000) { u = intento(R); n++; if (u.area > mej.area) mej = u; }
    $("#t-prueba").textContent = n.toLocaleString("es-MX"); $("#t-lleno").textContent = Math.round(mej.area / (CW * CH) * 100) + "%";
    pintarCont(n < 6000 ? (Math.random() < .5 ? u : mej).pone : mej.pone);
    if (n < 6000 && performance.now() - ini < 1900) requestAnimationFrame(lote); else { ultimo = mej.pone; caer(yo); }
  }, ini = performance.now(); lote();
}
function caer(yo) { ultimo.sort((a, b) => a.y - b.y || a.x - b.x); if (quieto) return pintarCont(ultimo); const t0 = performance.now(); const p = t => { if (yo !== corre) return; const k = (t - t0) / 1300; pintarCont(ultimo, lim(k, 0.001, 1)); if (k < 1) requestAnimationFrame(p); else clic(.7); }; requestAnimationFrame(p); }
$("#acomodar").onclick = acomodar; REG.forEach(([id]) => $("#r-" + id).onchange = acomodar);
let vistoT = false; cuandoVea(tz, v => { if (v && !vistoT) { vistoT = true; acomodar(); } }, { threshold: .4 }); addEventListener("resize", () => vistoT && pintarCont(ultimo)); pintarCont([]);

/* ============ Demo 1: el tablero. Todo se calcula de TABLERO (datos.js), también lo que contesta el asistente ============ */
const VISTAS = ["Hoy", "Clientes", "", "Cobros"], tv = $("#t-vista"), tm = $("#t-menu"), iaC = $("#ia-chat"), iaS = $("#ia-sug"), iaQ = $("#ia-q");
const din = n => "$" + Math.round(n).toLocaleString("es-MX"), dinC = n => n >= 1e6 ? "$" + (n / 1e6).toFixed(1).replace(".0", "") + " M" : n >= 1e4 ? "$" + Math.round(n / 1e3) + " mil" : din(n);
let T, giroT = 0, vistaT = 0, marca = "", filtro = "Todos", hiloIA = 0, vistoIA = false;
function negocio(i) {
  giroT = i; const g = TABLERO[i];
  T = { g, ped: g.ped.map(([q, c, m, col, tarde]) => ({ q, c, m, col, tarde })), cob: g.cob.map(([c, m, d]) => ({ c, m, d, e: "" })), cli: g.cli.map(([n, t, d]) => ({ n, t, d, e: "" })), ok: g.ok.map(([q, p, b, r]) => ({ q, p, b, r, h: false })) };
  VISTAS[2] = g.P; vistaT = 0; marca = ""; filtro = "Todos"; hiloIA++; $("#t-neg").textContent = g.neg; $("#t-con").textContent = g.con;
  $$("#t-giros button").forEach((b, k) => b.setAttribute("aria-pressed", k === i)); iaC.innerHTML = ""; diceIA("Hola. Ya revisé tus datos de hoy. ¿Qué quieres saber?"); pintaT();
}
const debe = () => T.cob.filter(c => c.m).sort((a, b) => (b.d > 0) - (a.d > 0) || b.m - a.m), tarde = () => T.ped.filter(p => p.tarde && p.col < 2), abiertos = () => T.g.uno === "obra" ? T.ped : T.ped.filter(p => p.col < 2), porOk = () => T.ok.filter(o => !o.h);
const aviso = { Clientes: () => T.cli.filter(c => c.t === "Se enfrió" && !c.e).length, Cobros: () => T.cob.filter(c => c.d > 0 && !c.e).length, Hoy: () => porOk().length };
function pintaT(entra = true) {
  tm.innerHTML = VISTAS.map((v, i) => { const n = i === 2 ? tarde().length : aviso[v](); return `<button type="button" aria-pressed="${i === vistaT}">${v}${n ? `<i>${n}<span class="oculto"> por atender</span></i>` : ""}</button>`; }).join("");
  $$("button", tm).forEach((b, i) => b.onclick = () => { vistaT = i; marca = ""; pintaT(); $$("button", tm)[i].focus({ preventScroll: true }); clic(1.3); });
  const g = T.g, mk = id => marca === id ? " foco" : ""; let H = "";
  if (vistaT === 0) {
    const mes = g.sem.slice(4).reduce((a, b) => a + b, 0), ant = g.sem.slice(0, 4).reduce((a, b) => a + b, 0), top = Math.max(...g.sem), ven = T.cob.filter(c => c.d > 0).reduce((a, c) => a + c.m, 0);
    H = `<div class="kpis"><div><span>Ventas del mes</span><b>${dinC(mes * 1e3)}</b><small>${Math.round((mes / ant - 1) * 100)}% más que el anterior</small></div><div><span>Por cobrar</span><b>${dinC(T.cob.reduce((a, c) => a + c.m, 0))}</b><small>${dinC(ven)} ya vencido</small></div><div><span>${g.P} en curso</span><b>${abiertos().length}</b><small>${tarde().length ? tarde().length + " con atraso" : "Todo a tiempo"}</small></div></div>
    <div class="hoy2"><div class="pan${mk("ventas")}"><h4>Ventas por semana</h4><div class="barras" role="img" aria-label="Ventas de las últimas ocho semanas, en miles: ${g.sem.join(", ")}">${g.sem.map((v, i) => `<div style="--h:${v / top}"><small>${v}</small><i></i><span>${i === 7 ? "Hoy" : i === 0 ? "Hace 7 semanas" : ""}</span></div>`).join("")}</div><small class="pie">En miles de pesos</small></div>
    <div class="pan${mk("ok")}"><h4>Espera tu visto bueno</h4>${T.ok.map((o, i) => `<div class="fila-ok${o.h ? " hecho" : ""}"><div><b>${o.q}</b><span>${o.h ? o.r : o.p}</span></div>${o.h ? "" : `<button type="button" data-ok="${i}">${o.b}</button>`}</div>`).join("")}</div></div>`;
  } else if (vistaT === 1) {
    const F = ["Todos", "Frecuente", "Nuevo", "Se enfrió"], n = { Todos: "Todos", Frecuente: "Frecuentes", Nuevo: "Nuevos", "Se enfrió": "Se enfriaron" };
    H = `<div class="enc"><h4>Clientes</h4><div class="filtros">${F.map(f => `<button type="button" data-f="${f}" aria-pressed="${f === filtro}">${n[f]}</button>`).join("")}</div></div><div class="lista">${T.cli.map((c, i) => filtro !== "Todos" && c.t !== filtro ? "" : `<div class="reng${mk("cli" + i)}"><div><b>${c.n}</b><span>${c.e || c.d}</span></div><em class="${c.t === "Se enfrió" ? "ojo" : c.t === "Nuevo" ? "nue" : ""}">${c.t}</em>${c.t === "Se enfrió" && !c.e ? `<button type="button" data-cli="${i}">Escribirle</button>` : ""}</div>`).join("")}</div>`;
  } else if (vistaT === 2) {
    H = `<div class="enc"><h4>${g.P}</h4><small>Toca una tarjeta para pasarla a la siguiente columna</small></div><div class="kan">${g.cols.map((c, k) => { const l = T.ped.map((p, i) => ({ ...p, i })).filter(p => p.col === k); return `<div><h5>${c}<span>${l.length}</span></h5>${l.map(p => `<button type="button" data-ped="${p.i}" class="tar${p.tarde && k < 2 ? " tarde" : ""}${mk("tarde") && p.tarde && k < 2 ? " foco" : ""}"${k === 2 ? " disabled" : ""}><b>${p.q}</b><span>${p.c}</span><span>${dinC(p.m)}</span>${p.tarde && k < 2 ? `<em>${p.tarde.charAt(0).toUpperCase() + p.tarde.slice(1)}</em>` : ""}</button>`).join("")}</div>`; }).join("")}</div>`;
  } else {
    H = `<div class="enc"><h4>Cobros</h4><small>${dinC(T.cob.reduce((a, c) => a + c.m, 0))} por cobrar</small></div><div class="lista">${T.cob.map((c, i) => `<div class="reng${mk("cob" + i)}"><div><b>${c.c}</b><span>${c.e || (c.d ? `Venció hace ${c.d} días` : "Todavía en plazo")}</span></div><strong>${din(c.m)}</strong>${c.d && !c.e ? `<button type="button" data-cob="${i}">Recordarle</button>` : `<em class="${c.e ? "nue" : ""}">${c.e ? "Avisado" : "A tiempo"}</em>`}</div>`).join("")}</div>`;
  }
  tv.innerHTML = `<div class="${entra ? "entra" : ""}">${H}</div>`; if (entra) tv.scrollTop = 0;
  const en = (a, f) => $$(`[data-${a}]`, tv).forEach(b => b.onclick = () => f(b.dataset[a]));
  en("ok", i => { T.ok[i].h = true; clic(1.2); pintaT(false); }); en("f", f => { filtro = f; pintaT(false); $(`[data-f="${f}"]`, tv).focus({ preventScroll: true }); });
  en("ped", i => { const p = T.ped[i]; p.col++; clic(1 + p.col * .2); pintaT(false); }); en("cob", i => redacta("cob", +i)); en("cli", i => redacta("cli", +i));
  const m = $(".foco", tv); if (m) { const r = m.getBoundingClientRect(), q = tv.getBoundingClientRect(); if (r.bottom > q.bottom) tv.scrollTop += r.bottom - q.bottom + 12; }
}
const baja = () => iaC.scrollTo({ top: 1e5, behavior: quieto ? "auto" : "smooth" });
function diceIA(t, cl = "el") { const p = document.createElement("p"); p.className = cl; p.textContent = t; iaC.append(p); baja(); return p; }
function redacta(k, i) {   // el asistente escribe y la persona aprueba
  const c = T[k][i]; if (c.e) return; const n = c.c || c.n, tx = k === "cob" ? `Hola, ${n}. Te comparto que el pago de ${din(c.m)} venció hace ${c.d} días. ¿Me confirmas qué día lo programas? Gracias.` : T.g.uno === "obra" ? `Hola, ${n}. ¿Pudiste ver los acabados? Si algo no te convence, te mando dos opciones más hoy mismo.` : `Hola, ${n}. Hace tiempo que no sabemos de ti. Ya llegó lo que sueles pedir, ¿te aparto?`;
  diceIA("Te dejé este mensaje. No sale hasta que lo apruebes."); const b = document.createElement("div"), yo = hiloIA; b.className = "borr"; b.innerHTML = `<p></p><button type="button">Aprobar y mandar</button>`; $("p", b).textContent = tx; iaC.append(b); baja(); vistaT = k === "cob" ? 3 : 1; if (k === "cli") filtro = "Todos"; marca = k + i; pintaT(false);
  $("button", b).onclick = e => { if (yo !== hiloIA) return; const ya = !!c.e; c.e = "Mensaje enviado hace un momento"; e.target.remove(); if (ya) return diceIA("Ese ya se había mandado."); diceIA("Listo, enviado. Te aviso si contesta."); clic(1.5); pintaT(false); iaQ.focus({ preventScroll: true }); };
}
const PREG = [
  ["¿Qué hago primero hoy?", /primero|hoy|urgente|pendiente|prioridad|aprob/, () => { const d = debe().find(c => c.d && !c.e), t = tarde()[0], o = porOk().length, l = []; if (d) l.push(`cóbrale a ${d.c}, que debe ${din(d.m)} desde hace ${d.d} días`); if (t) l.push(`revisa ${t.q}: ${t.tarde}`); if (o) l.push(o === 1 ? "da tu visto bueno a lo que está en espera" : `da tu visto bueno a ${o} cosas en espera`); return { t: l.length ? "En este orden: " + l.map((x, i) => `${i + 1}) ${x}`).join("; ") + "." : "Nada urgente. Todo está atendido.", v: 0, m: "ok" }; }],
  ["¿Quién me debe más?", /debe|cobr|pag|factura|vencid|deud/, () => { const d = debe()[0], i = T.cob.indexOf(d); return { t: d.e ? `${d.c}, con ${din(d.m)}. Ya le mandaste recordatorio.` : `${d.c}: ${din(d.m)}, vencido hace ${d.d} días. ¿Le escribo?`, v: 3, m: "cob" + i, a: d.e ? 0 : ["Sí, escríbele", () => redacta("cob", i)] }; }],
  ["¿Qué va atrasado?", /atras|tarde|pedido|obra|entrega|retras|envi/, () => { const l = tarde(); return { t: l.length ? l.map(p => `${p.q}, de ${p.c}: ${p.tarde}`).join(". ") + "." : "Nada. Todo va a tiempo.", v: 2, m: "tarde" }; }],
  ["¿Qué cliente estoy perdiendo?", /perd|client|enfri|volv|regres/, () => { const i = T.cli.findIndex(c => c.t === "Se enfrió"), c = T.cli[i]; return { t: c.e ? `${c.n}, pero ya le escribiste. Te aviso si contesta.` : `${c.n.replace(/[.]$/, "")}. ${c.d}`, v: 1, m: "cli" + i, a: c.e ? 0 : ["Escríbele", () => redacta("cli", i)] }; }],
  ["¿Cómo van las ventas?", /venta|vend|semana|mes|ingres|gan/, () => { const s = T.g.sem, a = s[7], b = s[6], x = Math.round((a / b - 1) * 100); return { t: `Esta semana van ${din(a * 1e3)}, ${x === 0 ? "igual que" : Math.abs(x) + "% " + (x > 0 ? "más que" : "menos que")} la pasada. ${a === Math.max(...s) ? "Es la mejor de las últimas ocho." : `La mejor de las últimas ocho fue de ${din(Math.max(...s) * 1e3)}.`}`, v: 0, m: "ventas" }; }],
];
async function pregunta(tx) {
  const yo = ++hiloIA, n = tx.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""), P = PREG.find(p => p[0] === tx) || PREG.slice(1).find(p => p[1].test(n)) || (PREG[0][1].test(n) ? PREG[0] : null);
  $$(".esc,.acc", iaC).forEach(x => x.remove()); diceIA(tx, "yo"); const e = document.createElement("p"); e.className = "el esc"; e.innerHTML = "<i></i><i></i><i></i>"; iaC.append(e); baja(); await espera(750); if (yo !== hiloIA) return e.remove(); e.remove();
  if (!P) return diceIA("En este ejemplo contesto sobre ventas, clientes, cobros y pendientes. El tuyo contesta con tus propios datos.");
  const r = P[2](); vistaT = r.v; marca = r.m; if (r.v === 1) filtro = "Todos"; pintaT(); clic(1.6); diceIA(r.t);
  if (r.a) { const b = document.createElement("button"); b.type = "button"; b.className = "acc"; b.textContent = r.a[0]; b.onclick = () => { b.remove(); r.a[1](); }; iaC.append(b); baja(); }
}
$("#t-giros").innerHTML = TABLERO.map(g => `<button type="button">${g.n}</button>`).join(""); $$("#t-giros button").forEach((b, i) => b.onclick = () => { vistoIA = true; negocio(i); clic(1.1); });
iaS.innerHTML = PREG.map(p => `<button type="button">${p[0]}</button>`).join(""); $$("button", iaS).forEach((b, i) => b.onclick = () => { vistoIA = true; pregunta(PREG[i][0]); });
$("#ia-f").onsubmit = e => { e.preventDefault(); const v = iaQ.value.trim(); if (v) { vistoIA = true; iaQ.value = ""; pregunta(v); } };
$("#tablero").addEventListener("pointerdown", () => { vistoIA = true; }); negocio(0);
cuandoVea($(".ia"), v => { if (v && !vistoIA) setTimeout(() => { if (!vistoIA) { vistoIA = true; pregunta(PREG[1][0]); } }, 1400); }, { threshold: .6 });

/* ============ Demo 4: buscador de clientes ============ */
let quien = 0, vuelta = 0; const bl = $("#b-lista"), bm = $("#b-msj"), be = $("#b-estado"), limpio = s => s.replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
$("#b-quien").innerHTML = PROSPECTOS.map((p, i) => `<button type="button" aria-pressed="${!i}">${p.n}</button>`).join("");
$$("#b-quien button").forEach((b, i) => b.onclick = () => { quien = i; $$("#b-quien button").forEach((c, k) => c.setAttribute("aria-pressed", k === i)); buscar(); });
async function buscar() {
  const yo = ++vuelta, P = PROSPECTOS[quien]; bm.innerHTML = ""; be.textContent = `Buscando ${P.n.toLowerCase()}...`;
  bl.innerHTML = P.r.map(() => `<li class="busca"><span></span></li>`).join("");
  for (const [i, r] of P.r.entries()) {
    await espera(520); if (yo !== vuelta) return; const li = bl.children[i]; li.className = r.no ? "no" : "";
    li.innerHTML = r.no ? `<div><b>${r.e}, ${r.l}</b><span>Descartada: ${r.s.charAt(0).toLowerCase() + r.s.slice(1)}</span></div>` : `<button type="button"><b>${r.e}, ${r.l}</b><span>${r.s}</span></button>`; clic(r.no ? .6 : 1.4);
    if (!r.no) $("button", li).onclick = () => escribir(r, li);
  }
  be.textContent = "3 sirven, 1 descartada. Toca una para ver su mensaje."; escribir(P.r[0], bl.children[0]);
}
let teclas = 0;
async function escribir(r, li) {
  const yo = ++teclas, v = $("#b-vendo").value.trim().replace(/[.]+$/, "") || "uniformes bordados"; [...bl.children].forEach(x => x.classList.toggle("sel", x === li));
  const tx = `Hola, ${r.a}. Nosotros vendemos ${/^[A-ZÁÉÍÓÚÑ]{2}/.test(v) ? v : v.charAt(0).toLowerCase() + v.slice(1)} y creo que les puede servir justo ahora. ¿Te mando un ejemplo?`;
  bm.innerHTML = `<small>Para: ${r.c}</small><p></p>`; const p = $("p", bm); if (quieto) { p.textContent = tx; return; }
  p.innerHTML = `<span class="oculto">${limpio(tx)}</span><span aria-hidden="true"></span>`; const s = p.lastChild; for (let i = 0; i <= tx.length; i += 2) { if (yo !== teclas) return; s.textContent = tx.slice(0, i); await espera(16); } s.textContent = tx;
}
$("#busca").onsubmit = e => { e.preventDefault(); buscar(); };
let vistoB = false; cuandoVea($(".hallazgos"), v => { if (v && !vistoB) { vistoB = true; buscar(); } }, { threshold: .3 });

/* ============ Amplitud ============ */
const ter = Math.ceil(TODO.length / 3), carril = (l, c) => `<div class="carril ${c}">${(quieto ? l : [...l, ...l]).map(t => `<span>${t}</span>`).join("")}</div>`;
$("#cinta").innerHTML = carril(TODO.slice(0, ter), "") + carril(TODO.slice(ter, 2 * ter), "r") + carril(TODO.slice(2 * ter), "l"); $("#lista").innerHTML = TODO.map(t => `<li>${t}</li>`).join("");

/* ============ WhatsApp: directo al chat, sin la página intermedia de wa.me ============ */
const movilWa = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform));
const safariMac = !movilWa && /Safari/.test(navigator.userAgent) && !/Chrome|Chromium|Edg/.test(navigator.userAgent);   // Safari muestra un error si falta la aplicación
const datosWa = m => `phone=${CONTACTO.whatsapp}&text=${encodeURIComponent(m)}`;
function ligarWa(a, m) {
  a.dataset.m = m; a.href = movilWa ? `https://wa.me/${CONTACTO.whatsapp}?text=${encodeURIComponent(m)}` : "https://web.whatsapp.com/send?" + datosWa(m);
  a.target = "_blank"; a.rel = "noopener"; if (safariMac) return;
  a.onclick = e => {   // abre la aplicación en el chat; si no está instalada, a los dos segundos sigue la liga normal
    e.preventDefault(); let plan; const quita = () => { clearTimeout(plan); removeEventListener("blur", quita); removeEventListener("pagehide", quita); document.removeEventListener("visibilitychange", quita); };
    plan = setTimeout(() => { quita(); if (movilWa || !open(a.href, "_blank")) location.href = a.href; }, 2000);
    addEventListener("blur", quita); addEventListener("pagehide", quita); document.addEventListener("visibilitychange", quita); location.href = "whatsapp://send?" + datosWa(a.dataset.m);
  };
}
$$("[data-wa]").forEach(a => ligarWa(a, "Hola, ClickFlow. Vi su página y quiero platicar."));

/* ============ Contacto: el formulario le llega a Rafa por Telegram (flujo de n8n) ============ */
const env = $("#enviar"), campos = ["nombre", "negocio", "atora"].map(i => $("#f-" + i)), quiero = $("#quiero"), dato = $("#f-dato"), porWa = $("#por-wa"), estado = $("#f-estado"), errorF = $("#f-error"), nace = Date.now();
quiero.innerHTML = QUIERO.map(q => `<button type="button" aria-pressed="false">${q}</button>`).join("");
$$("button", quiero).forEach(b => b.onclick = () => { b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); previa(); });
const junta = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1], elegidas = () => $$("[aria-pressed=true]", quiero).map(b => b.textContent);
function mensaje() {
  const [n, g, a] = campos.map(c => c.value.trim()), q = elegidas(), ns = q.includes(QUIERO[5]), l = q.filter(x => x !== QUIERO[5]).map(x => x.charAt(0).toLowerCase() + x.slice(1));
  return `Hola, ClickFlow.${n ? ` Soy ${n}.` : ""}${g ? ` Mi negocio: ${g.replace(/[.]+$/, "")}.` : ""}${l.length ? ` Busco ${junta(l)}.` : ""}${a ? ` ${a.charAt(0).toUpperCase() + a.slice(1)}${/[.!?]$/.test(a) ? "" : "."}` : ""} ${ns || !l.length ? "¿Qué pieza me falta?" : "¿Qué me recomiendan?"}`;
}
function previa() { ligarWa(porWa, mensaje()); }
campos.forEach(c => c.addEventListener("input", previa)); previa();
const datoBien = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.replace(/\D/g, "").length >= 10;
dato.oninput = () => { if (errorF.textContent && datoBien(dato.value.trim())) { errorF.textContent = ""; dato.removeAttribute("aria-invalid"); } };
$("#forma").onsubmit = async e => {
  e.preventDefault(); if (env.disabled) return; const v = dato.value.trim();
  if (!datoBien(v)) { errorF.textContent = v ? "Revisa el dato: un teléfono de 10 dígitos o un correo." : "Déjanos un teléfono o un correo para poder contestarte."; dato.setAttribute("aria-invalid", "true"); dato.focus(); return; }
  env.disabled = true; env.textContent = "Enviando..."; estado.className = ""; estado.textContent = "";
  const corta = new AbortController(), lim2 = setTimeout(() => corta.abort(), 12000);
  try {
    const r = await fetch(CONTACTO.formulario, { method: "POST", signal: corta.signal, body: new URLSearchParams({ nombre: campos[0].value.trim(), dato: v, negocio: campos[1].value.trim(), busca: elegidas().join(", "), mensaje: campos[2].value.trim(), web: $("#f-web").value, seg: Math.round((Date.now() - nace) / 1000) }) });
    const j = await r.json(); if (!r.ok || !j.ok) throw 0;
    estado.className = "bien"; estado.textContent = `Ya nos llegó. Te escribimos a ${v}.`; env.textContent = "Enviado"; clic(); setTimeout(() => clic(1.5), 120);
  } catch { estado.className = "mal"; estado.innerHTML = "No se pudo enviar. Tu mensaje sigue aquí: <a>mándalo por WhatsApp</a> y nos llega igual."; ligarWa($("a", estado), mensaje()); env.disabled = false; env.textContent = "Intentar otra vez"; }
  clearTimeout(lim2);
};
$("#idea").onsubmit = e => { e.preventDefault(); const v = $("#i-idea").value.trim(); if (v) { campos[2].value = "Me gustaría tener esto: " + v; previa(); } $("#contacto").scrollIntoView({ behavior: quieto ? "auto" : "smooth" }); };
const tapa = {}, quitaWa = (k, v) => { tapa[k] = v; $("#wa").classList.toggle("fuera", !!tapa.contacto || (!!tapa.ia && innerWidth < 1000)); };
cuandoVea($("#contacto"), v => quitaWa("contacto", v), { threshold: .15 }); cuandoVea($(".ia"), v => quitaWa("ia", v), { threshold: .35 });
}

/* ============ Aviso de privacidad ============ */
document.querySelectorAll("[data-responsable]").forEach(el => el.textContent = AVISO.responsable + (AVISO.domicilio ? ", con domicilio en " + AVISO.domicilio : ""));
