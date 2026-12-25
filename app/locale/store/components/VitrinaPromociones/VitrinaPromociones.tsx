'use client';

/**
 * VitrinaPromociones — SOBRAO
 * Estante animado para la categoría Promociones.
 * Al cambiar de producto, los vapes se deslizan por el estante dejando una
 * estela de humo y un humo de arrastre a ras de la repisa.
 *
 * Uso:
 *   <VitrinaPromociones key={claveEstable} productos={promos} onAgregarAlCarrito={p => …} />
 * `productos` debe ser un arreglo estable (useMemo): si cambia, la vitrina se
 * reconstruye. Pasa una `key` que cambie con la lista para reiniciar el índice.
 */

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import styles from './VitrinaPromociones.module.css';

export type ProductoPromo = {
  id: string;
  /** Nombre completo (texto bajo el estante y texto alternativo de la imagen). */
  nombre: string;
  /** Nombre corto para la etiqueta. Si falta, se usa `nombre`. */
  nombreCorto?: string;
  /** Línea pequeña sobre el nombre: «Desechable», «Combo · Glucloud»… */
  tipo?: string;
  /** Precio de promoción en soles. */
  precio: number;
  /** Precio regular. Si existe, la etiqueta muestra «Antes S/ …». */
  precioAntes?: number;
  /** Descuento en porcentaje (31 = -31 %). Con 0 la banda muestra «PROMO». */
  descuento: number;
  /** URL de la imagen PNG/WebP con fondo transparente. */
  imagen: string;
  /** Página del producto (botón «Comprar ahora»). */
  href?: string;
  /** Escala relativa de alto (1 = desechable grande; ~0.62–0.66 = pods y combos). */
  escala?: number;
  /** Sin stock: se muestra, pero no se puede comprar. */
  agotado?: boolean;
};

type Props = {
  productos: ProductoPromo[];
  onAgregarAlCarrito?: (p: ProductoPromo) => void;
  /** «Comprar ahora». Si falta, el botón lleva a `href`. */
  onComprarAhora?: (p: ProductoPromo) => void;
  /** Escenario a todo el ancho, sin bordes redondeados (uso como hero). */
  anchoCompleto?: boolean;
};

/** Producto en el estante: un enlace a su página; `u` es su posición respecto al centro. */
type ItemEl = HTMLAnchorElement & { u?: number };

const soles = (n: number) => 'S/ ' + n.toFixed(2);

