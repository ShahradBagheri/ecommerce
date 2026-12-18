-- Run once after Hibernate updates the schema. Existing banners and products are preserved.
DO $$
DECLARE
    royal bigint;
    cats bigint;
    dogs bigint;
    first_priority bigint;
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

    SELECT coalesce(min(priority), 3) - 3 INTO first_priority FROM showcase_item;
    INSERT INTO showcase_item (created_at, updated_at, image_url, mini, priority, brand_id, subcategory_id)
    SELECT now(), now(), banner.url, banner.mini, first_priority + banner.position, banner.brand, banner.food
    FROM (VALUES
        ('/showcase-item/images/royal-canin.jpg', false, 0, royal, NULL),
        ('/showcase-item/images/cat-food.jpg', true, 1, NULL, cats),
        ('/showcase-item/images/dog-food.jpg', true, 2, NULL, dogs)
    ) AS banner(url, mini, position, brand, food)
    WHERE NOT EXISTS (SELECT FROM showcase_item WHERE image_url = banner.url);
END $$;
