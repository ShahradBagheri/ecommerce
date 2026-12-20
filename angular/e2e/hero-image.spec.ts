import { expect, test } from '@playwright/test';

test.use({ launchOptions: { ignoreDefaultArgs: ['--hide-scrollbars'] } });

test('the full-width hero fits the storefront scroll area', async ({ page }, testInfo) => {
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/showcase/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card**', route => route.fulfill({ json: { content: [] } }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:4300/');
  const scrollArea = testInfo.project.name === 'desktop' ? 'html' : '.pet-home';
  await page.addStyleTag({ content: `
    ${scrollArea} { overflow-y: scroll; }
    ${scrollArea}::-webkit-scrollbar { width: 17px; height: 17px; }
  ` });
  await expect.poll(() => page.locator(scrollArea).evaluate(el => el.clientWidth)).toBeLessThan(page.viewportSize()!.width);
  await expect.poll(() => page.locator(scrollArea).evaluate(el => el.scrollWidth - el.clientWidth)).toBe(0);
  expect(await page.locator('.pet-hero').evaluate(el => el.getBoundingClientRect().width))
    .toBe(await page.locator(scrollArea).evaluate(el => el.clientWidth));
});

test('store settings replace the homepage hero and restore the bundled default', async ({ context, page }) => {
  const defaultImage = 'projects/storefront/public/home/pet-hero.jpg';
  const customImage = '/uploads/custom-hero.jpg';
  let heroImageUrl: string | null = null;
  await context.addInitScript(() => {
    localStorage.setItem('adminAuthToken', 'admin-test');
    localStorage.setItem('adminLanguage', 'en');
  });
  await context.route('**/auth/validate', route => route.fulfill({ body: 'OK' }));
  await context.route('**/store-settings/load', route => route.fulfill({
    json: { storeName: 'Pet Shop', allowNegativeStock: false, heroImageUrl },
  }));
  await context.route('**/admin/store-settings/update', route => {
    const body = route.request().postData() ?? '';
    if (heroImageUrl) {
      expect(body).toMatch(/name="resetHeroImage"\r\n\r\ntrue/);
      expect(body).not.toContain('name="heroImage"');
      heroImageUrl = null;
    } else {
      expect(body).toContain('name="heroImage"; filename="pet-hero.jpg"');
      heroImageUrl = customImage;
    }
    return route.fulfill({ json: { storeName: 'Pet Shop', allowNegativeStock: false, heroImageUrl } });
  });
  await context.route('**/uploads/custom-hero.jpg', route => route.fulfill({
    path: defaultImage,
    headers: { 'Access-Control-Allow-Origin': '*' },
  }));

  const storefront = await context.newPage();
  await storefront.goto('http://127.0.0.1:4300/');
  const hero = storefront.locator('.pet-hero-image img');
  await expect(hero).toHaveAttribute('src', 'home/pet-hero.jpg');
  await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await page.goto('http://127.0.0.1:4301/store-management');
  const file = page.getByLabel('Homepage hero image');
  const save = page.getByRole('button', { name: 'Save changes' });
  await file.setInputFiles(defaultImage);
  await save.click();
  const reset = page.getByLabel('Restore default hero image');
  await expect(reset).toBeVisible();
  await expect(file).toHaveValue('');

  await storefront.reload();
  await expect(hero).toHaveAttribute('src', /\/uploads\/custom-hero\.jpg$/);
  await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);

  await storefront.route('**/uploads/custom-hero.jpg', route => route.abort());
  const failedUpload = storefront.waitForEvent('requestfailed', { predicate: request => request.url().endsWith(customImage) });
  await storefront.reload();
  await failedUpload;
  await expect(hero).toHaveAttribute('src', 'home/pet-hero.jpg');

  await reset.check();
  await save.click();
  await expect(reset).toHaveCount(0);
  await storefront.reload();
  await expect(hero).toHaveAttribute('src', 'home/pet-hero.jpg');
  await expect.poll(() => hero.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
});
