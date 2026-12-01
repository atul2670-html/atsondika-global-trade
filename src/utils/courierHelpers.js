/**
 * Domestic & International Courier / Logistics Gateway Utilities
 * Supports multi-courier linking (Shiprocket, Delhivery, BlueDart, DTDC, DHL, FedEx, UPS, Aramex, etc.),
 * dynamic credential fields, automatic live carrier tracking URLs, and optional API booking/tracking relay.
 */

export const DOMESTIC_COURIER_OPTIONS = [
  { id: 'shiprocket', name: 'Shiprocket Aggregator (Recommended — 17+ Domestic Couriers, Auto AWB)' },
  { id: 'delhivery', name: 'Delhivery One / Surface & Air (Direct API + Waybill Tracking)' },
  { id: 'bluedart', name: 'BlueDart Express (Priority Air & Surface India)' },
  { id: 'dtdc', name: 'DTDC Express (Pan-India Parcel & Cargo)' },
  { id: 'ecom_express', name: 'Ecom Express (E-Commerce & OTP Verified Delivery)' },
  { id: 'xpressbees', name: 'Xpressbees Logistics (B2C & B2B Domestic)' },
  { id: 'shadowfax', name: 'Shadowfax Express (Hyperlocal & Intercity)' },
  { id: 'trackon', name: 'Trackon Courier (Prime Track & Commercial)' },
  { id: 'tirupati', name: 'Shree Tirupati Courier (Gujarat & Pan-India)' },
  { id: 'indiapost', name: 'India Post / Speed Post (All Pincodes & Rural)' },
  { id: 'vrl', name: 'VRL Logistics / Road Transport (Heavy B2B & Machinery LR)' },
  { id: 'custom', name: '✏️ Custom Domestic Courier / Transport API (પોતાની કુરિયર/ટ્રાન્સપોર્ટ API)' }
];

export const INTERNATIONAL_COURIER_OPTIONS = [
  { id: 'dhl', name: 'DHL Express Worldwide (Recommended — Global Air Express & Samples)' },
  { id: 'fedex', name: 'FedEx International Priority & Economy' },
  { id: 'ups', name: 'UPS Worldwide Express & Expedited' },
  { id: 'aramex', name: 'Aramex Global (Middle East, Europe & Africa Specialist)' },
  { id: 'shipglobal', name: 'ShipGlobal / Bombino Cross-Border (India Export Aggregator)' },
  { id: 'tnt', name: 'TNT Express International (Europe & UK Freight)' },
  { id: 'dpd', name: 'DPD / GLS International Parcel Network' },
  { id: 'custom', name: '✏️ Custom International Courier API (પોતાની Global Courier API)' }
];

export const DEFAULT_COURIER_GATEWAYS_CONFIG = {
  domestic: {
    status: 'active', // 'active' | 'disabled'
    provider: 'bluedart',
    customName: '',
    accountCode: '',
    apiKey: '',
    apiSecret: '',
    pickupPincode: '395023',
    pickupLocation: 'Surat Main Warehouse',
    trackingUrlTemplate: '',
    customEndpoint: '',
    billingMode: 'prepaid'
  },
  international: {
    status: 'active', // 'active' | 'disabled'
    provider: 'dhl',
    customName: '',
    accountCode: '',
    apiKey: '',
    apiSecret: '',
    pickupPincode: '395023',
    originCountry: 'IN',
    trackingUrlTemplate: '',
    customEndpoint: '',
    billingMode: 'prepaid' // 'prepaid' | 'freight_collect'
  },
  automation: {
    autoSelectLinkedCourier: true,
    includeTrackingLinkInAlerts: true,
    preferLiveApiBooking: false
  }
};

export const getCourierDisplayName = (providerId, customName = '') => {
  if (!providerId) return 'BlueDart Express';
  if (providerId === 'custom') return (customName && customName.trim()) || 'Custom Courier';
  const map = {
    shiprocket: 'Shiprocket',
    delhivery: 'Delhivery',
    bluedart: 'BlueDart Express',
    dtdc: 'DTDC Courier',
    ecom_express: 'Ecom Express',
    xpressbees: 'Xpressbees',
    shadowfax: 'Shadowfax',
    trackon: 'Trackon Courier',
    tirupati: 'Tirupati Courier',
    indiapost: 'India Post Speed Post',
    vrl: 'VRL Logistics',
    dhl: 'DHL Express',
    fedex: 'FedEx Express',
    ups: 'UPS Worldwide',
    aramex: 'Aramex',
    shipglobal: 'ShipGlobal Express',
    tnt: 'TNT Express',
    dpd: 'DPD International'
  };
  return map[providerId] || (customName && customName.trim()) || providerId;
};

