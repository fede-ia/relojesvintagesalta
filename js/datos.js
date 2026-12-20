/* Capa de datos: Supabase si está configurado, si no el navegador (modo prueba). */
(function () {
  const C = window.RVS_CONFIG;
  const CLAVE = "rvs-stock-v1";
  const CLAVE_COM = "rvs-comunidad-v1";
  const CLAVE_NOS = "rvs-nosotros-v1";
  const conBase = Boolean(C.supabaseUrl && C.supabaseAnonKey && window.supabase);
  const sb = conBase ? window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey) : null;
  /* Si se entra desde el mail de "me olvidé la contraseña", el link trae type=recovery */
  const vieneDeRecuperar = /type=recovery/.test(location.hash);
  const PESO = { disponible: 0, reservado: 1, vendido: 2 };

  const ordenar = (l) => l.sort((a, b) => (PESO[a.estado] - PESO[b.estado]) || (b.orden - a.orden));
  /* Cada pieza puede tener varias fotos; la primera es la portada. */
  const conFotos = (p) => {
    const fotos = (Array.isArray(p.fotos) && p.fotos.length ? p.fotos : [p.foto]).filter(Boolean);
    return { ...p, fotos, foto: fotos[0] || "" };
  };
  const copiaBase = () => window.RVS_STOCK.map((p) => conFotos({ ...p, detalles: [...p.detalles] }));

  function leerLocal() {
    try {
      const s = JSON.parse(localStorage.getItem(CLAVE));
      if (Array.isArray(s) && s.length) return s.map(conFotos);
    } catch (e) { /* sin almacenamiento o datos rotos: se usa el stock de arranque */ }
    return copiaBase();
  }
  function escribirLocal(l) {
    try { localStorage.setItem(CLAVE, JSON.stringify(l)); }
    catch (e) { throw new Error("No hay espacio en este navegador para guardar otra foto. Probá con una más liviana."); }
  }

  const desdeFila = (r) => conFotos({
    id: r.id, marca: r.marca, modelo: r.modelo, movimiento: r.movimiento, origen: r.origen,
    caja: r.caja || "", calibre: r.calibre || "", precio: Number(r.precio), moneda: r.moneda,
    estado: r.estado, detalles: r.detalles || [], fotos: r.fotos || [], foto: r.foto_url || "", orden: Number(r.orden) || 0,
  });
  const aFila = (p) => ({
    marca: p.marca, modelo: p.modelo, movimiento: p.movimiento, origen: p.origen,
    caja: p.caja || null, calibre: p.calibre || null, precio: p.precio, moneda: p.moneda,
    estado: p.estado, detalles: p.detalles, fotos: p.fotos, foto_url: p.fotos[0] || null, orden: p.orden,
  });
  const fallar = (error) => { if (error) throw new Error(error.message); };

  /* Referencias y clientes: fotos con un texto corto, en dos secciones */
  const ordenarCom = (l) => l.sort((a, b) => b.orden - a.orden);
  function leerCom() {
    try {
      const s = JSON.parse(localStorage.getItem(CLAVE_COM));
      if (Array.isArray(s)) return s;
    } catch (e) { /* sin almacenamiento o datos rotos: se usan las de arranque */ }
    return (window.RVS_COMUNIDAD || []).map((x) => ({ ...x }));
  }
  function escribirCom(l) {
    try { localStorage.setItem(CLAVE_COM, JSON.stringify(l)); }
    catch (e) { throw new Error("No hay espacio en este navegador para guardar otra foto. Probá con una más liviana."); }
  }
  const desdeFilaCom = (r) => ({ id: r.id, seccion: r.seccion, foto: r.foto_url, texto: r.texto || "", orden: Number(r.orden) || 0 });

  const comunidad = {
    async listar() {
      if (!sb) return ordenarCom(leerCom());
      const { data, error } = await sb.from("comunidad").select("*");
      fallar(error);
      return ordenarCom(data.map(desdeFilaCom));
    },
    /* Suma una foto nueva adelante de su sección */
    async sumar(seccion, foto) {
      const item = { seccion, foto, texto: "", orden: Date.now() };
      if (!sb) {
        const l = leerCom();
        item.id = "m" + item.orden + Math.random().toString(36).slice(2, 6);
        l.push(item);
        escribirCom(l);
        return item;
      }
      const { data, error } = await sb.from("comunidad").insert({ seccion, foto_url: foto, texto: null, orden: item.orden }).select().single();
      fallar(error);
      return desdeFilaCom(data);
    },
    async cambiar(id, cambios) {
      if (!sb) {
        const l = leerCom();
        const x = l.find((i) => i.id === id);
        if (x) { Object.assign(x, cambios); escribirCom(l); }
        return;
      }
      const fila = {};
      if ("texto" in cambios) fila.texto = cambios.texto || null;
      if ("orden" in cambios) fila.orden = cambios.orden;
      const { error } = await sb.from("comunidad").update(fila).eq("id", id);
      fallar(error);
    },
    async borrar(id) {
      if (!sb) { escribirCom(leerCom().filter((x) => x.id !== id)); return; }
      const { error } = await sb.from("comunidad").delete().eq("id", id);
      fallar(error);
    },
  };

  /* Quiénes somos: una sola ficha con fotos, texto y firma. Vacía no se muestra. */
  const NOS_VACIO = { fotos: [], texto: "", firma: "" };
  const nosotros = {
    async leer() {
      if (!sb) {
        try { return { ...NOS_VACIO, ...JSON.parse(localStorage.getItem(CLAVE_NOS)) }; }
        catch (e) { return { ...NOS_VACIO }; }
      }
      const { data, error } = await sb.from("nosotros").select("*").eq("id", 1).maybeSingle();
      fallar(error);
      return data ? { fotos: data.fotos || [], texto: data.texto || "", firma: data.firma || "" } : { ...NOS_VACIO };
    },
    async guardar(n) {
      const limpio = { fotos: n.fotos.filter(Boolean), texto: (n.texto || "").trim(), firma: (n.firma || "").trim() };
      if (!sb) {
        try { localStorage.setItem(CLAVE_NOS, JSON.stringify(limpio)); }
        catch (e) { throw new Error("No hay espacio en este navegador para guardar otra foto. Probá con una más liviana."); }
        return limpio;
      }
      const { error } = await sb.from("nosotros").upsert({ id: 1, fotos: limpio.fotos, texto: limpio.texto || null, firma: limpio.firma || null, actualizado: new Date().toISOString() });
      fallar(error);
      return limpio;
    },
  };

  window.RVS = {
    modo: conBase ? "base" : "prueba",
    comunidad,
    nosotros,

    async listar() {
      if (!sb) return ordenar(leerLocal());
      const { data, error } = await sb.from("piezas").select("*");
      fallar(error);
      return ordenar(data.map(desdeFila));
    },

    async guardar(p) {
      p = conFotos(p);
      if (!p.orden) p.orden = Math.floor(Date.now() / 1000);
      if (!sb) {
        const l = leerLocal();
        const i = l.findIndex((x) => x.id === p.id);
        if (i >= 0) l[i] = p; else { p.id = "p" + Date.now(); l.push(p); }
        escribirLocal(l);
        return p;
      }
      const q = p.id ? sb.from("piezas").update(aFila(p)).eq("id", p.id) : sb.from("piezas").insert(aFila(p));
      const { data, error } = await q.select().single();
      fallar(error);
      return desdeFila(data);
    },

    async cambiarEstado(id, estado) {
      if (!sb) {
        const l = leerLocal();
        const p = l.find((x) => x.id === id);
        if (p) { p.estado = estado; escribirLocal(l); }
        return;
      }
      const { error } = await sb.from("piezas").update({ estado }).eq("id", id);
      fallar(error);
    },

    async borrar(id) {
      if (!sb) { escribirLocal(leerLocal().filter((x) => x.id !== id)); return; }
      const { error } = await sb.from("piezas").delete().eq("id", id);
      fallar(error);
    },

    /* Recibe un Blob JPEG ya achicado y devuelve la dirección de la foto. */
    async subirFoto(blob) {
      if (!sb) {
        return await new Promise((ok, mal) => {
          const r = new FileReader();
          r.onload = () => ok(r.result);
          r.onerror = () => mal(new Error("No se pudo leer la foto."));
          r.readAsDataURL(blob);
        });
      }
      const ruta = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from("piezas").upload(ruta, blob, { contentType: "image/jpeg", cacheControl: "31536000" });
      fallar(error);
      return sb.storage.from("piezas").getPublicUrl(ruta).data.publicUrl;
    },

    async sesion() {
      if (!sb) return { prueba: true };
      const { data } = await sb.auth.getSession();
      return data.session;
    },
    async entrar(email, clave) {
      const { error } = await sb.auth.signInWithPassword({ email, password: clave });
      if (error) throw new Error("El mail o la contraseña no coinciden.");
    },
    async salir() { if (sb) await sb.auth.signOut(); },
    vieneDeRecuperar,
    async pedirNuevaClave(email) {
      const destino = location.origin + location.pathname;
      const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: destino });
      if (error) throw new Error(/rate|seconds/i.test(error.message) ? "Ya te mandamos un mail hace poco. Esperá unos minutos y probá de nuevo." : "No se pudo mandar el mail. Revisá que esté bien escrito.");
    },
    async cambiarClave(clave) {
      const { error } = await sb.auth.updateUser({ password: clave });
      if (error) throw new Error(/different|same/i.test(error.message) ? "Tiene que ser distinta de la anterior." : "No se pudo guardar. Pedí otro mail y probá de nuevo.");
    },
    alRecuperar(fn) { if (sb) sb.auth.onAuthStateChange((evento) => { if (evento === "PASSWORD_RECOVERY") fn(); }); },

    reiniciarPrueba() { try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_COM); localStorage.removeItem(CLAVE_NOS); } catch (e) { /* nada que borrar */ } },
    alCambiar(fn) { window.addEventListener("storage", (e) => { if (e.key === CLAVE || e.key === CLAVE_COM || e.key === CLAVE_NOS) fn(); }); },

    precio(p) {
      const n = Number(p.precio).toLocaleString("es-AR");
      return p.moneda === "ARS" ? `$ ${n}` : `USD ${n}`;
    },
    whatsapp(texto) {
      return `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
    },
  };
})();
