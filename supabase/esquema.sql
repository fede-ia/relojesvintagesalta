-- Relojes Vintage Salta: base de la vitrina.
-- Pegalo entero en Supabase > SQL Editor > New query y tocá Run. 
-- Se puede volver a correr sin duplicar nada.

-- 1. Piezas
create table if not exists public.piezas (
  id          uuid primary key default gen_random_uuid(),
  marca       text not null,
  modelo      text not null,
  movimiento  text not null check (movimiento in ('Automático', 'Cuerda manual', 'Cuarzo')),
  origen      text not null check (origen in ('Suizo', 'Japonés', 'Otro')),
  caja        text,
  calibre     text,
  precio      numeric(12,2) not null check (precio >= 0),
  moneda      text not null default 'USD' check (moneda in ('USD', 'ARS')),
  estado      text not null default 'disponible' check (estado in ('disponible', 'reservado', 'vendido')),
  detalles    text[] not null default '{}',
  foto_url    text,                          -- portada (la primera de fotos)
  fotos       text[] not null default '{}',  -- todas las fotos, en orden
  orden       bigint not null default extract(epoch from now())::bigint,
  creado      timestamptz not null default now(),
  actualizado timestamptz not null default now()
);

create or replace function public.tocar_actualizado() returns trigger language plpgsql as $$
begin new.actualizado := now(); return new; end $$;
drop trigger if exists piezas_actualizado on public.piezas;
-- Si la tabla ya existía de una versión anterior, sumarle la columna de fotos.
alter table public.piezas add column if not exists fotos text[] not null default '{}';

create trigger piezas_actualizado before update on public.piezas for each row execute function public.tocar_actualizado();

-- 2. Quién puede editar: solo los mails cargados en esta tabla
create table if not exists public.editores (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.editores enable row level security;

create or replace function public.es_editor() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.editores where user_id = auth.uid());
$$;

-- 3. Seguridad: cualquiera mira la vitrina, solo un editor la cambia
alter table public.piezas enable row level security;
drop policy if exists "vitrina publica" on public.piezas;
drop policy if exists "editor carga" on public.piezas;
drop policy if exists "editor cambia" on public.piezas;
drop policy if exists "editor borra" on public.piezas;
create policy "vitrina publica" on public.piezas for select using (true);
create policy "editor carga"    on public.piezas for insert to authenticated with check (public.es_editor());
create policy "editor cambia"   on public.piezas for update to authenticated using (public.es_editor()) with check (public.es_editor());
create policy "editor borra"    on public.piezas for delete to authenticated using (public.es_editor());

-- 4. Fotos: carpeta pública para mirar, solo un editor sube o borra
insert into storage.buckets (id, name, public) values ('piezas', 'piezas', true) on conflict (id) do nothing;
drop policy if exists "fotos editor sube" on storage.objects;
drop policy if exists "fotos editor cambia" on storage.objects;
drop policy if exists "fotos editor borra" on storage.objects;
drop policy if exists "fotos editor ve" on storage.objects;
create policy "fotos editor sube"   on storage.objects for insert to authenticated with check (bucket_id = 'piezas' and public.es_editor());
create policy "fotos editor cambia" on storage.objects for update to authenticated using (bucket_id = 'piezas' and public.es_editor());
create policy "fotos editor borra"  on storage.objects for delete to authenticated using (bucket_id = 'piezas' and public.es_editor());
create policy "fotos editor ve"     on storage.objects for select to authenticated using (bucket_id = 'piezas' and public.es_editor());  -- sin esto no se pueden borrar fotos

