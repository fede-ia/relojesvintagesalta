/* La maquinaria de la portada.
   Volante a 3 Hz (21.600 alternancias por hora, frecuencia de muchos calibres vintage),
   escape que avanza en cada batida y un rotor con física de péndulo: el scroll le da impulso,
   la gravedad lo devuelve abajo y, mientras gira, el trinquete del barrilete se carga.
   Marcha siempre, como un reloj en la muñeca: un vaivén suave mantiene el rotor en movimiento. */
{
  const $ = (id) => document.getElementById(id);
  const rotor = $("m-rotor");
  const volante = $("m-volante");
  const espiral = $("m-espiral");
  const escape = $("m-escape");
  const ancora = $("m-ancora");
  const cuarta = $("m-cuarta");
  const trinquete = $("m-trinquete");
  const corona = $("m-corona");
  const svg = document.querySelector(".maquina");

  if (rotor && svg) {
    const HZ = 3;
    let angulo = 0.6;          // rotor, en radianes (0 = peso abajo)
    let velocidad = 0;
    let carga = 0;             // grados que avanzó el trinquete
    let ultimo = performance.now();
    let ultimoScroll = window.scrollY;
    let visible = true;
    let pedido = 0;

    const rotar = (el, grados) => el.setAttribute("transform", `rotate(${grados.toFixed(2)})`);

    function cuadro(ahora) {
      const dt = Math.min(0.05, (ahora - ultimo) / 1000);
      ultimo = ahora;
      const t = ahora / 1000;

      const dy = window.scrollY - ultimoScroll;
      ultimoScroll = window.scrollY;
      velocidad = Math.max(-22, Math.min(22, velocidad + dy * 0.012));
      const muneca = 1.6 * Math.sin(t * 0.9) + 0.9 * Math.sin(t * 0.37 + 1.3);
      velocidad += (-7.5 * Math.sin(angulo) - 0.55 * velocidad + muneca) * dt;
      angulo += velocidad * dt;
      rotar(rotor, angulo * 180 / Math.PI);

      carga += Math.abs(velocidad) * dt * 9;
      rotar(trinquete, carga);
      rotar(corona, -carga * 2.4);

      const fase = Math.sin(t * HZ * 2 * Math.PI);
      rotar(volante, fase * 200);
      espiral.setAttribute("transform", `rotate(${(fase * 200).toFixed(2)}) scale(${(1 + fase * 0.035).toFixed(3)})`);

      const batidas = Math.floor(t * HZ * 2);
      rotar(escape, (batidas * 12) % 360);
      rotar(ancora, batidas % 2 ? 7 : -7);
      rotar(cuarta, (t * 6) % 360);

      pedido = visible ? requestAnimationFrame(cuadro) : 0;
    }

    function arrancar() {
      if (pedido || !visible) return;
      ultimo = performance.now();
      ultimoScroll = window.scrollY;
      pedido = requestAnimationFrame(cuadro);
    }

    const vigia = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) arrancar();
    });
    vigia.observe(svg);

    svg.addEventListener("pointermove", (e) => { velocidad = Math.max(-22, Math.min(22, velocidad + e.movementX * 0.012)); });
    arrancar();
  }
}
