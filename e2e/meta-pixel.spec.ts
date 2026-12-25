import { test, expect } from '@playwright/test';

const CONSENT_COOKIE_VALUE = encodeURIComponent(
  JSON.stringify({ v: '2026-10', analytics: true, marketing: true })
);

test('Meta Pixel tracks PageView, ViewContent, and AddToCart after marketing consent', async ({
  page,
  context,
}) => {
  await page.route('https://connect.facebook.net/en_US/fbevents.js', (route) =>
    route.fulfill({ status: 200, contentType: 'application/javascript', body: '' })
  );

  await context.addCookies([
    {
      name: 'rv_consent',
      value: CONSENT_COOKIE_VALUE,
      url: 'http://localhost:3000',
    },
  ]);

  await page.goto('/product/lucifer-flip-top-lighter');
  await expect(page.getByRole('heading', { name: /Lucifer/i }).first()).toBeVisible();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const q = (window as unknown as { fbq?: { queue?: unknown[][] } }).fbq?.queue ?? [];
        return q.map((entry) => `${entry[0]}:${entry[1]}`);
      })
    )
    .toEqual(expect.arrayContaining(['init:2189847198280965', 'track:PageView', 'track:ViewContent']));

  const viewContentPayload = await page.evaluate(() => {
    const q = (window as unknown as { fbq?: { queue?: unknown[][] } }).fbq?.queue ?? [];
    const entry = q.find((e) => e[0] === 'track' && e[1] === 'ViewContent');
    return entry?.[2] as Record<string, unknown> | undefined;
  });
  expect(viewContentPayload).toMatchObject({
    content_ids: ['ck-9'],
    content_type: 'product',
    currency: 'INR',
    value: 499,
  });

  await page
    .getByRole('button', { name: /add to bag|add to cart|pre-order|preorder/i })
    .first()
    .click();

  await expect
    .poll(async () =>
      page.evaluate(() => {
        const q = (window as unknown as { fbq?: { queue?: unknown[][] } }).fbq?.queue ?? [];
        const entry = q.find((e) => e[0] === 'track' && e[1] === 'AddToCart');
        return entry?.[2] as Record<string, unknown> | undefined;
      })
    )
    .toMatchObject({
      content_ids: ['ck-9'],
      content_type: 'product',
      currency: 'INR',
      value: 499,
      num_items: 1,
    });
});
