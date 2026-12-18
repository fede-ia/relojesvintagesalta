/* Referencias y clientes: dos desplegables cerrados que no estorban al scrollear.
   Al abrir uno aparece una tira de fotos; tocando una se ve en grande. */
{
  const R = window.RVS;
  const seccion = document.getElementById("referencias");
  const visor = document.getElementById("visor");
  const carril = document.getElementById("visor-carril");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMBRE = { referencia: "Referencia", cliente: "Cliente" };
  let grupos = {};
  let abiertas = [];

  function pintar(items) {
    grupos = { referencia: [], cliente: [] };
    items.forEach((x) => grupos[x.seccion] && grupos[x.seccion].push(x));
    seccion.querySelectorAll(".desplegable").forEach((d) => {
      const l = grupos[d.dataset.seccion];
      d.hidden = !l.length;
      d.querySelector(".d-cuenta").textContent = `${l.length} ${l.length === 1 ? "foto" : "fotos"}`;
      d.querySelector(".d-mini").innerHTML = l.slice(0, 3).map((x) => `<img src="${esc(x.foto)}" alt="" width="34" height="54" loading="lazy" decoding="async">`).join("");
      d.querySelector(".tira").innerHTML = l.map((x, i) => `<li><button type="button" data-ver="${d.dataset.seccion}" data-i="${i}">
        <img src="${esc(x.foto)}" alt="${esc(x.texto || NOMBRE[x.seccion] + " " + (i + 1))}" width="610" height="960" loading="lazy" decoding="async">
        ${x.texto ? `<span>${esc(x.texto)}</span>` : ""}</button></li>`).join("");
    });
    seccion.hidden = !items.length;
  }

  const actual = () => Math.round(carril.scrollLeft / carril.clientWidth);
  function contar() { document.getElementById("visor-n").textContent = `${actual() + 1} de ${abiertas.length}`; }

  function abrir(sec, i) {
    abiertas = grupos[sec];
    carril.innerHTML = abiertas.map((x, j) => `<figure><img src="${esc(x.foto)}" alt="${esc(x.texto || NOMBRE[x.seccion] + " " + (j + 1))}" width="610" height="960"${Math.abs(j - i) > 1 ? ` loading="lazy"` : ""}>
      ${x.texto ? `<figcaption>${esc(x.texto)}</figcaption>` : ""}</figure>`).join("");
    visor.showModal();
    carril.scrollLeft = carril.clientWidth * i;
    contar();
    carril.focus({ preventScroll: true });
  }

  seccion.addEventListener("click", (e) => {
    const b = e.target.closest("[data-ver]");
    if (b) abrir(b.dataset.ver, Number(b.dataset.i));
  });
  carril.addEventListener("scroll", contar, { passive: true });
  visor.addEventListener("click", (e) => {
    if (e.target === visor || e.target.closest("[data-cerrar]")) { visor.close(); return; }
    const m = e.target.closest("[data-mover]");
    if (!m) return;
    const i = Math.min(abiertas.length - 1, Math.max(0, actual() + Number(m.dataset.mover)));
    carril.scrollTo({ left: carril.clientWidth * i, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
  visor.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    visor.querySelector(`[data-mover="${e.key === "ArrowLeft" ? -1 : 1}"]`).click();
  });

  async function cargar() {
    try { pintar(await R.comunidad.listar()); }
    catch (err) { seccion.hidden = true; }
  }
  if (R.modo === "prueba") R.alCambiar(cargar);
  cargar();
}