-- 5. Stock de arranque (fotos servidas desde la web, carpeta img/piezas)
insert into public.piezas (marca, modelo, movimiento, origen, caja, calibre, precio, moneda, estado, detalles, foto_url, orden)
select * from (values
  ('TAG Heuer', 'Carrera Calibre 16 · Edición Juan Manuel Fangio', 'Automático', 'Suizo', '41 mm', 'Calibre 16', 2200, 'USD', 'disponible', array['Cronógrafo', 'Cristal de zafiro', 'Maquinaria a la vista', 'Con su estuche y manuales']::text[], 'img/piezas/r18.webp', 20),
  ('Tissot', 'PRX Powermatic 80 · dial Tiffany', 'Automático', 'Suizo', '40 mm', 'Powermatic 80', 970, 'USD', 'disponible', array['Maquinaria a la vista', 'Cristal de zafiro', 'Con su estuche y manuales']::text[], 'img/piezas/r17.webp', 19),
  ('Omega', 'Seamaster automático', 'Automático', 'Suizo', '35 mm', 'Calibre 552', 570, 'USD', 'vendido', array['Enchapado en oro', 'Corona sellada', 'Con servicio']::text[], 'img/piezas/r19.webp', 18),
  ('Rado', 'Clásico cuerda manual', 'Cuerda manual', 'Suizo', '34 mm', null, 450000, 'ARS', 'vendido', array['Caja enchapada en oro', 'Con servicio', 'Modelo unisex']::text[], 'img/piezas/r00.webp', 17),
  ('Aetos', 'Genève 17 rubíes', 'Cuerda manual', 'Suizo', '36 mm', null, 150, 'USD', 'disponible', array['Enchapado en oro', 'Estado NOS (new old stock)', 'Small seconds', 'De colección']::text[], 'img/piezas/r01.webp', 16),
  ('Longines', 'Small seconds', 'Cuerda manual', 'Suizo', '35 mm', null, 350, 'USD', 'vendido', array['Con servicio', 'Pieza suiza']::text[], 'img/piezas/r02.webp', 15),
  ('Luminox', 'Navy SEALs', 'Cuarzo', 'Suizo', '43 mm', null, 300, 'USD', 'vendido', array['Cristal reforzado', 'Bisel giratorio', 'Corona a rosca']::text[], 'img/piezas/r03.webp', 14),
  ('Seiko', 'Dolce tipo Tank', 'Cuarzo', 'Japonés', '25 × 33 mm', null, 290, 'USD', 'vendido', array['Pieza de los años 80', 'Malla de cuero genuino']::text[], 'img/piezas/r04.webp', 13),
  ('Tissot', 'Supersport Chrono', 'Cuarzo', 'Suizo', '45 mm', null, 500, 'USD', 'disponible', array['Cristal de zafiro', 'Full set, todo original', 'Bisel fijo con escala taquimétrica']::text[], 'img/piezas/r05.webp', 12),
  ('Hamilton', 'Khaki Air Race GMT', 'Automático', 'Suizo', '42 mm', null, 550, 'USD', 'vendido', array['Triple corona enroscada', 'Función GMT', 'Maquinaria a la vista', 'Malla de cuero genuino']::text[], 'img/piezas/r06.webp', 11),
  ('Longines', 'Présence', 'Cuarzo', 'Suizo', '34 mm', null, 350, 'USD', 'disponible', array['Cristal de zafiro', 'Corona sellada', 'Hebilla original', 'Full set: estuche, tarjeta y manuales']::text[], 'img/piezas/r07.webp', 10),
  ('Favre-Leuba', 'Daymatic', 'Automático', 'Suizo', '36 mm', null, 350, 'USD', 'vendido', array['Calendario de pase rápido', 'Todo original', 'Con servicio reciente', 'Muy difícil de ver en Argentina']::text[], 'img/piezas/r08.webp', 9),
  ('Orient', 'Calendario perpetuo', 'Automático', 'Japonés', '42 mm', null, 200, 'USD', 'disponible', array['27 rubíes', 'Con servicio reciente', 'Pieza de colección']::text[], 'img/piezas/r09.webp', 8),
  ('Hamilton', 'Khaki Navy GMT', 'Automático', 'Suizo', '42 mm', null, 550, 'USD', 'vendido', array['Cristal de zafiro', 'Triple corona a rosca', 'Bisel giratorio interno']::text[], 'img/piezas/r10.webp', 7),
  ('Tissot', 'Quadrato Chronograph', 'Cuarzo', 'Suizo', '39 mm', null, 350, 'USD', 'vendido', array['Cristal de zafiro', 'Dial con subesferas']::text[], 'img/piezas/r11.webp', 6),
  ('Seiko', '5 Sports', 'Automático', 'Japonés', '40 mm', null, 350, 'USD', 'disponible', array['Doble calendario de pase rápido', 'Bisel giratorio', 'Maquinaria a la vista', 'Todo original, con estuche']::text[], 'img/piezas/r12.webp', 5),
  ('TAG Heuer', 'Formula 1', 'Cuarzo', 'Suizo', '43 mm', null, 700, 'USD', 'vendido', array['Cristal de zafiro', 'Bisel giratorio', 'Corona a rosca']::text[], 'img/piezas/r13.webp', 4),
  ('Timex', 'Triple calendario · fase lunar', 'Cuarzo', 'Otro', '34 mm', null, 150, 'USD', 'vendido', array['Años 90', 'Triple calendario', 'Fase lunar']::text[], 'img/piezas/r14.webp', 3),
  ('Tissot', 'Gentleman Quartz', 'Cuarzo', 'Suizo', '40 mm', null, 300, 'USD', 'vendido', array['Todo original', 'Cristal de zafiro']::text[], 'img/piezas/r15.webp', 2),
  ('Luminox', 'Leatherback Sea Turtle Giant', 'Cuarzo', 'Suizo', '44 mm', 'Ronda (suizo)', 300, 'USD', 'vendido', array['Bisel giratorio', 'Todo original con estuche']::text[], 'img/piezas/r16.webp', 1)
) as v(marca, modelo, movimiento, origen, caja, calibre, precio, moneda, estado, detalles, foto_url, orden)
where not exists (select 1 from public.piezas);
update public.piezas set fotos = array[foto_url] where foto_url is not null and fotos = '{}';

