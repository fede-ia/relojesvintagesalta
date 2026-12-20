/* Capa de datos: Supabase si está configurado, si no el navegador (modo prueba). */
(function () {
  const C = window.RVS_CONFIG;
  const CLAVE = "rvs-stock-v1";
  const CLAVE_COM = "rvs-comunidad-v1";
  const CLAVE_NOS = "rvs-nosotros-v1";
  const CLAVE_AJ = "rvs-ajustes-v1";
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

  /* Pagos y contacto. Lo que falte se completa con js/config.js. */
  const AJ_BASE = () => ({ medios: [...C.medios], notaPago: C.notaPago, whatsapp: C.whatsapp, instagram: C.instagram, direccion: C.direccion, referencia: C.referencia });
  /* Acepta "387 521-9772", "0387 15 521 9772", "+54 9 387 5219772"... y devuelve 549 + 10 cifras, o "" si no es válido. */
  function normalizarWhatsapp(t) {
    let d = String(t || "").replace(/\D/g, "");
    if (d.startsWith("549")) d = d.slice(3);
    else if (d.startsWith("54")) d = d.slice(2);
    if (d.startsWith("0")) d = d.slice(1);
    if (d.length === 12) d = d.replace(/^(\d{2,4})15(\d{6,8})$/, (m, a, b) => (a + b).length === 10 ? a + b : m);
    return /^\d{10}$/.test(d) ? "549" + d : "";
  }
  /* Acepta "@usuario", "usuario" o el link entero; devuelve el link, o "" si no se entiende. */
  function normalizarInstagram(t) {
    const s = String(t || "").trim();
    const m = s.match(/instagram\.com\/([A-Za-z0-9._]+)/) || s.match(/^@?([A-Za-z0-9._]{1,30})$/);
    return m ? `https://www.instagram.com/${m[1]}/` : "";
  }
  const usuarioInstagram = (url) => "@" + (String(url).match(/instagram\.com\/([A-Za-z0-9._]+)/) || [, ""])[1];
  const telefonoLindo = (n) => String(n).replace(/^549/, "").replace(/^(\d{3})(\d{3})(\d{4})$/, "$1 $2-$3");
  function completar(d) {
    const b = AJ_BASE();
    const medios = Array.isArray(d.medios) ? d.medios.map((m) => String(m).trim()).filter(Boolean) : null;
    return {
      medios: medios && medios.length ? medios : b.medios,
      notaPago: d.notaPago ?? d.nota_pago ?? b.notaPago,
      whatsapp: normalizarWhatsapp(d.whatsapp) || b.whatsapp,
      instagram: normalizarInstagram(d.instagram) || b.instagram,
      direccion: d.direccion || b.direccion,
      referencia: d.referencia ?? b.referencia,
    };
  }
  const ajustes = {
    async leer() {
      if (!sb) {
        try { return completar(JSON.parse(localStorage.getItem(CLAVE_AJ)) || {}); }
        catch (e) { return AJ_BASE(); }
      }
      const { data, error } = await sb.from("ajustes").select("*").eq("id", 1).maybeSingle();
      fallar(error);
      return completar(data || {});
    },
    async guardar(a) {
      const whatsapp = normalizarWhatsapp(a.whatsapp);
      if (!whatsapp) throw new Error("El WhatsApp no parece un celular argentino. Escribilo con la característica, por ejemplo 387 521-9772.");
      const instagram = normalizarInstagram(a.instagram);
      if (!instagram) throw new Error("No entiendo el Instagram. Escribilo como @usuario.");
      const medios = String(a.medios || "").split("\n").map((m) => m.trim()).filter(Boolean);
      if (!medios.length) throw new Error("Dejá al menos una forma de pago.");
      if (!String(a.direccion || "").trim()) throw new Error("Falta la dirección.");
      const limpio = { medios, notaPago: String(a.notaPago || "").trim(), whatsapp, instagram, direccion: String(a.direccion).trim(), referencia: String(a.referencia || "").trim() };
      if (!sb) {
        try { localStorage.setItem(CLAVE_AJ, JSON.stringify(limpio)); } catch (e) { throw new Error("No se pudo guardar en este navegador."); }
        return limpio;
      }
      const { error } = await sb.from("ajustes").upsert({ id: 1, medios, nota_pago: limpio.notaPago, whatsapp, instagram, direccion: limpio.direccion, referencia: limpio.referencia, actualizado: new Date().toISOString() });
      fallar(error);
      return limpio;
    },
  };

  window.RVS = {
    modo: conBase ? "base" : "prueba",
    comunidad,
    nosotros,
    ajustes,
    telefonoLindo,
    normalizarWhatsapp,
    usuarioInstagram,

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

    reiniciarPrueba() { try { localStorage.removeItem(CLAVE); localStorage.removeItem(CLAVE_COM); localStorage.removeItem(CLAVE_NOS); localStorage.removeItem(CLAVE_AJ); } catch (e) { /* nada que borrar */ } },
    alCambiar(fn) { window.addEventListener("storage", (e) => { if (e.key === CLAVE || e.key === CLAVE_COM || e.key === CLAVE_NOS || e.key === CLAVE_AJ) fn(); }); },

    precio(p) {
      const n = Number(p.precio).toLocaleString("es-AR");
      return p.moneda === "ARS" ? `$ ${n}` : `USD ${n}`;
    },
    whatsapp(texto) {
      return `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(texto)}`;
    },
  };
})();
