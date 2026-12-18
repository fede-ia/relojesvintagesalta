/* El Omega de la portada marca la hora de quien mira la página.
   El segundero avanza como en un automático: 6 pasitos por segundo (21.600 alternancias por hora). */
{
  const horas = document.getElementById("r-horas");
  const minutos = document.getElementById("r-minutos");
  const segundos = document.getElementById("r-segundos");
  const reloj = document.querySelector(".reloj");

  if (horas && minutos && segundos && reloj) {
    const girar = (el, grados) => el.setAttribute("transform", `rotate(${grados.toFixed(2)} 350 470)`);
    let visible = true;
    let pedido = 0;

    function cuadro() {
      const ahora = new Date();
      const ms = ahora.getSeconds() * 1000 + ahora.getMilliseconds();
      const m = ahora.getMinutes() + ms / 60000;
      const h = (ahora.getHours() % 12) + m / 60;
      girar(horas, h * 30);
      girar(minutos, m * 6);
      girar(segundos, Math.floor(ms * 6 / 1000) % 360);
      pedido = visible ? requestAnimationFrame(cuadro) : 0;
    }

    new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible && !pedido) pedido = requestAnimationFrame(cuadro);
    }).observe(reloj);
    cuadro();
  }
}
