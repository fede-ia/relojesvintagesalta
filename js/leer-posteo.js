/* Lee la descripción de un posteo de Instagram y arma la ficha.
   Pensado para cómo escribe Ignacio: primera línea marca y modelo, después medidas,
   movimiento, detalles y el precio ("970 USD 💵" o "$450.000"). Lo que no reconoce va a detalles. */
(function (raiz) {
  const MARCAS = [
    "TAG Heuer", "Favre-Leuba", "Raymond Weil", "Baume & Mercier", "Universal Genève", "Patek Philippe", "Jaeger-LeCoultre",
    "Omega", "Rolex", "Tudor", "Tissot", "Longines", "Rado", "Hamilton", "Seiko", "Orient", "Citizen", "Casio",
    "Luminox", "Timex", "Aetos", "Edox", "Certina", "Oris", "Mido", "Victorinox", "Bulova", "Zenith", "Cyma",
    "Movado", "Eterna", "Enicar", "Doxa", "Festina", "Swatch", "Invicta", "Fossil", "Breitling", "Heuer", "Wittnauer",
    "Technos", "Dogma", "Roamer", "Vulcain", "West End", "Ogival", "Camy", "Zodiac", "Glycine", "Junghans",
  ];
  const JAPONESAS = ["Seiko", "Orient", "Citizen", "Casio"];
  const OTRAS = ["Timex", "Bulova", "Fossil", "Invicta", "Wittnauer", "Junghans"];

  const sinEmojis = (s) => s.replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}️‍]/gu, "").replace(/\s+/g, " ").trim();
  const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const numero = (s) => Number(s.replace(/[.\s]/g, "").replace(",", "."));

  function leerPosteo(texto) {
    const crudo = String(texto || "");
    const lineas = crudo.split(/\r?\n/).map(sinEmojis).filter((l) => l && !/^#/.test(l));
    const todo = lineas.join("\n");
    const ficha = { detalles: [] };
    if (!lineas.length) return ficha;

    /* Marca y modelo: primera línea */
    const primera = lineas[0];
    const marca = MARCAS.find((m) => primera.toLowerCase().startsWith(m.toLowerCase()))
      || MARCAS.find((m) => new RegExp(`\\b${m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").test(primera));
    if (marca) {
      ficha.marca = marca;
      const resto = primera.replace(new RegExp(marca.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i"), "").trim();
      ficha.modelo = capital(resto.replace(/^[-·,]\s*/, "")) || "";
    } else {
      const [m, ...r] = primera.split(" ");
      ficha.marca = capital(m);
      ficha.modelo = capital(r.join(" "));
    }

    /* Origen */
    if (/suiz|swiss|🇨🇭/i.test(crudo)) ficha.origen = "Suizo";
    else if (/japon|japan|🇯🇵/i.test(crudo)) ficha.origen = "Japonés";
    else if (JAPONESAS.includes(ficha.marca)) ficha.origen = "Japonés";
    else if (OTRAS.includes(ficha.marca)) ficha.origen = "Otro";
    else if (marca) ficha.origen = "Suizo";

    /* Movimiento */
    if (/autom[aá]tic|automatic|powermatic/i.test(todo)) ficha.movimiento = "Automático";
    else if (/cuerda|manual/i.test(todo)) ficha.movimiento = "Cuerda manual";
    else if (/cuarzo|quartz|\bpila\b/i.test(todo)) ficha.movimiento = "Cuarzo";

    /* Caja y calibre */
    const caja = todo.match(/(\d{2}(?:[.,]\d)?(?:\s*[x×]\s*\d{2}(?:[.,]\d)?)?)\s*mm/i);
    if (caja) ficha.caja = `${caja[1].replace(/\s*[x×]\s*/i, " × ")} mm`;
    const calibre = todo.match(/calibre\s+([\w.-]+)/i);
    if (calibre) ficha.calibre = `Calibre ${calibre[1]}`;

    /* Precio */
    const usd = todo.match(/(?:u\$s|usd|us\$)\s*(\d[\d.,]*)|(\d[\d.,]*)\s*(?:u\$s|usd|us\$|d[oó]lares)/i);
    const ars = todo.match(/\$\s*(\d[\d.,]*)|(\d[\d.,]*)\s*(?:pesos|ars)\b/i);
    if (usd) { ficha.precio = numero(usd[1] || usd[2]); ficha.moneda = "USD"; }
    else if (ars) { ficha.precio = numero(ars[1] || ars[2]); ficha.moneda = "ARS"; }

    /* Estado */
    ficha.estado = /vendid[oa]/i.test(todo) ? "vendido" : /reservad[oa]|señad[oa]/i.test(todo) ? "reservado" : "disponible";

    /* Detalles: todo lo demás, sin lo que ya quedó en un campo */
    const usado = (l) =>
      /^\d{2}(?:[.,]\d)?\s*mm(\s+de\s+caja)?$/i.test(l) ||
      /^(autom[aá]tico|cuerda manual|a cuerda|cuarzo|quartz)$/i.test(l) ||
      /(u\$s|usd|us\$|d[oó]lares|pesos)\s*$|^\$\s*\d|^(u\$s|usd)\s*\d/i.test(l) ||
      /^vendid[oa]|^reservad[oa]/i.test(l) ||
      /^calibre\s+[\w.-]+$/i.test(l);
    ficha.detalles = lineas.slice(1).filter((l) => !usado(l)).map(capital);
    return ficha;
  }

  raiz.leerPosteo = leerPosteo;
})(typeof window !== "undefined" ? window : globalThis);