-- 6. Referencias y clientes: fotos con un texto corto, que el editor suma y ordena desde el panel
create table if not exists public.comunidad (
  id       uuid primary key default gen_random_uuid(),
  seccion  text not null check (seccion in ('referencia', 'cliente')),
  foto_url text not null,
  texto    text,
  orden    bigint not null default (extract(epoch from now()) * 1000)::bigint,
  creado   timestamptz not null default now()
);
alter table public.comunidad enable row level security;
drop policy if exists "comunidad publica" on public.comunidad;
drop policy if exists "comunidad editor carga" on public.comunidad;
drop policy if exists "comunidad editor cambia" on public.comunidad;
drop policy if exists "comunidad editor borra" on public.comunidad;
create policy "comunidad publica"       on public.comunidad for select using (true);
create policy "comunidad editor carga"  on public.comunidad for insert to authenticated with check (public.es_editor());
create policy "comunidad editor cambia" on public.comunidad for update to authenticated using (public.es_editor()) with check (public.es_editor());
create policy "comunidad editor borra"  on public.comunidad for delete to authenticated using (public.es_editor());

-- Las de arranque (capturas de las historias destacadas), solo si la tabla está vacía
insert into public.comunidad (seccion, foto_url, texto, orden)
select * from (values
  ('referencia', 'img/comunidad/r01.webp', '“Estos dos más el Omega le regalé a mi hermana”', 100),
  ('referencia', 'img/comunidad/r02.webp', '“Llegó la máquina. Hermoso reloj”', 99),
  ('referencia', 'img/comunidad/r03.webp', '“Ya llegó el reloj… muy bueno el Seiko, tremendo”', 98),
  ('referencia', 'img/comunidad/r04.webp', 'Mariana: “Hermoso, justo a medida para mi muñeca”', 97),
  ('referencia', 'img/comunidad/r05.webp', 'Damián: “Llegó el Tissot a Ushuaia… está excelente”', 96),
  ('referencia', 'img/comunidad/r06.webp', 'Sebastián: “Recibido, hermoso”', 95),
  ('referencia', 'img/comunidad/r07.webp', 'De Salta a Ushuaia: Damián volvió a confiar', 94),
  ('referencia', 'img/comunidad/r08.webp', '“Está hermoso el reloj”', 93),
  ('referencia', 'img/comunidad/r09.webp', '“Me llegó el reloj. Es hermoso”', 92),
  ('referencia', 'img/comunidad/r10.webp', '“Hermoso el Orient”', 91),
  ('cliente', 'img/comunidad/c01.webp', 'Sergio volvió a comprar: se llevó un Victorinox', 90),
  ('cliente', 'img/comunidad/c02.webp', 'Gabriel se lleva una pieza suiza', 89),
  ('cliente', 'img/comunidad/c03.webp', 'Román se llevó un Orient automático nuevo, full set', 88),
  ('cliente', 'img/comunidad/c04.webp', 'Clientes que nos eligen y se van conformes', 87),
  ('cliente', 'img/comunidad/c05.webp', 'Operaciones de última hora', 86)
) as v(seccion, foto_url, texto, orden)
where not exists (select 1 from public.comunidad);

