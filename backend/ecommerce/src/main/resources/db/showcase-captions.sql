-- Preserve the existing links as explicit subcategory selections, independent of the text.
DO $$
BEGIN
    IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = current_schema()
               AND table_name = 'showcase_item' AND column_name = 'food_only') THEN
        UPDATE showcase_item AS banner
        SET subcategory_ids = ARRAY(
                SELECT id FROM subcategory
                WHERE food AND category_id = banner.category_id ORDER BY id
            ),
            caption = coalesce(banner.caption, CASE banner.image_url
                WHEN '/showcase-item/images/cat-food.jpg' THEN 'غذای گربه'
                WHEN '/showcase-item/images/dog-food.jpg' THEN 'غذای سگ'
            END)
        WHERE banner.food_only AND banner.category_id IS NOT NULL;
        ALTER TABLE showcase_item DROP COLUMN food_only;
        ALTER TABLE subcategory DROP COLUMN IF EXISTS food;
    END IF;
END $$;
