
-- Solo para desarrollo: no uses estas cuentas en producción.

BEGIN;

INSERT INTO usuarios (
    id,
    nombre,
    apellidos,
    telefono,
    distrito,
    direccion,
    email,
    contrasena,
    rol,
    activo,
    terminos_aceptados_en,
    fecha_registro
)
VALUES
    (
        'b2cf065d-b9a8-47d8-824d-ae527e1e5164',
        'Cliente',
        'Demo',
        '+51987654321',
        'Ica',
        'Direccion de prueba',
        'cliente.demo@example.com',
        '$2a$10$gxE6KHEWai4WkGwHdhEN7.w9N8DaDjZA6SlrVdKBihLZH4WBmDaGW',
        'CLIENTE',
        TRUE,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        'ea2ce862-39aa-48f2-a4a0-5012c4ef6913',
        'Administrador',
        'Demo',
        '+51987654322',
        'Ica',
        'Direccion de prueba',
        'admin.demo@example.com',
        '$2a$10$PhzSZjgEd/HQI4/AXOyRk.QA94E/MeeDI7jX1bQR7SWsEDYVd31ii',
        'ADMINISTRADOR',
        TRUE,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    ),
    (
        '5f3c1a7e-2d4b-4c8e-9a61-7b0e3d2f9c14',
        'Operario',
        'Demo',
        '+51987654323',
        'Ica',
        'Direccion de prueba',
        'operario.demo@example.com',
        '$2a$10$OCYMzDtm1mh7aYju7noAxeZ/pAj6Fx8Bo1zVMDKXdgbhxY1aFYLYa',
        'OPERARIO',
        TRUE,
        CURRENT_TIMESTAMP,
        CURRENT_TIMESTAMP
    )
ON CONFLICT (email) DO UPDATE
SET nombre = EXCLUDED.nombre,
    apellidos = EXCLUDED.apellidos,
    telefono = EXCLUDED.telefono,
    distrito = EXCLUDED.distrito,
    direccion = EXCLUDED.direccion,
    contrasena = EXCLUDED.contrasena,
    rol = EXCLUDED.rol,
    activo = EXCLUDED.activo,
    terminos_aceptados_en = EXCLUDED.terminos_aceptados_en,
    fecha_registro = EXCLUDED.fecha_registro;

COMMIT;