export const resolveProviderIdFromName = (courierName = '') => {
  const s = String(courierName || '').toLowerCase();
  if (s.includes('shiprocket')) return 'shiprocket';
  if (s.includes('delhivery')) return 'delhivery';
  if (s.includes('bluedart') || s.includes('blue dart')) return 'bluedart';
  if (s.includes('dtdc')) return 'dtdc';
  if (s.includes('ecom')) return 'ecom_express';
  if (s.includes('xpressbees')) return 'xpressbees';
  if (s.includes('shadowfax')) return 'shadowfax';
  if (s.includes('trackon')) return 'trackon';
  if (s.includes('tirupati')) return 'tirupati';
  if (s.includes('india post') || s.includes('speed post')) return 'indiapost';
  if (s.includes('vrl')) return 'vrl';
  if (s.includes('dhl')) return 'dhl';
  if (s.includes('fedex')) return 'fedex';
  if (s.includes('ups')) return 'ups';
  if (s.includes('aramex')) return 'aramex';
  if (s.includes('shipglobal') || s.includes('bombino')) return 'shipglobal';
  if (s.includes('tnt')) return 'tnt';
  if (s.includes('dpd')) return 'dpd';
  return 'custom';
};

export const getCourierFieldConfig = (provider) => {
  switch (provider) {
    case 'shiprocket':
      return {
        accountLabel: 'Shiprocket Pickup Channel / Email',
        accountPlaceholder: 'e.g. dispatch@atsondikaglobaltrade.com',
        keyLabel: 'Shiprocket API Email / Key',
        keyPlaceholder: 'API user email or token...',
        secretLabel: 'Shiprocket API Password / Token',
        secretPlaceholder: 'API password or bearer token...',
        info: '📦 Shiprocket એક જ એકાઉન્ટમાં BlueDart, Delhivery, DTDC, Xpressbees અને Ecom Express ને ઓટો-AWB સાથે લિંક કરે છે.'
      };
    case 'delhivery':
      return {
        accountLabel: 'Delhivery Client / Warehouse Name',
        accountPlaceholder: 'e.g. ATSONDIKA_SURAT',
        keyLabel: 'Delhivery API Token',
        keyPlaceholder: 'Paste Delhivery API Token...',
        secretLabel: 'Pickup Center Code (Optional)',
        secretPlaceholder: 'e.g. SURAT_HUB_01',
        info: '🚚 Delhivery One API Token દ્વારા ડાયરેક્ટ Waybill જનરેશન અને લાઇવ ટ્રેકિંગ સપોર્ટ થાય છે.'
      };
    case 'dhl':
      return {
        accountLabel: 'DHL Express Account Number (9-Digit)',
        accountPlaceholder: 'e.g. 968472910',
        keyLabel: 'DHL API Key (Client ID)',
        keyPlaceholder: 'MyDHL API Key...',
        secretLabel: 'DHL API Secret',
        secretPlaceholder: 'MyDHL API Secret...',
        info: '✈️ DHL Express Global B2B અને Sample Air Cargo માટે Account No. તથા MyDHL API સપોર્ટ કરે છે.'
      };
    case 'fedex':
      return {
        accountLabel: 'FedEx Account Number',
        accountPlaceholder: 'e.g. 449182370',
        keyLabel: 'FedEx Client ID (API Key)',
        keyPlaceholder: 'FedEx Developer Client ID...',
        secretLabel: 'FedEx Client Secret',
        secretPlaceholder: 'FedEx Developer Secret Key...',
        info: '🌍 FedEx International Priority અને Economy માટે OAuth API અને Tracking URL સપોર્ટ.'
      };
    case 'ups':
      return {
        accountLabel: 'UPS Shipper Account Number',
        accountPlaceholder: 'e.g. 1Z999AA1',
        keyLabel: 'UPS Client ID',
        keyPlaceholder: 'UPS OAuth Client ID...',
        secretLabel: 'UPS Client Secret',
        secretPlaceholder: 'UPS Client Secret...',
        info: '📦 UPS Worldwide Express B2B શિપમેન્ટ અને લાઇવ ટ્રેકિંગ લિંક માટે.'
      };
    default:
      return {
        accountLabel: 'Courier Account / Customer ID',
        accountPlaceholder: 'e.g. ACC-ATSONDIKA-2026',
        keyLabel: 'API Key / Client Token (Optional)',
        keyPlaceholder: 'Paste API Key if Paid API enabled...',
        secretLabel: 'API Secret / Auth Token (Optional)',
        secretPlaceholder: 'Paste Secret Token...',
        info: '🔗 Account No. સેવ કરવાથી ડિસ્પેચ વખતે કુરિયર ઓટો-સિલેક્ટ થશે અને Live Carrier Tracking Link ઓટો બનશે.'
      };
  }
};

