-- ============================================================================
-- SOBRAO VAPE STORE — Limpieza manual de datos transaccionales
-- ============================================================================
-- DESTRUCTIVO E IRREVERSIBLE: ejecuta este archivo únicamente después de
-- exportar un respaldo de la base de datos.
--
-- Conserva: usuarios y perfiles, proveedores, catálogo, variantes, inventario,
-- cantidades, imágenes, combos, compras, promociones, cupones y configuración.
--
-- Elimina: carritos, reservas de stock, pedidos, pagos, comprobantes en BD,
-- facturas, envíos, ítems de pedido, redenciones de cupones y notificaciones
-- relacionadas con pedidos.
--
-- NOTA SOBRE STORAGE:
-- Elimina tambiÃ©n los XML, CDR y PDF histÃ³ricos del bucket `sunat-documents`.
-- Los archivos físicos de comprobantes no se eliminan con SQL. Tras ejecutar
-- este script, elimina manualmente el prefijo `payments/` del bucket
-- `payment-proofs` en Supabase Storage si también deseas borrar esos archivos.

begin;

-- Verificación previa: guarda estos conteos en caso necesites auditar la limpieza.
select 'carts' as table_name, count(*) as row_count from public.carts
union all select 'cart_items', count(*) from public.cart_items
union all select 'stock_reservations', count(*) from public.stock_reservations
union all select 'orders', count(*) from public.orders
union all select 'order_items', count(*) from public.order_items
union all select 'payments', count(*) from public.payments
union all select 'invoices', count(*) from public.invoices
union all select 'invoice_items', count(*) from public.invoice_items
union all select 'sunat_summaries', count(*) from public.sunat_summaries
union all select 'sunat_events', count(*) from public.sunat_events
union all select 'shipments', count(*) from public.shipments
union all select 'coupon_redemptions', count(*) from public.coupon_redemptions
order by table_name;

-- Se incluyen todas las tablas con claves foráneas entre carritos/pedidos para
-- respetar también `invoices.order_id ON DELETE RESTRICT`.
truncate table
	public.coupon_redemptions,
	public.sunat_events,
	public.invoice_items,
	public.invoices,
	public.sunat_summaries,
	public.shipments,
	public.payments,
	public.order_items,
	public.stock_reservations,
	public.cart_items,
	public.orders,
	public.carts
restart identity cascade;

-- Conserva la auditoría de catálogo, usuarios e inventario; borra solo eventos
-- asociados a entidades transaccionales que acaban de limpiarse.
delete from public.audit_logs
where table_name in (
	'carts',
	'cart_items',
	'stock_reservations',
	'orders',
	'order_items',
	'payments',
	'invoices',
	'invoice_items',
	'sunat_summaries',
	'sunat_events',
	'shipments',
	'coupon_redemptions'
);

-- Limpia avisos de pedidos, conservando notificaciones de promociones y sistema.
delete from public.notification_reads
where notification_id in (
	select id from public.notifications where type = 'order_update'
);

delete from public.notifications where type = 'order_update';

commit;

-- Comprobación posterior: todos estos conteos deben quedar en cero.
select 'carts' as table_name, count(*) as row_count from public.carts
union all select 'cart_items', count(*) from public.cart_items
union all select 'stock_reservations', count(*) from public.stock_reservations
union all select 'orders', count(*) from public.orders
union all select 'order_items', count(*) from public.order_items
union all select 'payments', count(*) from public.payments
union all select 'invoices', count(*) from public.invoices
union all select 'invoice_items', count(*) from public.invoice_items
union all select 'sunat_summaries', count(*) from public.sunat_summaries
union all select 'sunat_events', count(*) from public.sunat_events
union all select 'shipments', count(*) from public.shipments
union all select 'coupon_redemptions', count(*) from public.coupon_redemptions
order by table_name;
