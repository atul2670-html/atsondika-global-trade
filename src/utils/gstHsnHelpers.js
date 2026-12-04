// GST / CBIC Central HSN Rate Lookup & Paid GSP API Configuration Helpers

export const GSP_PROVIDER_OPTIONS = [
  {
    id: 'cbic_local',
    name: '🇮🇳 CBIC Central HSN-GST Master (Built-in Free Database)',
    docsUrl: 'https://cbic-gst.gov.in/gst-goods-services-rates.html',
    requiresKey: false
  },
  {
    id: 'sandbox',
    name: '⚡ Sandbox.co.in GST & HSN API (api.sandbox.co.in)',
    docsUrl: 'https://developer.sandbox.co.in/',
    requiresKey: true
  },
  {
    id: 'cleartax',
    name: '📊 ClearTax GSP API (Clear GST Suvidha)',
    docsUrl: 'https://docs.cleartax.in/',
    requiresKey: true
  },
  {
    id: 'mastersindia',
    name: '🏢 Masters India GSP API (autoTax / GSTN)',
    docsUrl: 'https://www.mastersindia.co/',
    requiresKey: true
  },
  {
    id: 'irisgst',
    name: '🔷 IRIS Business / Peridot GSP API',
    docsUrl: 'https://www.irisgst.com/',
    requiresKey: true
  },
  {
    id: 'custom',
    name: '🔗 Custom GSP / Government / ERP GST Webhook URL',
    docsUrl: 'https://services.gst.gov.in/services/searchtarn',
    requiresKey: true
  }
];

export const DEFAULT_GST_GATEWAYS_CONFIG = {
  mode: 'hybrid', // 'cbic_only' | 'hybrid' | 'gsp_only'
  provider: 'cbic_local',
  status: 'active',
  apiKey: '',
  apiSecret: '',
  clientId: '',
  gstin: '',
  customEndpoint: '',
  autoFillOnHsnChange: true,
  customOverrides: {}
};

let cachedCbicMaster = null;
let cbicLoadPromise = null;

export async function loadCbicHsnMaster() {
  if (cachedCbicMaster) return cachedCbicMaster;
  if (cbicLoadPromise) return cbicLoadPromise;

  cbicLoadPromise = fetch('/data/cbic-hsn-gst.json')
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (data && typeof data === 'object') {
        cachedCbicMaster = data;
        return cachedCbicMaster;
      }
      return { chapters: {}, headings: {}, exact: {} };
    })
    .catch(() => ({ chapters: {}, headings: {}, exact: {} }))
    .finally(() => {
      cbicLoadPromise = null;
    });

  return cbicLoadPromise;
}

const VALID_SELECT_SLABS = [0, 3, 5, 12, 18, 28];

export function normalizeGstSlab(rateVal) {
  const num = parseFloat(rateVal);
  if (isNaN(num)) return null;
  if (VALID_SELECT_SLABS.includes(num)) return String(num);
  // Nearest standard slab fallback for rare rates (e.g. 0.25% / 1.5% diamonds)
  if (num < 1.5) return '0';
  if (num < 4) return '3';
  if (num < 8.5) return '5';
  if (num < 15) return '12';
  if (num < 23) return '18';
  return '28';
}

