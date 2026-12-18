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

## Ponerlo en producción (unos 20 minutos)

1. **Base:** crear un proyecto gratis en supabase.com. En *SQL Editor* pegar todo `supabase/esquema.sql` y tocar *Run*.
2. **Usuario de Ignacio:** en *Authentication > Users > Add user*, crear su usuario con mail y contraseña (tildar *Auto Confirm User*). Después correr en *SQL Editor* la última línea del esquema con su mail, para darle permiso de editar.
3. **Cerrar registros:** en *Authentication > Sign In / Providers*, desactivar *Allow new users to sign up*. Así nadie más puede crearse una cuenta.
4. **Claves:** en *Project Settings > API* copiar la *Project URL* y la clave *anon public* a `js/config.js`. La clave anon es pública por diseño: la seguridad la dan las reglas del esquema.
5. **Publicar:** hoy está en GitHub Pages (ver `PLANTILLA.md`). También sirve Vercel, Netlify o Cloudflare Pages, todos gratis. Con dominio propio, cambiar el `<base href>` de `404.html` a `/`. Para usar `404.html` como página de error, en Vercel y Netlify alcanza con que esté en la raíz.
6. **Dominio:** comprar `relojesvintagesalta.com.ar` (o el que elija) en NIC Argentina **a nombre de Ignacio** y apuntarlo al hosting. Después sumar en `index.html` la etiqueta `<link rel="canonical">` y la imagen `og:image` con la dirección definitiva.

## Para tener en cuenta

- **Plan gratis de Supabase:** hasta donde sabemos, pausa los proyectos que pasan una semana sin actividad. Con visitas diarias no debería pasar; si pasa, se reactiva desde el panel de Supabase. Revisar las condiciones vigentes antes de entregar.
- **Fotos:** el panel las achica a 870 × 990 antes de subirlas, así entran cientos en el espacio gratis.
- **WhatsApp:** +54 9 387 521-9772, confirmado por Ignacio.
