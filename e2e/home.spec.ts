import { test, expect } from '@playwright/test';

test('homepage loads successfully', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Chikchik/i);
});

test('landing hero occupies full screen on desktop and mobile', async ({ page }) => {
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'mobile', width: 390, height: 844 },
  ];

  for (const vp of viewports) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.goto('/');

    const hero = page.locator('.matchbox-hero');
    await expect(hero).toBeVisible();

    const box = await hero.boundingBox();
    expect(box, `${vp.name} hero boundingBox`).not.toBeNull();
    expect(box!.y, `${vp.name} hero starts at top`).toBeLessThanOrEqual(1);
    expect(box!.width, `${vp.name} hero fills width`).toBeCloseTo(vp.width, 0);
    expect(box!.height, `${vp.name} hero fills height`).toBeGreaterThanOrEqual(vp.height - 1);
  }
});

test('header stays transparent until scrolled past landing hero', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const header = page.locator('header');
  const hero = page.locator('.matchbox-hero');
  await expect(header).toBeVisible();
  await expect(hero).toBeVisible();

  const heroBox = await hero.boundingBox();
  expect(heroBox).not.toBeNull();

  const getHeaderBg = () => header.evaluate((el) => getComputedStyle(el).backgroundColor);

  // At top: transparent
  expect(await getHeaderBg()).toBe('rgba(0, 0, 0, 0)');

  // Mid-hero scroll: still transparent
  await page.evaluate(() => window.scrollTo(0, 300));
  await expect.poll(getHeaderBg).toBe('rgba(0, 0, 0, 0)');

  // Past landing hero: solid white
  await page.evaluate((y) => window.scrollTo(0, y), Math.ceil(heroBox!.height));
  await expect.poll(getHeaderBg).toBe('rgba(255, 255, 255, 0.96)');
});

test('clicking hero banner navigates to the featured product page', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const lighterImg = page.locator('.matchbox-lighter-img');
  await expect(lighterImg).toBeVisible();
  await lighterImg.click();

  await expect(page).toHaveURL(/\/product\/(king-deluxe-jet-lighter|road-king-flip-top-lighter|lucifer-flip-top-lighter|mexican-wrestler-flip-top-lighter)$/);
});