export const getCarrierTrackingUrl = (courierName, trackingNumber, customTemplate = '') => {
  const awb = String(trackingNumber || '').trim();
  if (!awb) return '';
  if (customTemplate && customTemplate.includes('{AWB}')) {
    return customTemplate.replace(/\{AWB\}/g, encodeURIComponent(awb));
  }
  const pid = resolveProviderIdFromName(courierName);
  const enc = encodeURIComponent(awb);
  const templateMap = {
    shiprocket: `https://shiprocket.co/tracking/${enc}`,
    delhivery: `https://www.delhivery.com/track/package/${enc}`,
    bluedart: `https://www.bluedart.com/tracking?trackFor=0&trackNo=${enc}`,
    dtdc: `https://www.dtdc.in/tracking/shipment-tracking.asp?strCnno=${enc}`,
    ecom_express: `https://ecomexpress.in/tracking/?awb_field=${enc}`,
    xpressbees: `https://www.xpressbees.com/track?isawb=Yes&trackid=${enc}`,
    shadowfax: `https://tracker.shadowfax.in/#/track/${enc}`,
    trackon: `https://trackon.in/data/track?awb=${enc}`,
    tirupati: `https://www.shreetirupaticourier.net/Frm_DocTrack.aspx?docno=${enc}`,
    indiapost: `https://www.indiapost.gov.in/_layouts/15/dop.portal.tracking/trackconsignment.aspx?consignment=${enc}`,
    vrl: `https://www.vrlgroup.in/track_consignment.aspx?lrno=${enc}`,
    dhl: `https://www.dhl.com/in-en/home/tracking.html?tracking-id=${enc}`,
    fedex: `https://www.fedex.com/fedextrack/?trknbr=${enc}`,
    ups: `https://www.ups.com/track?tracknum=${enc}`,
    aramex: `https://www.aramex.com/track/results?ShipmentNumber=${enc}`,
    shipglobal: `https://track.shipglobal.in/${enc}`,
    tnt: `https://www.tnt.com/express/en_in/site/shipping-tools/tracking.html?searchType=con&cons=${enc}`,
    dpd: `https://www.dpdgroup.com/tracking?parcelNumber=${enc}`
  };
  return templateMap[pid] || '';
};

export const getMergedCourierChoices = (courierGatewaysConfig) => {
  const domName = courierGatewaysConfig?.domestic?.status === 'active'
    ? getCourierDisplayName(courierGatewaysConfig.domestic.provider, courierGatewaysConfig.domestic.customName)
    : '';
  const intlName = courierGatewaysConfig?.international?.status === 'active'
    ? getCourierDisplayName(courierGatewaysConfig.international.provider, courierGatewaysConfig.international.customName)
    : '';

  const defaults = [
    'Shiprocket',
    'Delhivery',
    'BlueDart Express',
    'DTDC Courier',
    'Ecom Express',
    'Xpressbees',
    'Trackon Courier',
    'Tirupati Courier',
    'India Post Speed Post',
    'VRL Logistics',
    'DHL Express',
    'FedEx Express',
    'UPS Worldwide',
    'Aramex',
    'Self / Local Transport'
  ];

  return Array.from(new Set([domName, intlName, ...defaults].filter(Boolean)));
};

export const callCourierRelay = async ({ action = 'test', segment = 'domestic', accountConfig = {}, order = {} }) => {
  try {
    const resp = await fetch('/api/courier', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, segment, accountConfig, order })
    });
    if (!resp.ok) {
      return { success: false, mode: 'http_error', message: `Courier relay error (${resp.status})` };
    }
    return await resp.json();
  } catch (err) {
    return { success: false, mode: 'network_error', message: err.message || 'Courier relay unavailable' };
  }
};
