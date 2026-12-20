-- Run once after Hibernate updates the schema. Existing banners and products are preserved.
DO $$
DECLARE
    royal bigint;
    cats bigint;
    dogs bigint;
    first_priority bigint;
    banner record;
    showcase_id_value bigint;
BEGIN
    -- Require unambiguous matches so a different catalog cannot get incorrect links.
    SELECT id INTO STRICT cats FROM subcategory
        WHERE lower(trim(name)) IN ('cat food', 'غذای گربه');
    SELECT id INTO STRICT dogs FROM subcategory
        WHERE lower(trim(name)) IN ('dog food', 'غذای سگ');

    INSERT INTO brand (created_at, updated_at, name, normalized_name, priority, image_url)
    VALUES (now(), now(), 'Royal Canin', 'royal canin', 0, '/showcase-item/images/royal-canin.jpg')
    ON CONFLICT (normalized_name) DO NOTHING;
    SELECT id INTO STRICT royal FROM brand WHERE normalized_name = 'royal canin';

    SELECT coalesce(min(priority), 3) - 3 INTO first_priority FROM showcase;
    FOR banner IN SELECT * FROM (VALUES
            ('/showcase-item/images/royal-canin.jpg', false, 0, royal, NULL),
            ('/showcase-item/images/cat-food.jpg', true, 1, NULL, cats),
            ('/showcase-item/images/dog-food.jpg', true, 2, NULL, dogs)
        ) AS seed(url, mini, position, brand, food)
        WHERE NOT EXISTS (SELECT FROM showcase WHERE image_url = seed.url)
    LOOP
        INSERT INTO showcase (created_at, updated_at, image_url, mini, priority)
        VALUES (now(), now(), banner.url, banner.mini, first_priority + banner.position)
        RETURNING id INTO showcase_id_value;
        INSERT INTO showcase_link (showcase_id, created_at, brand_id, subcategory_id)
        VALUES (showcase_id_value, now(), banner.brand, banner.food);
    END LOOP;
END $$;
