-- Match the existing Persian catalog by name. Leave unrelated stores and existing links alone.
DO $$
DECLARE
    cats bigint;
    dogs bigint;
    royal bigint;
    matched integer;
BEGIN
    SELECT id INTO cats FROM category WHERE name = 'گربه';
    SELECT id INTO dogs FROM category WHERE name = 'سگ';
    IF cats IS NULL OR dogs IS NULL THEN RETURN; END IF;

    UPDATE subcategory SET food = true
    WHERE (category_id = cats AND name IN (
        'غذای خشک گربه (فله)', 'غذای خشک گربه (بسته بندی اورجینال شرکتی)',
        'غذا خشک گربه ( درمانی)', 'کنسرو و ووم گربه'))
       OR (category_id = dogs AND name IN (
        'غذای خشک سگ (فله)', 'غذای خشک سگ (بسته بندی اورجینال شرکتی)', 'کنسرو و ووم سگ'));
    GET DIAGNOSTICS matched = ROW_COUNT;
    IF matched <> 7 THEN RAISE EXCEPTION 'Unexpected food subcategories'; END IF;

    INSERT INTO brand (created_at, updated_at, name, normalized_name, priority, image_url)
    VALUES (now(), now(), 'Royal Canin', 'royal canin', 0, '/showcase-item/images/royal-canin.jpg')
    ON CONFLICT (normalized_name) DO NOTHING;
    SELECT id INTO STRICT royal FROM brand WHERE normalized_name = 'royal canin';

    UPDATE product SET brand_id = royal, updated_at = now()
    WHERE brand_id IS NULL AND name LIKE '%رویال کنین%';

    INSERT INTO showcase_item (created_at, updated_at, image_url, mini, priority, brand_id, category_id, food_only)
    SELECT now(), now(), banner.url, banner.mini, banner.priority, banner.brand, banner.category, banner.mini
    FROM (VALUES
        ('/showcase-item/images/royal-canin.jpg', false, 1, royal, NULL),
        ('/showcase-item/images/cat-food.jpg', true, 2, NULL, cats),
        ('/showcase-item/images/dog-food.jpg', true, 3, NULL, dogs)
    ) AS banner(url, mini, priority, brand, category)
    WHERE NOT EXISTS (SELECT FROM showcase_item WHERE image_url = banner.url);
END $$;