-- 6c. Quiénes somos: una sola fila con las fotos, el texto y la firma, que el editor cambia desde el panel.
--     Mientras no tenga foto ni texto, la sección no aparece en la web.
create table if not exists public.nosotros (
  id          int primary key default 1 check (id = 1),
  fotos       text[] not null default '{}',
  texto       text,
  firma       text,
  actualizado timestamptz not null default now()
);
alter table public.nosotros enable row level security;
drop policy if exists "nosotros publico" on public.nosotros;
drop policy if exists "nosotros editor carga" on public.nosotros;
drop policy if exists "nosotros editor cambia" on public.nosotros;
create policy "nosotros publico"       on public.nosotros for select using (true);
create policy "nosotros editor carga"  on public.nosotros for insert to authenticated with check (public.es_editor());
create policy "nosotros editor cambia" on public.nosotros for update to authenticated using (public.es_editor()) with check (public.es_editor());
grant select on public.nosotros to anon, authenticated;
grant insert, update on public.nosotros to authenticated;

-- 6d. Pagos y contacto: una sola fila que el editor cambia desde el panel.
--     Si un dato está vacío, la web usa el de js/config.js.
create table if not exists public.ajustes (
  id          int primary key default 1 check (id = 1),
  medios      text[],
  nota_pago   text,
  whatsapp    text check (whatsapp is null or whatsapp ~ '^549[0-9]{10}$'),
  instagram   text,
  direccion   text,
  referencia  text,
  actualizado timestamptz not null default now()
);
alter table public.ajustes enable row level security;
drop policy if exists "ajustes publico" on public.ajustes;
drop policy if exists "ajustes editor carga" on public.ajustes;
drop policy if exists "ajustes editor cambia" on public.ajustes;
create policy "ajustes publico"       on public.ajustes for select using (true);
create policy "ajustes editor carga"  on public.ajustes for insert to authenticated with check (public.es_editor());
create policy "ajustes editor cambia" on public.ajustes for update to authenticated using (public.es_editor()) with check (public.es_editor());
grant select on public.ajustes to anon, authenticated;
grant insert, update on public.ajustes to authenticated;

-- 6b. Permisos de la API (por si el proyecto no los da solo). La seguridad real la ponen las reglas de arriba.
grant usage on schema public to anon, authenticated;
grant select on public.piezas, public.comunidad to anon, authenticated;
grant insert, update, delete on public.piezas, public.comunidad to authenticated;
grant execute on function public.es_editor() to anon, authenticated;

-- 7. Permiso de Ignacio para editar. Primero creá su usuario en Authentication > Users > Add user
--    (tildá Auto Confirm User). Después cambiá el mail de abajo por el suyo y corré SOLO esta línea:
-- insert into public.editores (user_id) select id from auth.users where email = 'MAIL_DE_IGNACIO' on conflict do nothing;
