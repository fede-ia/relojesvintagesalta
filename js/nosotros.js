/* Quiénes somos: fotos, texto y firma que Ignacio carga desde el panel.
   Si no hay ni foto ni texto, la sección y su link del menú quedan ocultos. */
{
  const R = window.RVS;
  const seccion = document.getElementById("nosotros");
  const enlace = document.getElementById("nav-nosotros");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function pintar(n) {
    const hay = n.fotos.length || n.texto;
    seccion.hidden = !hay;
    enlace.hidden = !hay;
    if (!hay) return;
    const quienes = n.firma || "Relojes Vintage Salta";
    seccion.querySelector(".n-fotos").innerHTML = n.fotos.map((url, i) =>
      `<img src="${esc(url)}" alt="${i ? "" : esc(quienes)}" width="1400" height="1400" loading="lazy" decoding="async">`).join("");
    seccion.querySelector(".n-fotos").hidden = !n.fotos.length;
    seccion.classList.toggle("sin-fotos", !n.fotos.length);
    seccion.querySelector(".n-cuerpo").innerHTML = n.texto.split(/\n\s*\n/).map((p) => `<p>${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("");
    const firma = seccion.querySelector(".n-firma");
    firma.textContent = n.firma;
    firma.hidden = !n.firma;
  }

  async function cargar() {
    try { pintar(await R.nosotros.leer()); }
    catch (err) { seccion.hidden = true; enlace.hidden = true; }
  }
  if (R.modo === "prueba") R.alCambiar(cargar);
  cargar();
}
