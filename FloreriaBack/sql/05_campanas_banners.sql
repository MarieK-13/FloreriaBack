-- Campañas con descuento y banners de la página de inicio. Requiere 03_productos.sql.
-- «Fin de mes florido» queda activa desde hace 3 días hasta dentro de 4; la de Navidad va del 10 al 24 de diciembre.

BEGIN;

-- Campañas
INSERT INTO campana (id, nombre, descripcion, fecha_inicio, fecha_fin, descuento_porcentaje, activa, imagen_url)
VALUES
    ('9e000000-0000-4000-8000-000000000001', 'Fin de mes florido', '10% en girasoles, margaritas, ramos primaverales y suculentas.', CURRENT_DATE - 3, CURRENT_DATE + 4, 10, TRUE, '/images/ramo-girasoles.svg'),
    ('9e000000-0000-4000-8000-000000000002', 'Navidad en flor', '20% en centros de mesa y arreglos para la cena navideña.', make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 12, 10), make_date(EXTRACT(YEAR FROM CURRENT_DATE)::int, 12, 24), 20, TRUE, '/images/ramo-rosas.svg');

INSERT INTO campana_producto (campana_id, producto_id)
VALUES
    ('9e000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000003'),
    ('9e000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000005'),
    ('9e000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000007'),
    ('9e000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000016'),
    ('9e000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000012'),
    ('9e000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000014');

-- Banners
INSERT INTO banner (id, titulo, subtitulo, imagen_url, enlace, orden, activo)
VALUES
    ('9d000000-0000-4000-8000-000000000001', 'Flores frescas para cada momento', 'Ramos, boxes y plantas preparados el mismo día en Ica.', '/images/ramo-rosas.svg', '/catalogo', 0, TRUE),
    ('9d000000-0000-4000-8000-000000000002', 'Fin de mes florido', '10% en girasoles, margaritas y suculentas por pocos días.', '/images/ramo-girasoles.svg', '/catalogo', 1, TRUE),
    ('9d000000-0000-4000-8000-000000000003', 'Recuerda tus fechas importantes', 'Guarda cumpleaños y aniversarios y te avisamos a tiempo.', '/images/ramo-rosas.svg', '/mis-fechas', 2, TRUE);

COMMIT;
