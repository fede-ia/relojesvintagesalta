"""Genera la maquinaria animada de la portada y la pega en index.html,
entre los marcadores <!--MAQUINA--> y <!--/MAQUINA-->.

Uso, desde la carpeta del sitio:  python herramientas/gen_movimiento.py index.html
Para otra relojería, cambiá NOMBRE y LEMA y volvé a correrlo."""
import math, sys

NOMBRE = "RELOJES VINTAGE SALTA"   # va grabado en el rotor
LEMA = "RELOJES VINTAGE SALTA · ESTILO · HISTORIA · DISTINCIÓN · CURADURÍA DE PIEZAS HISTÓRICAS Y DE COLECCIÓN · "  # va alrededor de la caja

def f(x): return f"{x:.2f}".rstrip("0").rstrip(".")

def rueda_dientes(r_ext, r_int, n, ancho=0.45):
    """Contorno de rueda dentada: n dientes trapezoidales."""
    pts = []
    paso = 2 * math.pi / n
    for i in range(n):
        a = i * paso
        a1 = a + paso * (0.5 - ancho / 2)
        a2 = a + paso * (0.5 + ancho / 2)
        pts += [(r_int, a), (r_ext, a1 + paso * 0.06), (r_ext, a2 - paso * 0.06), (r_int, a + paso)]
    d = "M " + " L ".join(f"{f(r*math.cos(t))},{f(r*math.sin(t))}" for r, t in pts) + " Z"
    return d

def escape(n=15, r=17):
    """Rueda de escape: dientes en gancho."""
    pts = []
    paso = 2 * math.pi / n
    for i in range(n):
        a = i * paso
        pts += [(r * 0.62, a), (r, a + paso * 0.18), (r * 0.9, a + paso * 0.28), (r * 0.62, a + paso)]
    return "M " + " L ".join(f"{f(rr*math.cos(t))},{f(rr*math.sin(t))}" for rr, t in pts) + " Z"

def rayos(r_aro, r_cubo, n, ancho):
    out = []
    for i in range(n):
        a = i * 2 * math.pi / n
        dx, dy = math.cos(a), math.sin(a)
        nx, ny = -dy * ancho / 2, dx * ancho / 2
        p = [(r_cubo*dx+nx, r_cubo*dy+ny), (r_aro*dx+nx, r_aro*dy+ny), (r_aro*dx-nx, r_aro*dy-ny), (r_cubo*dx-nx, r_cubo*dy-ny)]
        out.append("M " + " L ".join(f"{f(x)},{f(y)}" for x, y in p) + " Z")
    return " ".join(out)

def espiral(r0, r1, vueltas):
    pts = []
    total = int(vueltas * 60)
    for i in range(total + 1):
        t = i / total
        a = t * vueltas * 2 * math.pi
        r = r0 + (r1 - r0) * t
        pts.append((r * math.cos(a), r * math.sin(a)))
    return "M " + " L ".join(f"{f(x)},{f(y)}" for x, y in pts)

def sector(r1, r2, a1, a2):
    a1, a2 = math.radians(a1), math.radians(a2)
    p = lambda r, a: f"{f(r*math.cos(a))},{f(r*math.sin(a))}"
    return f"M {p(r1,a1)} L {p(r2,a1)} A {r2} {r2} 0 0 1 {p(r2,a2)} L {p(r1,a2)} A {r1} {r1} 0 0 0 {p(r1,a1)} Z"

def joya(x, y, s=1):
    return f'<use href="#m-joya" transform="translate({f(x)} {f(y)}) scale({s})"/>'

def tornillo(x, y, s=1, giro=0):
    return f'<use href="#m-tornillo" transform="translate({f(x)} {f(y)}) rotate({giro}) scale({s})"/>'

lema = LEMA

rotor_cuerpo = "M -146,0 A 146 146 0 0 0 146,0 Z " + sector(46, 118, 22, 74) + " " + sector(46, 118, 106, 158)

