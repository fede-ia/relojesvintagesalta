{
  const R = window.RVS;
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const NOMBRE = { disponible: "disponible", reservado: "reservada", vendido: "vendida" };

  let piezas = [];
  let tab = "vitrina";
  let texto = "";
  let editando = null;   // pieza que se está editando, o null si es nueva
  let fotoNueva = null;  // Blob de la foto elegida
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

  /* Hoja para cargar o editar */
  const form = $("form-pieza");
  const hoja = $("hoja");

  function abrirHoja(p) {
    editando = p || null;
    fotoNueva = null;
    form.reset();
    $("hoja-titulo").textContent = p ? "Editar pieza" : "Cargar pieza";
    $("guardar").textContent = p ? "Guardar cambios" : "Guardar pieza";
    $("borrar").hidden = !p;
    $("pegar-bloque").hidden = Boolean(p);
    $("pegar-ok").textContent = "";
    $("borrar").classList.remove("confirmar");
    $("borrar").textContent = "Borrar esta pieza";
    const vista = $("foto-vista");
    if (p) {
      ["marca", "modelo", "movimiento", "origen", "caja", "calibre", "precio", "moneda", "estado"].forEach((k) => { form.elements[k].value = p[k] ?? ""; });
      form.elements.detalles.value = p.detalles.join("\n");
      vista.src = p.foto;
      vista.hidden = !p.foto;
      $("foto-texto").textContent = "Cambiar foto";
    } else {
      vista.hidden = true;
      vista.removeAttribute("src");
      $("foto-texto").textContent = "Elegir foto de la galería o sacar una";
    }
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
        ? `Listo: completé ${completos.join(", ")}. Revisá que esté bien, sumá la foto y guardá.`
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

  $("foto").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    if (!archivo) return;
    try {
      fotoNueva = R.modo === "base" ? await achicar(archivo, 870, 990, 0.84) : await achicar(archivo, 580, 660, 0.78);
      const vista = $("foto-vista");
      vista.src = URL.createObjectURL(fotoNueva);
      vista.hidden = false;
      $("foto-texto").textContent = "Cambiar foto";
    } catch (err) {
      avisar(err.message, true);
    }
  });

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!editando && !fotoNueva) { avisar("Sumale una foto a la pieza antes de guardarla.", true); return; }
    const f = new FormData(form);
    const boton = $("guardar");
    const textoBoton = boton.textContent;
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try {
      const foto = fotoNueva ? await R.subirFoto(fotoNueva) : editando.foto;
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
        foto,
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
  $("salir").addEventListener("click", async () => { await R.salir(); location.reload(); });
  $("reiniciar").addEventListener("click", () => { R.reiniciarPrueba(); cargar(); avisar("Volvió el stock original"); });

  function mostrarApp() {
    $("entrar").hidden = true;
    $("app").hidden = false;
    cargar();
  }

  (async () => {
    if (R.modo === "prueba") {
      $("aviso-prueba").hidden = false;
      R.alCambiar(cargar);
      mostrarApp();
      return;
    }
    $("salir").hidden = false;
    const sesion = await R.sesion();
    if (sesion) mostrarApp(); else $("entrar").hidden = false;
  })();
}
