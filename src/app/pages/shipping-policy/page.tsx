import type { Metadata } from 'next';
import PolicyPage from '@/components/legal/PolicyPage';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Shipping Policy | Chikchik',
  description: 'Delivery timelines, shipping charges and tracking for Chikchik designer lighter orders across India.',
  alternates: { canonical: '/pages/shipping-policy' },
};

export default function ShippingPolicyPage() {
  return (
    <PolicyPage
      title="Shipping Policy"
      currentHref="/pages/shipping-policy"
      intro={<p>Every Chikchik order is quality-checked, carefully packed and shipped fully insured. This policy explains how and when your order reaches you.</p>}
      sections={[
        {
          heading: 'Shipping Charges',
          body: (
            <ul>
              <li><strong>Standard Insured Delivery:</strong> <strong>₹{LEGAL.standardShippingFee}</strong> per order across India.</li>
              <li><strong>Bundle Offer:</strong> Buy {LEGAL.bundleDiscountMinQty} or more lighters to get <strong>{LEGAL.bundleDiscountPct}% off + free delivery</strong> on your order.</li>
              <li>All prices on our website are inclusive of applicable taxes.</li>
            </ul>
          ),
        },
        {
          heading: 'Processing & Delivery Timelines',
          body: (
            <>
              <ul>
                <li><strong>Order cutoff &amp; handling:</strong> Ready-to-ship orders placed before 2:00 PM IST (Monday–Saturday) are processed within 1–2 business days from our Bengaluru, Karnataka fulfillment center.</li>
                <li><strong>Transit time:</strong> Once dispatched via our courier partner (Delhivery), delivery typically takes 3–7 business days depending on your PIN code.</li>
                <li><strong>Total estimated delivery:</strong> 4–9 business days from order placement.</li>
              </ul>
              <p>The estimated delivery date shown at checkout is indicative. Business days exclude Sundays and public holidays. Delays caused by courier partners, weather, strikes or other events outside our control may occur, and we will keep you informed.</p>
            </>
          ),
        },
        {
          heading: 'Sudden Out-of-Stock Items',
          body: (
            <>
              <p>Our lighters are made in small batches, so an item can occasionally sell out after your order is placed. If that happens, we will contact you and you can choose to:</p>
              <ul>
                <li><strong>Wait for restock:</strong> we will hold your order and dispatch it as soon as the item is back in stock, and share the expected dispatch date with you.</li>
                <li><strong>Opt for an available product:</strong> pick any in-stock product instead. If its price differs, we will collect or refund the difference.</li>
              </ul>
            </>
          ),
        },
        {
          heading: 'Serviceable Locations',
          body: <p>We currently ship across India through trusted courier partners. Enter your PIN code at checkout to check serviceability. For international orders, please contact us on WhatsApp at {LEGAL.whatsapp} before placing your order.</p>,
        },
        {
          heading: 'Order Tracking',
          body: <p>Once your order is dispatched, you will receive the courier name and tracking number by SMS/email.</p>,
        },
        {
          heading: 'Receiving Your Parcel',
          body: (
            <ul>
              <li>Please do not accept a parcel that appears tampered with, damaged or opened. Refuse delivery and inform us immediately.</li>
              <li>We recommend recording an unboxing video when opening your parcel; it helps us resolve any claim of damage or missing items quickly.</li>
              <li>Any transit damage or missing item must be reported within 48 hours of delivery.</li>
            </ul>
          ),
        },
        {
          heading: 'Failed Deliveries',
          body: <p>If a delivery fails due to an incorrect address, unavailability or refusal of a prepaid order, the parcel will be returned to us. Re-shipping charges may apply.</p>,
        },
      ]}
    />
  );
}
