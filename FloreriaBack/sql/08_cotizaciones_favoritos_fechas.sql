-- Cotizaciones, favoritos y fechas importantes de los clientes. Requiere 01 y 03.

BEGIN;

-- Cotizaciones
INSERT INTO cotizaciones (id, fecha_creacion, total, usuario_id, mensaje_cliente, presupuesto, estado)
VALUES
    ('98000000-0000-4000-8000-000000000001', (CURRENT_DATE - 25) + TIME '10:40', 549.50, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), 'Arreglos para el aniversario de la empresa.', 600.00, 'CANCELADA'),
    ('98000000-0000-4000-8000-000000000002', (CURRENT_DATE - 15) + TIME '12:15', 679.40, (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), 'Flores para la ceremonia de graduación de mi promoción.', 900.00, 'PROCESADA'),
    ('98000000-0000-4000-8000-000000000003', (CURRENT_DATE - 2) + TIME '19:05', 599.40, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), 'Decoración floral para un baby shower de 30 personas.', 700.00, 'PENDIENTE');

INSERT INTO items_cotizacion (id, cotizacion_id, producto_id, producto_nombre, cantidad, precio_unitario, subtotal)
VALUES
    ('99000000-0000-4000-8000-000000000001', '98000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000012', 'Arreglo Elegancia en florero', 2, 139.90, 279.80),
    ('99000000-0000-4000-8000-000000000002', '98000000-0000-4000-8000-000000000001', '91000000-0000-4000-8000-000000000014', 'Centro de mesa de temporada', 3, 89.90, 269.70),
    ('99000000-0000-4000-8000-000000000003', '98000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000006', 'Ramo de rosas blancas y lisianthus', 4, 99.90, 399.60),
    ('99000000-0000-4000-8000-000000000004', '98000000-0000-4000-8000-000000000002', '91000000-0000-4000-8000-000000000023', 'Pack Graduación', 2, 139.90, 279.80),
    ('99000000-0000-4000-8000-000000000005', '98000000-0000-4000-8000-000000000003', '91000000-0000-4000-8000-000000000013', 'Canasta de bienvenida al bebé', 2, 119.90, 239.80),
    ('99000000-0000-4000-8000-000000000006', '98000000-0000-4000-8000-000000000003', '91000000-0000-4000-8000-000000000014', 'Centro de mesa de temporada', 4, 89.90, 359.60);

-- Favoritos
INSERT INTO favoritos (id, usuario_id, producto_id, fecha_creacion)
VALUES
    ('9b000000-0000-4000-8000-000000000001', (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), '91000000-0000-4000-8000-000000000002', (CURRENT_DATE - 30) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000002', (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), '91000000-0000-4000-8000-000000000010', (CURRENT_DATE - 12) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000003', (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), '91000000-0000-4000-8000-000000000009', (CURRENT_DATE - 31) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000004', (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), '91000000-0000-4000-8000-000000000015', (CURRENT_DATE - 4) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000005', (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), '91000000-0000-4000-8000-000000000003', (CURRENT_DATE - 33) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000006', (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), '91000000-0000-4000-8000-000000000020', (CURRENT_DATE - 25) + TIME '20:00'),
    ('9b000000-0000-4000-8000-000000000007', (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), '91000000-0000-4000-8000-000000000013', (CURRENT_DATE - 9) + TIME '20:00');

-- Fechas importantes (el aviso llega los días indicados antes de cada fecha)
INSERT INTO fechas_importantes (id, ocasion, persona, fecha, dias_anticipacion, usuario_id, fecha_creacion)
VALUES
    ('9c000000-0000-4000-8000-000000000001', 'Aniversario', 'Andrés', DATE '2023-10-24', 7, (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), (CURRENT_DATE - 50) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000002', 'Cumpleaños', 'Mamá Rosa', DATE '1968-12-14', 5, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), (CURRENT_DATE - 40) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000003', 'Día del Maestro', 'Profesoras del colegio', DATE '2026-07-06', 3, (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), (CURRENT_DATE - 35) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000004', 'Cumpleaños', 'Abuelita Carmen', DATE '1950-12-02', 3, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), (CURRENT_DATE - 30) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000005', 'Aniversario', 'Gabriel', DATE '2021-02-14', 10, (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), (CURRENT_DATE - 26) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000006', 'Graduación', 'Lucero', DATE '2026-12-18', 7, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), (CURRENT_DATE - 19) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000007', 'Cumpleaños', 'Fernando', DATE '1997-01-09', 7, (SELECT id FROM usuarios WHERE email = 'valeria.mendoza@example.com'), (CURRENT_DATE - 13) + TIME '21:00'),
    ('9c000000-0000-4000-8000-000000000008', 'Cumpleaños', 'Mateo (hermano)', DATE '2004-11-22', 2, (SELECT id FROM usuarios WHERE email = 'diego.ramirez@example.com'), (CURRENT_DATE - 6) + TIME '21:00');

COMMIT;