export async function callGstRelay(payload) {
  try {
    const resp = await fetch('/api/hsn-gst', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (!resp.ok) {
      return { success: false, mode: 'http_error', message: `HTTP ${resp.status}` };
    }
    return await resp.json();
  } catch (err) {
    return { success: false, mode: 'network_error', message: err.message };
  }
}

/**
 * Resolves GST Rate (%) for a given 2/4/6/8-digit HSN Code:
 * 1) Admin Custom HSN Overrides
 * 2) Live Paid GSP API (when configured & active in hybrid/gsp_only mode)
 * 3) Built-in CBIC Central HSN Master (Exact 8-digit -> 6-digit -> 4-digit Heading -> 2-digit Chapter)
 */
export async function lookupGstByHsn(hsnInput, gstConfig = DEFAULT_GST_GATEWAYS_CONFIG) {
  const cleanHsn = String(hsnInput || '').replace(/\D/g, '');
  if (cleanHsn.length < 2) {
    return { found: false, cleanHsn, reason: 'too_short' };
  }

  const cfg = { ...DEFAULT_GST_GATEWAYS_CONFIG, ...(gstConfig || {}) };
  const overrides = cfg.customOverrides || {};

  // 1. Check Admin Custom HSN Overrides (8 -> 6 -> 4 -> 2 digit)
  const prefixes = [cleanHsn];
  if (cleanHsn.length > 6) prefixes.push(cleanHsn.slice(0, 6));
  if (cleanHsn.length > 4) prefixes.push(cleanHsn.slice(0, 4));
  if (cleanHsn.length > 2) prefixes.push(cleanHsn.slice(0, 2));

  for (const key of prefixes) {
    const ov = overrides[key];
    if (ov !== undefined && ov !== null) {
      const rateNum = typeof ov === 'object' ? parseFloat(ov.rate) : parseFloat(ov);
      if (!isNaN(rateNum)) {
        return {
          found: true,
          cleanHsn,
          matchedCode: key,
          matchedLevel: 'custom_override',
          gstRate: normalizeGstSlab(rateNum) || String(rateNum),
          rawRate: rateNum,
          desc: (typeof ov === 'object' && ov.desc) ? ov.desc : `Custom Admin Rule (${key})`,
          note: '',
          source: 'Admin Custom Override'
        };
      }
    }
  }

  // 2. Live Paid GSP API Lookup (if configured & active)
  if (
    cfg.status === 'active' &&
    cfg.mode !== 'cbic_only' &&
    cfg.provider !== 'cbic_local' &&
    (cfg.apiKey || cfg.customEndpoint)
  ) {
    const gspRes = await callGstRelay({
      action: 'lookup',
      hsnCode: cleanHsn,
      accountConfig: cfg
    });
    if (gspRes && gspRes.success && gspRes.gstRate !== undefined && gspRes.gstRate !== null) {
      const rateNum = parseFloat(gspRes.gstRate);
      if (!isNaN(rateNum)) {
        return {
          found: true,
          cleanHsn,
          matchedCode: cleanHsn,
          matchedLevel: 'gsp_live',
          gstRate: normalizeGstSlab(rateNum) || String(rateNum),
          rawRate: rateNum,
          desc: gspRes.description || `Live GSP Rate for HSN ${cleanHsn}`,
          note: '',
          source: gspRes.source || `${cfg.provider.toUpperCase()} Live GSP`
        };
      }
    }
    if (cfg.mode === 'gsp_only') {
      return { found: false, cleanHsn, reason: 'gsp_not_found' };
    }
  }

  // 3. Built-in CBIC Central HSN Master Database (8 -> 6 -> 4 -> 2 digit)
  const master = await loadCbicHsnMaster();
  const exactMap = master?.exact || {};
  const headingsMap = master?.headings || {};
  const chaptersMap = master?.chapters || {};

  // Exact 8-digit or 6-digit
  if (exactMap[cleanHsn]) {
    const hit = exactMap[cleanHsn];
    return {
      found: true,
      cleanHsn,
      matchedCode: cleanHsn,
      matchedLevel: cleanHsn.length >= 8 ? '8-digit' : `${cleanHsn.length}-digit`,
      gstRate: normalizeGstSlab(hit.rate) || String(hit.rate),
      rawRate: hit.rate,
      desc: hit.desc || '',
      note: hit.note || '',
      source: 'CBIC Central HSN Master'
    };
  }

  if (cleanHsn.length > 6 && exactMap[cleanHsn.slice(0, 6)]) {
    const code6 = cleanHsn.slice(0, 6);
    const hit = exactMap[code6];
    return {
      found: true,
      cleanHsn,
      matchedCode: code6,
      matchedLevel: '6-digit',
      gstRate: normalizeGstSlab(hit.rate) || String(hit.rate),
      rawRate: hit.rate,
      desc: hit.desc || '',
      note: hit.note || '',
      source: 'CBIC Central HSN Master'
    };
  }

  // 4-digit Heading
  if (cleanHsn.length >= 4) {
    const code4 = cleanHsn.slice(0, 4);
    if (headingsMap[code4]) {
      const hit = headingsMap[code4];
      return {
        found: true,
        cleanHsn,
        matchedCode: code4,
        matchedLevel: '4-digit Heading',
        gstRate: normalizeGstSlab(hit.rate) || String(hit.rate),
        rawRate: hit.rate,
        desc: hit.desc || '',
        note: hit.note || '',
        source: 'CBIC Central HSN Master'
      };
    }
  }

  // 2-digit Chapter
  const code2 = cleanHsn.slice(0, 2);
  if (chaptersMap[code2]) {
    const hit = chaptersMap[code2];
    return {
      found: true,
      cleanHsn,
      matchedCode: code2,
      matchedLevel: '2-digit Chapter',
      gstRate: normalizeGstSlab(hit.rate) || String(hit.rate),
      rawRate: hit.rate,
      desc: hit.desc || '',
      note: hit.note || '',
      source: 'CBIC Central Chapter Master'
    };
  }

  return { found: false, cleanHsn, reason: 'not_found' };
}
