-- Remove only the rows registered by seed-petshop-mock-data.sql.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
SELECT pg_advisory_xact_lock(915620174);

DO $cleanup$
DECLARE
    target_table text;
BEGIN
    IF to_regclass('public.petshop_mock_rows') IS NULL THEN
        RAISE NOTICE 'No pet shop demo data is registered.';
        RETURN;
    END IF;

    -- Refuse altered schemas whose FK delete actions could mutate unregistered data.
    IF EXISTS (
        SELECT 1
        FROM pg_constraint fk
        JOIN pg_class parent ON parent.oid = fk.confrelid
        WHERE fk.contype = 'f' AND fk.confdeltype NOT IN ('a', 'r')
          AND parent.relnamespace = 'public'::regnamespace
          AND parent.relname IN (SELECT table_name FROM petshop_mock_rows)
    ) THEN
        RAISE EXCEPTION 'Cleanup stopped because a foreign key could cascade or modify other rows.';
    END IF;

    -- Sessions created by signing in as the demo customers belong to those accounts.
    DELETE FROM refresh_token
    WHERE user_id IN (SELECT row_id FROM petshop_mock_rows WHERE table_name = 'users');

    DELETE FROM showcase_link
    WHERE showcase_id IN (SELECT row_id FROM petshop_mock_rows WHERE table_name = 'showcase');

    FOREACH target_table IN ARRAY ARRAY[
        'invoice_item', 'invoice', 'order_item', 'orders', 'cart_item', 'cart',
        'showcase', 'stock_movement', 'product_stock', 'product_price',
        'product_variant', 'product', 'subcategory', 'category', 'movement_type',
        'unit', 'users', 'store_settings'
    ] LOOP
        EXECUTE format(
            'DELETE FROM public.%I AS target USING public.petshop_mock_rows AS mock
             WHERE mock.table_name = $1 AND target.id = mock.row_id', target_table)
        USING target_table;
    END LOOP;

    DROP TABLE petshop_mock_rows;
EXCEPTION WHEN foreign_key_violation THEN
    RAISE EXCEPTION 'Cleanup stopped because a record outside the seed still references demo data.'
        USING DETAIL = SQLERRM,
              HINT = 'Resolve the reference explicitly and rerun cleanup. No rows from this run were removed.';
END
$cleanup$;
COMMIT;
