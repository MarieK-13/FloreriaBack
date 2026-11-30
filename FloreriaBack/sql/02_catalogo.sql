-- Categorías, colores y ocasiones que usan los productos y los filtros del catálogo.

BEGIN;

-- Categorías
INSERT INTO categoria (id, nombre, descripcion)
VALUES
    ('8f000000-0000-4000-8000-000000000001', 'Ramos', 'Ramos frescos preparados a mano.'),
    ('8f000000-0000-4000-8000-000000000002', 'Box florales', 'Arreglos florales en cajas de regalo.'),
    ('8f000000-0000-4000-8000-000000000003', 'Arreglos florales', 'Arreglos en florero, base o canasta para mesa y recepción.'),
    ('8f000000-0000-4000-8000-000000000004', 'Plantas', 'Plantas ornamentales para regalar o decorar.'),
    ('8f000000-0000-4000-8000-000000000005', 'Packs y combos', 'Flores acompañadas de chocolates, peluches o globos.'),
    ('8f000000-0000-4000-8000-000000000006', 'Condolencias', 'Lágrimas y coronas para acompañar en momentos difíciles.');

-- Colores
INSERT INTO color (id, nombre, hex)
VALUES
    ('8e000000-0000-4000-8000-000000000001', 'Rojo', '#C62828'),
    ('8e000000-0000-4000-8000-000000000002', 'Amarillo', '#F9A825'),
    ('8e000000-0000-4000-8000-000000000003', 'Pastel', '#F8BBD0'),
    ('8e000000-0000-4000-8000-000000000004', 'Morado', '#7B1FA2'),
    ('8e000000-0000-4000-8000-000000000005', 'Rosado', '#EC407A'),
    ('8e000000-0000-4000-8000-000000000006', 'Blanco', '#FFFFFF'),
    ('8e000000-0000-4000-8000-000000000007', 'Naranja', '#EF6C00'),
    ('8e000000-0000-4000-8000-000000000008', 'Lila', '#B39DDB'),
    ('8e000000-0000-4000-8000-000000000009', 'Mixto', '#A1887F');

-- Ocasiones (la foto se sube después desde Panel, Colores y ocasiones)
INSERT INTO ocasion (id, nombre, detalle)
VALUES
    ('8d000000-0000-4000-8000-000000000001', 'Aniversario', 'Todo el año'),
    ('8d000000-0000-4000-8000-000000000002', 'Cumpleaños', 'Todo el año'),
    ('8d000000-0000-4000-8000-000000000003', 'Agradecimiento', 'Todo el año'),
    ('8d000000-0000-4000-8000-000000000004', 'Amistad', 'Julio'),
    ('8d000000-0000-4000-8000-000000000005', 'Amor', 'Febrero'),
    ('8d000000-0000-4000-8000-000000000006', 'Graduaciones', 'Diciembre'),
    ('8d000000-0000-4000-8000-000000000007', 'Nacimiento', 'Todo el año'),
    ('8d000000-0000-4000-8000-000000000008', 'Condolencias', 'Todo el año'),
    ('8d000000-0000-4000-8000-000000000009', 'Día de la Madre', 'Mayo'),
    ('8d000000-0000-4000-8000-000000000010', 'Recuperación', 'Todo el año');

COMMIT;
