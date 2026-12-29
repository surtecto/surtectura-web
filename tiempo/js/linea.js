{
const $ = (s, d = document) => d.querySelector(s);
const NS = "http://www.w3.org/2000/svg";
const TIPOS = [["lapiz", "Lápiz"], ["planta", "Planta"], ["proceso", "Proceso"], ["obra", "Obra terminada"], ["maqueta", "Maqueta"], ["render", "Render"]];
const NOMBRE = Object.fromEntries(TIPOS);
const SERIES = ["Pampa", "Urbana", "Borde", "Agrupadas", "City", "Ferro", "Mi Lugar", "De todo un poco", "Otras"];
const FILTROS = ["Todo", ...SERIES, "Sin construir", "Actividad"];

let base = null, cambiosObra = {}, cambiosAct = {}, cambioPortada = null;
let filtro = "Todo", editando = false, abierta = null;
let db = null, assets = null, listo = false;
// cuando se ve dentro de la web del Estudio: que obras estan en el campo, sus lentes y a cual volver
let campo = new Set(), enProyecto = new Set(), lentes = {}, irA = "", incrustada = null;

/* ---------- ayudas ---------- */
// crea un elemento; el texto siempre entra como texto, nunca como HTML
function h(tag, at, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(at || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
    else if (k === "style") e.style.cssText = v;
    else if (k in e && k !== "list" && typeof v !== "string") e[k] = v;
    else e.setAttribute(k, v);
  }
  e.append(...hijos.flat(9).filter(x => x != null && x !== false));
  return e;
}
function svg(tag, at, ...hijos) {
  const e = document.createElementNS(NS, tag);
  for (const k in at) e.setAttribute(k, at[k]);
  e.append(...hijos);
  return e;
}
const copia = x => JSON.parse(JSON.stringify(x));
const seguro = u => /^https:\/\//.test(u || "") ? u : null;
const fuente = i => i.asset ? "/_blob/" + encodeURIComponent(i.asset) : /^(img|\.\.\/carga\/[\w-]+)\/[\w.-]+$/.test(i.src || "") ? i.src : "";

function icono(o) {
  const p = o.planta;
  if (p && p.d) return svg("svg", { viewBox: `0 0 100 100`, "aria-hidden": "true" },
    svg("path", { class: "g", d: p.d, "fill-rule": "evenodd", transform: `translate(${(100 - p.w) / 2} ${(100 - p.h) / 2})` }));
  return svg("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, svg("circle", { class: "aro", cx: 50, cy: 50, r: 34 }));
}
const flecha = d => svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, svg("path", { d }));

/* ---------- datos: la base mas lo que Juan cambio ---------- */
function obras(conOcultas) {
  const l = base.obras.map(o => cambiosObra[o.id] ? { ...o, ...cambiosObra[o.id] } : o);
  for (const [id, c] of Object.entries(cambiosObra))
    if (c.nueva) l.push({ id, sitio: "", propuesta: "", nota: "", planta: null, ...c });
  return l.map(o => ({ ...o, etapas: [...(o.etapas || [])].sort((a, b) => a.anio - b.anio), imagenes: o.imagenes || [] }))
    .filter(o => conOcultas || !o.oculta);
}
function actividad(conOcultas) {
  const l = base.actividad.map(a => cambiosAct[a.id] ? { ...a, ...cambiosAct[a.id] } : a);
  for (const [id, c] of Object.entries(cambiosAct)) if (c.nueva) l.push({ id, ...c });
  return l.filter(a => conOcultas || !a.oculta);
}
const portada = () => ({ ...base.portada, ...(cambioPortada || {}) });
const textoDe = o => (o.usa === "propio" ? o.texto : o[o.usa]) || "";
const textoVisible = o => { const t = textoDe(o); return /\[completar/i.test(t) && !editando ? "" : t; };
// cada imagen cae en la ultima etapa que ya habia empezado en su anio
function etapaDe(o, i) {
  let r = o.etapas[0]?.anio;
  for (const e of o.etapas) if (i.anio && e.anio <= i.anio) r = e.anio;
  return r;
}
function faltas(o) {
  if (o.mezcla) return [];
  const n = t => o.imagenes.filter(i => i.tipo === t).length, f = [];
  if (!n("lapiz")) f.push("el lápiz");
  if (!n("planta")) f.push("la planta");
  if (o.construida) {
    const p = n("proceso");
    if (!p) f.push("las 3 fotos de proceso");
    else if (p < 3) f.push(p === 2 ? "1 foto de proceso" : "2 fotos de proceso");
    if (!n("obra")) f.push("la foto terminada");
  } else if (!n("render")) f.push("el render");
  if (/\[completar/i.test(textoDe(o)) || !textoDe(o)) f.push("el texto");
  const mudas = o.etapas.filter(e => e.anio && !e.que && !o.imagenes.some(i => etapaDe(o, i) === e.anio)).map(e => e.anio);
  if (o.etapas.some(e => !e.anio)) f.push("el año");
  if (mudas.length) f.push("qué se hizo en " + mudas.join(" y "));
  return f;
}
const enlista = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l.at(-1);
const pasa = o => filtro === "Todo" || filtro === o.serie || (filtro === "Sin construir" && !o.construida);
const pasaAct = () => filtro === "Todo" || filtro === "Actividad";

/* ---------- la tira ---------- */
function pintaTira() {
  const O = obras(), A = actividad(), años = [...O.flatMap(o => o.etapas.map(e => e.anio)), ...A.map(a => a.anio)].filter(Boolean);
  const de = Math.min(...años), a = Math.max(...años), t = $("#tira"), x = t.scrollLeft;
  const max = Math.max(...Array.from({ length: a - de + 1 }, (_, i) => A.filter(q => q.anio === de + i).length));
  t.style.setProperty("--hondo", max * 26 + 12 + "px");
  // las obras que todavia no tienen anio abren la tira
  const sinAnio = O.filter(o => o.etapas.some(e => !e.anio));
  t.replaceChildren(...(sinAnio.length ? [h("div", { class: "col" },
    h("div", { class: "arriba" }, sinAnio.map(o => h("a", { href: "#sin-" + o.id, title: o.nombre, "aria-label": o.nombre, class: [o.construida ? "" : "papel", pasa(o) ? "" : "apagada"].join(" ") }, icono(o)))),
    h("a", { class: "anio", href: "#sin-anio" }, "Inicio"), h("div", { class: "abajo" }))] : []), ...Array.from({ length: a - de + 1 }, (_, i) => {
    const y = de + i, os = O.filter(o => o.etapas.some(e => e.anio === y)), as = A.filter(q => q.anio === y);
    return h("div", { class: "col" },
      h("div", { class: "arriba" }, os.sort((p, q) => q.etapas[0].anio - p.etapas[0].anio).map(o => {
        const primera = o.etapas[0].anio === y;
        const n = o.mezcla ? `${o.nombre}, ${y}` : `${o.nombre}, ${primera ? (o.construida ? "empieza en " : "proyecto de ") : "sigue en "}${y}`;
        return h("a", { href: `#${y}-${o.id}`, title: n, "aria-label": n, class: [primera ? "" : "sigue", o.construida ? "" : "papel", pasa(o) ? "" : "apagada"].join(" ") }, icono(o));
      })),
      os.length || as.length ? h("a", { class: "anio", href: "#a" + y }, String(y)) : h("span", { class: "anio" }, String(y)),
      h("div", { class: "abajo" }, as.map(q => h("a", { href: "#act-" + q.id, title: q.titulo, "aria-label": `${q.tipo}: ${q.titulo}, ${y}`, class: pasaAct() ? "" : "apagada" }))));
  }));
  t.scrollLeft = x;
}

/* ---------- anio por anio ---------- */
function galeria(imgs, nombre) {
  if (!imgs.length) return null;
  const tira = h("div", { class: "fotos", tabindex: "0", role: "group", "aria-label": "Imágenes de " + nombre },
    imgs.map(i => h("figure", { class: ["lapiz", "planta"].includes(i.tipo) ? "dibujo" : "", style: `--r:${((+i.w || 4) / (+i.h || 3)).toFixed(3)}` },
      h("img", { src: fuente(i), loading: "lazy", decoding: "async", width: +i.w || 4, height: +i.h || 3, alt: `${nombre}. ${NOMBRE[i.tipo] || ""}. ${i.pie || ""}` }),
      h("figcaption", {}, i.pie || NOMBRE[i.tipo] || ""))));
  const mueve = d => tira.scrollBy({ left: d * tira.clientWidth * .8, behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "auto" : "smooth" });
  const izq = h("button", { type: "button", "aria-label": "Imágenes anteriores", onclick: () => mueve(-1) }, flecha("M15 5l-7 7 7 7"));
  const der = h("button", { type: "button", "aria-label": "Imágenes siguientes", onclick: () => mueve(1) }, flecha("M9 5l7 7-7 7"));
  const f = h("div", { class: "flechas" }, izq, der);
  const mira = () => {
    const resto = tira.scrollWidth - tira.clientWidth;
    f.hidden = resto < 8; f.style.display = f.hidden ? "none" : "";
    izq.disabled = tira.scrollLeft < 4; der.disabled = tira.scrollLeft > resto - 4;
  };
  tira.addEventListener("scroll", mira, { passive: true });
  tira.addEventListener("keydown", e => {
    if (e.key === "ArrowRight") { mueve(1); e.preventDefault(); }
    if (e.key === "ArrowLeft") { mueve(-1); e.preventDefault(); }
  });
  new ResizeObserver(mira).observe(tira);
  return h("div", { class: "galeria" }, tira, f);
}

// el lugar de la obra en el campo: la misma lente que se ve alla
function lente(o) {
  const l = lentes[o.id], f = l || (i => i && fuente(i))([...o.imagenes].reverse().find(i => i.tipo === "obra") || o.imagenes.at(-1));
  return h("button", { type: "button", class: "lente" + (enProyecto.has(o.id) ? " ovalo" : ""), "aria-label": `Ver ${o.nombre} en el campo`, onclick: ev => alCampo(o.id, ev) }, f ? h("img", { src: f, alt: "" }) : icono(o));
}
function alCampo(id, ev) {
  const m = { surtectura: "abre", id, desde: ev.target.closest(".entrada")?.id || "" };
  if (incrustada?.emit) incrustada.emit(m); else if (parent !== self) parent.postMessage(m, location.origin);
}

function entrada(o, e) {
  const primera = o.etapas[0] === e, imgs = o.imagenes.filter(i => etapaDe(o, i) === e.anio);
  const otras = o.etapas.filter(x => x !== e).map(x => x.anio);
  const cuando = o.mezcla ? "" : !primera ? !o.etapas[0].anio ? "" : "Empezó en " + o.etapas[0].anio : otras.length ? "Sigue en " + enlista(otras) : o.construida ? "" : "Sin construir";
  const f = editando && primera ? faltas(o) : [];
  return h("article", { class: "entrada" + (primera ? "" : " sigue") + (o.construida ? "" : " papel"), id: `${e.anio || "sin"}-${o.id}` },
    h("header", { class: "nombre" }, campo.has(o.id) && !editando ? lente(o) : icono(o), h("div", {},
      h("h3", {}, o.nombre),
      h("p", {}, e.que ? h("span", { class: "q" }, e.que) : h("span", { class: "q" }, primera ? "" : "La obra sigue"), cuando ? (e.que || !primera ? ". " : "") + cuando : ""))),
    galeria(imgs, o.nombre),
    primera && (editando ? compara(o) : textoVisible(o) && h("p", { class: "relato" }, textoVisible(o))),
    f.length ? h("p", { class: "falta" }, "Falta " + enlista(f) + ".") : null,
    editando && !primera && !e.que && !imgs.length ? h("p", { class: "falta" }, "Falta contar qué se hizo este año.") : null,
    h("div", { class: "fila" },
      editando
        ? h("button", { type: "button", class: "suave", style: "margin-top:.9rem", onclick: () => abre(o.id) }, "Editar " + o.nombre)
        : campo.has(o.id) ? h("button", { type: "button", class: "ver", onclick: ev => alCampo(o.id, ev) }, `Ver ${o.nombre} en el campo`)
        : (o.etapas.length > 1 && o.imagenes.length > imgs.length) && h("button", { type: "button", class: "ver", onclick: () => abre(o.id) }, o.mezcla ? "Ver todo junto" : `Ver ${o.nombre} completa`)));
}

function ideas(l) {
  return h("section", { class: "ideas" }, h("h3", {}, "Actividad"),
    h("ul", {}, l.map(a => h("li", { id: "act-" + a.id },
      seguro(a.enlace) ? h("a", { href: a.enlace, target: "_blank", rel: "noopener" }, a.titulo) : h("b", {}, a.titulo),
      h("small", {}, [a.tipo, a.donde].filter(Boolean).join(", ")),
      editando && h("button", { type: "button", class: "suave", onclick: () => abreAct(a.id) }, "Editar")))));
}

function pintaTiempo() {
  const O = obras().filter(pasa), A = pasaAct() ? actividad() : [];
  const años = [...new Set([...O.flatMap(o => o.etapas.map(e => e.anio)), ...A.map(a => a.anio)])].filter(Boolean).sort((a, b) => a - b);
  const sueltas = A.filter(a => !a.anio);
  const inicio = O.flatMap(o => o.etapas.filter(e => !e.anio).map(e => [o, e]));
  $("#tiempo").replaceChildren(
    ...(inicio.length ? [h("section", { class: "anual", id: "sin-anio", "aria-label": "Inicio" }, h("h2", {}, "Inicio"), h("div", { class: "entradas" }, inicio.map(([o, e]) => entrada(o, e))))] : []),
    ...años.map(y => {
      const es = O.flatMap(o => o.etapas.filter(e => e.anio === y).map(e => [o, e]))
        .sort((p, q) => (p[0].etapas[0] === p[1] ? 0 : 1) - (q[0].etapas[0] === q[1] ? 0 : 1));
      const as = A.filter(a => a.anio === y);
      return h("section", { class: "anual", id: "a" + y, "aria-label": "Año " + y }, h("h2", {}, String(y)),
        h("div", { class: "entradas" }, es.map(([o, e]) => entrada(o, e)), as.length ? ideas(as) : null));
    }),
    ...(sueltas.length ? [h("section", { class: "anual" }, h("h2", { class: "sin" }, "Sin fecha todavía"), h("div", { class: "entradas" }, ideas(sueltas)))] : []));
}

function pintaPortada() {
  const p = portada();
  $("#manifiesto").replaceChildren(
    h("figure", {}, h("img", { src: "img/tablero.jpg", width: 654, height: 1400, loading: "lazy", alt: "El tablero del Estudio, con una planta en lápiz rojo, la lámpara y dibujos en la pared" }), h("figcaption", {}, "El tablero del Estudio, febrero de 2024")),
    editando ? compara({ ...p, id: "portada", portada: true }) : h("p", { class: "relato" }, textoDe(p)));
}
function pintaFiltros() {
  $("#filtros").replaceChildren(...FILTROS.map(f => h("button", { type: "button", "aria-pressed": String(f === filtro), onclick: () => {
    filtro = f; pintaFiltros(); pintaTira(); pintaTiempo();
    const m = $("#tiempo"); if (m.getBoundingClientRect().top < 0) m.scrollIntoView();
  } }, f)));
}
function pintaPanel() {
  const p = $("#panel"); p.hidden = !editando;
  if (!editando) return;
  const O = obras(true), con = O.filter(o => !o.oculta && faltas(o).length), oc = O.filter(o => o.oculta), ao = actividad(true).filter(a => a.oculta);
  const abierto = $("details", p)?.open;
  p.replaceChildren(
    h("p", {}, "Estás editando. En cada obra tenés el texto de tu sitio al lado de la propuesta: elegí uno o escribí el tuyo. Los cambios se guardan solos."),
    h("div", { class: "fila", style: "margin-top:1rem" },
      h("button", { type: "button", class: "suave", onclick: nuevaObra }, "Agregar una obra"),
      h("button", { type: "button", class: "suave", onclick: nuevaAct }, "Agregar una actividad")),
    h("details", { open: !!abierto }, h("summary", {}, `Lo que falta en ${con.length} obras`),
      h("ul", { class: "lista" }, con.map(o => h("li", {}, h("button", { type: "button", onclick: () => abre(o.id) }, o.nombre), " ", enlista(faltas(o)))))),
    oc.length + ao.length ? h("div", { class: "fila" }, "Ocultas:", oc.map(o => h("button", { type: "button", class: "suave", onclick: () => { cambiaObra(o.id, { oculta: false }); pinta(); } }, "Mostrar " + o.nombre)),
      ao.map(a => h("button", { type: "button", class: "suave", onclick: () => { cambiaAct(a.id, { oculta: false }); pinta(); } }, "Mostrar " + a.titulo))) : "");
}
function pinta() { pintaFiltros(); pintaTira(); pintaPanel(); pintaTiempo(); pintaPortada(); }

/* ---------- guardar ---------- */
const cola = {}, reloj = {};
const dice = t => { $("#estado").textContent = t; };
const pendientes = () => Object.keys(cola).length + Object.keys(reloj).length;
function guarda(ruta, dato, ya) {
  if (!db || !listo) return dice("Este cambio no se guardó: la página no está conectada");
  dice("Guardando…");
  clearTimeout(reloj[ruta]);
  reloj[ruta] = setTimeout(() => {
    delete reloj[ruta];
    const d = dato(), previo = cola[ruta] || Promise.resolve();
    const esta = previo.then(() => d === null ? db.doc(ruta).delete() : db.doc(ruta).set(d))
      .then(() => { if (cola[ruta] === esta) delete cola[ruta]; if (!pendientes()) dice("Guardado"); })
      .catch(e => { if (cola[ruta] === esta) delete cola[ruta]; dice("No se pudo guardar. " + (e?.message || "Probá de nuevo")); });
    cola[ruta] = esta;
  }, ya ? 0 : 700);
}
const CAMPOS = ["nombre", "serie", "construida", "etapas", "usa", "texto", "imagenes", "oculta", "nueva"];
function cambiaObra(id, c) {
  const o = obras(true).find(x => x.id === id), d = {};
  for (const k of CAMPOS) { const v = k in c ? c[k] : o?.[k]; if (v !== undefined) d[k] = copia(v); }
  cambiosObra[id] = d;
  guarda("obras/" + id, () => cambiosObra[id] ?? null);
}
function cambiaAct(id, c) {
  const a = actividad(true).find(x => x.id === id) || {}, d = {};
  for (const k of ["anio", "tipo", "titulo", "donde", "enlace", "oculta", "nueva"]) { const v = k in c ? c[k] : a[k]; if (v !== undefined) d[k] = v; }
  cambiosAct[id] = d;
  guarda("actividad/" + id, () => cambiosAct[id] ?? null);
}
function cambiaTexto(o, c) {
  if (o.portada) {
    const p = portada(); cambioPortada = { usa: p.usa, texto: p.texto, ...c };
    guarda("portada/texto", () => cambioPortada);
  } else cambiaObra(o.id, c);
}

/* ---------- comparar textos ---------- */
function compara(o) {
  const caja = h("div", { class: "compara" });
  const actual = () => o.portada ? portada() : obras(true).find(x => x.id === o.id);
  const usar = k => { cambiaTexto(o, { usa: k }); arma(); };
  function version(k, titulo, cuerpo) {
    const u = actual().usa === k;
    return h("section", { class: "version" + (u ? " usada" : "") }, h("h4", {}, titulo), cuerpo,
      h("button", { type: "button", class: "suave", "aria-pressed": String(u), onclick: () => usar(k) }, u ? "Este es el que se ve" : "Usar este"));
  }
  function arma() {
    const a = actual();
    caja.replaceChildren(...[
      a.sitio && version("sitio", "Hoy en surtectura.ar", h("p", {}, a.sitio)),
      a.propuesta && version("propuesta", "Propuesta de mejora", h("p", {}, a.propuesta)),
      version("propio", "Tu versión", h("textarea", { "aria-label": "Tu versión del texto", placeholder: "Escribila acá, o traé uno de los otros textos y corregilo.", value: a.texto || "",
        oninput: e => cambiaTexto(o, { texto: e.target.value }) })),
    ].filter(Boolean));
    const t = $("textarea", caja);
    if (!t.value && (a.propuesta || a.sitio)) t.after(h("button", { type: "button", class: "suave", onclick: () => { cambiaTexto(o, { texto: a.propuesta || a.sitio, usa: "propio" }); arma(); $("textarea", caja).focus(); } }, "Partir de la propuesta"));
  }
  arma();
  return caja;
}

/* ---------- ficha de la obra ---------- */
const ficha = $("#ficha");
function hoja(titulo, ...c) {
  const y = ficha.scrollTop;
  ficha.replaceChildren(h("div", { class: "hoja" }, h("div", { class: "tope" }, h("h2", { id: "ficha-titulo" }, titulo),
    h("button", { type: "button", class: "cerrar", "aria-label": "Cerrar", onclick: () => ficha.close() }, flecha("M5 5l14 14M19 5L5 19"))), ...c.flat(9).filter(Boolean)));
  if (!ficha.open) ficha.showModal(); else ficha.scrollTop = y;
}
ficha.addEventListener("close", () => {
  const eraEdicion = editando; abierta = null;
  if (location.hash.startsWith("#obra-")) history.replaceState(null, "", location.pathname + location.search);
  if (eraEdicion) { const y = scrollY; pinta(); scrollTo({ top: y, behavior: "instant" }); }
});
ficha.addEventListener("click", e => { if (e.target === ficha) ficha.close(); });

function abre(id) {
  const o = obras(true).find(x => x.id === id);
  if (!o) return;
  if (abierta !== id) ficha.scrollTop = 0;
  abierta = id;
  if (editando) return editaObra(id);
  history.replaceState(null, "", "#obra-" + id);
  hoja(o.nombre, textoVisible(o) && h("p", { class: "relato" }, textoVisible(o)),
    o.etapas.map(e => [h("h3", { class: "etapa" }, String(e.anio || "Inicio"), e.que && h("span", {}, e.que)), galeria(o.imagenes.filter(i => etapaDe(o, i) === e.anio), o.nombre)]));
}

// achica la foto antes de subirla; de paso quedan afuera los datos de ubicacion que guarda el telefono
async function sube(archivo) {
  let b;
  try { b = await createImageBitmap(archivo, { imageOrientation: "from-image" }); }
  catch { throw new Error(`No pude abrir “${archivo.name}”. Probá con JPG o PNG.`); }
  const k = Math.min(1, 1800 / Math.max(b.width, b.height)), c = document.createElement("canvas");
  c.width = Math.round(b.width * k); c.height = Math.round(b.height * k);
  const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, "image/jpeg", .85));
  const a = await assets.upload(blob);
  return { asset: a.id, w: c.width, h: c.height };
}
function boton(texto, varias, alElegir, clase = "suave") {
  const i = h("input", { type: "file", accept: "image/*", multiple: varias });
  const b = h("button", { type: "button", class: clase, disabled: !assets, onclick: () => i.click() }, texto);
  i.addEventListener("change", async () => {
    const l = [...i.files]; if (!l.length) return;
    b.disabled = true; b.textContent = "Subiendo…"; dice("Subiendo la imagen…");
    const r = []; let mal = "";
    for (const f of l) try { r.push(await sube(f)); } catch (e) { mal = e.message || "No se pudo subir la imagen"; }
    if (r.length) alElegir(r); else { b.disabled = false; b.textContent = texto; }
    if (mal) dice(mal);
  });
  return h("span", {}, b, i);
}
// boton que pide un segundo toque antes de hacer algo que no tiene vuelta
function firme(texto, pregunta, hace) {
  let armado = false;
  return h("button", { type: "button", class: "suave peligro", onclick: e => {
    if (armado) return hace();
    armado = true; e.target.textContent = pregunta;
    setTimeout(() => { armado = false; e.target.textContent = texto; }, 5000);
  } }, texto);
}

function editaObra(id) {
  const o = obras(true).find(x => x.id === id);
  const otra = c => { cambiaObra(id, c); editaObra(id); };
  const campo = c => cambiaObra(id, c);
  const etapa = (n, c) => copia(obras(true).find(x => x.id === id).etapas).map((e, i) => i === n ? { ...e, ...c } : e);
  const imagen = (n, c) => copia(obras(true).find(x => x.id === id).imagenes).map((e, i) => i === n ? { ...e, ...c } : e);
  const ult = o.etapas.at(-1)?.anio || new Date().getFullYear();

  const cajas = TIPOS.map(([t, titulo]) => {
    const l = o.imagenes.map((i, n) => [i, n]).filter(([i]) => i.tipo === t);
    if ((t === "maqueta" || t === "render" && o.construida) && !l.length) return null;
    const pide = t === "proceso" ? (o.construida ? 3 : 0) : t === "render" ? (o.construida ? 0 : 1) : t === "obra" ? (o.construida ? 1 : 0) : t === "maqueta" ? 0 : 1;
    const suma = r => otra({ imagenes: [...copia(o.imagenes), ...r.map(a => ({ ...a, tipo: t, anio: t === "lapiz" || t === "planta" ? o.etapas[0]?.anio || ult : ult, pie: "" }))] });
    const huecos = Math.max(0, pide - l.length);
    return h("section", { class: "bloque" }, h("h3", {}, t === "proceso" ? "Proceso, hasta 3 fotos" : titulo), h("div", { class: "cajas" },
      l.map(([i, n], pos) => h("div", { class: "caja" },
        h("img", { src: fuente(i), alt: i.pie || titulo, loading: "lazy" }),
        h("label", {}, "Pie", h("input", { type: "text", value: i.pie || "", oninput: e => campo({ imagenes: imagen(n, { pie: e.target.value }) }) })),
        h("div", { class: "dos" },
          h("label", {}, "Año", h("input", { type: "number", inputmode: "numeric", min: 1950, max: 2100, value: String(i.anio || ""), onchange: e => campo({ imagenes: imagen(n, { anio: +e.target.value || null }) }) })),
          h("label", {}, "Es", h("select", { onchange: e => otra({ imagenes: imagen(n, { tipo: e.target.value }) }) }, TIPOS.map(([v, x]) => h("option", { value: v, selected: v === i.tipo }, x))))),
        h("div", { class: "fila" },
          boton("Reemplazar", false, r => otra({ imagenes: imagen(n, r[0]).map((e, j) => { if (j === n) delete e.src; return e; }) })),
          h("button", { type: "button", class: "suave", onclick: () => otra({ imagenes: copia(o.imagenes).filter((_, j) => j !== n) }) }, "Quitar"),
          pos > 0 && h("button", { type: "button", class: "suave", onclick: () => { const m = copia(o.imagenes), q = l[pos - 1][1]; [m[q], m[n]] = [m[n], m[q]]; otra({ imagenes: m }); } }, "Poner antes")))),
      Array.from({ length: huecos }, () => h("div", { class: "caja vacia" }, h("p", {}, t === "proceso" ? "Falta una foto de proceso" : t === "obra" ? "Falta la foto terminada" : t === "render" ? "Falta el render" : t === "planta" ? "Falta la planta" : "Falta el lápiz"), boton("Agregar", t === "proceso", suma))),
      !huecos && (t !== "proceso" || l.length < 3) ? h("div", { class: "caja vacia mas" }, boton("Agregar otra", true, suma)) : null));
  });

  hoja(o.nombre || "Obra nueva",
    !assets && h("p", { class: "nota" }, "Desde acá podés mirar, pero no guardar cambios. Abrí la página con tu cuenta de Claude."),
    o.nota && h("p", { class: "nota" }, "Para revisar. " + o.nota),
    h("section", { class: "bloque" }, h("h3", {}, "Texto"), compara(o)),
    h("section", { class: "bloque" }, h("h3", {}, "Años en que aparece"),
      o.etapas.map((e, n) => h("div", { class: "etapa-ed" },
        h("label", {}, "Año", h("input", { type: "number", inputmode: "numeric", min: 1950, max: 2100, value: String(e.anio || ""), placeholder: "Falta", onchange: v => { if (+v.target.value >= 1950) otra({ etapas: etapa(n, { anio: +v.target.value, fuente: "lo cambiaste vos" }) }); } })),
        h("label", {}, "Qué se hizo", h("input", { type: "text", value: e.que || "", placeholder: "Falta contarlo", oninput: v => campo({ etapas: etapa(n, { que: v.target.value }) }) })),
        h("button", { type: "button", class: "suave", disabled: o.etapas.length < 2, onclick: () => otra({ etapas: copia(o.etapas).filter((_, j) => j !== n) }) }, "Quitar"),
        e.fuente && h("small", {}, "De dónde sale: " + e.fuente))),
      h("button", { type: "button", class: "suave", style: "margin-top:.75rem", onclick: () => otra({ etapas: [...copia(o.etapas), { anio: ult + 1, que: "", fuente: "lo agregaste vos" }] }) }, "Agregar un año")),
    cajas,
    h("section", { class: "bloque" }, h("h3", {}, "Ficha"), h("div", { class: "datos" },
      h("label", {}, "Nombre", h("input", { type: "text", value: o.nombre, oninput: e => { campo({ nombre: e.target.value }); $("#ficha-titulo").textContent = e.target.value; } })),
      h("label", {}, "Grupo", h("select", { onchange: e => campo({ serie: e.target.value }) }, SERIES.map(s => h("option", { value: s, selected: s === o.serie }, s)))),
      h("label", { class: "marca" }, h("input", { type: "checkbox", checked: !!o.construida, onchange: e => otra({ construida: e.target.checked }) }), "Se construyó"))),
    h("div", { class: "fila bloque" },
      h("button", { type: "button", class: "fuerte", onclick: () => ficha.close() }, "Listo"),
      !o.nueva && h("button", { type: "button", class: "suave", onclick: () => { campo({ oculta: true }); ficha.close(); } }, "Ocultar de la línea"),
      !o.nueva && cambiosObra[id] && firme("Volver a la versión original", "Se pierden tus cambios en esta obra. Tocá de nuevo", () => { delete cambiosObra[id]; guarda("obras/" + id, () => cambiosObra[id] ?? null, true); editaObra(id); }),
      o.nueva && firme("Borrar esta obra", "Se borra del todo. Tocá de nuevo", () => { delete cambiosObra[id]; guarda("obras/" + id, () => cambiosObra[id] ?? null, true); ficha.close(); })));
}
function nuevaObra() {
  const id = "obra-" + Date.now().toString(36);
  cambiaObra(id, { nueva: true, nombre: "Obra nueva", serie: "Pampa", construida: true, etapas: [{ anio: new Date().getFullYear(), que: "", fuente: "" }], usa: "propio", texto: "", imagenes: [] });
  abre(id);
}
function abreAct(id) {
  const a = actividad(true).find(x => x.id === id), c = k => e => cambiaAct(id, { [k]: e.target.value });
  hoja("Actividad", h("div", { class: "datos" },
    h("label", {}, "Título", h("input", { type: "text", value: a.titulo || "", oninput: c("titulo") })),
    h("label", {}, "Qué es", h("input", { type: "text", value: a.tipo || "", oninput: c("tipo") })),
    h("label", {}, "Dónde o cuándo", h("input", { type: "text", value: a.donde || "", oninput: c("donde") })),
    h("label", {}, "Año", h("input", { type: "number", inputmode: "numeric", min: 1950, max: 2100, value: String(a.anio || ""), placeholder: "Sin fecha", onchange: e => cambiaAct(id, { anio: +e.target.value || null }) })),
    h("label", {}, "Enlace", h("input", { type: "url", value: a.enlace || "", placeholder: "https://", oninput: c("enlace") }))),
    h("div", { class: "fila bloque" }, h("button", { type: "button", class: "fuerte", onclick: () => ficha.close() }, "Listo"),
      a.nueva ? firme("Borrar", "Se borra del todo. Tocá de nuevo", () => { delete cambiosAct[id]; guarda("actividad/" + id, () => cambiosAct[id] ?? null, true); ficha.close(); })
        : h("button", { type: "button", class: "suave", onclick: () => { cambiaAct(id, { oculta: true }); ficha.close(); } }, "Ocultar")));
}
function nuevaAct() {
  const id = "act-" + Date.now().toString(36);
  cambiaAct(id, { nueva: true, anio: new Date().getFullYear(), tipo: "Charla", titulo: "Actividad nueva", donde: "", enlace: "" });
  abreAct(id);
}

/* ---------- ambiente ---------- */
// cuando esta web va dentro de la del Estudio, toma el tono de la hora y el clima elegidos alla
function ambiente(d) {
  if (!d || typeof d !== "object") return;
  const r = document.documentElement, color = c => /^#[0-9a-f]{6}$/i.test(c) ? c : null;
  if (!color(d.fondo)) return;
  r.dataset.theme = "dark";
  for (const [v, c] of [["--cal", d.fondo], ["--papel", d.papel], ["--raya", d.raya]]) if (color(c)) r.style.setProperty(v, c);
  r.dataset.clima = ["bruma", "lluvia"].includes(d.clima) ? d.clima : "despejado";
  if (!Array.isArray(d.campo)) return;
  if (!("dentro" in r.dataset)) {
    r.dataset.dentro = "";
    document.head.append(h("link", { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400..600;1,400..600&display=swap" }));
  }
  if (+d.arriba) r.style.setProperty("--arriba", Math.min(200, +d.arriba) + "px");
  if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(d.tierra)) r.style.setProperty("--tierra", `url(${d.tierra})`);
  if (d.lentes) for (const id in d.lentes) if (/^data:image\/jpeg;base64,[\w+/=]+$/.test(d.lentes[id])) lentes[id] = d.lentes[id];
  if (/^[\w-]{1,60}$/.test(d.ir)) irA = d.ir;
  const nueva = campo.size !== d.campo.length;
  campo = new Set(d.campo.map(String)); enProyecto = new Set((d.proyectos || []).map(String));
  if (!base || editando) return;
  if (nueva) pinta();
  else for (const e of document.querySelectorAll(".entrada")) { const l = lentes[e.id.replace(/^(\d+|sin)-/, "")], i = e.querySelector(".lente img"); if (l && i) i.src = l; }
  llega();
}
// se mueve solo esta pagina: scrollIntoView correria tambien la de afuera
function hasta(a, modo = "smooth") {
  const c = $("#filtros").offsetHeight + (parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--arriba")) || 0) + (window.tapa || 0);
  scrollTo({ top: Math.max(0, a.getBoundingClientRect().top + scrollY - c - 16), behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : modo });
}
document.addEventListener("click", e => {
  const l = e.target.closest('a[href^="#"]'), a = l && "dentro" in document.documentElement.dataset && document.getElementById(l.getAttribute("href").slice(1));
  if (a) { e.preventDefault(); hasta(a); }
});
// la rueda no sigue de largo hacia la pagina que la contiene
const rueda=e=>{const y=e.deltaY;if(e.ctrlKey||!y||Math.abs(e.deltaX)>Math.abs(y)||y<0&&(window.tapa||0)>0)return;const mas=n=>y<0?n.scrollTop>0:n.scrollTop+n.clientHeight<n.scrollHeight-1;for(let n=e.target;n&&n!=document.documentElement;n=n.parentElement)if(n!=document.body&&/auto|scroll/.test(getComputedStyle(n).overflowY)&&mas(n))return;if(getComputedStyle(document.documentElement).overflowY!='hidden'&&mas(document.scrollingElement))return;e.preventDefault()};
if (self !== top) addEventListener('wheel',rueda,{passive:false});
// vuelve al punto de la linea de donde se salio, o al primer anio de esa obra
function llega() {
  if (!irA) return;
  const id = irA.replace(/^(\d+|sin)-/, ""), a = document.getElementById(irA) || [...document.querySelectorAll(".entrada")].find(e => e.id.replace(/^(\d+|sin)-/, "") === id);
  irA = "";
  if (!a) return;
  const va = () => hasta(a, "instant");
  va();
  // si algo de arriba termina de acomodarse, se corrige, salvo que ya este recorriendo
  let toco = false; for (const t of ["wheel", "touchstart", "pointerdown", "keydown"]) addEventListener(t, () => { toco = true; }, { once: true, passive: true });
  for (const ms of [350, 1100]) setTimeout(() => { if (!toco && a.isConnected) va(); }, ms);
  a.classList.add("llega");
}
window.ambiente = ambiente;
window.claude?.use("embed").then(e => { if (!e) return; incrustada = e; ambiente(e.input?.()); e.onInput?.(ambiente); }).catch(() => {});

/* ---------- arranque ---------- */
$("#editar").addEventListener("click", () => {
  // guarda el lugar donde estaba mirando
  const ref = [...document.querySelectorAll(".entrada")].find(e => e.getBoundingClientRect().bottom > 90), id = ref?.id, y = ref?.getBoundingClientRect().top;
  editando = !editando;
  $("#editar").textContent = editando ? "Terminar de editar" : "Editar";
  if (!pendientes()) dice("");
  pinta();
  if (id && scrollY > innerHeight) scrollBy({ top: document.getElementById(id).getBoundingClientRect().top - y, behavior: "instant" });
  else if (editando) $("#panel").scrollIntoView({ block: "center" });
});
addEventListener("beforeunload", e => { if (pendientes()) e.preventDefault(); });
addEventListener("hashchange", () => { if (location.hash.startsWith("#obra-")) abre(location.hash.slice(6)); });

function escucha(col, pone) {
  return new Promise(res => db.collection(col).onSnapshot(s => {
    const r = {};
    for (const d of s.docs) r[d.id] = d.data();
    pone(r);
    if (!s.metadata?.fromCache) res();
    // mientras edita no se le mueve la pantalla; lo suyo ya esta aplicado
    if (!editando) pinta();
  }, () => res(false)));
}
async function conecta() {
  db = await window.claude?.use("db") ?? null;
  if (!db) return;
  const mezcla = (nuevo, viejo, pre) => { for (const id in viejo) if (reloj[pre + id] || cola[pre + id]) nuevo[id] = viejo[id]; return nuevo; };
  const r = await Promise.all([
    escucha("obras", x => { cambiosObra = mezcla(x, cambiosObra, "obras/"); }),
    escucha("actividad", x => { cambiosAct = mezcla(x, cambiosAct, "actividad/"); }),
    escucha("portada", x => { if (!reloj["portada/texto"] && !cola["portada/texto"]) cambioPortada = x.texto || null; }),
  ]);
  listo = !r.includes(false);
  assets = await window.claude.use("assets");
  if (assets && listo) $("#barra").hidden = false;
}
// lo que se carga en la carpeta de Drive entra tambien en la linea, en su anio
function suma(d, c) {
  if (!c) return;
  const T = { a: "proceso", d: "lapiz", p: "planta", m: "render", o: "proceso", h: "obra" };
  const pone = (o, l) => {
    for (const [src, t, pie, w, hh, anio, ya] of l) {
      if (ya) continue;
      const a = anio || o.etapas.at(-1)?.anio || null;
      o.imagenes.push({ src: "../" + src, tipo: T[t] || "obra", anio: a, pie, w, h: hh });
      if (a && !o.etapas.some(e => e.anio === a)) o.etapas.push({ anio: a, que: "" });
    }
  };
  for (const id in c.obras || {}) { const o = d.obras.find(o => o.id === id); if (o) { o.imagenes = (o.imagenes || []).filter(i => !(c.obras[id].fuera || []).includes(i.src)); pone(o, c.obras[id].docs); if (c.obras[id].texto) o.texto = c.obras[id].texto; } }
  for (const n of c.nuevas || []) {
    if (d.obras.some(o => o.id === n.id)) continue;
    const o = { id: n.id, nombre: n.n, serie: n.sec === "mi-lugar" ? "Mi Lugar" : n.g || "Otras", construida: n.sec !== "proyectos", etapas: n.y.map(a => ({ anio: a, que: "" })), usa: "propio", texto: n.texto || "", imagenes: [] };
    pone(o, n.docs); d.obras.push(o);
  }
}
fetch("datos/linea.json",{cache:"no-cache"}).then(r => { if (!r.ok) throw 0; return r.json(); }).then(async d => { try { suma(d, await fetch("../carga.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null)); } catch {} return d; }).then(d => {
  base = d; pinta(); llega();
  if (location.hash.startsWith("#obra-")) abre(location.hash.slice(6));
  else if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  return conecta();
}).catch(e => { if (!base) $("#espera").textContent = "No se pudieron cargar las obras. Volvé a abrir la página."; else console.error(e); });
}
