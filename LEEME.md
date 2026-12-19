# Relojes Vintage Salta: web y panel

Sitio estático (HTML, CSS y JS sin compilar) con Supabase como base. No paga hosting ni mensualidad: el sitio va en un hosting estático gratuito y la base en el plan gratis de Supabase.

| Archivo | Qué es |
|---|---|
| `index.html` | La web pública: portada con el Omega Seamaster y sus agujas en hora, vitrina, referencias y clientes (desplegables), formas de pago, "vendé tu reloj" y contacto |
| `panel.html` | El panel de Ignacio para el celular: cargar piezas con fotos y marcarlas disponible, reservada o vendida; y sumar, ordenar o quitar fotos de referencias y clientes |
| `js/config.js` | Datos del negocio y las dos claves de Supabase |
| `js/stock-inicial.js` | Las 20 piezas tomadas de su Instagram (16/12/2026) |
| `js/comunidad-inicial.js` | Las 10 referencias y 5 fotos de clientes de arranque, recortadas de sus historias destacadas (`img/comunidad/`) |
| `supabase/esquema.sql` | Tabla, seguridad, carpeta de fotos y carga inicial |

## Cómo funciona sin la base

Mientras `supabaseUrl` y `supabaseAnonKey` estén vacíos en `js/config.js`, la web muestra el stock de `js/stock-inicial.js` y el panel funciona en **modo prueba**: guarda solo en el navegador donde se usa. Sirve para mostrarlo, no para producción.

## Ponerlo en producción

Todo va **a nombre de Ignacio**: así la vitrina es suya y no depende de nadie más. Usar siempre el mismo mail suyo.

**Estado (19/12/2026):** los pasos 1 a 8 están hechos. Proyecto `relojes-vintage-salta` en São Paulo, cuenta `relojesvintagesalta@gmail.com`, y ese mismo mail es el usuario editor del panel. Falta el paso 9.

1. **Cuenta de Supabase:** Ignacio (o vos con él al lado) crea la cuenta en supabase.com con su mail y su contraseña, y después un proyecto nuevo: nombre `relojes-vintage-salta`, región *South America (São Paulo)*, plan gratis. La contraseña de la base la genera Supabase: guardarla en un lugar seguro de Ignacio.
2. **Armar la base:** en *SQL Editor > New query* pegar todo `supabase/esquema.sql` y tocar *Run*. Crea las tablas, la seguridad, la carpeta de fotos y carga los 20 relojes y las 15 fotos de referencias y clientes. Se puede volver a correr sin duplicar nada.
3. **Usuario del panel:** en *Authentication > Users > Add user > Create new user*, poner el mail de Ignacio y una contraseña que elija él, y tildar *Auto Confirm User*. Después, en *SQL Editor*, correr la última línea del esquema (la 7) con su mail, sin las dos rayas del principio. Eso le da permiso de editar.
4. **Que nadie más se pueda crear cuenta:** en *Authentication > Sign In / Providers > Email*, desactivar *Allow new users to sign up*.
5. **Mail de "me olvidé la contraseña":** en *Authentication > URL Configuration*, poner en *Site URL* la dirección del panel (por ejemplo `https://relojesvintagesalta.com.ar/panel.html`) y sumarla también en *Redirect URLs*. El mail de recuperación solo le llega a quien es dueño del proyecto: por eso la cuenta tiene que ser con el mail de Ignacio.
6. **Conectar la web:** en *Project Settings > API Keys* copiar la *Project URL* y la clave *anon public* (o *publishable*) a `js/config.js`. Esa clave es pública por diseño: la seguridad la dan las reglas del esquema. **Nunca** poner la clave *service_role* (o *secret*) en la web.
7. **Despertador:** el archivo `.github/workflows/mantener-base.yml` consulta la base cada 3 días para que el plan gratis no la pause. Funciona solo una vez que `js/config.js` tiene las claves. Se puede probar a mano en GitHub > *Actions* > *Mantener la base despierta* > *Run workflow*.
8. **Probar:** entrar a `panel.html` con el mail y la contraseña de Ignacio, cargar un reloj de prueba con dos fotos, verlo en la web desde otro celular y borrarlo.
9. **Hosting y dominio:** hoy está en GitHub Pages, que no está pensado para sitios comerciales. Para la entrega, pasarlo a Cloudflare Pages (gratis, sin vencimiento) en una cuenta con el mail de Ignacio, y comprar el dominio (por ejemplo `relojesvintagesalta.com.ar` en NIC Argentina) **a nombre de Ignacio**. Con el dominio propio: cambiar el `<base href>` de `404.html` a `/`; en `index.html`, cambiar la dirección de `og:url`, `og:image` y `canonical`; en Supabase, actualizar la *Site URL* y las *Redirect URLs* del paso 5, y sumar `Sitemap:` a `robots.txt`.

## Para tener en cuenta

- **Plan gratis de Supabase:** pausa los proyectos que pasan una semana sin actividad; el despertador del paso 7 lo evita. Si igual se pausa, se reactiva desde supabase.com con *Restore*. Revisar las condiciones vigentes antes de entregar.
- **Fotos borradas:** cuando Ignacio borra un reloj o una foto, el archivo queda guardado en la carpeta de Supabase. El plan gratis trae 1 GB, que con fotos achicadas alcanza para miles.
- **Fotos:** el panel las achica a 870 × 990 antes de subirlas, así entran cientos en el espacio gratis.
- **WhatsApp:** +54 9 387 521-9772, confirmado por Ignacio.
