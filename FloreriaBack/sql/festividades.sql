
BEGIN;

INSERT INTO festividad (id, nombre, ocasion, descripcion, mes_inicio, dia_inicio, mes_fin, dia_fin, activa)
VALUES
    ('85000000-0000-4000-8000-000000000001', 'San Valentín', 'San Valentín', '15% de descuento en rosas rojas y boxes románticos', 2, 10, 2, 14, true),
    ('85000000-0000-4000-8000-000000000002', 'Día Internacional de la Mujer', 'Día de la Mujer', '15% de descuento en ramos y arreglos florales', 3, 6, 3, 8, true),
    ('85000000-0000-4000-8000-000000000003', 'Día de las Flores Amarillas', 'Flores Amarillas', '15% de descuento en ramos de girasoles y flores amarillas', 3, 19, 3, 21, true),
    ('85000000-0000-4000-8000-000000000004', 'Día de la Madre', 'Día de la Madre', '20% en girasoles y tulipanes', 5, 5, 5, 10, true),
    ('85000000-0000-4000-8000-000000000005', 'Día del Padre', 'Día del Padre', '15% en plantas ornamentales y boxes gourmet', 6, 12, 6, 16, true),
    ('85000000-0000-4000-8000-000000000006', 'Día del Maestro', 'Día del Maestro', '15% de descuento en arreglos para agradecer a los maestros', 7, 4, 7, 6, true),
    ('85000000-0000-4000-8000-000000000007', 'Día de la Amistad', 'Día de la Amistad', '15% de descuento en arreglos para compartir', 7, 28, 7, 30, true),
    ('85000000-0000-4000-8000-000000000008', 'Bienvenida Primavera', 'Primavera', '15% de descuento en arreglos primaverales', 9, 21, 9, 23, true),
    ('85000000-0000-4000-8000-000000000009', 'Día del Novio', 'Día del Novio', '15% de descuento en arreglos románticos para él', 10, 1, 10, 3, true),
    ('85000000-0000-4000-8000-000000000010', 'Temporada de Graduaciones', 'Graduaciones', '15% de descuento en ramos y bouquets para graduados', 12, 1, 12, 31, true),
    ('85000000-0000-4000-8000-000000000011', 'Navidad', 'Navidad', '20% en centros de mesa y arreglos navideños', 12, 15, 12, 24, true)
ON CONFLICT (nombre) DO UPDATE
SET ocasion = EXCLUDED.ocasion,
    descripcion = EXCLUDED.descripcion,
    mes_inicio = EXCLUDED.mes_inicio,
    dia_inicio = EXCLUDED.dia_inicio,
    mes_fin = EXCLUDED.mes_fin,
    dia_fin = EXCLUDED.dia_fin;

DELETE FROM festividad_items
WHERE festividad_id IN (SELECT id FROM festividad WHERE nombre IN ('San Valentín', 'Día Internacional de la Mujer', 'Día de las Flores Amarillas', 'Día de la Madre', 'Día del Padre', 'Día del Maestro', 'Día de la Amistad', 'Bienvenida Primavera', 'Día del Novio', 'Temporada de Graduaciones', 'Navidad'));

INSERT INTO festividad_items (festividad_id, orden, item)
SELECT f.id, v.orden, v.item
FROM (VALUES
    ('San Valentín', 0, 'Ramos de 12 y 24 rosas importadas'),
    ('San Valentín', 1, 'Boxes corazón con chocolates'),
    ('San Valentín', 2, 'Arreglos con tulipanes y peluche'),
    ('Día Internacional de la Mujer', 0, 'Ramos de rosas rosadas'),
    ('Día Internacional de la Mujer', 1, 'Arreglos de tulipanes'),
    ('Día Internacional de la Mujer', 2, 'Boxes florales personalizados'),
    ('Día de las Flores Amarillas', 0, 'Ramos de girasoles'),
    ('Día de las Flores Amarillas', 1, 'Boxes de flores amarillas'),
    ('Día de las Flores Amarillas', 2, 'Arreglos con rosas amarillas y margaritas'),
    ('Día de la Madre', 0, 'Girasoles de tallo largo'),
    ('Día de la Madre', 1, 'Tulipanes mixtos'),
    ('Día de la Madre', 2, 'Combos especiales para mamá'),
    ('Día del Padre', 0, 'Bonsáis y plantas de escritorio'),
    ('Día del Padre', 1, 'Boxes con café y detalles'),
    ('Día del Padre', 2, 'Arreglos sobrios de temporada'),
    ('Día del Maestro', 0, 'Bouquets de girasoles'),
    ('Día del Maestro', 1, 'Ramos de flores mixtas'),
    ('Día del Maestro', 2, 'Boxes de flores y chocolates'),
    ('Día de la Amistad', 0, 'Ramos de flores coloridas'),
    ('Día de la Amistad', 1, 'Mini bouquets para amigas'),
    ('Día de la Amistad', 2, 'Boxes de amistad'),
    ('Bienvenida Primavera', 0, 'Ramos de gerberas'),
    ('Bienvenida Primavera', 1, 'Arreglos de margaritas'),
    ('Bienvenida Primavera', 2, 'Bouquets de flores variadas'),
    ('Día del Novio', 0, 'Ramos de rosas rojas'),
    ('Día del Novio', 1, 'Boxes con chocolates y peluches'),
    ('Día del Novio', 2, 'Arreglos personalizados para novio'),
    ('Temporada de Graduaciones', 0, 'Ramos de rosas y girasoles'),
    ('Temporada de Graduaciones', 1, 'Bouquets de felicitaciones'),
    ('Temporada de Graduaciones', 2, 'Arreglos personalizados para graduados'),
    ('Navidad', 0, 'Centros de mesa con velas'),
    ('Navidad', 1, 'Rosas rojas y follaje invernal'),
    ('Navidad', 2, 'Canastas florales de regalo')
) AS v(nombre, orden, item)
JOIN festividad f ON f.nombre = v.nombre;

INSERT INTO ocasion (id, nombre)
SELECT gen_random_uuid(), f.ocasion
FROM festividad f
WHERE f.ocasion IS NOT NULL
ON CONFLICT (nombre) DO NOTHING;

COMMIT;
