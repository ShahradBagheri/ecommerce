# Paw & Whisker pet shop demo

Run these scripts against a local PostgreSQL development database after the backend has initialized its schema. In IntelliJ, open the SQL file, select the local database, and run the entire file. With psql, from this directory:

```powershell
psql -h localhost -U YOUR_DB_USER -d ecommerce -v ON_ERROR_STOP=1 -f seed-petshop-mock-data.sql
psql -h localhost -U YOUR_DB_USER -d ecommerce -v ON_ERROR_STOP=1 -f remove-petshop-mock-data.sql
```

The first command adds the demo. Run the second when you want to remove it. Seeding again while the demo is installed leaves it as-is. The scripts use one transaction each and track inserted rows by table and ID. Cleanup removes those rows and any sign-in sessions for the demo customers. If an untracked row references a demo row, PostgreSQL blocks cleanup and rolls it back. Keep the tracking table until cleanup succeeds.

The catalog has 13 products, with dog and cat food as the main focus. It also includes dog crates and carriers, a cat tree and scratching post, bird seed, and a bird cage. The seed includes variants, active prices and discounts, shared and variant stock, an out-of-stock item, stock movements, and both showcase types. The three customers have carts and sample orders with pending, confirmed, shipped, delivered, and cancelled statuses. Sample invoices include an overdue invoice.

Sign in to the storefront with `petshop_demo_1`, `petshop_demo_2`, or `petshop_demo_3` and password `PetshopDemo123!`. Use your existing admin account for the admin dashboard. Demo branding is inserted only when there is no store settings row. Restart the backend after seeding or cleanup if it is showing cached store settings.

## Photo credits

The demo links to unmodified original files on Wikimedia Commons. The photos illustrate the product types. They need internet access to display.

| Photo | Credit and license |
| --- | --- |
| [Dog food](https://commons.wikimedia.org/wiki/File:Hundefutter.jpg) | MarianneBirkholz, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Dry cat food](https://commons.wikimedia.org/wiki/File:Katzenfutter.JPG) | Sebastian Hartlaub, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Wet cat food](https://commons.wikimedia.org/wiki/File:Wet_cat_food_01.jpg) | Anne Jea, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Wire crate](https://commons.wikimedia.org/wiki/File:DogCarCrate_wb.jpg) | Elf, [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| [Hard-shell carrier](https://commons.wikimedia.org/wiki/File:Cat_cage_red_and_light-gray.jpg) | Mattes, public domain |
| [Cat tree](https://commons.wikimedia.org/wiki/File:A_pair_of_cats_in_a_cat_tree.jpg) | Matt Buck, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) |
| [Scratching post](https://commons.wikimedia.org/wiki/File:Scratching_post.jpg) | MPlauche, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Bird food](https://commons.wikimedia.org/wiki/File:Hagoromo_budgies_seed_mixture_photo.jpg) | Ratnadeepdeyroy, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| [Bird cage](https://commons.wikimedia.org/wiki/File:Bird_in_cage.jpg) | High Contrast, [CC BY 3.0 Germany](https://creativecommons.org/licenses/by/3.0/de/) |
