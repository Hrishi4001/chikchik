import { PINCODE_DATABASE } from '@/lib/data';
import type { DelhiveryScan, Order } from '@/lib/types';

export type DelhiveryEnv = 'production' | 'staging';

const STATE_NAMES: Record<string, string> = {
  AN: 'Andaman and Nicobar Islands',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CH: 'Chandigarh',
  DD: 'Dadra and Nagar Haveli and Daman and Diu',
  DL: 'Delhi',
  DN: 'Dadra and Nagar Haveli',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu and Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OR: 'Odisha',
  OD: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  TS: 'Telangana',
  TG: 'Telangana',
  UK: 'Uttarakhand',
  UT: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal'
};

const METRO_STATES = new Set(['DL', 'HR', 'UP', 'MH', 'KA', 'TN', 'TS', 'TG', 'WB', 'GJ']);

export class DelhiveryError extends Error {
  constructor(message: string, public readonly status = 502) {
    super(message);
  }
}

export function getDelhiveryConfig() {
  const token = process.env.DELHIVERY_API_TOKEN?.trim() || '';
  const env: DelhiveryEnv = process.env.DELHIVERY_ENV === 'staging' ? 'staging' : 'production';
  const baseUrl = env === 'staging' ? 'https://staging-express.delhivery.com' : 'https://track.delhivery.com';
  const pickupLocation = process.env.DELHIVERY_PICKUP_LOCATION?.trim() || 'Home';
  const originPincode = process.env.DELHIVERY_ORIGIN_PINCODE?.trim() || '110059';
  const sellerName = process.env.DELHIVERY_SELLER_NAME?.trim() || 'Chikchik';
  const returnAddress =
    process.env.DELHIVERY_RETURN_ADDRESS?.trim() ||
    'H.No. RZ-23B, Subhash Park Extension, Uttam Nagar, New Delhi, Delhi, 110059';
  const returnCity = process.env.DELHIVERY_RETURN_CITY?.trim() || 'Delhi';
  const returnState = process.env.DELHIVERY_RETURN_STATE?.trim() || 'Delhi';
  const returnPin = process.env.DELHIVERY_RETURN_PIN?.trim() || originPincode;
  const returnPhone = process.env.DELHIVERY_RETURN_PHONE?.trim() || '9151414949';

  return {
    configured: Boolean(token),
    token,
    env,
    baseUrl,
    pickupLocation,
    originPincode,
    sellerName,
    returnAddress,
    returnCity,
    returnState,
    returnPin,
    returnPhone
  };
}

export interface ServiceabilityResult {
  pincode: string;
  serviceable: boolean;
  city: string;
  state: string;
  stateCode?: string;
  cod: boolean;
  prepaid: boolean;
  isOda: boolean;
  days: number;
  expressDays?: number;
  tatSource?: 'delhivery' | 'estimate';
  remarks?: string;
  source: 'delhivery' | 'fallback';
}

function estimateDays(originPin: string, destPin: string, stateCode: string, isOda: boolean): number {
  if (destPin.slice(0, 2) === originPin.slice(0, 2)) return 2;
  if (isOda) return 6;
  if (METRO_STATES.has(stateCode)) return 3;
  return 5;
}