export default function VitrinaPromociones({ productos, onAgregarAlCarrito, onComprarAhora, anchoCompleto = false }: Props) {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const tagRef = useRef<HTMLDivElement>(null);
  const goRef = useRef<(dir: number, steps?: number) => void>(() => {});
  const [idx, setIdx] = useState(0); // producto mostrado en la etiqueta y la ficha
  const [infoOut, setInfoOut] = useState(false);
  const [bloqueado, setBloqueado] = useState(false); // transición en curso: flechas y puntos en pausa
  const [agregadoId, setAgregadoId] = useState<string | null>(null);
  const agregadoTimer = useRef<number | null>(null);
  useEffect(() => () => { if (agregadoTimer.current) clearTimeout(agregadoTimer.current); }, []);

  const N = productos.length;

  useEffect(() => {
    if (!N) return;
    const stage = stageRef.current!, items = itemsRef.current!;
    const cB = backRef.current!, cF = frontRef.current!;
    const xB = cB.getContext('2d')!, xF = cF.getContext('2d')!;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const P = productos;
    const mod = (i: number) => ((i % N) + N) % N;
    const esc = (p: ProductoPromo) => p.escala ?? 1;

    // busy: hay una transición en curso. Mientras dure (y una pausa corta después)
    // se ignoran flechas, puntos, teclado y swipe: no se encolan saltos.
    // Con la animación (780 ms) quedan ~2,2 s entre un cambio y el siguiente.
    const PAUSA_MS = 1420;
    let DPR = 1, W = 0, H = 0, cur = 0, busy = false, libreDesde = 0, raf = 0, alive = true;
    let downX = 0; // dónde empezó el toque, para distinguir clic de arrastre
    let ring = new Map<number, ItemEl>();
    const timers: number[] = [];
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms));

    P.forEach(p => { const i = new Image(); i.src = p.imagen; });

    const mobile = () => window.innerWidth <= 600;
    // --ih (CSS) permite achicar el producto cuando la ficha va dentro del escenario.
    const baseH = () => H * (parseFloat(getComputedStyle(stage).getPropertyValue('--ih')) || (mobile() ? 0.5 : 0.56));
    const shelfY = () => H * (1 - parseFloat(getComputedStyle(stage).getPropertyValue('--sb')) / 100) - 26;
    const off = () => (mobile() ? W * 0.5 : Math.min(W * 0.37, 440));

    function makeItem(p: ProductoPromo) {
      const d = document.createElement('a') as ItemEl;
      d.className = styles.item; d.draggable = false;
      if (p.href) d.href = p.href;
      // El nombre ya es un enlace para teclado y lectores de pantalla.
      d.tabIndex = -1;
      d.addEventListener('click', e => {
        if (Math.abs(e.clientX - downX) > 10) { e.preventDefault(); return; } // fue un arrastre
        if (!p.href || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); router.push(p.href);
      });
      const img = document.createElement('img');
      img.src = p.imagen; img.alt = p.nombre; img.draggable = false;
      const refl = document.createElement('div');
      refl.className = styles.refl; refl.setAttribute('aria-hidden', 'true');
      const rimg = document.createElement('img');
      rimg.src = p.imagen; rimg.alt = ''; rimg.style.height = baseH() * esc(p) + 'px';
      refl.append(rimg); d.append(img, refl);
      d.style.height = baseH() * esc(p) + 'px';
      items.append(d);
      return d;
    }
    function pose(u: number) {
      const a = Math.abs(u), m = Math.min(a, 1);
      return {
        x: u * off() * (a <= 1 ? 1 : 1 + 0.5 * (a - 1)), y: -m * 10,
        sc: a <= 1 ? 1 - 0.3 * a : 0.7 - 0.2 * (a - 1),
        op: a <= 1 ? 1 - 0.66 * a : 0.34 * Math.max(0, 2 - a),
        blur: m * 1.6 + Math.max(0, a - 1) * 2, z: 10 - Math.round(a * 3),
      };
    }
    function apply(el: ItemEl, u: number, dy = 0, rot = 0) {
      const p = pose(u), k = Math.min(1, Math.abs(u)); el.u = u;
      el.style.transform = `translate(calc(-50% + ${p.x}px),${p.y + dy}px) rotate(${rot}deg) scale(${p.sc})`;
      el.style.pointerEvents = Math.abs(u) < 1.5 ? 'auto' : 'none'; // los de fuera no se ven
      el.style.opacity = String(p.op); el.style.zIndex = String(p.z);
      el.style.filter = p.blur > 0.2 ? `blur(${p.blur}px) saturate(${1 - k * 0.4}) brightness(${1 - k * 0.2})` : '';
    }
    function buildRing() {
      items.replaceChildren(); ring = new Map();
      for (let o = -2; o <= 2; o++) { const el = makeItem(P[mod(cur + o)]); apply(el, o); ring.set(o, el); }
    }
    function resize() {
      const r = stage.getBoundingClientRect(); W = r.width; H = r.height; DPR = Math.min(devicePixelRatio || 1, 2);
      for (const c of [cB, cF]) { c.width = W * DPR; c.height = H * DPR; }
      for (const [o, el] of ring) {
        const p = P[mod(cur + o)], h = baseH() * esc(p) + 'px';
        el.style.height = h; (el.querySelector(`.${styles.refl} img`) as HTMLElement).style.height = h;
        if (!busy) apply(el, o);
      }
    }

    /* ---------- humo ---------- */
    type Part = { x: number; y: number; vx: number; vy: number; r: number; gr: number; a: number; life: number; t: number;
      rot: number; spin: number; tex: HTMLCanvasElement; sx: number; f: number; L: 0 | 1 };
    let parts: Part[] = [], last = 0, T = 0, running = false;
    function makeTex(c1: string, c2: string) {
      const out: HTMLCanvasElement[] = [];
      for (let k = 0; k < 4; k++) {
        const a = document.createElement('canvas'); a.width = a.height = 128; const g = a.getContext('2d')!;
        for (let j = 0; j < 9; j++) {
          const x = 64 + (Math.random() - 0.5) * 56, y = 64 + (Math.random() - 0.5) * 44, r = 16 + Math.random() * 26;
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, c1); gr.addColorStop(0.55, c2); gr.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 0.35 + Math.random() * 0.4; g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
        }
        const b = document.createElement('canvas'); b.width = b.height = 128; const h = b.getContext('2d')!;
        h.filter = 'blur(5px)'; h.drawImage(a, 0, 0); out.push(b);
      }
      return out;
    }
    const TX = makeTex('rgba(250,248,255,1)', 'rgba(222,220,255,.45)');
    const TP = makeTex('rgba(255,205,220,1)', 'rgba(255,79,121,.3)');
    const puff = (o: Partial<Part>) => parts.push({
      t: 0, rot: Math.random() * 6.28, spin: (Math.random() - 0.5) * 0.0012,
      tex: (Math.random() < 0.22 ? TP : TX)[(Math.random() * 4) | 0], sx: 1, f: 0.1, L: 0,
      x: 0, y: 0, vx: 0, vy: 0, r: 10, gr: 0.03, a: 0.2, life: 1000, ...o,
    });
    function trail(x0: number, x1: number, y0: number, y1: number, v: number) {
      const n = Math.max(1, (Math.abs(x1 - x0) / 6) | 0);
      for (let i = 0; i < n; i++) puff({
        x: x0 + ((x1 - x0) * i) / n, y: y0 + Math.random() * (y1 - y0), vx: v * (0.12 + Math.random() * 0.18), vy: -(0.01 + Math.random() * 0.025),
        r: 10 + Math.random() * 12, gr: 0.026 + Math.random() * 0.026, a: 0.15 + Math.random() * 0.13, life: 1400 + Math.random() * 1100,
        sx: 1 + Math.min(Math.abs(v) * 1.6, 1.8),
      });
    }
    function drag(x0: number, x1: number, y: number, v: number) {
      const n = Math.max(1, (Math.abs(x1 - x0) / 4) | 0);
      for (let i = 0; i < n; i++) puff({
        x: x0 + ((x1 - x0) * i) / n, y: y - Math.random() * 10, vx: v * (0.2 + Math.random() * 0.25), vy: -(0.004 + Math.random() * 0.012),
        r: 9 + Math.random() * 9, gr: 0.03 + Math.random() * 0.03, a: 0.2 + Math.random() * 0.16, life: 1100 + Math.random() * 900, sx: 2.4, f: 0.06,
      });
    }
    function base(x: number, y: number, w: number) {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) puff({
        x: x + s * (w * 0.35 + Math.random() * w * 0.2), y: y - Math.random() * 8, vx: s * (0.06 + Math.random() * 0.08),
        vy: -(0.004 + Math.random() * 0.012), r: 10 + Math.random() * 8, gr: 0.025, a: 0.14 + Math.random() * 0.08, life: 900 + Math.random() * 600, sx: 1.6,
      });
    }
    function tick(now: number) {
      if (!alive) return;
      const dt = Math.min(now - (last || now), 40); last = now; T += dt;
      for (const x of [xB, xF]) { x.setTransform(DPR, 0, 0, DPR, 0, 0); x.clearRect(0, 0, W, H); }
      parts = parts.filter(p => (p.t += dt) < p.life);
      for (const p of parts) {
        const ang = Math.sin(p.x * 0.011 + T * 0.0006) * 1.7 + Math.cos(p.y * 0.016 - T * 0.0009) * 1.7;
        p.vx += Math.cos(ang) * 0.00035 * dt; p.vy += Math.sin(ang) * 0.00035 * dt - 0.000018 * dt;
        const damp = Math.pow(0.99, dt / 16); p.vx *= damp; p.vy *= damp;
        p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.gr * dt; p.rot += p.spin * dt; p.sx += (1 - p.sx) * Math.min(1, 0.003 * dt);
        const k = p.t / p.life, a = p.a * (k < p.f ? k / p.f : Math.pow(1 - (k - p.f) / (1 - p.f), 1.4));
        const x = p.L ? xF : xB;
        x.globalAlpha = a; x.setTransform(DPR, 0, 0, DPR, 0, 0);
        x.translate(p.x, p.y); x.scale(p.sx, 1 / Math.sqrt(p.sx)); x.rotate(p.rot);
        x.drawImage(p.tex, -p.r, -p.r, p.r * 2, p.r * 2);
      }
      for (const x of [xB, xF]) { x.setTransform(DPR, 0, 0, DPR, 0, 0); x.globalAlpha = 1; }
      if (parts.length || busy) raf = requestAnimationFrame(tick); else { running = false; last = 0; }
    }
    const run = () => { if (!running) { running = true; raf = requestAnimationFrame(tick); } };

    /* ---------- movimiento ---------- */
    const eIO = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const cl = (t: number) => Math.max(0, Math.min(1, t));
    const ease = (p: number) => (p < 0.14 ? -0.05 * Math.sin((Math.PI * p) / 0.14) : eIO((p - 0.14) / 0.86));

    function flipTag(next: number) {
      const tg = tagRef.current; if (!tg) return;
      tg.classList.remove(styles.flip); void tg.offsetWidth; tg.classList.add(styles.flip);
      later(() => setIdx(next), 230);
    }
    function liberar() {
      busy = false; libreDesde = performance.now() + PAUSA_MS;
      later(() => { if (!busy) setBloqueado(false); }, PAUSA_MS);
      programarAuto(); // cada cambio (manual o automático) reinicia la cuenta
    }

    /* ---------- reproducción automática ---------- */
    // Si nadie toca la vitrina, avanza sola cada AUTO_MS. Se detiene fuera de
    // pantalla, con la pestaña oculta, con "reducir movimiento" o mientras el
    // usuario arrastra o está sobre un botón (p. ej. a punto de comprar).
    const AUTO_MS = 5000;
    // En pantallas táctiles el «hover» se queda pegado tras tocar: ahí no cuenta.
    const conMouse = matchMedia('(hover: hover)').matches;
    let autoT = 0, enVista = true;
    function programarAuto() {
      clearTimeout(autoT);
      if (reduce || N < 2 || !enVista || document.hidden) return;
      autoT = window.setTimeout(() => {
        const section = stage.closest('section');
        const ocupado = busy || sx !== null || performance.now() < libreDesde
          || !!section?.matches(':focus-within') || (conMouse && !!section?.querySelector('button:hover, a:hover'));
        if (ocupado) programarAuto(); else go(1);
      }, AUTO_MS);
    }
    // continuar: pasos encadenados de un mismo clic en los puntos (no pasan por el bloqueo).
    function go(dir: number, steps = 1, continuar = false) {
      if (N < 2) return;
      if (!continuar && (busy || performance.now() < libreDesde)) return;
      busy = true; setBloqueado(true);
      const next = mod(cur + dir);
      flipTag(next); setInfoOut(true); later(() => setInfoOut(false), 380);
      if (reduce) { cur = next; buildRing(); liberar(); return; }
      run();
      const t0 = performance.now(), D = steps > 1 || continuar ? 460 : 780, sy = shelfY();
      const center = ring.get(0)!, ch = center.offsetHeight, cw = center.offsetWidth;
      const inc = ring.get(dir)!, iw = inc.offsetWidth;
      let prevX: number | null = null, prevB = 0, prevI = 0, landed = false;
      const step = (now: number) => {
        if (!alive) return;
        const p = cl((now - t0) / D), e = ease(p), q = cl((p - 0.14) / 0.86);
        const sw = Math.sin(Math.PI * q), land = q > 0.82 ? Math.sin(((q - 0.82) / 0.18) * Math.PI) : 0;
        for (const [o, el] of ring) {
          // el que sale: se inclina hacia donde va y da un saltito; el que llega: cae, frena inclinado y rebota
          if (o === 0) apply(el, o - dir * e, -16 * sw, -dir * 10 * sw);
          else if (o === dir) apply(el, o - dir * e, q < 0.82 ? -20 * sw : -5 * land, dir * 7 * sw);
          else apply(el, o - dir * e);
        }
        const cp = pose(center.u!), edge = W / 2 + cp.x + dir * cw * cp.sc * 0.42;
        const bEdge = W / 2 + cp.x + dir * cw * cp.sc * 0.4, ip = pose(inc.u!), iEdge = W / 2 + ip.x + dir * iw * ip.sc * 0.4;
        if (prevX !== null) {
          if (q > 0.04 && q < 0.7) trail(prevX, edge, sy - ch * cp.sc * 0.85, sy - ch * cp.sc * 0.15, (edge - prevX) / 16);
          if (q > 0.02 && q < 0.95) { drag(prevB, bEdge, sy, (bEdge - prevB) / 16); drag(prevI, iEdge, sy, (iEdge - prevI) / 16); }
        }
        prevX = edge; prevB = bEdge; prevI = iEdge;
        if (!landed && q >= 0.9) {
          landed = true; base(W / 2, sy, iw);
          stage.classList.remove(styles.bump); void stage.offsetWidth; stage.classList.add(styles.bump);
        }
        if (p < 1) raf = requestAnimationFrame(step); else finish(dir, next, steps);
      };
      raf = requestAnimationFrame(step);
    }
    function finish(dir: number, next: number, steps: number) {
      const nr = new Map<number, ItemEl>();
      for (const [o, el] of ring) { const n = o - dir; if (Math.abs(n) > 2) el.remove(); else nr.set(n, el); }
      nr.set(2 * dir, makeItem(P[mod(next + 2 * dir)])); ring = nr; cur = next;
      for (const [o, e] of ring) apply(e, o);
      setIdx(next); setInfoOut(false);
      if (steps > 1) go(dir, steps - 1, true);
      else liberar();
    }

    goRef.current = (dir, steps = 1) => go(dir, steps);
    const key = (e: KeyboardEvent) => {
      if (!stage.closest('section')?.matches(':hover,:focus-within')) return; // solo si la vitrina está en uso
      if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1);
    };
    let sx: number | null = null;
    const down = (e: PointerEvent) => {
      downX = e.clientX;
      if (!(e.target as Element).closest(`button,a:not(.${styles.item})`)) sx = e.clientX;
    };
    const up = (e: PointerEvent) => { if (sx !== null) { const d = e.clientX - sx; if (Math.abs(d) > 40) go(d < 0 ? 1 : -1); sx = null; } };
    const cancel = () => { sx = null; };
    addEventListener('keydown', key); stage.addEventListener('pointerdown', down); stage.addEventListener('pointerup', up);
    stage.addEventListener('pointercancel', cancel); stage.addEventListener('pointerleave', cancel);
    const ro = new ResizeObserver(resize); ro.observe(stage);
    const io = new IntersectionObserver(([e]) => { enVista = e.isIntersecting; programarAuto(); }, { threshold: 0.35 });
    io.observe(stage);
    const vis = () => programarAuto();
    document.addEventListener('visibilitychange', vis);
    resize(); buildRing(); programarAuto();

    return () => {
      alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout); ro.disconnect();
      clearTimeout(autoT); io.disconnect(); document.removeEventListener('visibilitychange', vis);
      removeEventListener('keydown', key); stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointerup', up);
      stage.removeEventListener('pointercancel', cancel); stage.removeEventListener('pointerleave', cancel);
      items.replaceChildren();
    };
  }, [productos, N, router]);

  if (!N) return null;
  const p = productos[Math.min(idx, N - 1)];
  const [ent, dec] = p.precio.toFixed(2).split('.');

  return (
    <section
      className={`${styles.vitrina} ${anchoCompleto ? styles.full : ''}`}
      aria-roledescription="carrusel"
      aria-label="Productos en promoción"
    >
      <div className={styles.stage} ref={stageRef}>
        <div className={styles.wall} />
        <div className={styles.spot} />
        <div className={styles.stop} />
        <canvas ref={backRef} className={styles.smoke} />
        <div className={styles.items} ref={itemsRef} />
        <canvas ref={frontRef} className={`${styles.smoke} ${styles.smokeF}`} />
        <div className={styles.sfront}><i className={`${styles.br} ${styles.l}`} /><i className={`${styles.br} ${styles.r}`} /></div>

        <div className={styles.tag} ref={tagRef}>
          <i className={styles.pin} />
          <div className={styles.card}>
            <div className={styles.band}>
              {p.descuento > 0
                ? <><span className={styles.pct}>-{p.descuento}%</span><span className={styles.dto}>DSCTO.</span></>
                : <span className={styles.pct}>PROMO</span>}
            </div>
            <div className={styles.tbody}>
              <div className={styles.nm}>{p.nombreCorto ?? p.nombre}</div>
              <div className={styles.price} aria-label={soles(p.precio)}>
                <span className={styles.cur}>S/</span><span>{ent}</span><span className={styles.dec}>.{dec}</span>
              </div>
              {p.precioAntes ? <div className={styles.was}>Antes {soles(p.precioAntes)}</div> : null}
            </div>
          </div>
        </div>

        {N > 1 && (<>
          <button className={`${styles.arrow} ${styles.prev}`} aria-label="Promoción anterior" aria-disabled={bloqueado} onClick={() => goRef.current(-1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.5 5 L8 12 L14.5 19" /></svg>
          </button>
          <button className={`${styles.arrow} ${styles.next}`} aria-label="Promoción siguiente" aria-disabled={bloqueado} onClick={() => goRef.current(1)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9.5 5 L16 12 L9.5 19" /></svg>
          </button>
        </>)}
      </div>

      <div className={`${styles.info} ${infoOut ? styles.out : ''}`} aria-live="polite">
        <div>
          {p.tipo && <div className={styles.kind}>{p.tipo}</div>}
          <h2 className={styles.name}>
            {p.href ? <Link href={p.href} className={styles.nameLink}>{p.nombre}</Link> : p.nombre}
          </h2>
          {p.agotado ? <div className={styles.soldOut}>Sin stock por ahora</div> : null}
        </div>
        <div className={styles.ctas}>
          {onComprarAhora || !p.href ? (
            <button type="button" className={styles.buy} disabled={p.agotado} onClick={() => onComprarAhora?.(p)}>
              COMPRAR AHORA
            </button>
          ) : (
            <Link className={styles.buy} href={p.href}>COMPRAR AHORA</Link>
          )}
          <button
            type="button"
            className={styles.cart}
            disabled={p.agotado || !onAgregarAlCarrito}
            onClick={() => {
              onAgregarAlCarrito?.(p);
              setAgregadoId(p.id);
              if (agregadoTimer.current) clearTimeout(agregadoTimer.current);
              agregadoTimer.current = window.setTimeout(() => setAgregadoId(null), 1400);
            }}
          >
            {agregadoId === p.id ? 'AÑADIDO ✓' : 'AÑADIR AL CARRITO'}
          </button>
        </div>
      </div>
      {N > 1 && !anchoCompleto && (
        <div className={styles.dots}>
          {productos.map((x, i) => (
            <button key={x.id} aria-label={`Ver promoción ${i + 1} de ${N}`} aria-current={i === idx} aria-disabled={bloqueado}
              onClick={() => { if (i !== idx) goRef.current(i > idx ? 1 : -1, Math.abs(i - idx)); }} />
          ))}
        </div>
      )}
    </section>
  );
}
