{
  const C = window.RVS_CONFIG;
  const R = window.RVS;
  const $ = (id) => document.getElementById(id);
  const grilla = $("grilla");
  const ficha = $("ficha");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ETIQUETA = { disponible: "Disponible", reservado: "Reservado", vendido: "Vendido" };
  const DOLAR_REFERENCIA = 1400; // solo para ordenar por precio cuando hay piezas en pesos

  let piezas = [];
  let ver = "vitrina";
  let mov = "";
  let origen = "";
  let orden = "";
  let texto = "";

  /* Pagos y contacto: arranca con lo de config.js y se actualiza con lo que Ignacio guardó en el panel.
     R.whatsapp() usa C.whatsapp, así que todos los botones toman el número nuevo. */
  function aplicarAjustes(a) {
    C.whatsapp = a.whatsapp;
    $("tope-wa").href = R.whatsapp("Hola Ignacio, vi la vitrina en la web y quería hacerte una consulta.");
    $("cta-wa").href = R.whatsapp("Hola Ignacio, vi la vitrina en la web y quería hacerte una consulta.");
    $("pie-wa").href = R.whatsapp("Hola Ignacio, te escribo desde la web.");
    $("flota-wa").href = R.whatsapp("Hola Ignacio, vi la web y quería hacerte una consulta.");
    $("vender-wa").href = R.whatsapp("Hola Ignacio, quiero venderte un reloj.");
    $("pie-wa").textContent = `WhatsApp ${R.telefonoLindo(a.whatsapp)}`;
    $("pie-ig").href = a.instagram;
    $("pie-ig").textContent = R.usuarioInstagram(a.instagram);
    $("pie-direccion").textContent = a.direccion;
    $("pie-referencia").textContent = a.referencia;
    $("pie-referencia").hidden = !a.referencia;
    $("medios").innerHTML = a.medios.map((m) => `<li>${esc(m)}</li>`).join("");
    $("nota-pago").textContent = a.notaPago;
    $("nota-pago").hidden = !a.notaPago;
  }
  aplicarAjustes({ medios: C.medios, notaPago: C.notaPago, whatsapp: C.whatsapp, instagram: C.instagram, direccion: C.direccion, referencia: C.referencia });
  const leerAjustes = () => R.ajustes.leer().then(aplicarAjustes).catch(() => { /* sin conexión: quedan los datos de arranque */ });
  let ajustesListos = leerAjustes();

  const enUSD = (p) => (p.moneda === "ARS" ? p.precio / DOLAR_REFERENCIA : p.precio);
  const specs = (p) => [p.movimiento, p.caja, p.origen === "Otro" ? "" : p.origen].filter(Boolean).join(" · ");

  function visibles() {
    let l = piezas.filter((p) => (ver === "vendido" ? p.estado === "vendido" : p.estado !== "vendido"));
    if (mov) l = l.filter((p) => p.movimiento === mov);
    if (origen) l = l.filter((p) => p.origen === origen);
    if (texto) l = l.filter((p) => `${p.marca} ${p.modelo} ${p.calibre} ${p.detalles.join(" ")}`.toLowerCase().includes(texto));
    if (orden === "asc") l = [...l].sort((a, b) => enUSD(a) - enUSD(b));
    if (orden === "desc") l = [...l].sort((a, b) => enUSD(b) - enUSD(a));
    return l;
  }

  function tarjeta(p) {
    const vendido = p.estado === "vendido";
    return `<article class="pieza es-${esc(p.estado)}">
      <button type="button" class="pieza-abrir" data-id="${esc(p.id)}" aria-label="Ver la ficha del ${esc(p.marca)} ${esc(p.modelo)}">
        <span class="foto"><img src="${esc(p.foto)}" alt="${esc(p.marca)} ${esc(p.modelo)}" width="580" height="660" loading="lazy" decoding="async">${p.fotos.length > 1 ? `<span class="cuantas">${p.fotos.length} fotos</span>` : ""}</span>
        ${p.estado !== "disponible" ? `<span class="sello">${ETIQUETA[p.estado]}</span>` : ""}
        <span class="pieza-texto">
          <span class="pieza-marca">${esc(p.marca)}</span>
          <span class="pieza-modelo">${esc(p.modelo)}</span>
          <span class="pieza-specs">${esc(specs(p))}</span>
          <span class="pieza-precio">${vendido ? `<s>${esc(R.precio(p))}</s>` : esc(R.precio(p))}</span>
        </span>
      </button>
    </article>`;
  }

  function pintar() {
    const enVitrina = piezas.filter((p) => p.estado !== "vendido").length;
    $("n-vitrina").textContent = enVitrina;
    $("n-vendido").textContent = piezas.length - enVitrina;
    $("cta-vitrina").textContent = `Ver las ${enVitrina} piezas en vitrina`;

    const l = visibles();
    $("cuenta").textContent = `${l.length} ${l.length === 1 ? "pieza" : "piezas"}`;
    if (!l.length) {
      const msg = "Hola Ignacio, estoy buscando un reloj que no vi en la vitrina. ¿Me avisás si te entra algo así?";
      grilla.innerHTML = `<div class="vacio">
        <p>No hay piezas con esos filtros ahora.</p>
        <a class="boton boton-linea" href="${esc(R.whatsapp(msg))}" target="_blank" rel="noopener">Pedile a Ignacio que te avise cuando entre una</a>
      </div>`;
      return;
    }
    grilla.innerHTML = l.map(tarjeta).join("");
  }

  function abrir(id) {
    const p = piezas.find((x) => x.id === id);
    if (!p) return;
    const vendido = p.estado === "vendido";
    const msg = vendido
      ? `Hola Ignacio, vi en el archivo el ${p.marca} ${p.modelo} (vendido). ¿Tenés o te puede entrar algo parecido?`
      : `Hola Ignacio, me interesa el ${p.marca} ${p.modelo} de ${R.precio(p)} que vi en la web. ¿Lo puedo ver o reservar?`;
    const filas = [["Movimiento", p.movimiento], ["Calibre", p.calibre], ["Caja", p.caja], ["Origen", p.origen === "Otro" ? "" : p.origen]]
      .filter(([, v]) => v)
      .map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("");

    ficha.innerHTML = `<div class="ficha-cuerpo es-${esc(p.estado)}">
      <div class="ficha-foto">
        <div class="carril" tabindex="0" aria-label="Fotos del ${esc(p.marca)} ${esc(p.modelo)}">${p.fotos.map((f, i) => `<img src="${esc(f)}" alt="${esc(p.marca)} ${esc(p.modelo)}, foto ${i + 1} de ${p.fotos.length}" width="580" height="660"${i ? ` loading="lazy"` : ""}>`).join("")}</div>
        ${p.estado !== "disponible" ? `<span class="sello">${ETIQUETA[p.estado]}</span>` : ""}
        ${p.fotos.length > 1 ? `<div class="miniaturas">${p.fotos.map((f, i) => `<button type="button" data-foto="${i}" aria-label="Ver la foto ${i + 1}" aria-current="${i === 0}"><img src="${esc(f)}" alt="" width="58" height="66" loading="lazy"></button>`).join("")}</div>` : ""}
      </div>
      <div class="ficha-texto">
        <p class="pieza-marca">${esc(p.marca)}</p>
        <h2 id="ficha-titulo">${esc(p.modelo)}</h2>
        <p class="ficha-precio">${vendido ? `<s>${esc(R.precio(p))}</s>` : esc(R.precio(p))}</p>
        <table class="tabla">${filas}</table>
        ${p.detalles.length ? `<ul class="detalles">${p.detalles.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : ""}
        <a class="boton" href="${esc(R.whatsapp(msg))}" target="_blank" rel="noopener">${vendido ? "Pedir uno parecido" : p.estado === "reservado" ? "Preguntar si se libera" : "Consultar por WhatsApp"}</a>
        ${vendido ? "" : `<p class="ayuda">Se puede reservar y completar el pago en unos días. Envíos a todo el país.</p>`}
      </div>
      <button type="button" class="cerrar" data-cerrar aria-label="Cerrar la ficha">×</button>
    </div>`;
    ficha.showModal();
    seguirFotos();
  }

  /* Galería de la ficha: se desliza con el dedo o se elige con las miniaturas */
  function seguirFotos() {
    const carril = ficha.querySelector(".carril");
    const minis = [...ficha.querySelectorAll(".miniaturas button")];
    if (!carril || !minis.length) return;
    carril.addEventListener("scroll", () => {
      const i = Math.round(carril.scrollLeft / carril.clientWidth);
      minis.forEach((b, j) => b.setAttribute("aria-current", String(i === j)));
    }, { passive: true });
  }
  ficha.addEventListener("click", (e) => {
    const b = e.target.closest("[data-foto]");
    if (!b) return;
    const carril = ficha.querySelector(".carril");
    carril.scrollTo({ left: carril.clientWidth * Number(b.dataset.foto), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });

  grilla.addEventListener("click", (e) => {
    const b = e.target.closest(".pieza-abrir");
    if (b) abrir(b.dataset.id);
  });
  ficha.addEventListener("click", (e) => {
    if (e.target === ficha || e.target.closest("[data-cerrar]")) ficha.close();
  });

  document.querySelectorAll(".estados button").forEach((b) => b.addEventListener("click", () => {
    ver = b.dataset.ver;
    document.querySelectorAll(".estados button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    pintar();
  }));
  $("f-mov").addEventListener("change", (e) => { mov = e.target.value; pintar(); });
  $("f-origen").addEventListener("change", (e) => { origen = e.target.value; pintar(); });
  $("f-orden").addEventListener("change", (e) => { orden = e.target.value; pintar(); });
  $("f-buscar").addEventListener("input", (e) => { texto = e.target.value.trim().toLowerCase(); pintar(); });

  $("form-vender").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const txt = [
      "Hola Ignacio, te escribo desde la web por un reloj:",
      `• Marca: ${f.get("marca")}`,
      f.get("modelo") ? `• Modelo: ${f.get("modelo")}` : "",
      `• Quiero: ${f.get("quiero").toLowerCase()}`,
      `• Estado: ${f.get("funciona").toLowerCase()}`,
      `• Incluye: ${f.get("incluye").toLowerCase()}`,
      f.get("notas") ? `• Notas: ${f.get("notas")}` : "",
      "Te mando las fotos por acá.",
    ].filter(Boolean).join("\n");
    const ir = $("vender-wa");
    ir.href = R.whatsapp(txt);
    ir.hidden = false;
    $("vender-ayuda").textContent = "Listo, el mensaje ya está escrito. Tocá el botón para abrir WhatsApp y sumale las fotos.";
    ir.focus();
  });

  async function cargar() {
    try {
      piezas = await R.listar();
      await ajustesListos;   // las fichas arman el link de WhatsApp con el número guardado
      pintar();
    } catch (err) {
      grilla.innerHTML = `<div class="vacio"><p>No se pudo cargar la vitrina. Revisá la conexión y volvé a intentar.</p>
        <button type="button" class="boton boton-linea" id="reintentar">Volver a intentar</button></div>`;
      $("reintentar").addEventListener("click", cargar);
    }
  }
  if (R.modo === "prueba") $("previa").hidden = false;
  R.alCambiar(() => { ajustesListos = leerAjustes(); cargar(); });
  cargar();
}