svg = f'''<svg class="maquina" viewBox="-200 -200 400 400" role="img" aria-labelledby="maquina-titulo">
  <title id="maquina-titulo">Maquinaria automática vista por el fondo de la caja, con el rotor y el volante en movimiento</title>
  <defs>
    <linearGradient id="m-acero" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#5d6166"/><stop offset=".32" stop-color="#e8eaec"/><stop offset=".5" stop-color="#979ca2"/>
      <stop offset=".68" stop-color="#f2f3f4"/><stop offset="1" stop-color="#4f5358"/>
    </linearGradient>
    <radialGradient id="m-platina" r=".75">
      <stop offset="0" stop-color="#dcbd80"/><stop offset=".7" stop-color="#b08a4c"/><stop offset="1" stop-color="#6f5228"/>
    </radialGradient>
    <radialGradient id="m-perla">
      <stop offset="0" stop-color="#f3dfb0" stop-opacity=".85"/><stop offset=".55" stop-color="#c8a263" stop-opacity=".15"/><stop offset="1" stop-color="#7c5c2c" stop-opacity=".7"/>
    </radialGradient>
    <pattern id="m-perlage" width="11" height="11" patternUnits="userSpaceOnUse"><circle cx="5.5" cy="5.5" r="6.2" fill="url(#m-perla)"/></pattern>
    <linearGradient id="m-ola" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#9da2a8"/><stop offset=".5" stop-color="#f1f2f3"/><stop offset="1" stop-color="#8f949a"/>
    </linearGradient>
    <pattern id="m-cotes" width="13" height="13" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><rect width="13" height="13" fill="url(#m-ola)"/></pattern>
    <linearGradient id="m-oro" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#7d5a22"/><stop offset=".42" stop-color="#f1d08c"/><stop offset=".7" stop-color="#b6883b"/><stop offset="1" stop-color="#5f4116"/>
    </linearGradient>
    <radialGradient id="m-rubi" cx=".4" cy=".35">
      <stop offset="0" stop-color="#ff9aa8"/><stop offset=".45" stop-color="#c3203b"/><stop offset="1" stop-color="#4d0612"/>
    </radialGradient>
    <radialGradient id="m-cristal" cx=".32" cy=".26" r=".85">
      <stop offset="0" stop-color="#fff" stop-opacity=".2"/><stop offset=".4" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#000" stop-opacity=".32"/>
    </radialGradient>
    <path id="m-aro" d="M 0,-186 A 186 186 0 1 1 -.01,-186"/>
    <path id="m-arco-rotor" d="M -122,34 A 127 127 0 0 0 122,34"/>
    <clipPath id="m-ventana"><circle r="168"/></clipPath>
    <symbol id="m-joya" overflow="visible">
      <circle r="6.2" fill="url(#m-oro)"/><circle r="3.6" fill="url(#m-rubi)"/><circle cx="-1.2" cy="-1.3" r="1.1" fill="#fff" opacity=".7"/>
    </symbol>
    <symbol id="m-tornillo" overflow="visible">
      <circle r="5.4" fill="#2a4c93" stroke="#11234c" stroke-width=".8"/><path d="M -4.2,0 H 4.2" stroke="#0b1733" stroke-width="1.5"/><circle cx="-1.6" cy="-2.1" r="1.5" fill="#a9c2ff" opacity=".45"/>
    </symbol>
  </defs>

  <circle r="199" fill="url(#m-acero)"/>
  <circle r="176" fill="#211a15"/>
  <text class="m-grabado" font-size="10.6" fill="#fff" opacity=".35" transform="translate(.6 .8)"><textPath href="#m-aro" textLength="1150" lengthAdjust="spacing">{lema}</textPath></text>
  <text class="m-grabado" font-size="10.6" fill="#3a3e43"><textPath href="#m-aro" textLength="1150" lengthAdjust="spacing">{lema}</textPath></text>

  <g clip-path="url(#m-ventana)">
    <circle r="170" fill="url(#m-platina)"/>
    <circle r="170" fill="url(#m-perlage)" opacity=".6"/>

    <g transform="translate(-141 -46)"><g id="m-corona">
      <path d="{rueda_dientes(19, 15.5, 28, .5)}" fill="#c3c7cc" stroke="#6d7278" stroke-width=".6"/>
      <circle r="9" fill="url(#m-ola)"/>{tornillo(0, 0, .9, 70)}
    </g></g>

    <path d="M -170,-6 C -160,-60 -120,-150 -20,-166 C 8,-150 12,-118 -4,-92 C -26,-58 -46,-40 -86,-30 C -116,-22 -146,-12 -170,-6 Z" fill="url(#m-cotes)" stroke="#5b6066" stroke-width="1.2" opacity=".93"/>
    <g transform="translate(-74 -92)"><g id="m-trinquete">
      <path d="{rueda_dientes(47, 42, 72, .5)}" fill="#b9bec4" stroke="#6d7278" stroke-width=".6"/>
      <circle r="41" fill="url(#m-ola)"/>
      <circle r="30" fill="none" stroke="#c5c9ce" stroke-width="6" opacity=".6"/>
      <circle r="14" fill="#d9dcdf" stroke="#7d8288" stroke-width=".8"/>
      {tornillo(0, 0, 1.7, 20)}
    </g></g>

    <path d="M 4,-170 C 46,-170 82,-152 98,-128 C 80,-98 50,-84 18,-82 C 8,-108 4,-140 4,-170 Z" fill="url(#m-cotes)" stroke="#5b6066" stroke-width="1.2"/>
    <text class="m-grabado" font-size="7.5" fill="#4b5056" transform="translate(64 -100) rotate(-38)" text-anchor="middle">25 RUBÍES</text>

    <g transform="translate(36 -124)"><g id="m-cuarta">
      <path d="{rueda_dientes(25, 22, 60, .5)}" fill="url(#m-oro)" stroke="#6a4a1c" stroke-width=".5"/>
      <path d="{sector(6, 19, 8, 82)} {sector(6, 19, 98, 172)} {sector(6, 19, 188, 262)} {sector(6, 19, 278, 352)}" fill="#2a2016" opacity=".85"/>
    </g></g>
    {joya(36, -124, 1)}

    <g transform="translate(30 -40)"><g id="m-escape">
      <path d="{escape(15, 17)}" fill="#cfd3d7" stroke="#6d7278" stroke-width=".5"/>
      <path d="{sector(4, 9, 15, 105)} {sector(4, 9, 135, 225)} {sector(4, 9, 255, 345)}" fill="#2a2016" opacity=".8"/>
    </g></g>

    <g transform="translate(58 -50) rotate(-12) scale(.62)"><g id="m-ancora">
      <path d="M -30,-10 L 0,-3 L 24,-16 L 27,-12 L 3,3 L -29,-5 Z" fill="#cfd3d7" stroke="#6d7278" stroke-width=".6"/>
      <rect x="21" y="-19" width="5" height="4" fill="url(#m-rubi)" transform="rotate(-30 23 -17)"/>
      <circle r="3" fill="url(#m-rubi)"/>
    </g></g>

    <g transform="translate(106 -60) scale(.88)">
      <g id="m-espiral"><path d="{espiral(5, 27, 11)}" fill="none" stroke="#4a6fb8" stroke-width=".8" opacity=".9"/></g>
      <g id="m-volante">
        <circle r="38" fill="none" stroke="url(#m-oro)" stroke-width="6.5"/>
        <path d="{rayos(36, 5, 3, 3.2)}" fill="url(#m-oro)"/>
        {"".join(f'<circle cx="{f(41*math.cos(i*math.pi/5))}" cy="{f(41*math.sin(i*math.pi/5))}" r="2.2" fill="#d9b56e" stroke="#6a4a1c" stroke-width=".4"/>' for i in range(10))}
      </g>
    </g>
    <path d="M 172,-2 C 150,-14 130,-34 114,-52 C 106,-66 96,-66 96,-56 C 98,-46 120,-30 140,-4 C 150,10 160,24 172,30 Z" fill="url(#m-cotes)" stroke="#5b6066" stroke-width="1"/>
    {joya(106, -60, 1.2)}
    {joya(30, -40, .9)}{joya(-141, -46, .85)}
    {tornillo(-150, -20, 1)}{tornillo(-30, -140, 1, 40)}{tornillo(152, 6, 1, 15)}{tornillo(14, -150, 1, 80)}{tornillo(78, -136, .9, 30)}

    <g id="m-rotor">
      <path d="M -168,0 A 168 168 0 0 0 168,0 L 146,0 A 146 146 0 0 1 -146,0 Z" fill="url(#m-oro)" stroke="#5a3e14" stroke-width=".8"/>
      <path d="{rotor_cuerpo}" fill="url(#m-cotes)" fill-rule="evenodd" stroke="#53585e" stroke-width="1"/>
      <text class="m-grabado" font-size="10" letter-spacing="2" fill="#fff" opacity=".45" transform="translate(.5 .7)"><textPath href="#m-arco-rotor" startOffset="50%" text-anchor="middle">{NOMBRE} · AUTOMÁTICO</textPath></text>
      <text class="m-grabado" font-size="10" letter-spacing="2" fill="#41464c"><textPath href="#m-arco-rotor" startOffset="50%" text-anchor="middle">{NOMBRE} · AUTOMÁTICO</textPath></text>
      <circle r="22" fill="url(#m-oro)" stroke="#5a3e14" stroke-width=".8"/>
      <circle r="13" fill="url(#m-ola)"/>
      {tornillo(0, 0, 1.1, 10)}{tornillo(0, 17, .55, 50)}{tornillo(-15, 9, .55, 20)}{tornillo(15, 9, .55, 80)}
    </g>
  </g>

  <circle r="168" fill="url(#m-cristal)"/>
  <path d="M -120,-110 A 165 165 0 0 1 60,-155" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="5" stroke-linecap="round"/>
  <circle r="168" fill="none" stroke="#120d0a" stroke-width="3"/>
</svg>'''

dest = sys.argv[1]
html = open(dest, encoding="utf-8").read()
inicio, fin = "<!--MAQUINA-->", "<!--/MAQUINA-->"
a, b = html.index(inicio) + len(inicio), html.index(fin)
html = html[:a] + "\n" + svg + "\n" + html[b:]
open(dest, "w", encoding="utf-8", newline="").write(html)
print("ok", len(svg))
