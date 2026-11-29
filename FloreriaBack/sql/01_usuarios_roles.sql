-- Cuentas del sistema: el administrador y dos cuentas por cada rol.

BEGIN;

-- Administrador
INSERT INTO usuarios (id, nombre, apellidos, telefono, distrito, direccion, email, contrasena, rol, activo,
                      terminos_aceptados_en, fecha_registro)
VALUES
    (gen_random_uuid(), 'Administrador', NULL, NULL, NULL, NULL, 'testerues5@gmail.com', '$2a$10$PhzSZjgEd/HQI4/AXOyRk.QA94E/MeeDI7jX1bQR7SWsEDYVd31ii', 'ADMINISTRADOR', TRUE, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT (email) DO NOTHING;

-- Operarios
INSERT INTO usuarios (id, nombre, apellidos, telefono, distrito, direccion, email, contrasena, rol, activo,
                      terminos_aceptados_en, fecha_registro)
VALUES
    (gen_random_uuid(), 'Carlos', 'Huamán Pérez', '+51945318206', 'Parcona', 'Jr. Los Pinos 155', 'carlos.huaman@floriasmart.pe', '$2a$10$LN37Jl4R.iCsikeuonJVqePYjS5cu5pjkInONP.aJi8R9Gp4m3tg6', 'OPERARIO', TRUE, (CURRENT_DATE - 110) + TIME '11:00', (CURRENT_DATE - 110) + TIME '11:00'),
    (gen_random_uuid(), 'Andrea', 'Salazar Medina', '+51978403512', 'La Tinguiña', 'Calle Ayacucho 230', 'andrea.salazar@floriasmart.pe', '$2a$10$LN37Jl4R.iCsikeuonJVqePYjS5cu5pjkInONP.aJi8R9Gp4m3tg6', 'OPERARIO', TRUE, (CURRENT_DATE - 75) + TIME '11:00', (CURRENT_DATE - 75) + TIME '11:00');

-- Clientes
INSERT INTO usuarios (id, nombre, apellidos, telefono, distrito, direccion, email, contrasena, rol, activo,
                      terminos_aceptados_en, fecha_registro)
VALUES
    (gen_random_uuid(), 'Valeria', 'Mendoza Ccori', '+51962875130', 'Ica', 'Urb. San Isidro Mz. C Lt. 8', 'valeria.mendoza@example.com', '$2a$10$iXbRGrhtFA2/kogicaTSKei08qwxc7Cw.SSPsXflODid707flR9iC', 'CLIENTE', TRUE, (CURRENT_DATE - 52) + TIME '11:00', (CURRENT_DATE - 52) + TIME '11:00'),
    (gen_random_uuid(), 'Diego', 'Ramírez Cárdenas', '+51991452087', 'Parcona', 'Av. Túpac Amaru 1020', 'diego.ramirez@example.com', '$2a$10$iXbRGrhtFA2/kogicaTSKei08qwxc7Cw.SSPsXflODid707flR9iC', 'CLIENTE', TRUE, (CURRENT_DATE - 12) + TIME '11:00', (CURRENT_DATE - 12) + TIME '11:00');

COMMIT;
