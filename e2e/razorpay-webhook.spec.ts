import { test, expect, type Page } from '@playwright/test';
import crypto from 'node:crypto';
import { existsSync, readFileSync, unlinkSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

function readEnv(key: string): string | undefined {
  if (process.env[key]) return process.env[key];
  if (!existsSync('.env.local')) return undefined;
  const raw = readFileSync('.env.local', 'utf8').match(new RegExp(`^${key}=(.*)$`, 'm'))?.[1].trim();
  return raw?.replace(/^['"]|['"]$/g, '');
}

function signWebhook(body: string, secret: string) {
  return crypto.createHmac('sha256', secret).update(body).digest('hex');
}

async function adminLogin(page: Page) {
  const res = await page.request.post('/api/admin/login', {
    data: { email: readEnv('ADMIN_EMAIL'), password: readEnv('ADMIN_PASSWORD') }
  });
  expect(res.ok()).toBeTruthy();
}

const DATA_NS = readEnv('KV_NAMESPACE') || 'chikchik';
const ORDERS_DIR = path.join('data', DATA_NS, 'orders');
const ABANDONED_DIR = path.join('data', DATA_NS, 'abandoned-carts');

function seedOrder(order: Record<string, unknown>) {
  mkdirSync(ORDERS_DIR, { recursive: true });
  const file = path.join(ORDERS_DIR, `${order.id}.json`);
  writeFileSync(file, JSON.stringify(order, null, 2));
  return file;
}

function removeFile(file: string) {
  try {
    if (existsSync(file)) unlinkSync(file);
  } catch {
    // ignore
  }
}

test('razorpay config and webhook signature checks', async ({ request }) => {
  const configRes = await request.get('/api/payments/config');
  expect(configRes.ok()).toBeTruthy();
  const config = (await configRes.json()) as { mode: string; keyId: string | null; oneClick: boolean };
  expect(config.mode).toBe('razorpay');
  expect(config.keyId).toMatch(/^rzp_(live|test)_/);
  expect(config.oneClick).toBe(true);

  const secret = readEnv('RAZORPAY_WEBHOOK_SECRET');
  expect(secret).toBeTruthy();

  const payload = JSON.stringify({ event: 'payment.failed', payload: {} });

  // Missing signature -> 401
  const noSig = await request.post('/api/payments/webhook', {
    headers: { 'Content-Type': 'application/json' },
    data: payload
  });
  expect(noSig.status()).toBe(401);

  // Invalid signature -> 401
  const badSig = await request.post('/api/payments/webhook', {
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': 'deadbeef' },
    data: payload
  });
  expect(badSig.status()).toBe(401);

  // Valid signature -> 200
  const okSig = await request.post('/api/payments/webhook', {
    headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': signWebhook(payload, secret!) },
    data: payload
  });
  expect(okSig.status()).toBe(200);
});

test('webhook backfills full address & relates failed, abandoned, and completed orders in admin UI', async ({ page, request }) => {
  const secret = readEnv('RAZORPAY_WEBHOOK_SECRET')!;
  const suffix = Date.now().toString(36);
  const failedOrderId = `ord-pw-fail-${suffix}`;
  const failedGwOrderId = `order_pw_fail_${suffix}`;
  const failedPayId = `pay_pw_fail_${suffix}`;
  const paidOrderId = `ord-pw-paid-${suffix}`;
  const paidGwOrderId = `order_pw_paid_${suffix}`;
  const paidPayId = `pay_pw_paid_${suffix}`;
  const now = new Date().toISOString();

  const baseItems = [
    {
      productId: 'neem-tulsi-glycerin-soap',
      productTitle: 'PW Test Lighter',
      productImage: '/images/products/test.png',
      size: 'Free Size',
      quantity: 1,
      price: 499
    }
  ];

  const createdFiles: string[] = [];
  createdFiles.push(
    seedOrder({
      id: failedOrderId,
      orderNumber: `RVN-PW-F-${suffix.toUpperCase()}`,
      date: '20 Dec 2026',
      createdAt: now,
      customerName: 'Express checkout',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: { id: 'addr-1', fullName: '', phone: '', street: '', city: '', state: '', pincode: '', country: 'India' },
      items: baseItems,
      subtotal: 499,
      discount: 0,
      shippingFee: 0,
      shippingMethod: 'standard',
      total: 499,
      currency: 'INR',
      paymentMethod: 'UPI',
      paymentStatus: 'Pending',
      payment: {
        provider: 'razorpay',
        gatewayOrderId: failedGwOrderId,
        attempts: [{ id: `att-f-${suffix}`, at: now, status: 'Created', gatewayOrderId: failedGwOrderId }]
      },
      fulfillmentStatus: 'Processing',
      estimatedDelivery: '26 Dec 2026',
      history: [{ at: now, label: 'Order created', note: 'Razorpay Magic Checkout' }],
      oneClick: true
    }),
    seedOrder({
      id: paidOrderId,
      orderNumber: `RVN-PW-P-${suffix.toUpperCase()}`,
      date: '20 Dec 2026',
      createdAt: now,
      customerName: 'Express checkout',
      customerEmail: '',
      customerPhone: '',
      shippingAddress: { id: 'addr-1', fullName: '', phone: '', street: '', city: '', state: '', pincode: '', country: 'India' },
      items: baseItems,
      subtotal: 499,
      discount: 0,
      shippingFee: 0,
      shippingMethod: 'standard',
      total: 499,
      currency: 'INR',
      paymentMethod: 'UPI',
      paymentStatus: 'Pending',
      payment: {
        provider: 'razorpay',
        gatewayOrderId: paidGwOrderId,
        attempts: [{ id: `att-p-${suffix}`, at: now, status: 'Created', gatewayOrderId: paidGwOrderId }]
      },
      fulfillmentStatus: 'Processing',
      estimatedDelivery: '26 Dec 2026',
      history: [{ at: now, label: 'Order created', note: 'Razorpay Magic Checkout' }],
      oneClick: true
    })
  );

  createdFiles.push(path.join(ABANDONED_DIR, `ac-rzp-${failedGwOrderId.replace(/^order_/, '')}.json`));
  createdFiles.push(path.join(ABANDONED_DIR, `ac-rzp-${paidGwOrderId.replace(/^order_/, '')}.json`));

  try {
    // 1. Send signed payment.failed webhook with customer_details & shipping_address
    const failEvent = JSON.stringify({
      event: 'payment.failed',
      payload: {
        payment: {
          entity: {
            id: failedPayId,
            order_id: failedGwOrderId,
            status: 'failed',
            error_description: 'UPI collect timed out',
            email: 'arjun.fail@example.com',
            contact: '+919811122233',
            notes: { order_id: failedOrderId },
            customer_details: {
              email: 'arjun.fail@example.com',
              contact: '+919811122233',
              shipping_address: {
                name: 'Arjun FailTest',
                contact: '+919811122233',
                line1: '42 Brigade Road',
                line2: 'Floor 3',
                city: 'Bengaluru',
                state: 'Karnataka',
                zipcode: '560001',
                country: 'IN'
              }
            }
          }
        }
      }
    });
    const failRes = await request.post('/api/payments/webhook', {
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': signWebhook(failEvent, secret) },
      data: failEvent
    });
    expect(failRes.status()).toBe(200);

    // 2. Send Magic Checkout abandoned webhook for the second order (before it gets paid)
    const abandonedBody = JSON.stringify({
      order_id: paidGwOrderId,
      phone: '9822233344',
      email: 'meera.paid@example.com',
      line_items_total: '499',
      currency: 'INR',
      customer: {
        first_name: 'Meera',
        last_name: 'RecoverTest',
        Shipping_address: {
          Address1: '18 Park Street',
          Address2: 'Apt 5B',
          City: 'Kolkata',
          Province: 'West Bengal',
          Zip: '700016',
          Country: 'India',
          Phone: '9822233344'
        }
      },
      line_items: [{ title: 'PW Test Lighter', quantity: 1, price: '499' }]
    });
    const abRes = await request.post('/api/magic/abandoned', {
      headers: { 'Content-Type': 'application/json' },
      data: abandonedBody
    });
    expect(abRes.status()).toBe(200);

    // 3. Send signed payment.captured webhook for the second order (completes order & recovers cart)
    const capEvent = JSON.stringify({
      event: 'payment.captured',
      payload: {
        payment: {
          entity: {
            id: paidPayId,
            order_id: paidGwOrderId,
            status: 'captured',
            email: 'meera.paid@example.com',
            contact: '+919822233344',
            notes: { order_id: paidOrderId },
            customer_details: {
              email: 'meera.paid@example.com',
              contact: '+9198223344',
              shipping_address: {
                name: 'Meera RecoverTest',
                contact: '+919822233344',
                line1: '18 Park Street',
                line2: 'Apt 5B',
                city: 'Kolkata',
                state: 'West Bengal',
                zipcode: '700016',
                country: 'IN'
              }
            }
          }
        }
      }
    });
    const capRes = await request.post('/api/payments/webhook', {
      headers: { 'Content-Type': 'application/json', 'x-razorpay-signature': signWebhook(capEvent, secret) },
      data: capEvent
    });
    expect(capRes.status()).toBe(200);

    // 4. Verify in Admin UI via Playwright
    await adminLogin(page);

    // Abandoned carts: Open tab shows failed checkout with full name, phone, email, FULL ADDRESS, and linked order badge
    await page.goto('/admin/abandoned');
    await expect(page.getByText('Arjun FailTest')).toBeVisible();
    await expect(page.getByText('+919811122233')).toBeVisible();
    await expect(page.getByText('42 Brigade Road, Floor 3')).toBeVisible();
    await expect(page.getByText('Bengaluru, Karnataka 560001')).toBeVisible();
    await expect(page.getByText(`RVN-PW-F-${suffix.toUpperCase()}`)).toBeVisible();

    // Abandoned carts: Recovered tab shows recovered order with full address & order link
    await page.getByRole('tab', { name: /Recovered/ }).click();
    await expect(page.getByText('Meera RecoverTest')).toBeVisible();
    await expect(page.getByText('18 Park Street, Apt 5B')).toBeVisible();
    await expect(page.getByText('Kolkata, West Bengal 700016')).toBeVisible();
    await expect(page.getByText(`RVN-PW-P-${suffix.toUpperCase()}`).first()).toBeVisible();

    // Orders: Failed/Pending tab shows full name, phone, and address (NOT "Express checkout")
    await page.goto('/admin/orders');
    await page.getByRole('tab', { name: /Failed \/ Pending/ }).click();
    await expect(page.getByText('Arjun FailTest')).toBeVisible();
    await expect(page.getByText('9811122233')).toBeVisible();
    await expect(page.getByText(/42 Brigade Road.*560001/)).toBeVisible();

    // Order detail for failed order shows full address & abandoned cart linked badge
    await page.getByRole('link', { name: `RVN-PW-F-${suffix.toUpperCase()}` }).click();
    await expect(page.getByText('Abandoned cart linked')).toBeVisible();
    await expect(page.getByText('42 Brigade Road, Floor 3')).toBeVisible();
    await expect(page.getByText('Bengaluru, Karnataka 560001')).toBeVisible();

    // Orders: Successful tab shows completed order with full name, phone, and address
    await page.goto('/admin/orders');
    await expect(page.getByText('Meera RecoverTest')).toBeVisible();
    await expect(page.getByText('9822233344')).toBeVisible();
    await expect(page.getByText(/18 Park Street.*700016/)).toBeVisible();

    // Payments: Transactions table shows customer name, phone, and address
    await page.goto('/admin/payments');
    await expect(page.getByText('Arjun FailTest').first()).toBeVisible();
    await expect(page.getByText(/42 Brigade Road/).first()).toBeVisible();
    await expect(page.getByText('Meera RecoverTest').first()).toBeVisible();
    await expect(page.getByText(/18 Park Street/).first()).toBeVisible();
  } finally {
    // Also clean up any magic-abandoned hashed cart created by step 2
    const hashCart = crypto.createHash('sha256').update('+919822233344').digest('hex').slice(0, 24);
    createdFiles.push(path.join(ABANDONED_DIR, `ac-${hashCart}.json`));
    for (const f of createdFiles) removeFile(f);
  }
});
