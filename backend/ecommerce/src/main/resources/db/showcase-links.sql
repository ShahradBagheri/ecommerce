-- Hibernate creates showcase and showcase_link before this runs.
DO $$
DECLARE
    foreign_key text;
BEGIN
    PERFORM pg_advisory_xact_lock(83476129);
    IF to_regclass('showcase_item') IS NULL THEN
        RETURN;
    END IF;

    LOCK TABLE showcase_item IN ACCESS EXCLUSIVE MODE;

    INSERT INTO showcase (id, created_at, updated_at, image_url, mini, caption, priority)
    SELECT id, created_at, updated_at, image_url, mini,
           coalesce(to_jsonb(banner)->>'caption', CASE WHEN to_jsonb(banner)->>'food_only' = 'true' THEN
               CASE image_url
                   WHEN '/showcase-item/images/cat-food.jpg' THEN 'غذای گربه'
                   WHEN '/showcase-item/images/dog-food.jpg' THEN 'غذای سگ'
               END
           END),
           priority
    FROM showcase_item banner;

    INSERT INTO showcase_link (showcase_id, created_at, brand_id, product_id, category_id, subcategory_id)
    SELECT banner.id, banner.created_at, link.brand_id, link.product_id, link.category_id, link.subcategory_id
    FROM showcase_item banner
    CROSS JOIN LATERAL (
        SELECT b.id AS brand_id, NULL::bigint AS product_id, NULL::bigint AS category_id, NULL::bigint AS subcategory_id
        FROM brand b WHERE b.id = banner.brand_id
        UNION ALL
        SELECT NULL, p.id, NULL, NULL FROM product p WHERE p.id = banner.product_id
        UNION ALL
        SELECT NULL, NULL, c.id, NULL FROM category c WHERE c.id = banner.category_id
        UNION ALL
        SELECT NULL, NULL, NULL, s.id FROM subcategory s
        WHERE s.id = banner.subcategory_id
           OR s.id IN (SELECT value::bigint FROM jsonb_array_elements_text(
               CASE WHEN jsonb_typeof(to_jsonb(banner)->'subcategory_ids') = 'array'
                    THEN to_jsonb(banner)->'subcategory_ids' ELSE '[]'::jsonb END))
           OR (to_jsonb(banner)->>'food_only' = 'true'
               AND to_jsonb(s)->>'food' = 'true' AND s.category_id = banner.category_id)
    ) link;

    IF EXISTS (SELECT 1 FROM showcase) THEN
        PERFORM setval(pg_get_serial_sequence('showcase', 'id'),
                       greatest(1, (SELECT max(id) FROM showcase)));
    END IF;

    IF to_regclass('petshop_mock_rows') IS NOT NULL THEN
        UPDATE petshop_mock_rows SET table_name = 'showcase' WHERE table_name = 'showcase_item';
    END IF;

    -- Keep the original rows for recovery without letting their historical links block catalog changes.
    ALTER TABLE showcase_item RENAME TO showcase_item_legacy;
    FOR foreign_key IN
        SELECT conname FROM pg_constraint WHERE conrelid = 'showcase_item_legacy'::regclass AND contype = 'f'
    LOOP
        EXECUTE format('ALTER TABLE showcase_item_legacy DROP CONSTRAINT %I', foreign_key);
    END LOOP;
END $$;