async function fetchDelhiveryTat(
  baseUrl: string,
  token: string,
  originPin: string,
  destPin: string,
  mot: 'S' | 'E'
): Promise<number | null> {
  try {
    const res = await fetch(
      `${baseUrl}/api/dc/expected_tat?origin_pin=${originPin}&destination_pin=${destPin}&mot=${mot}&pdt=B2C`,
      {
        headers: {
          Authorization: `Token ${token}`,
          Accept: 'application/json'
        },
        next: { revalidate: 3600 }
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { success?: boolean; data?: { tat?: number } };
    const tat = Number(json?.data?.tat);
    return json?.success && Number.isFinite(tat) && tat > 0 ? Math.round(tat) : null;
  } catch {
    return null;
  }
}

export async function checkDelhiveryServiceability(rawPin: string): Promise<ServiceabilityResult> {
  const pincode = rawPin.replace(/\D/g, '').slice(0, 6);
  if (!/^[1-9]\d{5}$/.test(pincode)) {
    return {
      pincode,
      serviceable: false,
      city: '',
      state: '',
      cod: false,
      prepaid: false,
      isOda: false,
      days: 0,
      remarks: 'Enter a valid 6-digit Indian pincode',
      source: 'fallback'
    };
  }

  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    const local = PINCODE_DATABASE[pincode];
    return {
      pincode,
      serviceable: true,
      city: local?.city || '',
      state: local?.state || '',
      cod: true,
      prepaid: true,
      isOda: false,
      days: local?.days ?? 4,
      source: 'fallback'
    };
  }

  try {
    const res = await fetch(`${cfg.baseUrl}/c/api/pin-codes/json/?filter_codes=${pincode}`, {
      headers: {
        Authorization: `Token ${cfg.token}`,
        Accept: 'application/json'
      },
      next: { revalidate: 3600 }
    });

    if (!res.ok) {
      throw new Error(`Delhivery HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      delivery_codes?: Array<{
        postal_code?: {
          pin?: number;
          district?: string;
          state_code?: string;
          cod?: string;
          pre_paid?: string;
          is_oda?: string;
          remarks?: string;
        };
      }>;
    };

    const entry = data.delivery_codes?.[0]?.postal_code;
    if (!entry) {
      return {
        pincode,
        serviceable: false,
        city: '',
        state: '',
        cod: false,
        prepaid: false,
        isOda: false,
        days: 0,
        remarks: 'Delhivery does not service this pincode yet',
        source: 'delhivery'
      };
    }

    const stateCode = (entry.state_code || '').toUpperCase();
    const state = STATE_NAMES[stateCode] || stateCode;
    const city = entry.district || PINCODE_DATABASE[pincode]?.city || '';
    const prepaid = entry.pre_paid === 'Y';
    const cod = entry.cod === 'Y';
    const isOda = entry.is_oda === 'Y';
    const remarks = entry.remarks?.trim() || undefined;
    const serviceable = (prepaid || cod) && remarks !== 'NSZ';

    const fallbackDays = estimateDays(cfg.originPincode, pincode, stateCode, isOda);
    let days = fallbackDays;
    let expressDays = Math.max(1, fallbackDays - 1);
    let tatSource: 'delhivery' | 'estimate' = 'estimate';

    if (serviceable) {
      const [surfaceTat, expressTat] = await Promise.all([
        fetchDelhiveryTat(cfg.baseUrl, cfg.token, cfg.originPincode, pincode, 'S'),
        fetchDelhiveryTat(cfg.baseUrl, cfg.token, cfg.originPincode, pincode, 'E')
      ]);
      if (surfaceTat !== null) {
        days = surfaceTat;
        tatSource = 'delhivery';
      }
      if (expressTat !== null) {
        expressDays = expressTat;
        tatSource = 'delhivery';
      } else if (surfaceTat !== null) {
        expressDays = Math.max(1, surfaceTat - 1);
      }
    }

    return {
      pincode,
      serviceable,
      city,
      state,
      stateCode,
      cod,
      prepaid,
      isOda,
      days,
      expressDays,
      tatSource,
      remarks,
      source: 'delhivery'
    };
  } catch (err) {
    console.error('[delhivery] serviceability check failed', pincode, err);
    const local = PINCODE_DATABASE[pincode];
    return {
      pincode,
      serviceable: true,
      city: local?.city || '',
      state: local?.state || '',
      cod: true,
      prepaid: true,
      isOda: false,
      days: local?.days ?? 4,
      source: 'fallback'
    };
  }
}

export interface CreateShipmentOptions {
  pickupLocation?: string;
  shippingMode?: 'Surface' | 'Express';
  weightGrams?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
}

export interface CreateShipmentResult {
  waybill: string;
  status: string;
  pickupLocation: string;
  shippingMode: 'Surface' | 'Express';
  remarks?: string[];
}

export async function createDelhiveryShipment(
  order: Order,
  opts: CreateShipmentOptions = {}
): Promise<CreateShipmentResult> {
  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    throw new DelhiveryError('DELHIVERY_API_TOKEN is not configured on the server', 503);
  }

  const addr = order.shippingAddress;
  if (!addr?.street || !addr?.pincode) {
    throw new DelhiveryError('Order is missing a complete shipping address or pincode', 400);
  }

  const pickupLocation = opts.pickupLocation?.trim() || cfg.pickupLocation;
  const shippingMode: 'Surface' | 'Express' =
    opts.shippingMode || (order.shippingMethod === 'express' ? 'Express' : 'Surface');
  const totalQty = order.items.reduce((sum, i) => sum + i.quantity, 0) || 1;
  const weightGrams = Math.max(50, Math.round(opts.weightGrams || totalQty * 150));
  const lengthCm = Math.max(5, Math.round(opts.lengthCm || 12));
  const widthCm = Math.max(5, Math.round(opts.widthCm || 10));
  const heightCm = Math.max(2, Math.round(opts.heightCm || 5));

  const isCod = order.paymentMethod === 'COD';
  const fullAddress = [addr.street, addr.apartment].filter(Boolean).join(', ');
  const productsDesc = order.items
    .map((i) => `${i.productTitle}${i.quantity > 1 ? ` x${i.quantity}` : ''}`)
    .join(', ')
    .slice(0, 200);
  const phone = (addr.phone || order.customerPhone || '').replace(/\D/g, '').slice(-10);

  const payload = {
    shipments: [
      {
        name: (addr.fullName || order.customerName || 'Customer').slice(0, 80),
        add: fullAddress.slice(0, 250),
        pin: addr.pincode.replace(/\D/g, '').slice(0, 6),
        city: addr.city || '',
        state: addr.state || '',
        country: 'India',
        phone,
        order: order.orderNumber,
        payment_mode: isCod ? 'COD' : 'Prepaid',
        return_pin: cfg.returnPin,
        return_city: cfg.returnCity,
        return_phone: cfg.returnPhone,
        return_add: cfg.returnAddress,
        return_state: cfg.returnState,
        return_country: 'India',
        products_desc: productsDesc || 'Chikchik Order',
        hsn_code: '',
        cod_amount: isCod ? String(order.total) : '0',
        order_date: order.createdAt.slice(0, 10),
        total_amount: String(order.total),
        seller_add: cfg.returnAddress,
        seller_name: cfg.sellerName,
        seller_inv: order.orderNumber,
        quantity: String(totalQty),
        waybill: '',
        shipment_width: String(widthCm),
        shipment_height: String(heightCm),
        shipment_length: String(lengthCm),
        weight: String(weightGrams),
        shipping_mode: shippingMode,
        address_type: 'home'
      }
    ],
    pickup_location: {
      name: pickupLocation
    }
  };

  const formBody = `format=json&data=${encodeURIComponent(JSON.stringify(payload))}`;

  const res = await fetch(`${cfg.baseUrl}/api/cmu/create.json`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${cfg.token}`,
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: formBody
  });

  const text = await res.text();
  let json: {
    success?: boolean;
    rmk?: string;
    packages?: Array<{
      waybill?: string;
      status?: string;
      remarks?: string[];
      refnum?: string;
    }>;
  };
  try {
    json = JSON.parse(text);
  } catch {
    throw new DelhiveryError(`Delhivery returned invalid response (${res.status}): ${text.slice(0, 200)}`, 502);
  }

  const pkg = json.packages?.[0];
  if (!res.ok || json.success === false || !pkg?.waybill || pkg.status === 'Fail') {
    const reasons = [
      ...(Array.isArray(pkg?.remarks) ? pkg.remarks : []),
      json.rmk
    ]
      .filter(Boolean)
      .join(' · ');
    throw new DelhiveryError(reasons || `Delhivery rejected shipment creation (HTTP ${res.status})`, 400);
  }

  return {
    waybill: pkg.waybill,
    status: pkg.status || 'Manifested',
    pickupLocation,
    shippingMode,
    remarks: pkg.remarks
  };
}

export interface TrackingResult {
  waybill: string;
  status: string;
  statusLocation: string;
  statusDateTime: string;
  instructions?: string;
  expectedDeliveryDate?: string;
  origin?: string;
  destination?: string;
  scans: DelhiveryScan[];
}

export async function trackDelhiveryShipment(waybill: string): Promise<TrackingResult> {
  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    throw new DelhiveryError('DELHIVERY_API_TOKEN is not configured', 503);
  }

  const cleanWaybill = waybill.trim();
  const res = await fetch(
    `${cfg.baseUrl}/api/v1/packages/json/?waybill=${encodeURIComponent(cleanWaybill)}`,
    {
      headers: {
        Authorization: `Token ${cfg.token}`,
        Accept: 'application/json'
      },
      cache: 'no-store'
    }
  );

  if (!res.ok) {
    throw new DelhiveryError(`Delhivery tracking failed (HTTP ${res.status})`, 502);
  }

  const json = (await res.json()) as {
    Error?: string;
    ShipmentData?: Array<{
      Shipment?: {
        AWB?: string;
        Origin?: string;
        Destination?: string;
        ExpectedDeliveryDate?: string;
        Status?: {
          Status?: string;
          StatusLocation?: string;
          StatusDateTime?: string;
          Instructions?: string;
        };
        Scans?: Array<{
          ScanDetail?: {
            Scan?: string;
            ScannedLocation?: string;
            ScanDateTime?: string;
            Instructions?: string;
          };
        }>;
      };
    }>;
  };

  if (json.Error) {
    throw new DelhiveryError(json.Error, 404);
  }

  const shipment = json.ShipmentData?.[0]?.Shipment;
  if (!shipment) {
    throw new DelhiveryError(`No tracking data found yet for AWB ${cleanWaybill}`, 404);
  }

  const scans: DelhiveryScan[] = (shipment.Scans || [])
    .map((s) => ({
      status: s.ScanDetail?.Scan || '',
      location: s.ScanDetail?.ScannedLocation || '',
      time: s.ScanDetail?.ScanDateTime || '',
      instructions: s.ScanDetail?.Instructions || undefined
    }))
    .filter((s) => s.status)
    .reverse();

  return {
    waybill: shipment.AWB || cleanWaybill,
    status: shipment.Status?.Status || 'Manifested',
    statusLocation: shipment.Status?.StatusLocation || '',
    statusDateTime: shipment.Status?.StatusDateTime || '',
    instructions: shipment.Status?.Instructions || undefined,
    expectedDeliveryDate: shipment.ExpectedDeliveryDate || undefined,
    origin: shipment.Origin || undefined,
    destination: shipment.Destination || undefined,
    scans
  };
}

export async function getDelhiveryLabelUrl(waybill: string): Promise<{ pdfUrl?: string; raw?: unknown }> {
  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    throw new DelhiveryError('DELHIVERY_API_TOKEN is not configured', 503);
  }

  const res = await fetch(
    `${cfg.baseUrl}/api/p/packing_slip?wbns=${encodeURIComponent(waybill.trim())}&pdf=true&pdf_size=4R`,
    {
      headers: {
        Authorization: `Token ${cfg.token}`,
        Accept: 'application/json'
      },
      cache: 'no-store'
    }
  );

  if (!res.ok) {
    throw new DelhiveryError(`Delhivery label fetch failed (HTTP ${res.status})`, 502);
  }

  const json = (await res.json()) as {
    packages?: Array<{ pdf_download_link?: string }>;
  };

  const pdfUrl = json.packages?.[0]?.pdf_download_link;
  return { pdfUrl, raw: json };
}

