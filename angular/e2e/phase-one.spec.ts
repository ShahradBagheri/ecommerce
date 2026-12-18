import { expect, test } from '@playwright/test';

test('cart quantity and showcase sizing on the storefront', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('language', 'en');
    localStorage.setItem('authToken', 'test-customer-token');
  });
  const cart = { userId: 1, items: [
    { id: 1, productName: 'Food', quantity: 3, pricePerUnit: 5, variantAmount: 1, unitName: 'pack' },
    { id: 2, productName: 'Toy', quantity: 2, pricePerUnit: 5, variantAmount: 1, unitName: 'pack' },
  ] };
  await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
  await page.route('**/category/all', route => route.fulfill({ json: [] }));
  await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
  await page.route('**/product/card/**', route => route.fulfill({ json: { content: [] } }));
  await page.route('**/showcase-item/all', route => route.fulfill({ json: [false, true, false, true, true].map((mini, index) => ({
    id: index + 1, priority: index, mini, imageUrl: '/home/pet-food.jpg',
    ...[{ brandId: 31, brandName: 'Royal Canin' }, { subcategoryId: 10, subcategoryName: 'Cat Food' },
        { productId: 42, productName: 'Kibble', categoryId: 6 }, { categoryId: 2, categoryName: 'Dogs', caption: 'New arrivals', subcategoryIds: [10, 11] }][index],
  })) }));
  await page.route('**/cart/me', route => route.fulfill({ json: cart }));
  await page.route('**/cart/item/*', route => {
    if (route.request().method() === 'PUT') {
      const quantity = Number(new URL(route.request().url()).searchParams.get('quantity'));
      if (quantity > 4) return route.fulfill({ status: 400, json: { message: 'Requested quantity is greater than available stock' } });
      cart.items[0].quantity = quantity;
      cart.items[0].pricePerUnit = 6;
      return route.fulfill({ json: cart });
    }
    cart.items = cart.items.filter(item => !route.request().url().endsWith('/' + item.id));
    return route.fulfill({ json: cart });
  });
  await page.goto('http://127.0.0.1:4300/');
  const badge = page.locator('.pet-header .pet-cart-count');
  await expect(badge).toHaveText('5');
  const slots = page.locator('.pet-showcase-slot');
  await expect(slots).toHaveCount(4);
  await expect(page.locator('#pet-essentials')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Royal Canin' })).toHaveAttribute('href', '/products?brand=31');
  await expect(page.getByRole('link', { name: 'Cat Food' })).toHaveAttribute('href', '/products?subcategory=10');
  await expect(page.getByRole('link', { name: 'New arrivals' })).toHaveAttribute('href', '/products?category=2&subcategory=10,11');
  await expect(page.locator('.showcase-caption')).toHaveText('New arrivals');
  await expect(page.getByRole('link', { name: 'Kibble' })).toHaveAttribute('href', '/product/42');
  const normal = (await slots.nth(0).locator('a').boundingBox())!;
  const pair = (await slots.nth(1).boundingBox())!;
  const mini = (await slots.nth(1).locator('a').first().boundingBox())!;
  const odd = (await slots.nth(3).locator('a').boundingBox())!;
  expect(Math.abs(normal.width - pair.width)).toBeLessThan(1);
  expect(Math.abs(normal.height - mini.height)).toBeLessThan(1);
  expect(Math.abs(2 * mini.width + 12 - normal.width)).toBeLessThan(1);
  expect(Math.abs(odd.width - mini.width)).toBeLessThan(1);
  await page.locator('.pet-header .pet-icon-button').last().click();
  const increase = page.getByRole('button', { name: 'Increase quantity Food' });
  await increase.click();
  await expect(badge).toHaveText('6');
  await expect(page.locator('.pet-cart-item-price').first()).toHaveText('24 IRR');
  await expect(page.locator('.pet-cart-summary')).toContainText('34 IRR');
  await increase.click();
  await expect(page.getByRole('alert')).toContainText('Not enough stock');
  await expect(page.locator('.pet-cart-summary')).toContainText('34 IRR');
  await page.getByRole('button', { name: 'Decrease quantity Food' }).click();
  await expect(page.locator('.pet-cart-summary')).toContainText('28 IRR');
  await page.getByRole('button', { name: 'Remove Food' }).click();
  await expect(badge).toHaveText('2');
  await page.getByRole('button', { name: 'Remove Toy' }).click();
  await expect(badge).toHaveCount(0);
});

for (const language of ['en', 'fa']) {
  test('cart returns through its opening edge in ' + language, async ({ page }) => {
    await page.addInitScript(lang => localStorage.setItem('language', lang), language);
    await page.route('**/store-settings/load', route => route.fulfill({ json: {} }));
    await page.route('**/category/all', route => route.fulfill({ json: [] }));
    await page.route('**/subcategory/all', route => route.fulfill({ json: [] }));
    await page.route('**/brand/all', route => route.fulfill({ json: [] }));
    await page.route('**/product/card?*', route => route.fulfill({ json: { content: [], totalElements: 0 } }));
    await page.goto('http://127.0.0.1:4300/products');
    const trigger = page.locator('.pet-header button');
    const dialog = page.locator('.pet-cart');
    await trigger.click();
    await expect(dialog).toBeVisible();
    const motion = await dialog.evaluate(async el => {
      const panel = el.querySelector<HTMLElement>('.pet-cart-panel')!;
      await Promise.all(panel.getAnimations().map(animation => animation.finished));
      const start = panel.getBoundingClientRect();
      el.querySelector<HTMLButtonElement>('.pet-cart-header button')!.click();
      const animations = panel.getAnimations();
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = Number(animation.effect!.getTiming().duration) * .9;
      }
      const end = panel.getBoundingClientRect();
      for (const animation of animations) animation.finish();
      return { x: (end.x - start.x) / start.width, y: (end.y - start.y) / start.height };
    });
    if (page.viewportSize()!.width >= 900) {
      expect(motion.x * (language === 'fa' ? 1 : -1)).toBeGreaterThan(.7);
      expect(motion.y).toBe(0);
    } else {
      expect(motion.y).toBeLessThan(-.7);
      expect(motion.x).toBe(0);
    }
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await trigger.click();
    await page.locator('.pet-cart-header button').click();
    await expect(dialog).toBeHidden();

    await trigger.click();
    const heading = dialog.getByRole('heading', { level: 2 });
    await heading.click();
    await expect(dialog).toBeVisible();
    const viewport = page.viewportSize()!;
    if (viewport.width >= 900) {
      await page.mouse.click(language === 'fa' ? 20 : viewport.width - 20, viewport.height / 2);
    } else {
      const panel = (await dialog.locator('.pet-cart-panel').boundingBox())!;
      await page.mouse.click(viewport.width / 2, panel.y + panel.height + 10);
    }
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  });
}
