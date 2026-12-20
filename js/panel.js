{
  const R = window.RVS;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMBRE = { disponible: "disponible", reservado: "reservada", vendido: "vendida" };

  let piezas = [];
  let tab = "vitrina";
  let texto = "";
  let editando = null;   // pieza que se está editando, o null si es nueva
  const MAX_FOTOS = 8;
  let fotos = [];        // fotos de la hoja: { url } ya subidas o { blob, vista } nuevas
  let tiempoToast = 0;

  function avisar(msg, mal = false) {
    const t = $("toast");
    t.textContent = msg;
    t.classList.toggle("mal", mal);
    t.classList.add("si");
    clearTimeout(tiempoToast);
    tiempoToast = setTimeout(() => t.classList.remove("si"), 2800);
  }

  function pintar() {
    $("r-disp").textContent = piezas.filter((p) => p.estado === "disponible").length;
    $("r-res").textContent = piezas.filter((p) => p.estado === "reservado").length;
    $("r-vend").textContent = piezas.filter((p) => p.estado === "vendido").length;

    let l = piezas.filter((p) => (tab === "vendido" ? p.estado === "vendido" : p.estado !== "vendido"));
    if (texto) l = l.filter((p) => `${p.marca} ${p.modelo}`.toLowerCase().includes(texto));
    if (!l.length) {
      $("lista").innerHTML = `<li class="p-vacio">${texto ? "Ninguna pieza coincide con esa búsqueda." : tab === "vendido" ? "Todavía no hay piezas vendidas." : "No hay piezas en vitrina. Tocá “Cargar pieza” para sumar una."}</li>`;
      return;
    }
    $("lista").innerHTML = l.map((p) => `<li class="p-item es-${esc(p.estado)}" data-id="${esc(p.id)}">
      <img src="${esc(p.foto)}" alt="" width="64" height="73" loading="lazy">
      <button type="button" class="p-editar" aria-label="Editar ${esc(p.marca)} ${esc(p.modelo)}">
        <b>${esc(p.marca)}</b><span>${esc(p.modelo)}</span><small>${esc(R.precio(p))}</small>
      </button>
      <div class="p-estado" role="group" aria-label="Estado de ${esc(p.marca)} ${esc(p.modelo)}">
        ${["disponible", "reservado", "vendido"].map((e) => `<button type="button" data-e="${e}" aria-pressed="${p.estado === e}">${e === "disponible" ? "Disponible" : e === "reservado" ? "Reservado" : "Vendido"}</button>`).join("")}
      </div>
    </li>`).join("");
  }

  async function cargar() {
    try {
      piezas = await R.listar();
      pintar();
    } catch (err) {
      avisar("No se pudo cargar el stock. Revisá la conexión.", true);
    }
  }

  $("lista").addEventListener("click", async (e) => {
    const item = e.target.closest(".p-item");
    if (!item) return;
    const p = piezas.find((x) => x.id === item.dataset.id);
    if (!p) return;
    const b = e.target.closest(".p-estado button");
    if (b) {
      const nuevo = b.dataset.e;
      if (nuevo === p.estado) return;
      const antes = p.estado;
      p.estado = nuevo;
      pintar();
      try {
        await R.cambiarEstado(p.id, nuevo);
        avisar(`${p.marca} ${p.modelo}: ${NOMBRE[nuevo]}`);
      } catch (err) {
        p.estado = antes;
        pintar();
        avisar("No se guardó el cambio. Revisá la conexión y probá de nuevo.", true);
      }
      return;
    }
    if (e.target.closest(".p-editar")) abrirHoja(p);
  });

  document.querySelectorAll(".p-tabs button").forEach((b) => b.addEventListener("click", () => {
    tab = b.dataset.tab;
    document.querySelectorAll(".p-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    pintar();
  }));
  $("p-buscar").addEventListener("input", (e) => { texto = e.target.value.trim().toLowerCase(); pintar(); });

  /* Pestañas: relojes o referencias y clientes */
  document.querySelectorAll(".p-vistas button").forEach((b) => b.addEventListener("click", () => {
    document.querySelectorAll(".p-vistas button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
    const v = b.dataset.vista;
    $("vista-relojes").hidden = v !== "relojes";
    $("vista-comunidad").hidden = v !== "comunidad";
    $("vista-nosotros").hidden = v !== "nosotros";
    $("vista-ajustes").hidden = v !== "ajustes";
    $("p-sub").textContent = { relojes: "Tu vitrina", comunidad: "Referencias y clientes", nosotros: "Sobre nosotros", ajustes: "Pagos y contacto" }[v];
    if (v === "ajustes") cargarAjustes();
    if (v === "comunidad") cargarComunidad();
    if (v === "nosotros") cargarNosotros();
  }));

  /* Referencias y clientes */
  let comunidad = [];
  const deSeccion = (sec) => comunidad.filter((x) => x.seccion === sec);

  function pintarComunidad() {
    document.querySelectorAll(".c-grupo").forEach((g) => {
      const sec = g.dataset.seccion;
      const l = deSeccion(sec);
      g.querySelector(".c-n").textContent = `(${l.length})`;
      g.querySelector(".c-lista").innerHTML = `<li class="c-sumar"><b>+</b>Sumar fotos
          <input type="file" accept="image/*" multiple data-sumar="${sec}" aria-label="Sumar fotos a ${sec === "cliente" ? "Clientes" : "Referencias"}"></li>` +
        l.map((x, i) => `<li class="c-item" data-id="${esc(x.id)}">
          <div class="c-foto"><img src="${esc(x.foto)}" alt="Foto ${i + 1}" width="610" height="960" loading="lazy">
            <button type="button" class="c-quitar" data-quitar aria-label="Quitar la foto ${i + 1}">×</button></div>
          <textarea class="c-texto" rows="2" maxlength="140" placeholder="Texto debajo (opcional)" aria-label="Texto de la foto ${i + 1}">${esc(x.texto)}</textarea>
          <div class="c-mover">
            <button type="button" data-mover="-1" aria-label="Mover la foto ${i + 1} antes"${i ? "" : " disabled"}>← Antes</button>
            <button type="button" data-mover="1" aria-label="Mover la foto ${i + 1} después"${i < l.length - 1 ? "" : " disabled"}>Después →</button>
          </div>
        </li>`).join("");
    });
  }

  async function cargarComunidad() {
    try {
      comunidad = await R.comunidad.listar();
      pintarComunidad();
    } catch (err) {
      avisar("No se pudieron cargar las referencias. Revisá la conexión.", true);
    }
  }

  /* Las capturas de pantalla son largas: se achican sin recortar */
  function achicarEntera(archivo, maxAncho, maxAlto, calidad) {
    return new Promise((ok, mal) => {
      const img = new Image();
      const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const escala = Math.min(1, maxAncho / img.naturalWidth, maxAlto / img.naturalHeight);
        const c = document.createElement("canvas");
        c.width = Math.round(img.naturalWidth * escala);
        c.height = Math.round(img.naturalHeight * escala);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo procesar la foto."))), "image/jpeg", calidad);
      };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error("Ese archivo no es una foto que se pueda abrir.")); };
      img.src = url;
    });
  }

  const vistaCom = $("vista-comunidad");
  vistaCom.addEventListener("change", async (e) => {
    const input = e.target.closest("[data-sumar]");
    if (!input || !input.files.length) return;
    const sec = input.dataset.sumar;
    const archivos = [...input.files];
    input.closest(".c-sumar").classList.add("subiendo");
    let listas = 0;
    for (const archivo of archivos) {
      try {
        const blob = R.modo === "base" ? await achicarEntera(archivo, 720, 1600, 0.82) : await achicarEntera(archivo, 480, 1066, 0.7);
        const foto = await R.subirFoto(blob);
        comunidad.unshift(await R.comunidad.sumar(sec, foto));
        listas += 1;
      } catch (err) {
        avisar(err.message, true);
        break;
      }
    }
    pintarComunidad();
    if (listas) avisar(listas === 1 ? "Foto sumada a la web" : `${listas} fotos sumadas a la web`);
  });

  vistaCom.addEventListener("focusout", async (e) => {
    const t = e.target.closest(".c-texto");
    if (!t) return;
    const x = comunidad.find((i) => i.id === t.closest(".c-item").dataset.id);
    const nuevo = t.value.trim();
    if (!x || nuevo === x.texto) return;
    try {
      await R.comunidad.cambiar(x.id, { texto: nuevo });
      x.texto = nuevo;
      avisar("Texto guardado");
    } catch (err) {
      avisar("No se guardó el texto. Revisá la conexión.", true);
    }
  });

  vistaCom.addEventListener("click", async (e) => {
    const item = e.target.closest(".c-item");
    if (!item) return;
    const x = comunidad.find((i) => i.id === item.dataset.id);
    if (!x) return;
    const q = e.target.closest("[data-quitar]");
    if (q) {
      if (!q.classList.contains("seguro")) {
        q.classList.add("seguro");
        q.textContent = "¿Quitar?";
        setTimeout(() => { q.classList.remove("seguro"); q.textContent = "×"; }, 3000);
        return;
      }
      try {
        await R.comunidad.borrar(x.id);
        comunidad = comunidad.filter((i) => i !== x);
        pintarComunidad();
        avisar("Foto quitada de la web");
      } catch (err) {
        avisar("No se pudo quitar. Revisá la conexión.", true);
      }
      return;
    }
    const m = e.target.closest("[data-mover]");
    if (!m) return;
    const l = deSeccion(x.seccion);
    const otro = l[l.indexOf(x) + Number(m.dataset.mover)];
    if (!otro) return;
    [x.orden, otro.orden] = [otro.orden, x.orden];
    comunidad.sort((a, b) => b.orden - a.orden);
    pintarComunidad();
    try {
      await R.comunidad.cambiar(x.id, { orden: x.orden });
      await R.comunidad.cambiar(otro.id, { orden: otro.orden });
    } catch (err) {
      avisar("No se guardó el orden. Revisá la conexión.", true);
    }
  });

  /* Hoja para cargar o editar */
  const form = $("form-pieza");
  const hoja = $("hoja");

  function abrirHoja(p) {
    editando = p || null;
    fotos = (p ? p.fotos : []).map((url) => ({ url }));
    form.reset();
    $("hoja-titulo").textContent = p ? "Editar pieza" : "Cargar pieza";
    $("guardar").textContent = p ? "Guardar cambios" : "Guardar pieza";
    $("borrar").hidden = !p;
    $("pegar-bloque").hidden = Boolean(p);
    $("pegar-ok").textContent = "";
    $("borrar").classList.remove("confirmar");
    $("borrar").textContent = "Borrar esta pieza";
    if (p) {
      ["marca", "modelo", "movimiento", "origen", "caja", "calibre", "precio", "moneda", "estado"].forEach((k) => { form.elements[k].value = p[k] ?? ""; });
      form.elements.detalles.value = p.detalles.join("\n");
    }
    pintarFotos();
    hoja.showModal();
  }

  $("nueva").addEventListener("click", () => abrirHoja(null));

  /* Pegar la descripción del posteo completa la ficha sola */
  const NOMBRES = { marca: "marca", modelo: "modelo", movimiento: "movimiento", origen: "origen", caja: "caja", calibre: "calibre", precio: "precio", estado: "estado" };
  let esperaPegar = 0;
  $("pegar").addEventListener("input", (e) => {
    clearTimeout(esperaPegar);
    esperaPegar = setTimeout(() => {
      const ficha = window.leerPosteo(e.target.value);
      const completos = [];
      Object.keys(NOMBRES).forEach((k) => {
        if (ficha[k] === undefined || ficha[k] === "") return;
        form.elements[k].value = ficha[k];
        completos.push(NOMBRES[k]);
      });
      if (ficha.moneda) form.elements.moneda.value = ficha.moneda;
      if (ficha.detalles.length) { form.elements.detalles.value = ficha.detalles.join("\n"); completos.push("detalles"); }
      $("pegar-ok").textContent = completos.length
        ? `Listo: completé ${completos.join(", ")}. Revisá que esté bien, sumá las fotos y guardá.`
        : "";
    }, 250);
  });
  hoja.addEventListener("click", (e) => { if (e.target === hoja || e.target.closest("[data-cerrar]")) hoja.close(); });

  /* Achica la foto antes de subirla: así carga rápido en la web y no gasta datos. */
  function achicar(archivo, ancho, alto, calidad) {
    return new Promise((ok, mal) => {
      const img = new Image();
      const url = URL.createObjectURL(archivo);
      img.onload = () => {
        const c = document.createElement("canvas");
        c.width = ancho; c.height = alto;
        const escala = Math.max(ancho / img.naturalWidth, alto / img.naturalHeight);
        const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
        c.getContext("2d").drawImage(img, (ancho - w) / 2, (alto - h) / 2, w, h);
        URL.revokeObjectURL(url);
        c.toBlob((b) => (b ? ok(b) : mal(new Error("No se pudo procesar la foto."))), "image/jpeg", calidad);
      };
      img.onerror = () => { URL.revokeObjectURL(url); mal(new Error("Ese archivo no es una foto que se pueda abrir.")); };
      img.src = url;
    });
  }

  /* Fotos de la pieza: varias, la primera es la portada */
  function pintarFotos() {
    $("fotos-cuenta").textContent = fotos.length ? `(${fotos.length} de ${MAX_FOTOS})` : "";
    const items = fotos.map((f, i) => `<li>
      <img src="${esc(f.vista || f.url)}" alt="Foto ${i + 1}" width="580" height="660">
      <button type="button" class="f-quitar" data-quitar="${i}" aria-label="Quitar la foto ${i + 1}">×</button>
      ${i === 0 ? `<span class="f-es-portada">Portada</span>` : `<button type="button" class="f-portada" data-portada="${i}">Portada</button>`}
    </li>`);
    if (fotos.length < MAX_FOTOS) {
      items.push(`<li class="f-sumar"><span><b>+</b><br>${fotos.length ? "Sumar fotos" : "Elegir fotos o sacar una"}</span>
        <input type="file" id="foto" accept="image/*" multiple aria-label="Sumar fotos"></li>`);
    }
    $("fotos-lista").innerHTML = items.join("");
  }

  $("fotos-lista").addEventListener("click", (e) => {
    const q = e.target.closest("[data-quitar]");
    const p = e.target.closest("[data-portada]");
    if (q) fotos.splice(Number(q.dataset.quitar), 1);
    else if (p) fotos.unshift(...fotos.splice(Number(p.dataset.portada), 1));
    else return;
    pintarFotos();
  });

  $("fotos-lista").addEventListener("change", async (e) => {
    if (e.target.id !== "foto") return;
    const archivos = [...e.target.files].slice(0, MAX_FOTOS - fotos.length);
    if (e.target.files.length > archivos.length) avisar(`Entran hasta ${MAX_FOTOS} fotos por pieza.`, true);
    for (const archivo of archivos) {
      try {
        const blob = R.modo === "base" ? await achicar(archivo, 870, 990, 0.84) : await achicar(archivo, 580, 660, 0.72);
        fotos.push({ blob, vista: URL.createObjectURL(blob) });
      } catch (err) {
        avisar(err.message, true);
      }
    }
    pintarFotos();
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!fotos.length) { avisar("Sumale al menos una foto a la pieza antes de guardarla.", true); return; }
    const f = new FormData(form);
    const boton = $("guardar");
    const textoBoton = boton.textContent;
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      const urls = [];
      for (const f of fotos) urls.push(f.url || await R.subirFoto(f.blob));
      const pieza = {
        ...(editando || {}),
        marca: f.get("marca").trim(),
        modelo: f.get("modelo").trim(),
        movimiento: f.get("movimiento"),
        origen: f.get("origen"),
        caja: f.get("caja").trim(),
        calibre: f.get("calibre").trim(),
        precio: Number(f.get("precio")),
        moneda: f.get("moneda"),
        estado: f.get("estado"),
        detalles: f.get("detalles").split("\n").map((s) => s.trim()).filter(Boolean),
        fotos: urls,
        foto: urls[0],
      };
      if (!editando) pieza.orden = 0;
      await R.guardar(pieza);
      hoja.close();
      avisar(editando ? "Cambios guardados" : `${pieza.marca} ${pieza.modelo} ya está en la vitrina`);
      if (!editando) { tab = "vitrina"; document.querySelectorAll(".p-tabs button").forEach((x) => x.setAttribute("aria-pressed", String(x.dataset.tab === "vitrina"))); }
      await cargar();
    } catch (err) {
      avisar(err.message || "No se pudo guardar. Probá de nuevo.", true);
    } finally {
      boton.disabled = false;
      boton.textContent = textoBoton;
    }
  });

  $("borrar").addEventListener("click", async (e) => {
    const b = e.currentTarget;
    if (!b.classList.contains("confirmar")) {
      b.classList.add("confirmar");
      b.textContent = "Tocá de nuevo para borrarla del todo";
      return;
    }
    try {
      await R.borrar(editando.id);
      hoja.close();
      avisar("Pieza borrada");
      await cargar();
    } catch (err) {
      avisar("No se pudo borrar. Probá de nuevo.", true);
    }
  });

  /* Entrada */
  $("form-entrar").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    $("error-entrar").textContent = "";
    try {
      await R.entrar(f.get("email"), f.get("clave"));
      mostrarApp();
    } catch (err) {
      $("error-entrar").textContent = err.message;
    }
  });
  /* Me olvidé la contraseña: le llega un mail y vuelve acá a elegir una nueva */
  $("olvido").addEventListener("click", async () => {
    const email = $("form-entrar").elements.email.value.trim();
    $("error-entrar").textContent = "";
    $("ok-entrar").textContent = "";
    if (!email) { $("error-entrar").textContent = "Escribí tu mail arriba y tocá de nuevo."; return; }
    try {
      await R.pedirNuevaClave(email);
      $("ok-entrar").textContent = `Listo: te mandamos un mail a ${email}. Abrí el link desde este mismo celular para elegir una contraseña nueva.`;
    } catch (err) {
      $("error-entrar").textContent = err.message;
    }
  });

  function pedirClaveNueva() {
    $("entrar").hidden = true;
    $("app").hidden = true;
    $("nueva-clave").hidden = false;
  }

  $("form-clave").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    $("error-clave").textContent = "";
    if (f.get("clave") !== f.get("repetir")) { $("error-clave").textContent = "Las dos contraseñas no coinciden."; return; }
    try {
      await R.cambiarClave(f.get("clave"));
      history.replaceState(null, "", location.pathname);
      $("nueva-clave").hidden = true;
      mostrarApp();
      avisar("Contraseña nueva guardada");
    } catch (err) {
      $("error-clave").textContent = err.message;
    }
  });

  /* Quiénes somos: hasta 3 fotos, un texto y la firma */
  const MAX_NOS = 3;
  let nosFotos = [];     // { url } ya subidas o { blob, vista } nuevas
  let nosGuardado = "";  // para saber si hay cambios sin guardar

  const nosEstado = () => JSON.stringify([nosFotos.map((f) => f.url || f.vista), $("n-texto").value.trim(), $("n-firma").value.trim()]);
  function marcarNos() {
    const vacio = !nosFotos.length && !$("n-texto").value.trim();
    const cambios = nosEstado() !== nosGuardado;
    $("n-estado").textContent = cambios ? "Hay cambios sin guardar." : vacio ? "Vacía: la sección no se ve en la web." : "Guardado: así se ve en la web.";
    $("n-guardar").disabled = !cambios;
  }
  function pintarNos() {
    $("n-cuenta").textContent = nosFotos.length ? `(${nosFotos.length} de ${MAX_NOS})` : "";
    const items = nosFotos.map((f, i) => `<li>
      <img src="${esc(f.vista || f.url)}" alt="Foto ${i + 1}" width="580" height="660">
      <button type="button" class="f-quitar" data-quitar="${i}" aria-label="Quitar la foto ${i + 1}">×</button>
      ${i === 0 ? `<span class="f-es-portada">Principal</span>` : `<button type="button" class="f-portada" data-portada="${i}">Principal</button>`}
    </li>`);
    if (nosFotos.length < MAX_NOS) {
      items.push(`<li class="f-sumar"><span><b>+</b><br>${nosFotos.length ? "Sumar foto" : "Elegir fotos"}</span>
        <input type="file" id="n-foto" accept="image/*" multiple aria-label="Sumar fotos a Sobre nosotros"></li>`);
    }
    $("n-fotos").innerHTML = items.join("");
    marcarNos();
  }
  async function cargarNosotros() {
    try {
      const n = await R.nosotros.leer();
      nosFotos = n.fotos.map((url) => ({ url }));
      $("n-texto").value = n.texto;
      $("n-firma").value = n.firma;
      nosGuardado = nosEstado();
      pintarNos();
    } catch (err) {
      avisar("No se pudo cargar Sobre nosotros. Revisá la conexión.", true);
    }
  }
  $("n-fotos").addEventListener("click", (e) => {
    const q = e.target.closest("[data-quitar]");
    const p = e.target.closest("[data-portada]");
    if (q) nosFotos.splice(Number(q.dataset.quitar), 1);
    else if (p) nosFotos.unshift(...nosFotos.splice(Number(p.dataset.portada), 1));
    else return;
    pintarNos();
  });
  $("n-fotos").addEventListener("change", async (e) => {
    if (e.target.id !== "n-foto") return;
    const archivos = [...e.target.files].slice(0, MAX_NOS - nosFotos.length);
    if (e.target.files.length > archivos.length) avisar(`Entran hasta ${MAX_NOS} fotos.`, true);
    for (const archivo of archivos) {
      try {
        const blob = R.modo === "base" ? await achicarEntera(archivo, 1400, 1400, 0.84) : await achicarEntera(archivo, 700, 700, 0.7);
        nosFotos.push({ blob, vista: URL.createObjectURL(blob) });
      } catch (err) {
        avisar(err.message, true);
      }
    }
    pintarNos();
  });
  $("form-nosotros").addEventListener("input", marcarNos);
  $("form-nosotros").addEventListener("submit", async (e) => {
    e.preventDefault();
    const boton = $("n-guardar");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      const urls = [];
      for (const f of nosFotos) urls.push(f.url || await R.subirFoto(f.blob));
      await R.nosotros.guardar({ fotos: urls, texto: $("n-texto").value, firma: $("n-firma").value });
      nosFotos = urls.map((url) => ({ url }));
      nosGuardado = nosEstado();
      pintarNos();
      avisar("Sobre nosotros guardado en la web");
    } catch (err) {
      avisar(err.message || "No se pudo guardar. Revisá la conexión.", true);
      boton.disabled = false;
    } finally {
      boton.textContent = "Guardar en la web";
    }
  });

  /* Pagos y contacto */
  const A = { medios: "a-medios", notaPago: "a-nota", whatsapp: "a-wa", instagram: "a-ig", direccion: "a-dir", referencia: "a-ref" };
  let ajGuardado = "";
  const ajValores = () => Object.fromEntries(Object.entries(A).map(([k, id]) => [k, $(id).value.trim()]));
  function marcarAjustes() {
    const cambios = JSON.stringify(ajValores()) !== ajGuardado;
    $("a-estado").textContent = cambios ? "Hay cambios sin guardar." : "Guardado: así se ve en la web.";
    $("a-guardar").disabled = !cambios;
    const n = R.normalizarWhatsapp($("a-wa").value);
    $("a-probar").href = "https://wa.me/" + n;
    $("a-probar-wrap").hidden = !n;
  }
  async function cargarAjustes() {
    try {
      const a = await R.ajustes.leer();
      $("a-medios").value = a.medios.join("\n");
      $("a-nota").value = a.notaPago;
      $("a-wa").value = R.telefonoLindo(a.whatsapp);
      $("a-ig").value = R.usuarioInstagram(a.instagram);
      $("a-dir").value = a.direccion;
      $("a-ref").value = a.referencia;
      ajGuardado = JSON.stringify(ajValores());
      marcarAjustes();
    } catch (err) {
      avisar("No se pudo cargar Pagos y contacto. Revisá la conexión.", true);
    }
  }
  $("form-ajustes").addEventListener("input", marcarAjustes);
  $("form-ajustes").addEventListener("submit", async (e) => {
    e.preventDefault();
    const boton = $("a-guardar");
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      await R.ajustes.guardar(ajValores());
      await cargarAjustes();
      avisar("Pagos y contacto guardado en la web");
    } catch (err) {
      avisar(err.message || "No se pudo guardar. Revisá la conexión.", true);
      boton.disabled = false;
    } finally {
      boton.textContent = "Guardar en la web";
    }
  });

  $("salir").addEventListener("click", async () => { await R.salir(); location.reload(); });
  $("reiniciar").addEventListener("click", () => { R.reiniciarPrueba(); cargar(); if (!$("vista-comunidad").hidden) cargarComunidad(); if (!$("vista-nosotros").hidden) cargarNosotros(); if (!$("vista-ajustes").hidden) cargarAjustes(); avisar("Volvió el stock original"); });

  function mostrarApp() {
    $("entrar").hidden = true;
    $("app").hidden = false;
    cargar();
  }

  (async () => {
    if (R.modo === "prueba") {
      $("aviso-prueba").hidden = false;
      R.alCambiar(() => { cargar(); if (!$("vista-comunidad").hidden) cargarComunidad(); });
      mostrarApp();
      return;
    }
    $("salir").hidden = false;
    R.alRecuperar(pedirClaveNueva);
    const sesion = await R.sesion();
    if (R.vieneDeRecuperar) pedirClaveNueva();
    else if (sesion) mostrarApp();
    else $("entrar").hidden = false;
  })();
}