export async function cancelDelhiveryShipment(waybill: string): Promise<{ cancelled: boolean; message?: string }> {
  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    throw new DelhiveryError('DELHIVERY_API_TOKEN is not configured', 503);
  }

  const res = await fetch(`${cfg.baseUrl}/api/p/edit`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${cfg.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      waybill: waybill.trim(),
      cancellation: 'true'
    })
  });

  const text = await res.text();
  let json: { status?: boolean; remark?: string; error?: string } = {};
  try {
    json = JSON.parse(text);
  } catch {
    // plain text response
  }

  if (!res.ok || json.status === false) {
    throw new DelhiveryError(json.remark || json.error || `Could not cancel AWB (HTTP ${res.status})`, 400);
  }

  return { cancelled: true, message: json.remark || 'Shipment cancelled on Delhivery' };
}

export async function requestDelhiveryPickup(opts: {
  pickupLocation?: string;
  pickupDate: string; // YYYY-MM-DD
  pickupTime: string; // HH:mm:ss
  expectedPackageCount?: number;
}): Promise<{ pickupId?: string; message?: string }> {
  const cfg = getDelhiveryConfig();
  if (!cfg.configured) {
    throw new DelhiveryError('DELHIVERY_API_TOKEN is not configured', 503);
  }

  const res = await fetch(`${cfg.baseUrl}/fm/request/new/`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${cfg.token}`,
      'Content-Type': 'application/json',
      Accept: 'application/json'
    },
    body: JSON.stringify({
      pickup_location: opts.pickupLocation?.trim() || cfg.pickupLocation,
      pickup_date: opts.pickupDate,
      pickup_time: opts.pickupTime,
      expected_package_count: Math.max(1, opts.expectedPackageCount || 1)
    })
  });

  const text = await res.text();
  let json: { pickup_id?: string | number; pr_exist?: boolean; data?: { message?: string }; error?: { message?: string } } = {};
  try {
    json = JSON.parse(text);
  } catch {
    throw new DelhiveryError(`Delhivery pickup request failed (HTTP ${res.status})`, 502);
  }

  if (!res.ok) {
    const msg = json.data?.message || json.error?.message || text.slice(0, 200);
    throw new DelhiveryError(msg || `Delhivery pickup request failed (HTTP ${res.status})`, 400);
  }

  return {
    pickupId: json.pickup_id ? String(json.pickup_id) : undefined,
    message: json.pr_exist ? 'A pickup request already exists for this date/slot' : 'Pickup scheduled with Delhivery'
  };
}
