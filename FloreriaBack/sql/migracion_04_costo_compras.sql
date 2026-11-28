-- Agrega costo_total y lo completa en las entradas que ya tenían costo unitario. Se puede volver a ejecutar.
BEGIN;

ALTER TABLE movimiento_inventario ADD COLUMN IF NOT EXISTS costo_total numeric(12, 2);

UPDATE movimiento_inventario
SET costo_total = ROUND(costo_unitario * cantidad, 2)
WHERE costo_total IS NULL AND costo_unitario IS NOT NULL AND tipo = 'ENTRADA';

COMMIT;
