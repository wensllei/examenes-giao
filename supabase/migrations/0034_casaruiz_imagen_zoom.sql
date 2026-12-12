-- ============================================================================
-- Casa Ruiz — acercamiento de la foto de portada. Algunas fotos (ej. Flor de
-- Jamaica, tomada vertical con mucho espacio en blanco alrededor) se ven
-- "flotando" más chicas dentro del cuadro cuadrado de las tarjetas que
-- fotos ya recortadas de cerca. En vez de exigir que cada foto venga
-- perfectamente encuadrada, el admin puede compensarlo con un acercamiento
-- (zoom) por producto — el tamaño de la tarjeta nunca cambia, solo qué
-- tanto de la foto se ve dentro del mismo cuadro fijo.
-- ============================================================================

alter table public.casaruiz_productos
  add column imagen_zoom numeric not null default 1
    check (imagen_zoom >= 1 and imagen_zoom <= 3);

comment on column public.casaruiz_productos.imagen_zoom is
  'Factor de acercamiento de la foto de portada (1 = normal, hasta 3 = más cerca) dentro del cuadro cuadrado de las tarjetas — no cambia el tamaño de la tarjeta, solo qué tanto se ve de la foto.';
