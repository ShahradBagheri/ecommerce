-- Paw & Whisker demo data. Run after Hibernate initializes the local PostgreSQL schema.
-- Re-running is a no-op until remove-petshop-mock-data.sql succeeds.
BEGIN;
SET LOCAL search_path = public, pg_catalog;
SELECT pg_advisory_xact_lock(915620174);

CREATE TABLE IF NOT EXISTS petshop_mock_rows (
    table_name text NOT NULL,
    row_id bigint NOT NULL,
    PRIMARY KEY (table_name, row_id)
);

DO $seed$
DECLARE
    item record;
    cat_ids bigint[] := '{}';
    sub_ids bigint[] := '{}';
    customer_ids bigint[] := '{}';
    variant_ids bigint[] := '{}';
    prices numeric[] := '{}';
    kg_id bigint;
    gram_id bigint;
    each_id bigint;
    inbound_id bigint;
    outbound_id bigint;
    product_id_value bigint;
    variant_id_value bigint;
    order_id_value bigint;
    invoice_id_value bigint;
    cart_id_value bigint;
    inserted_id bigint;
    unit_id_value bigint;
    image_url_value text;
    file_hash text;
    quantity_value numeric;
    date_value timestamp;
    pack integer;
    n integer;
BEGIN
    IF EXISTS (SELECT 1 FROM petshop_mock_rows) THEN
        RAISE NOTICE 'Pet shop demo data is already registered. Run the cleanup script before reseeding.';
        RETURN;
    END IF;

    INSERT INTO unit (name, short_name, created_at, updated_at)
    VALUES ('Kilogram', 'kg', now(), now()) RETURNING id INTO kg_id;
    INSERT INTO unit (name, short_name, created_at, updated_at)
    VALUES ('Gram', 'g', now(), now()) RETURNING id INTO gram_id;
    INSERT INTO unit (name, short_name, created_at, updated_at)
    VALUES ('Piece', 'pc', now(), now()) RETURNING id INTO each_id;
    INSERT INTO petshop_mock_rows VALUES ('unit', kg_id), ('unit', gram_id), ('unit', each_id);

    FOR item IN SELECT * FROM (VALUES (1, 'Dogs'), (2, 'Cats'), (3, 'Birds')) AS c(priority, name)
    ORDER BY priority LOOP
        INSERT INTO category (name, priority, created_at, updated_at)
        VALUES (item.name, item.priority, now(), now()) RETURNING id INTO inserted_id;
        cat_ids := array_append(cat_ids, inserted_id);
        INSERT INTO petshop_mock_rows VALUES ('category', inserted_id);
    END LOOP;

    FOR item IN SELECT * FROM (VALUES
        (1, 1, 'Dog Food'), (2, 1, 'Dog Crates & Carriers'),
        (3, 2, 'Cat Food'), (4, 2, 'Cat Trees & Scratchers'),
        (5, 3, 'Bird Food'), (6, 3, 'Bird Cages')
    ) AS s(priority, category_slot, name) ORDER BY priority LOOP
        INSERT INTO subcategory (name, category_id, priority, created_at, updated_at)
        VALUES (item.name, cat_ids[item.category_slot], item.priority, now(), now())
        RETURNING id INTO inserted_id;
        sub_ids := array_append(sub_ids, inserted_id);
        INSERT INTO petshop_mock_rows VALUES ('subcategory', inserted_id);
    END LOOP;

    INSERT INTO movement_type (name, movement_direction, created_at, updated_at)
    VALUES ('Demo supplier delivery', 'POSITIVE', now(), now()) RETURNING id INTO inbound_id;
    INSERT INTO movement_type (name, movement_direction, created_at, updated_at)
    VALUES ('Demo stock adjustment', 'NEGATIVE', now(), now()) RETURNING id INTO outbound_id;
    INSERT INTO petshop_mock_rows VALUES ('movement_type', inbound_id), ('movement_type', outbound_id);

    -- Commons originals are representative photos, with credits in PETSHOP_MOCK_DATA.md.
    -- Stock modes are ordinal in ProductStockType: SHARED=0, VARIANT=1.
    FOR item IN SELECT * FROM (VALUES
        (1, 1, 'Chicken & Rice Adult Dog Kibble', 'Everyday dry food for adult dogs.', 'Hundefutter.jpg', 14.90, 12.90, 180, true),
        (2, 1, 'Lamb & Oat Dog Kibble', 'Lamb recipe with oats for adult dogs.', 'Hundefutter.jpg', 18.50, NULL, 96, true),
        (3, 1, 'Puppy Chicken Kibble', 'Small bites for growing puppies.', 'Hundefutter.jpg', 16.25, NULL, 62, true),
        (4, 3, 'Salmon Indoor Cat Kibble', 'Crunchy salmon recipe for indoor cats.', 'Katzenfutter.JPG', 15.75, 13.50, 84, true),
        (5, 3, 'Chicken Kitten Kibble', 'Small dry bites for kittens.', 'Katzenfutter.JPG', 14.25, NULL, 42, true),
        (6, 3, 'Turkey & Gravy Cat Food', 'Single-serve wet food with gravy.', 'Wet_cat_food_01.jpg', 2.40, NULL, 60, false),
        (7, 3, 'Chicken Pate Cat Food', 'Smooth wet food in a single-serve tin.', 'Wet_cat_food_01.jpg', 2.65, NULL, 32, false),
        (8, 2, 'Folding Wire Dog Crate', 'Wire training crate with a removable tray.', 'DogCarCrate_wb.jpg', 58.00, 49.00, 12, false),
        (9, 2, 'Hard-Shell Dog Travel Box', 'Ventilated carrier for small dogs.', 'Cat_cage_red_and_light-gray.jpg', 39.50, NULL, 8, false),
        (10, 4, 'Three-Level Cat Tree', 'Climbing tower with perches and scratching surfaces.', 'A_pair_of_cats_in_a_cat_tree.jpg', 76.00, NULL, 7, false),
        (11, 4, 'Sisal Scratching Post', 'Upright scratcher with a sturdy base.', 'Scratching_post.jpg', 24.00, NULL, 0, false),
        (12, 5, 'Budgie Seed Mix', 'A mix of millet, oats and canary seed.', 'Hagoromo_budgies_seed_mixture_photo.jpg', 6.50, NULL, 48, true),
        (13, 6, 'Parakeet Cage', 'Wire cage with a removable tray and room for perches.', 'Bird_in_cage.jpg', 59.00, NULL, 4, false)
    ) AS p(priority, sub_slot, name, description, photo, price, sale, stock, by_weight)
    ORDER BY priority LOOP
        file_hash := md5(item.photo);
        image_url_value := format('https://upload.wikimedia.org/wikipedia/commons/%s/%s/%s',
                                  left(file_hash, 1), left(file_hash, 2), item.photo);
        unit_id_value := CASE WHEN item.by_weight THEN kg_id ELSE each_id END;
        INSERT INTO product (name, description, image_url, base_unit_id, subcategory_id,
                             product_stock_type, priority, created_at, updated_at)
        VALUES (item.name, item.description, image_url_value, unit_id_value, sub_ids[item.sub_slot],
                CASE WHEN item.by_weight THEN 0 ELSE 1 END, item.priority,
                now() - make_interval(days => 20 - item.priority), now())
        RETURNING id INTO product_id_value;
        INSERT INTO petshop_mock_rows VALUES ('product', product_id_value);

        FOR pack IN 1..(CASE WHEN item.by_weight THEN 3 ELSE 1 END) LOOP
            quantity_value := CASE pack WHEN 2 THEN 3 WHEN 3 THEN 0.50 ELSE 1 END;
            INSERT INTO product_variant (name, product_id, amount, unit_id, base_unit_amount, created_at, updated_at)
            VALUES (CASE WHEN pack = 3 THEN '500 g bag'
                         WHEN item.by_weight THEN quantity_value::text || ' kg bag'
                         ELSE 'Standard' END,
                    product_id_value, CASE WHEN pack = 3 THEN 500 ELSE quantity_value END,
                    CASE WHEN pack = 3 THEN gram_id ELSE unit_id_value END, quantity_value, now(), now())
            RETURNING id INTO variant_id_value;
            INSERT INTO petshop_mock_rows VALUES ('product_variant', variant_id_value);

            INSERT INTO product_price (variant_id, base_price, sale_price, discount_label, start_date, created_at, updated_at)
            VALUES (variant_id_value, item.price * quantity_value, item.sale * quantity_value,
                    CASE WHEN item.sale IS NOT NULL THEN 'Pet shop special' END, current_date - 30, now(), now())
            RETURNING id INTO inserted_id;
            INSERT INTO petshop_mock_rows VALUES ('product_price', inserted_id);

            IF pack = 1 THEN
                variant_ids := array_append(variant_ids, variant_id_value);
                prices := array_append(prices, coalesce(item.sale, item.price));
            END IF;
        END LOOP;

        INSERT INTO product_stock (product_id, product_variant_id, quantity, created_at, updated_at)
        VALUES (CASE WHEN item.by_weight THEN product_id_value END,
                CASE WHEN NOT item.by_weight THEN variant_id_value END, item.stock, now(), now())
        RETURNING id INTO inserted_id;
        INSERT INTO petshop_mock_rows VALUES ('product_stock', inserted_id);

        INSERT INTO stock_movement (product_id, variant_id, movement_type_id, move_amount, created_at, updated_at)
        VALUES (CASE WHEN item.by_weight THEN product_id_value END,
                CASE WHEN NOT item.by_weight THEN variant_id_value END,
                inbound_id, item.stock + 2, now() - interval '20 days', now()),
               (CASE WHEN item.by_weight THEN product_id_value END,
                CASE WHEN NOT item.by_weight THEN variant_id_value END,
                outbound_id, 2, now() - interval '1 day', now());
        -- The two movements above are the only movements using these newly inserted types.
        IF item.priority IN (1, 4, 8, 10, 12, 13) THEN
            INSERT INTO showcase_item (product_id, category_id, subcategory_id, image_url, mini, priority, created_at, updated_at)
            SELECT product_id_value, s.category_id, s.id, image_url_value, item.priority IN (8, 10, 12, 13),
                   item.priority, now(), now()
            FROM subcategory s WHERE s.id = sub_ids[item.sub_slot]
            RETURNING id INTO inserted_id;
            INSERT INTO petshop_mock_rows VALUES ('showcase_item', inserted_id);
        END IF;
    END LOOP;
    INSERT INTO petshop_mock_rows
    SELECT 'stock_movement', id FROM stock_movement WHERE movement_type_id IN (inbound_id, outbound_id);

    FOR n IN 1..3 LOOP
        INSERT INTO users (username, email, password, phone_number, address, role, created_at, updated_at)
        VALUES ('petshop_demo_' || n, 'petshop-demo-' || n || '@example.test',
                '$2a$10$L4n24m6vJ/I/d95cCitWsOQKqHTMZWS3V0G7kyMffaphO2C5/LcVa', '+1202555010' || n, n || ' Demo Lane', 'USER', now(), now())
        RETURNING id INTO inserted_id;
        customer_ids := array_append(customer_ids, inserted_id);
        INSERT INTO petshop_mock_rows VALUES ('users', inserted_id);

        INSERT INTO cart (user_id, created_at, updated_at)
        VALUES (inserted_id, now(), now()) RETURNING id INTO cart_id_value;
        INSERT INTO petshop_mock_rows VALUES ('cart', cart_id_value);
        INSERT INTO cart_item (cart_id, product_variant_id, quantity, price_per_unit, created_at, updated_at)
        VALUES (cart_id_value, variant_ids[n], 2, prices[n], now(), now())
        RETURNING id INTO inserted_id;
        INSERT INTO petshop_mock_rows VALUES ('cart_item', inserted_id);
    END LOOP;

    FOR item IN SELECT * FROM (VALUES
        (1, 1, 1, 0, 'PENDING', NULL),
        (2, 2, 4, 1, 'PENDING', NULL),
        (3, 3, 8, 3, 'CONFIRMED', 'PENDING'),
        (4, 1, 10, 7, 'SHIPPED', 'PAID'),
        (5, 2, 6, 17, 'DELIVERED', 'OVERDUE'),
        (6, 3, 12, 24, 'DELIVERED', 'PAID'),
        (7, 1, 13, 28, 'CANCELLED', 'CANCELLED')
    ) AS o(number, customer_slot, product_slot, days_ago, order_status, invoice_status) LOOP
        date_value := localtimestamp - make_interval(days => item.days_ago);
        INSERT INTO orders (user_id, order_number, order_date, status, created_at, updated_at)
        VALUES (customer_ids[item.customer_slot], 'PETSHOP-DEMO-' || lpad(item.number::text, 3, '0'),
                date_value, item.order_status, date_value, date_value) RETURNING id INTO order_id_value;
        INSERT INTO petshop_mock_rows VALUES ('orders', order_id_value);

        INSERT INTO order_item (order_id, product_variant_id, quantity, unit_price, total_price, created_at, updated_at)
        VALUES (order_id_value, variant_ids[item.product_slot], 1, prices[item.product_slot],
                prices[item.product_slot], date_value, date_value)
        RETURNING id INTO inserted_id;
        INSERT INTO petshop_mock_rows VALUES ('order_item', inserted_id);

        IF item.invoice_status IS NOT NULL THEN
            INSERT INTO invoice (order_id, invoice_date, due_date, status, created_at, updated_at)
            VALUES (order_id_value, date_value, date_value + interval '10 days', item.invoice_status, date_value, date_value)
            RETURNING id INTO invoice_id_value;
            INSERT INTO petshop_mock_rows VALUES ('invoice', invoice_id_value);
            INSERT INTO invoice_item (invoice_id, product_variant_id, quantity, unit_price, total_price, created_at, updated_at)
            SELECT invoice_id_value, product_variant_id, quantity, unit_price, total_price, date_value, date_value
            FROM order_item WHERE order_id = order_id_value RETURNING id INTO inserted_id;
            INSERT INTO petshop_mock_rows VALUES ('invoice_item', inserted_id);
        END IF;
    END LOOP;

    INSERT INTO store_settings (singleton_key, store_name, store_email, store_language,
                                allow_negative_stock, created_at, updated_at)
    VALUES ('STORE_SETTINGS', 'Paw & Whisker Pet Shop', 'hello@example.test', 'ENGLISH', false, now(), now())
    ON CONFLICT (singleton_key) DO NOTHING RETURNING id INTO inserted_id;
    IF FOUND THEN
        INSERT INTO petshop_mock_rows VALUES ('store_settings', inserted_id);
    END IF;
END
$seed$;
COMMIT;
