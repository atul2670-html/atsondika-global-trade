import React, { createContext, useContext, useState, useEffect, useRef, useMemo } from 'react';
import { initialProductsData, defaultBranchOffices, defaultCertificates, defaultEngineeringMachines, translations, defaultCompanyProfiles, seaFreightPorts, airCargoRoutes } from '../data/initialData.js';
import { toUSEnglishAddress, convertGoogleDriveUrl } from '../utils/address.js';
import { realtimeEngine, pushGlobalCloudSync, pullGlobalCloudSync, subscribeToGlobalCloudPush, fetchLiveExchangeRates, DEFAULT_CURRENCIES, LIVE_TICKER_ITEMS } from '../utils/realtimeSync.js';
import { DEFAULT_NOTIFICATION_CONFIG } from '../utils/notificationHelpers.js';
import { DEFAULT_COURIER_GATEWAYS_CONFIG } from '../utils/courierHelpers.js';
import { DEFAULT_GST_GATEWAYS_CONFIG } from '../utils/gstHsnHelpers.js';

const initialStoreData = {};

function safeLocalStorageSet(key, value) {
  const strVal = typeof value === 'string' ? value : JSON.stringify(value);
  try {
    localStorage.setItem(key, strVal);
  } catch (e) {
    const legacyKeysToClean = [
      'custom_added_products_v7',
      'custom_added_products_v6',
      'custom_added_products_master',
      'site_company_profiles_v2',
      'site_company_profiles_v1',
      'site_hero_banner_v3',
      'site_hero_banner_v2'
    ];
    legacyKeysToClean.forEach(k => {
      try { localStorage.removeItem(k); } catch (err) {}
    });
    try {
      localStorage.setItem(key, strVal);
    } catch (e2) {
      console.warn(`localStorage quota exceeded for ${key}`);
    }
  }
}

const AppContext = createContext();

export function AppProvider({ children }) {
  const [currentLang, setCurrentLang] = useState('en');

  // Dynamic 50+ Global Currencies with Live FX Auto-Fetcher
  const [currenciesList, setCurrenciesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_all_currencies_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    return DEFAULT_CURRENCIES;
  });

  useEffect(() => {
    const legacyKeysToPurge = [
      'custom_added_products_v7',
      'custom_added_products_v6',
      'custom_added_products_master',
      'site_company_profiles_v2',
      'site_company_profiles_v1',
      'site_hero_banner_v3',
      'site_hero_banner_v2'
    ];
    legacyKeysToPurge.forEach(k => {
      try { localStorage.removeItem(k); } catch(e) {}
    });
  }, []);

  // Dynamic 50+ Global Currencies with Live FX Auto-Fetcher & Live Rates Sync Map
  const [liveRates, setLiveRates] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_live_fx_map_v1') || 'null');
      if (stored && typeof stored === 'object' && Object.keys(stored).length > 0) return stored;
    } catch(e) {}
    const defMap = {};
    DEFAULT_CURRENCIES.forEach(c => { defMap[c.code] = c.rate; });
    return defMap;
  });

  const updateLiveFxRates = async (incomingRates = null) => {
    let ratesObj = incomingRates;
    if (!ratesObj) {
      ratesObj = await fetchLiveExchangeRates();
    }
    if (ratesObj && typeof ratesObj === 'object' && Object.keys(ratesObj).length > 0) {
      setLiveRates(prev => {
        const merged = { ...prev, ...ratesObj };
        try { localStorage.setItem('site_live_fx_map_v1', JSON.stringify(merged)); } catch(e) {}
        return merged;
      });

      setCurrenciesList(prev => {
        const updated = prev.map(curr => {
          if (ratesObj[curr.code] !== undefined) {
            return { ...curr, rate: ratesObj[curr.code] };
          }
          return curr;
        });
        try { localStorage.setItem('site_all_currencies_v1', JSON.stringify(updated)); } catch(e) {}
        return updated;
      });

      setCurrentCurrency(prev => {
        if (prev && prev.code && ratesObj[prev.code] !== undefined) {
          const nextRate = ratesObj[prev.code];
          if (prev.rate !== nextRate) {
            const nextCurr = { ...prev, rate: nextRate };
            try { localStorage.setItem('site_active_currency_v1', JSON.stringify(nextCurr)); } catch(e) {}
            return nextCurr;
          }
        }
        return prev;
      });
    }
  };

  useEffect(() => {
    updateLiveFxRates();
    const interval = setInterval(() => updateLiveFxRates(), 60000);
    return () => clearInterval(interval);
  }, []);

  // Admin Password & Mobile OTP Password Reset State
  const [adminPassword, setAdminPassword] = useState(() => {
    try { return localStorage.getItem('site_admin_password_v1') || 'Aip261970@'; }
    catch(e) { return 'Aip261970@'; }
  });

  const [adminMobile, setAdminMobile] = useState(() => {
    try { return localStorage.getItem('site_admin_mobile_v1') || '+91 78619 97755'; }
    catch(e) { return '+91 78619 97755'; }
  });

  // Admin Login State - Default FALSE for visitor safety (Only true when admin logs in)
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(() => {
    try { return localStorage.getItem('admin_access_unlocked_v1') === 'true'; }
    catch(e) { return false; }
  });

  // Helper to strictly ensure Atsondika Global Trade is always the Primary Main Company at Index 0
  const ensurePrimaryAtsondika = (list) => {
    if (!Array.isArray(list) || list.length === 0) return defaultCompanyProfiles;
    const atsondikaProfile = defaultCompanyProfiles[0]; // id: "comp_1", name: "Atsondika Global Trade"
    
    let result = [...list];
    const existingIdx = result.findIndex(c => c && (c.id === 'comp_1' || (c.name && c.name.toLowerCase().includes('atsondika'))));
    
    if (existingIdx > 0) {
      // Bring existing Atsondika Global Trade to index 0 as Primary Company
      const [found] = result.splice(existingIdx, 1);
      result.unshift(found);
    } else if (existingIdx === -1) {
      // Atsondika Global Trade must always lead as Primary Company
      result.unshift(atsondikaProfile);
    }
    return result;
  };

  // Multi-Company Profile & Switcher State (Atsondika Global Trade is Permanent Primary Company)
  const [companiesList, setCompaniesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_company_profiles_v3') || localStorage.getItem('site_company_profiles_v2') || localStorage.getItem('site_company_profiles_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) {
        return ensurePrimaryAtsondika(stored);
      }
    } catch(e) {}
    return defaultCompanyProfiles;
  });

  useEffect(() => {
    try {
      const ensured = ensurePrimaryAtsondika(companiesList);
      localStorage.setItem('site_company_profiles_v3', JSON.stringify(ensured));
      localStorage.setItem('site_company_profiles_v2', JSON.stringify(ensured));
      localStorage.setItem('site_company_profiles_v1', JSON.stringify(ensured));
    } catch(e) {}
  }, [companiesList]);

  const [activeCompanyId, setActiveCompanyId] = useState(() => {
    try {
      const saved = localStorage.getItem('site_active_company_id_v1');
      if (saved) return saved;
    } catch(e) {}
    return 'comp_1';
  });
  const [currentCategory, setCurrentCategory] = useState('all');
  const [searchFilterQuery, setSearchFilterQuery] = useState('');
  const [productViewMode, setProductViewMode] = useState('grid'); // 'grid' | 'list' | 'compare'
  
  // Trade Mode System State: 'global' (B2B Export) | 'local' (B2C E-Commerce)
  const [tradeMode, setTradeMode] = useState(() => {
    try { return localStorage.getItem('site_trade_mode_v1') || 'global'; }
    catch(e) { return 'global'; }
  });

  const changeTradeMode = (mode) => {
    setTradeMode(mode);
    try { localStorage.setItem('site_trade_mode_v1', mode); } catch(e) {}
  };

  // Multi-Vendor Merchant / Supplier System State
  const [merchantsList, setMerchantsList] = useState(() => {
    try {
      const stored = localStorage.getItem('site_merchants_list_v1');
      if (stored) return JSON.parse(stored);
    } catch(e) {}
    return [
      {
        id: 'merchant-demo-1',
        businessName: 'Surat Silk & Garment House',
        brandName: 'Surat Silks',
        contactPerson: 'Rameshbhai Patel',
        phone: '+91 98250 11223',
        email: 'info@suratsilks.com',
        city: 'Surat',
        state: 'Gujarat',
        gstin: '24AAACS1122E1Z4',
        businessType: 'Manufacturer & Exporter',
        status: 'approved',
        registeredAt: 'Aug 20, 2026'
      }
    ];
  });

  const [currentMerchant, setCurrentMerchant] = useState(() => {
    try {
      const stored = localStorage.getItem('site_current_merchant_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed && typeof parsed === 'object' && parsed.id && parsed.businessName) {
          return parsed;
        }
      }
    } catch(e) {}
    return null;
  });

  const [merchantProductsList, setMerchantProductsList] = useState(() => {
    try {
      const stored = localStorage.getItem('site_merchant_products_v1');
      if (stored) return JSON.parse(stored);
    } catch(e) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('site_merchants_list_v1', JSON.stringify(merchantsList));
    } catch(e) {}
  }, [merchantsList]);

  useEffect(() => {
    try {
      if (currentMerchant) localStorage.setItem('site_current_merchant_v1', JSON.stringify(currentMerchant));
      else localStorage.removeItem('site_current_merchant_v1');
    } catch(e) {}
  }, [currentMerchant]);

  useEffect(() => {
    try {
      localStorage.setItem('site_merchant_products_v1', JSON.stringify(merchantProductsList));
    } catch(e) {}
  }, [merchantProductsList]);

  // Admin Commission & Seller Approval System State
  const [adminCommissionRate, setAdminCommissionRate] = useState(() => {
    try { return parseFloat(localStorage.getItem('site_admin_commission_rate_v1')) || 2.5; }
    catch(e) { return 2.5; }
  });

  // Global Forex Risk Buffer State (Default 2.5%)
  const [forexRiskBuffer, setForexRiskBuffer] = useState(() => {
    try {
      const saved = localStorage.getItem('site_forex_risk_buffer_v1');
      if (saved !== null && saved !== undefined) return parseFloat(saved);
    } catch(e) {}
    return 2.5;
  });

  const saveForexRiskBuffer = (val) => {
    const num = parseFloat(val);
    const validBuffer = isNaN(num) ? 2.5 : Math.max(0, Math.min(25, num));
    setForexRiskBuffer(validBuffer);
    try { localStorage.setItem('site_forex_risk_buffer_v1', validBuffer.toString()); } catch(e) {}
    syncToServer({ forexRiskBuffer: validBuffer });
    showLiveToast(`🛡️ Forex Risk Buffer updated to +${validBuffer}%`, 'success');
  };

  const [requireProductApproval, setRequireProductApproval] = useState(() => {
    try {
      const stored = localStorage.getItem('site_require_product_approval_v1');
      return stored !== null ? stored === 'true' : false;
    } catch(e) { return false; }
  });

  const saveAdminCommissionRate = (rate) => {
    const num = parseFloat(rate);
    const validRate = isNaN(num) ? 2.5 : Math.max(0, Math.min(50, num));
    setAdminCommissionRate(validRate);
    try { localStorage.setItem('site_admin_commission_rate_v1', validRate.toString()); } catch(e) {}
    syncToServer({ adminCommissionRate: validRate });
    showLiveToast(`💰 Admin Commission set to ${validRate}%`, 'success');
  };

  const saveRequireProductApproval = (val) => {
    const boolVal = Boolean(val);
    setRequireProductApproval(boolVal);
    try { localStorage.setItem('site_require_product_approval_v1', boolVal.toString()); } catch(e) {}
    syncToServer({ requireProductApproval: boolVal });
    showLiveToast(`⚙️ Product Approval Policy updated: ${boolVal ? 'Manual Admin Approval Required' : 'Auto Approve'}`, 'info');
  };

  // Payment Gateways Architecture State (Local: Multi-gateway / Custom | Global: Multi-gateway / Custom)
  const defaultPaymentGatewaysConfig = {
    local: {
      provider: 'razorpay',
      status: 'active',
      keyId: 'rzp_live_ATS_LOCAL_2026',
      keySecret: '••••••••••••••••',
      merchantName: 'Atsondika Local Trade',
      customName: '',
      upiId: ''
    },
    global: {
      provider: 'skydo',
      status: 'active',
      accountId: 'SKYDO-EXP-ATS-2026',
      swiftCode: 'SKYDUS33XXX',
      ibanVirtualAccount: 'US89 SKYD 1002 9984 001',
      accountName: 'Atsondika Global Trade Export Escrow',
      customName: ''
    }
  };

  const [paymentGatewaysConfig, setPaymentGatewaysConfig] = useState(() => {
    try {
      const stored = localStorage.getItem('site_payment_gateways_config_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          local: { ...defaultPaymentGatewaysConfig.local, ...(parsed.local || {}) },
          global: { ...defaultPaymentGatewaysConfig.global, ...(parsed.global || {}) }
        };
      }
    } catch(e) {}
    return defaultPaymentGatewaysConfig;
  });

  const savePaymentGatewaysConfig = (newConfig) => {
    setPaymentGatewaysConfig(newConfig);
    try { localStorage.setItem('site_payment_gateways_config_v1', JSON.stringify(newConfig)); } catch(e) {}
    syncToServer({ paymentGatewaysConfig: newConfig });
    showLiveToast('💳 Payment Gateways Configuration Saved & Active!', 'success');
  };

  // Multi-Channel SMS, WhatsApp & Email Gateway Setup State (B2C + B2B)
  const [notificationGatewaysConfig, setNotificationGatewaysConfig] = useState(() => {
    try {
      const stored = localStorage.getItem('site_notification_gateways_config_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          smsLocal: { ...DEFAULT_NOTIFICATION_CONFIG.smsLocal, ...(parsed.smsLocal || {}) },
          smsGlobal: { ...DEFAULT_NOTIFICATION_CONFIG.smsGlobal, ...(parsed.smsGlobal || {}) },
          whatsapp: { ...DEFAULT_NOTIFICATION_CONFIG.whatsapp, ...(parsed.whatsapp || {}) },
          email: { ...DEFAULT_NOTIFICATION_CONFIG.email, ...(parsed.email || {}) },
          triggers: { ...DEFAULT_NOTIFICATION_CONFIG.triggers, ...(parsed.triggers || {}) }
        };
      }
    } catch(e) {}
    return DEFAULT_NOTIFICATION_CONFIG;
  });

  const saveNotificationGatewaysConfig = (newConfig) => {
    setNotificationGatewaysConfig(newConfig);
    try { localStorage.setItem('site_notification_gateways_config_v1', JSON.stringify(newConfig)); } catch(e) {}
    syncToServer({ notificationGatewaysConfig: newConfig });
    showLiveToast('📱 SMS, WhatsApp & Email Gateway Configuration Saved!', 'success');
  };

  // Domestic & International Courier / Logistics Account Linking State
  const [courierGatewaysConfig, setCourierGatewaysConfig] = useState(() => {
    try {
      const stored = localStorage.getItem('site_courier_gateways_config_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          domestic: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.domestic, ...(parsed.domestic || {}) },
          international: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.international, ...(parsed.international || {}) },
          automation: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.automation, ...(parsed.automation || {}) }
        };
      }
    } catch(e) {}
    return DEFAULT_COURIER_GATEWAYS_CONFIG;
  });

  const saveCourierGatewaysConfig = (newConfig) => {
    setCourierGatewaysConfig(newConfig);
    try { localStorage.setItem('site_courier_gateways_config_v1', JSON.stringify(newConfig)); } catch(e) {}
    syncToServer({ courierGatewaysConfig: newConfig });
    showLiveToast('🚚 Courier & Logistics Account Configuration Saved!', 'success');
  };

  // GST / CBIC HSN Rate Master & Paid GSP API Setup State
  const [gstGatewaysConfig, setGstGatewaysConfig] = useState(() => {
    try {
      const stored = localStorage.getItem('site_gst_gateways_config_v1');
      if (stored) {
        const parsed = JSON.parse(stored);
        return {
          ...DEFAULT_GST_GATEWAYS_CONFIG,
          ...parsed,
          customOverrides: { ...(DEFAULT_GST_GATEWAYS_CONFIG.customOverrides || {}), ...(parsed.customOverrides || {}) }
        };
      }
    } catch(e) {}
    return DEFAULT_GST_GATEWAYS_CONFIG;
  });

  const saveGstGatewaysConfig = (newConfig) => {
    setGstGatewaysConfig(newConfig);
    try { localStorage.setItem('site_gst_gateways_config_v1', JSON.stringify(newConfig)); } catch(e) {}
    syncToServer({ gstGatewaysConfig: newConfig });
    showLiveToast('🧾 GST / CBIC HSN & GSP API Configuration Saved!', 'success');
  };

  // Cash on Delivery (COD) Enable/Disable State for Local Shopping Cart
  const [isCodEnabled, setIsCodEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('site_cod_enabled_v1');
      if (stored !== null && stored !== undefined) return stored === 'true';
    } catch(e) {}
    return true; // Default enabled
  });

  const toggleCodEnabled = (forcedVal) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !isCodEnabled;
    setIsCodEnabled(nextVal);
    try {
      localStorage.setItem('site_cod_enabled_v1', nextVal ? 'true' : 'false');
    } catch(e) {}
    syncToServer({ isCodEnabled: nextVal });
    if (showLiveToast) {
      if (nextVal) {
        showLiveToast(currentLang === 'gu' ? '💵 કેશ ઓન ડિલિવરી (COD) સક્ષમ (Enabled) થઈ ગયું છે.' : '💵 Cash on Delivery (COD) Enabled Successfully.', 'success');
      } else {
        showLiveToast(currentLang === 'gu' ? '🚫 કેશ ઓન ડિલિવરી (COD) અક્ષમ (Disabled) થઈ ગયું છે.' : '🚫 Cash on Delivery (COD) Disabled Successfully.', 'warning');
      }
    }
  };

  // Engineering & CNC Precision Unit Enable/Disable Toggle
  const [isEngineeringUnitEnabled, setIsEngineeringUnitEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('site_engineering_unit_enabled_v1');
      if (stored !== null && stored !== undefined) return stored === 'true';
    } catch(e) {}
    return true; // Default enabled
  });

  const toggleEngineeringUnit = (forcedVal) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !isEngineeringUnitEnabled;
    setIsEngineeringUnitEnabled(nextVal);
    try {
      localStorage.setItem('site_engineering_unit_enabled_v1', nextVal ? 'true' : 'false');
    } catch(e) {}
    try {
      realtimeEngine.broadcast('ENGINEERING_UNIT_TOGGLE', { isEngineeringUnitEnabled: nextVal });
    } catch(e) {}
    syncToServer({ isEngineeringUnitEnabled: nextVal, updatedAt: Date.now() });
    if (showLiveToast) {
      if (nextVal) {
        showLiveToast(currentLang === 'gu' ? '⚙️ એન્જિનિયરિંગ & CNC યુનિટ સ્વીચ ON થયું (વેબસાઇટ પર લાઇવ).' : '⚙️ Engineering & CNC Unit Switched ON (Live on Website).', 'success');
      } else {
        showLiveToast(currentLang === 'gu' ? '🚫 એન્જિનિયરિંગ & CNC યુનિટ સ્વીચ OFF થયું (વેબસાઇટ પરથી છુપાયેલ).' : '🚫 Engineering & CNC Unit Switched OFF (Hidden from Website).', 'warning');
      }
    }
  };

  // 100% Safe Global Trade & Security Assurance Section Enable/Disable Toggle
  const [isTradeSecurityEnabled, setIsTradeSecurityEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('site_trade_security_enabled_v1');
      if (stored !== null && stored !== undefined) return stored === 'true';
    } catch(e) {}
    return true; // Default enabled
  });

  const toggleTradeSecurity = (forcedVal) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !isTradeSecurityEnabled;
    setIsTradeSecurityEnabled(nextVal);
    try {
      localStorage.setItem('site_trade_security_enabled_v1', nextVal ? 'true' : 'false');
    } catch(e) {}
    try {
      realtimeEngine.broadcast('TRADE_SECURITY_TOGGLE', { isTradeSecurityEnabled: nextVal });
    } catch(e) {}
    syncToServer({ isTradeSecurityEnabled: nextVal, updatedAt: Date.now() });
    if (showLiveToast) {
      if (nextVal) {
        showLiveToast(currentLang === 'gu' ? '🛡️ ટ્રેડ સિક્યુરિટી સેક્શન સ્વીચ ON થયું (વેબસાઇટ પર લાઇવ).' : '🛡️ Trade Security Section Switched ON (Live on Website).', 'success');
      } else {
        showLiveToast(currentLang === 'gu' ? '🚫 ટ્રેડ સિક્યુરિટી સેક્શન સ્વીચ OFF થયું (વેબસાઇટ પરથી છુપાયેલ).' : '🚫 Trade Security Section Switched OFF (Hidden from Website).', 'warning');
      }
    }
  };

  // Private Label & OEM Packaging Solutions Enable/Disable Toggle
  const [isOemPackagingEnabled, setIsOemPackagingEnabled] = useState(() => {
    try {
      const stored = localStorage.getItem('site_oem_packaging_enabled_v1');
      if (stored !== null && stored !== undefined) return stored === 'true';
    } catch(e) {}
    return true; // Default enabled
  });

  const toggleOemPackaging = (forcedVal) => {
    const nextVal = typeof forcedVal === 'boolean' ? forcedVal : !isOemPackagingEnabled;
    setIsOemPackagingEnabled(nextVal);
    try {
      localStorage.setItem('site_oem_packaging_enabled_v1', nextVal ? 'true' : 'false');
    } catch(e) {}
    try {
      realtimeEngine.broadcast('OEM_PACKAGING_TOGGLE', { isOemPackagingEnabled: nextVal });
    } catch(e) {}
    syncToServer({ isOemPackagingEnabled: nextVal, updatedAt: Date.now() });
    if (showLiveToast) {
      if (nextVal) {
        showLiveToast(currentLang === 'gu' ? '📦 પ્રાઇવેટ લેબલિંગ & OEM પેકિંગ સેક્શન સ્વીચ ON થયું (વેબસાઇટ પર લાઇવ).' : '📦 Private Label & OEM Packaging Switched ON (Live on Website).', 'success');
      } else {
        showLiveToast(currentLang === 'gu' ? '🚫 પ્રાઇવેટ લેબલિંગ & OEM પેકિંગ સેક્શન સ્વીચ OFF થયું (વેબસાઇટ પરથી છુપાયેલ).' : '🚫 Private Label & OEM Packaging Switched OFF (Hidden from Website).', 'warning');
      }
    }
  };

  // Product Spec Sheet & Lab Certificate of Analysis (COA) View Modal State
  const [selectedCoaProduct, setSelectedCoaProduct] = useState(null);

  // Real-Time Currency Conversion & Ticker State
  const [currentCurrency, setCurrentCurrency] = useState(() => {
    try { return JSON.parse(localStorage.getItem('site_active_currency_v1') || 'null') || DEFAULT_CURRENCIES[0]; }
    catch(e) { return DEFAULT_CURRENCIES[0]; }
  });

  const [liveToast, setLiveToast] = useState(null); // { message, type, timestamp }
  const [lastUpdatedProductId, setLastUpdatedProductId] = useState(null);

  // Amazon / Flipkart Style RFQ Quote Cart Tray State
  const [rfqCartItems, setRfqCartItems] = useState(() => {
    try { return JSON.parse(localStorage.getItem('site_rfq_cart_items_v1') || '[]'); }
    catch(e) { return []; }
  });
  const [isRfqDrawerOpen, setIsRfqDrawerOpen] = useState(false);

  // Live Shipment & Order Tracker State
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [trackerTargetOrderId, setTrackerTargetOrderId] = useState('');

  useEffect(() => {
    try { localStorage.setItem('site_rfq_cart_items_v1', JSON.stringify(rfqCartItems)); }
    catch(e) {}
  }, [rfqCartItems]);

  useEffect(() => {
    try { localStorage.setItem('site_active_currency_v1', JSON.stringify(currentCurrency)); }
    catch(e) {}
  }, [currentCurrency]);

  const showLiveToast = (msg, type = 'info') => {
    setLiveToast({ id: Date.now(), message: msg, type, timestamp: new Date().toLocaleTimeString() });
    setTimeout(() => setLiveToast(null), 4000);
  };

  const addToRfqCart = (product, quantity = 1, unit = 'pcs', incoterm = 'FOB') => {
    setRfqCartItems(prev => {
      const existing = prev.find(item => item.id === product.id && item.incoterm === incoterm);
      if (existing) {
        return prev.map(item => item.id === product.id && item.incoterm === incoterm
          ? {
              ...item,
              ...product,
              quantity: item.quantity + quantity,
              localPrice: product.localPrice !== undefined ? product.localPrice : item.localPrice,
              currency: product.currency || item.currency || 'INR'
            }
          : item
        );
      }
      return [...prev, { ...product, quantity, unit: unit || product.unit || 'pcs', incoterm, addedAt: Date.now() }];
    });
    showLiveToast(`🛒 Added "${product.names?.[currentLang] || product.names?.en || product.name}" to Quote Cart!`, 'success');
  };

  const removeFromRfqCart = (id, incoterm) => {
    setRfqCartItems(prev => prev.filter(item => {
      if (item.id !== id) return true;
      if (incoterm && item.incoterm !== incoterm) return true;
      return false;
    }));
  };

  const updateRfqCartQuantity = (id, incoterm, newQty) => {
    if (newQty <= 0) {
      removeFromRfqCart(id, incoterm);
      return;
    }
    setRfqCartItems(prev => prev.map(item => item.id === id && item.incoterm === incoterm ? { ...item, quantity: newQty } : item));
  };

  const updateRfqCartUnit = (id, incoterm, newUnit) => {
    setRfqCartItems(prev => prev.map(item => item.id === id && item.incoterm === incoterm ? { ...item, unit: newUnit } : item));
  };

  const clearRfqCart = () => {
    setRfqCartItems([]);
  };

  // Live Currency Converter Engine (Converts from ANY source currency to target currency using live FX rates)
  const convertCurrency = (amountVal, fromCode = 'USD', toCode = 'USD') => {
    const num = parseFloat(amountVal);
    if (isNaN(num) || num <= 0) return 0;
    const from = (fromCode || 'USD').toUpperCase();
    const to = (toCode || 'USD').toUpperCase();
    if (from === to) return num;

    const rateFrom = liveRates?.[from] || (from === 'INR' ? 86.45 : (from === 'EUR' ? 0.92 : 1));
    const rateTo = liveRates?.[to] || (to === 'INR' ? 86.45 : (to === 'EUR' ? 0.92 : 1));

    const inUsd = from === 'USD' ? num : (num / rateFrom);
    const inTarget = to === 'USD' ? inUsd : (inUsd * rateTo);
    return inTarget;
  };

  // Convert USD / INR price to currently selected active currency with live FX rates
  const convertPrice = (priceVal, inputCurrency = 'USD') => {
    if (priceVal === null || priceVal === undefined || priceVal === '') return 'On Request';
    const num = typeof priceVal === 'number' ? priceVal : parseFloat(String(priceVal).replace(/[^0-9.]/g, ''));
    if (isNaN(num) || num <= 0) return 'On Request';

    const fromCode = (inputCurrency || 'USD').toUpperCase();
    const targetCode = currentCurrency?.code || 'USD';
    const targetSym = currentCurrency?.symbol || '$';

    const convertedVal = convertCurrency(num, fromCode, targetCode);

    if (targetCode === 'INR') {
      return `${targetSym}${Math.round(convertedVal).toLocaleString('en-IN')}`;
    }
    const formatted = convertedVal < 10 ? convertedVal.toFixed(2) : Math.round(convertedVal).toLocaleString('en-US');
    return `${targetSym}${formatted}`;
  };

  // Subscribe to RealTimeSyncEngine events across tabs
  useEffect(() => {
    const unsub = realtimeEngine.subscribe((event) => {
      if (!event || !event.type) return;
      if (event.type === 'HERO_BANNER_UPDATE' && event.payload) {
        setHeroBanner(event.payload);
      }
      if (event.type === 'PRODUCT_UPDATE' || event.type === 'PRICE_CHANGE' || event.type === 'NEW_PRODUCT') {
        if (event.payload && event.payload.productId) {
          setLastUpdatedProductId(event.payload.productId);
          setTimeout(() => setLastUpdatedProductId(null), 8000);
        }
        if (event.payload && event.payload.productName) {
          showLiveToast(`⚡ REAL-TIME UPDATE: Product "${event.payload.productName}" was updated globally!`, 'live');
        } else {
          showLiveToast(`⚡ REAL-TIME UPDATE: Live product changes synced across windows!`, 'live');
        }
        if (!isSyncing.current) {
          setTimeout(() => {
            if (!isSyncing.current) fetchServerData();
          }, 1500);
        }
      }
    });
    return unsub;
  }, []);
  
  // Modals state
  const [activeModal, setActiveModal] = useState(null); // 'admin' | 'product' | 'certificate' | 'branch' | 'viewCert' | 'hero' | 'quotation' | null
  const [editingProductId, setEditingProductId] = useState(null);
  const [editingCertId, setEditingCertId] = useState(null);
  const [editingBranchId, setEditingBranchId] = useState(null);
  const [selectedCertForView, setSelectedCertForView] = useState(null);

  // Dynamic RFQ & Multi-Product Quotation State
  const [selectedRfqProducts, setSelectedRfqProducts] = useState([]);
  const [quotationProduct, setQuotationProduct] = useState(null);
  const [imagePreviewData, setImagePreviewData] = useState(null);

  const addRfqProduct = (prod) => {
    if (!prod) return;
    setSelectedRfqProducts(prev => {
      if (prev.some(p => p.id === prod.id)) return prev;
      return [...prev, prod];
    });
  };

  const removeRfqProduct = (prodId) => {
    setSelectedRfqProducts(prev => prev.filter(p => p.id !== prodId));
  };

  const clearRfqProducts = () => {
    setSelectedRfqProducts([]);
  };

  const toggleRfqProduct = (prod) => {
    if (!prod) return;
    setSelectedRfqProducts(prev => {
      const exists = prev.some(p => p.id === prod.id);
      if (exists) return prev.filter(p => p.id !== prod.id);
      return [...prev, prod];
    });
  };

  // Backwards compatible getter and setter for single product RFQ
  const selectedRfqProduct = selectedRfqProducts[0] || null;
  const setSelectedRfqProduct = (prod) => {
    if (!prod) {
      setSelectedRfqProducts([]);
    } else if (typeof prod === 'function') {
      setSelectedRfqProducts(prev => {
        const nextVal = prod(prev[0] || null);
        return nextVal ? [nextVal] : [];
      });
    } else {
      setSelectedRfqProducts([prod]);
    }
  };

  const openImagePreview = (data) => {
    setImagePreviewData(data);
    setActiveModal('image_preview');
  };

  // Multi-Language Hero Banner Note & Headline State
  const defaultHeroBanner = {
    badge: {
      en: "APEDA & ISO 9001:2015 REGISTERED EXPORTER",
      gu: "APEDA અને ISO 9001:2015 રજિસ્ટર્ડ નિકાસકાર",
      hi: "APEDA और ISO 9001:2015 पंजीकृत निर्यातक",
      fr: "EXPORTATEUR ENREGISTRÉ APEDA & ISO 9001:2015",
      es: "EXPORTADOR REGISTRADO APEDA E ISO 9001:2015",
      ar: "مصدر مسجل لدى APEDA و ISO 9001:2015",
      zh: "APEDA 和 ISO 9001:2015 注册出口商"
    },
    title: {
      en: "Connecting Premium Quality Agro Commodities, Dairy Products, Textile Products, Readymade Garments, Used Machinery, New Machinery, Industrial Goods & Fasteners To The World.",
      gu: "શ્રેષ્ઠ ગુણવત્તાવાળા એગ્રો કોમોડિટીઝ, ડેરી પ્રોડક્ટ્સ, ટેક્સટાઇલ, રેડીમેડ ગારમેન્ટ્સ, નવી અને વપરાયેલ મશીનરી, ઔદ્યોગિક માલ અને ફાસ્ટનર્સને વિશ્વ સાથે જોડતી અગ્રણી કંપની.",
      hi: "प्रीमियम गुणवत्ता वाले कृषि उत्पादों, डेयरी उत्पादों, कपड़ा, तैयार वस्त्रों, नई और पुरानी मशीनरी, औद्योगिक सामान और फास्टनरों को दुनिया से जोड़ना।",
      fr: "Connecter les produits agricoles, produits laitiers, textiles, vêtements, machines d'occasion et neuves, biens industriels & boulonnerie de qualité supérieure au monde.",
      es: "Conectando al mundo productos agrícolas, lácteos, textiles, prendas confeccionadas, maquinaria nueva y usada, bienes industriales y fijaciones de primera calidad.",
      ar: "ربط السلع الزراعية ومنتجات الألبان والمنسوجات والملابس الجاهزة والآلات الجديدة والمستعملة والسلع الصناعية والمثبتات عالية الجودة بالعالم.",
      zh: "向全球连接优质农产品、乳制品、纺织品、成衣、二手及新机械、工业品与紧固件。"
    },
    subtitle: {
      en: "Trusted Indian Exporter specializing in Spices, Rice, Oilseeds, Fasteners, New & Used Machinery, and Eco Packaging across 40+ countries.",
      gu: "મસાલા, ચોખા, તેલીબિયાં, ફાસ્ટનર્સ, નવી અને વપરાયેલી મશીનરી, ડેરી, કાપડ અને ઇકો પેકેજિંગમાં વિશિષ્ટતા ધરાવતા ૪૦+ દેશોમાં અગ્રણી ભારતીય નિકાસકાર.",
      hi: "मसालों, चावल, तिलहन, फास्टनरों, नई और पुरानी मशीनरी, डेयरी, कपड़े और इको पैकेजिंग में विशेषज्ञता वाला प्रमुख भारतीय निर्यातक।",
      fr: "Exportateur indien de confiance spécialisé dans les épices, le riz, les machines neuves et d'occasion, les vêtements et les emballages écologiques vers 40+ pays.",
      es: "Exportador indio de confianza especializado en especias, arroz, semillas oleaginosas, fijaciones, maquinaria nueva y usada y embalajes ecológicos en más de 40 países.",
      ar: "مصدر هندي موثوق متخصص في التوابل والأرز والبذور الزيتية والمثبتات والآلات الجديدة والمستعملة والتغليف البيئي لأكثر من 40 دولة.",
      zh: "值得信赖的印度出口商，专业从事香料、大米、油料作物、紧固件、新旧机械及环保包装，出口至40多个国家。"
    },
    image: "images/hero_export_shipping.png"
  };

  const [heroBanner, setHeroBanner] = useState(() => {
    try {
      const stored = JSON.parse(
        localStorage.getItem('site_hero_banner_v4') ||
        localStorage.getItem('site_hero_banner_v3') ||
        localStorage.getItem('site_hero_banner_v2') ||
        'null'
      );
      if (stored && stored.title) {
        const titleObj = typeof stored.title === 'string'
          ? { ...defaultHeroBanner.title, en: stored.title }
          : { ...defaultHeroBanner.title, ...stored.title };

        ['gu', 'hi', 'fr', 'es', 'ar', 'zh'].forEach(l => {
          if (!titleObj[l] || titleObj[l] === titleObj.en || titleObj[l].includes('Connecting Premium Quality')) {
            titleObj[l] = defaultHeroBanner.title[l] || titleObj[l];
          }
        });

        const subObj = typeof stored.subtitle === 'string'
          ? { ...defaultHeroBanner.subtitle, en: stored.subtitle }
          : { ...defaultHeroBanner.subtitle, ...stored.subtitle };

        ['gu', 'hi', 'fr', 'es', 'ar', 'zh'].forEach(l => {
          if (!subObj[l] || subObj[l] === subObj.en || subObj[l].includes('Trusted Indian Exporter')) {
            subObj[l] = defaultHeroBanner.subtitle[l] || subObj[l];
          }
        });

        const badgeObj = typeof stored.badge === 'string'
          ? (defaultHeroBanner.badge[stored.badge] ? defaultHeroBanner.badge : { ...defaultHeroBanner.badge, en: stored.badge })
          : { ...defaultHeroBanner.badge, ...(stored.badge || {}) };

        return {
          ...defaultHeroBanner,
          ...stored,
          title: titleObj,
          subtitle: subObj,
          image: convertGoogleDriveUrl(stored.image || defaultHeroBanner.image)
        };
      }
    } catch(e) {}
    return defaultHeroBanner;
  });

  // Multi-Language About Section & Track Record Stats State
  const defaultAboutData = {
    badge: {
      en: "Leading Exporter from Surat, India",
      gu: "સુરત, ભારતથી અગ્રણી નિકાસકાર",
      hi: "सूरत, भारत से प्रमुख निर्यातक",
      fr: "Premier Exportateur de Surat, Inde",
      es: "Exportador Líder de Surat, India",
      ar: "مصدّر رائد من سورات، الهند",
      zh: "源自印度苏拉特的领军出口商"
    },
    title: {
      en: "Delivering Excellence from Indian Soil to Global Markets",
      gu: "ભારતીય ભૂમિથી વૈશ્વિક બજારો સુધી ઉત્કૃષ્ટતા પહોંચાડવી",
      hi: "भारतीय मिट्टी से वैश्विक बाजारों तक उत्कृष्टता पहुंचाना",
      fr: "Offrir l'excellence du sol indien aux marchés mondiaux",
      es: "Llevando Excelencia desde la Tierra India a los Mercados Globales",
      ar: "تقديم التميز من الأراضي الهندية إلى الأسواق العالمية",
      zh: "将印度优质资源带入全球市场"
    },
    desc: {
      en: "We are a premier export and trading house headquartered in Surat, Gujarat. Committed to uncompromised purity, strict quality protocols, and seamless logistics, we export top-tier agricultural produce, industrial supplies, new and used machinery, and sustainable packaging globally.",
      gu: "અમે સુરત, ગુજરાતમાં મુખ્ય મથક ધરાવતી એક અગ્રણી નિકાસ અને વેપાર ગૃહ છીએ. અપ્રતિમ શુદ્ધતા, કડક ગુણવત્તા ધોરણો અને સીમલેસ લોજિસ્ટિક્સ માટે કટિબદ્ધ, અમે ઉચ્ચ કક્ષાની કૃષિ પેદાશો, ઔદ્યોગિક પુરવઠો, નવી અને વપરાયેલી મશીનરી અને ટકાઉ પેકેજિંગની વૈશ્વિક સ્તરે નિકાસ કરીએ છીએ.",
      hi: "हम सूरत, गुजरात में मुख्यालय वाला एक प्रमुख निर्यात और व्यापारिक घराना हैं। शुद्धता, सख्त गुणवत्ता मानकों और निर्बाध रसद के लिए प्रतिबद्ध, हम कृषि उपज, औद्योगिक आपूर्ति, नई और पुरानी मशीनों और टिकाऊ पैकेजिंग का निर्यात करते हैं।",
      fr: "Nous sommes une maison d'exportation et de commerce de premier plan basée à Surat, Gujarat. Engagés envers une pureté absolue, des protocoles de qualité stricts et une logistique fluide.",
      es: "Somos una destacada empresa de exportación y comercio con sede en Surat, Guyarat. Comprometidos con una pureza absoluta, estrictos protocolos de calidad y una logística fluida, exportamos productos agrícolas, suministros industriales, maquinaria y embalajes ecológicos a todo el mundo.",
      ar: "نحن بيت تصدير وتجارة رائد مقره في سورات، غوجارات. ملتزمون بالنقاء التام وبروتوكولات الجودة الصارمة والخدمات اللوجستية السلسة لتصدير المنتجات الزراعية والتوريدات الصناعية والآلات والتغليف المستدام عالمياً.",
      zh: "我们是总部位于古吉拉特邦苏拉特的领先出口贸易企业。坚持卓越纯度、严格质量准则及顺畅物流，面向全球出口高品质农产品、工业原料、新旧机械及可持续环保包装。"
    },
    feat1: {
      en: "Direct sourcing & APEDA certified quality",
      gu: "સીધું ઉત્પાદન અને APEDA દ્વારા પ્રમાણિત ગુણવત્તા",
      hi: "प्रत्यक्ष सोर्सिंग और APEDA प्रमाणित गुणवत्ता",
      fr: "Approvisionnement direct & qualité certifiée APEDA",
      es: "Abastecimiento directo y calidad certificada por APEDA",
      ar: "توريد مباشر وجودة معتمدة من APEDA",
      zh: "一手直采，品质经 APEDA 官方严格认证"
    },
    feat2: {
      en: "Global logistics & express port delivery",
      gu: "ગ્લોબલ લોજિસ્ટિક્સ અને ઝડપી બંદર ડિલિવરી",
      hi: "वैश्विक रसद और एक्सप्रेस बंदरगाह डिलीवरी",
      fr: "Logistique mondiale & livraison portuaire express",
      es: "Logística global y entrega portuaria exprés",
      ar: "لوجستيات عالمية وتسليم سريع إلى الموانئ",
      zh: "全球海运物流，港口极速通关交付"
    },
    feat3: {
      en: "Competitive container pricing & transparent terms",
      gu: "સ્પર્ધાત્મક કિંમતો અને પારદર્શક શરતો",
      hi: "प्रतिस्पर्धी मूल्य निर्धारण और पारदर्शी शर्तें",
      fr: "Tarification compétitive des conteneurs & conditions transparentes",
      es: "Precios competitivos por contenedor y condiciones transparentes",
      ar: "أسعار حاويات تنافسية وشروط تعاقد شفافة",
      zh: "集装箱整柜批发优势定价，条款透明合规"
    },
    statsTitle: {
      en: "Export Track Record & Capacity",
      gu: "નિકાસ કાર્યક્ષમતા અને ક્ષમતા",
      hi: "निर्यात ट्रैक रिकॉर्ड और क्षमता",
      fr: "Bilan des Exportations & Capacité",
      es: "Trayectoria y Capacidad de Exportación",
      ar: "سجل التصدير الحافل والقدرة الاستيعابية",
      zh: "出口历程与综合运营实力"
    },
    stat1Label: {
      en: "Years Experience",
      gu: "વર્ષનો અનુભવ",
      hi: "निर्यात अनुभव",
      fr: "Années d'Expérience",
      es: "Años de Experiencia",
      ar: "سنوات الخبرة",
      zh: "年行业经验"
    },
    stat2Label: {
      en: "Export Countries",
      gu: "નિકાસ દેશો",
      hi: "ग्लोबल रीच",
      fr: "Pays d'Exportation",
      es: "Países de Exportación",
      ar: "دول التصدير",
      zh: "个出口目的国"
    },
    stat3Label: {
      en: "Metric Tons Exported",
      gu: "મેટ્રિક ટન નિકાસ",
      hi: "वार्षिक शिपमेंट",
      fr: "Tonnes Métriques Exportées",
      es: "Toneladas Métricas Exportadas",
      ar: "طن متري تم تصديره",
      zh: "吨累计出口量"
    },
    stat4Label: {
      en: "Global Importers",
      gu: "ગ્લોબલ ખરીદદારો & ગ્રાહકો",
      hi: "संतुष्ट आयातक",
      fr: "Importateurs Mondiaux",
      es: "Importadores Globales",
      ar: "مستوردون عالميون",
      zh: "位全球进口商"
    },
    counts: {
      exp: 12,
      countries: 45,
      shipments: 50000,
      clients: 350
    }
  };

  // Saved user overrides for Sub-Product Live Ticker Rates
  const [savedMarketTickerList, setSavedMarketTickerList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_market_ticker_v2') || localStorage.getItem('site_market_ticker_v1') || 'null');
      if (stored && Array.isArray(stored)) return stored;
    } catch(e) {}
    return [];
  });

  const saveMarketTickerList = (newList) => {
    setSavedMarketTickerList(newList);
    try {
      localStorage.setItem('site_market_ticker_v2', JSON.stringify(newList));
      localStorage.setItem('site_market_ticker_v1', JSON.stringify(newList));
    } catch(e) {}
    syncToServer({ marketTickerList: newList });
  };

  const [aboutData, setAboutData] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_about_data_v5') || 'null');
      if (stored) {
        return {
          ...defaultAboutData,
          ...stored,
          stat1Label: typeof stored.stat1Label === 'object' ? stored.stat1Label : defaultAboutData.stat1Label,
          stat2Label: typeof stored.stat2Label === 'object' ? stored.stat2Label : defaultAboutData.stat2Label,
          stat3Label: typeof stored.stat3Label === 'object' ? stored.stat3Label : defaultAboutData.stat3Label,
          stat4Label: typeof stored.stat4Label === 'object' ? stored.stat4Label : defaultAboutData.stat4Label
        };
      }
    } catch(e) {}
    return defaultAboutData;
  });

  useEffect(() => {
    if (!heroBanner) return;
    safeLocalStorageSet('site_hero_banner_v4', heroBanner);
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onupgradeneeded = (evt) => {
        const db = evt.target.result;
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
      };
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(heroBanner, 'heroBanner');
      };
    } catch(e) {}
  }, [heroBanner]);

  useEffect(() => {
    try {
      localStorage.setItem('site_active_company_id_v1', activeCompanyId);
    } catch(e) {}
  }, [activeCompanyId]);

  useEffect(() => {
    if (!aboutData) return;
    try {
      localStorage.setItem('site_about_data_v1', JSON.stringify(aboutData));
    } catch(e) {
      console.warn("localStorage quota exceeded for about data, saving to IndexedDB.");
    }
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onupgradeneeded = (evt) => {
        const db = evt.target.result;
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
      };
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(aboutData, 'aboutData');
      };
    } catch(e) {}
  }, [aboutData]);

  const saveAboutData = (data) => {
    if (!data) return;
    const cleanData = {
      ...data,
      updatedAt: Date.now()
    };
    setAboutData(cleanData);
    syncToServer({ aboutData: cleanData });
    setActiveModal(null);
  };

  useEffect(() => {
    try { localStorage.setItem('admin_access_unlocked_v1', isAdminLoggedIn ? 'true' : 'false'); }
    catch(e) {}
  }, [isAdminLoggedIn]);

  // Deleted built-in IDs
  const [deletedBuiltInIds, setDeletedBuiltInIds] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('deleted_built_in_ids') || '[]');
      if (Array.isArray(stored)) {
        return stored;
      }
    } catch(e) {}
    return [];
  });

  // SANITIZATION HELPER: Deduplicate tabs & move Grains, Seeds, Spices, Turmeric to 'agro' category + purge corrupted spec strings
  const sanitizeCustomProductsList = (list) => {
    if (!Array.isArray(list)) return [];
    const seenCategoryKeys = new Set();
    const cleaned = [];

    list.forEach(item => {
      if (!item || !item.id || String(item.id).startsWith('data:')) return;
      const copy = { ...item };
      const compId = copy.companyId || 'comp_1';
      copy.companyId = compId;

      // Purge corrupted items with base64 data URLs as category slugs
      if (typeof copy.category === 'string' && copy.category.startsWith('data:')) {
        return;
      }
      if (typeof copy.icon === 'string' && copy.icon.startsWith('data:')) {
        copy.icon = '🏷️';
      }
      if (typeof copy.name === 'string' && copy.name.startsWith('data:')) {
        copy.name = 'Custom Product';
      }
      if (copy.names && typeof copy.names === 'object') {
        if (typeof copy.names.en === 'string' && copy.names.en.startsWith('data:')) copy.names.en = 'Custom Product';
        if (typeof copy.names.gu === 'string' && copy.names.gu.startsWith('data:')) copy.names.gu = 'કસ્ટમ પ્રોડક્ટ';
      }

      const guTitle = (copy.names?.gu || '').toLowerCase();
      const enTitle = (copy.names?.en || copy.name || '').toLowerCase();
      const cat = (copy.category || '').toLowerCase();

      // Rule 0: Clean up corrupted specifications/sub-text across all objects
      const rawSpecGu = copy.spec?.gu || copy.specifications?.gu || '';
      const rawSpecHi = copy.spec?.hi || copy.specifications?.hi || '';
      if (rawSpecGu.includes('વુઅલિચય') || rawSpecGu.includes('પરોડુટ') || rawSpecGu.includes('હિ વુઅલિચય') || !copy.spec || typeof copy.spec !== 'object') {
        copy.spec = {
          en: 'High Quality Premium Product',
          gu: 'ઉચ્ચ ગુણવત્તાવાળી પ્રીમિયમ પ્રોડક્ટ',
          hi: 'उच्च गुणवत्ता वाला प्रीमियम उत्पाद',
          fr: 'Produit Premium de Haute Qualité'
        };
        copy.specifications = { ...copy.spec };
      }

      // Rule 0b: Clean up corrupted or missing product names ONLY for non-custom sub-products under comp_1
      if (copy.isSub !== false && compId === 'comp_1' && !copy.isCustom) {
        if (enTitle.includes('chocolate')) {
          copy.names = { en: 'Chocolates', gu: 'ચોકલેટ', hi: 'चॉकलेट', fr: 'Chocolats' };
          if (!copy.category || copy.category === 'textiles') copy.category = 'dairy';
        } else if (enTitle.includes('paper bag') || enTitle.includes('packaging material')) {
          copy.category = 'packaging';
          if (!copy.names?.hi || copy.names.hi === copy.names.en) {
            copy.names = {
              en: copy.names?.en || 'Paper Bag & Box Packaging Material',
              gu: 'પેપર બેગ અને બોક્સનું પેકેજિંગ મટીરીયલ',
              hi: 'पेपर बैग और बॉक्स पैकेजिंग सामग्री',
              fr: 'Matériel d\'emballage sacs en papier et boîtes'
            };
          }
        } else if (enTitle.includes('cnc') || enTitle.includes('machine')) {
          if (!cat.includes('machinery')) copy.category = 'new_machinery';
          if (!copy.names?.hi || copy.names.hi === copy.names.en) {
            copy.names = {
              en: copy.names?.en || 'CNC Machine',
              gu: 'સી.એન.સી. મશીન',
              hi: 'सीएनसी मशीन',
              fr: 'Machine CNC'
            };
          }
        }
      }

      // Auto-heal custom main categories: Never allow custom main categories to have colliding built-in category slugs
      if (!copy.isSub) {
        const rawEn = (copy.names?.en || copy.name || '').trim();
        if (
          !copy.category ||
          ['new_machinery', 'used_machinery', 'industrial', 'packaging', 'dairy', 'agro', 'textiles', 'garments'].includes(copy.category)
        ) {
          const autoSlug = rawEn ? rawEn.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '') : '';
          copy.category = autoSlug ? `cat_${autoSlug}` : `cat_${copy.id}`;
        }
      }

      // Rule 1: Move uncategorized Agro sub-products to "agro" ONLY for comp_1 and NEVER for Main Categories (!isSub) or comp_2
      if (
        copy.isSub !== false &&
        compId === 'comp_1' &&
        (!copy.parentId || copy.parentId === 'agro') &&
        (cat.includes('grain') || cat.includes('seed') || cat.includes('spice') || cat.includes('agro') ||
        enTitle.includes('grain') || enTitle.includes('seed') || enTitle.includes('turmeric') || enTitle.includes('cumin') || enTitle.includes('rice') || enTitle.includes('spice') ||
        guTitle.includes('અનાજ') || guTitle.includes('બીજ') || guTitle.includes('હળદર') || guTitle.includes('જીરું') || guTitle.includes('ચોખા') || guTitle.includes('મસાલા'))
      ) {
        copy.category = 'agro';
      }

      // Rule 2: Deduplicate Main Category Tabs PER COMPANY (prevents cross-company deletion)
      if (!copy.isSub) {
        const titleKey = (copy.names?.en || copy.names?.gu || '').trim().toLowerCase();
        if (titleKey) {
          const compScopedKey = `${compId}_${titleKey}`;
          if (seenCategoryKeys.has(compScopedKey)) {
            return;
          }
          seenCategoryKeys.add(compScopedKey);
        }
      }

      cleaned.push(copy);
    });

    return cleaned;
  };

  // Dedicated Persistent Product Photo Overrides
  const [photoOverrides, setPhotoOverrides] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_product_photo_overrides_v1') || 'null');
      if (stored && typeof stored === 'object' && Object.keys(stored).length > 0) return stored;
    } catch(e) {}
    return {};
  });

  // IndexedDB Auto-Restore for Unlimited Photo Capacity
  useEffect(() => {
    try {
      localStorage.setItem('site_product_photo_overrides_v1', JSON.stringify(photoOverrides));
    } catch(e) {
      console.warn("localStorage quota exceeded, using IndexedDB fallback.");
    }
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onupgradeneeded = (evt) => {
        const db = evt.target.result;
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
      };
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(photoOverrides, 'overrides');
      };
    } catch(e) {}
  }, [photoOverrides]);

  // Load from IndexedDB on startup if localStorage was lost or quota exceeded
  useEffect(() => {
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        if (db.objectStoreNames.contains('photos')) {
          const tx = db.transaction('photos', 'readonly');
          const store = tx.objectStore('photos');
          
          const getReq = store.get('overrides');
          getReq.onsuccess = () => {
            if (getReq.result && typeof getReq.result === 'object' && Object.keys(getReq.result).length > 0) {
              setPhotoOverrides(prev => ({ ...getReq.result, ...prev }));
            }
          };

          const heroReq = store.get('heroBanner');
          heroReq.onsuccess = () => {
            if (heroReq.result && heroReq.result.image) {
              setHeroBanner(prev => {
                const idbTs = Number(heroReq.result.updatedAt) || 0;
                const prevTs = Number(prev?.updatedAt) || 0;
                return (idbTs > 0 && idbTs > prevTs) ? { ...prev, ...heroReq.result } : prev;
              });
            }
          };

          const aboutReq = store.get('aboutData');
          aboutReq.onsuccess = () => {
            if (aboutReq.result && aboutReq.result.title) {
              setAboutData(prev => {
                const idbTs = Number(aboutReq.result.updatedAt) || 0;
                const prevTs = Number(prev?.updatedAt) || 0;
                return (idbTs > 0 && idbTs > prevTs) ? { ...prev, ...aboutReq.result } : prev;
              });
            }
          };
        }
      };
    } catch(e) {}
  }, []);

  // Custom Products with Sanitization
  const [customProductsList, setCustomProductsList] = useState(() => {
    const keys = ['custom_added_products_v8', 'custom_added_products_v7', 'custom_added_products_v6', 'custom_added_products_master'];
    let combined = [];
    const seenIds = new Set();
    keys.forEach(k => {
      try {
        const items = JSON.parse(localStorage.getItem(k) || '[]');
        if (Array.isArray(items)) {
          items.forEach(it => { if (it && it.id && !seenIds.has(it.id)) { seenIds.add(it.id); combined.push(it); } });
        }
      } catch (e) {}
    });

    // ONLY use initialStoreData if localStorage has NO saved custom products at all (clean first-time visitor)
    if (combined.length === 0 && initialStoreData && Array.isArray(initialStoreData.customProductsList)) {
      initialStoreData.customProductsList.forEach(it => {
        if (it && it.id && !seenIds.has(it.id)) {
          seenIds.add(it.id);
          combined.push(it);
        }
      });
    }

    return sanitizeCustomProductsList(combined);
  });

  // Persistent Storage effect for customProductsList across localStorage & IndexedDB
  useEffect(() => {
    try {
      localStorage.setItem('custom_added_products_v8', JSON.stringify(customProductsList));
      // Purge redundant legacy keys that bloat localStorage quota
      localStorage.removeItem('custom_added_products_v7');
      localStorage.removeItem('custom_added_products_v6');
      localStorage.removeItem('custom_added_products_master');
    } catch(e) {
      console.warn("localStorage quota exceeded for products, saving to IndexedDB.");
    }
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onupgradeneeded = (evt) => {
        const db = evt.target.result;
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos');
      };
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        const tx = db.transaction('photos', 'readwrite');
        tx.objectStore('photos').put(customProductsList, 'customProducts');
      };
    } catch(e) {}
  }, [customProductsList]);

  // Self-heal deletedBuiltInIds: active custom products/categories in customProductsList must NEVER be in deletedBuiltInIds
  useEffect(() => {
    if (customProductsList && customProductsList.length > 0 && deletedBuiltInIds && deletedBuiltInIds.length > 0) {
      const activeCustomKeys = new Set();
      customProductsList.forEach(p => {
        if (!p) return;
        if (p.id) activeCustomKeys.add(String(p.id));
        if (p.category) activeCustomKeys.add(String(p.category));
      });
      const hasOverlap = deletedBuiltInIds.some(dId => activeCustomKeys.has(String(dId)));
      if (hasOverlap) {
        const cleaned = deletedBuiltInIds.filter(dId => !activeCustomKeys.has(String(dId)));
        setDeletedBuiltInIds(cleaned);
        try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(cleaned)); } catch(e) {}
      }
    }
  }, [customProductsList, deletedBuiltInIds]);

  // Load customProductsList from IndexedDB on startup
  useEffect(() => {
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        if (db.objectStoreNames.contains('photos')) {
          const tx = db.transaction('photos', 'readonly');
          const getReq = tx.objectStore('photos').get('customProducts');
          getReq.onsuccess = () => {
            if (Array.isArray(getReq.result) && getReq.result.length > 0) {
              setCustomProductsList(prev => {
                const map = new Map();
                const deletedLocal = JSON.parse(localStorage.getItem('deleted_built_in_ids') || '[]');
                // 1. Put IndexedDB entries first (fallback) if not deleted
                getReq.result.forEach(p => {
                  const isDeleted = p && p.id && (
                    deletedLocal.includes(p.id) ||
                    (p.isSub !== false && p.parentId && deletedLocal.includes(p.parentId))
                  );
                  if (p && p.id && !isDeleted) map.set(p.id, p);
                });
                // 2. Put localStorage/current state entries second (takes absolute precedence)
                prev.forEach(p => {
                  const isDeleted = p && p.id && (
                    deletedLocal.includes(p.id) ||
                    (p.isSub !== false && p.parentId && deletedLocal.includes(p.parentId))
                  );
                  if (p && p.id && !isDeleted) map.set(p.id, p);
                });
                return sanitizeCustomProductsList(Array.from(map.values()));
              });
            }
          };
        }
      };
    } catch(e) {}
  }, []);

  // Branches
  const [branchesList, setBranchesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_branches_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) {
        return stored.map(b => ({ ...b, address: toUSEnglishAddress(b.address), person: toUSEnglishAddress(b.person) }));
      }
    } catch(e) {}
    return [...defaultBranchOffices];
  });

  // Certificates
  const [certificatesList, setCertificatesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_certificates_v2') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    return [...defaultCertificates];
  });

  // Advanced Precision Engineering & CNC Machinery List State
  const [engineeringMachinesList, setEngineeringMachinesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_engineering_machines_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    return [...defaultEngineeringMachines];
  });

  const [editingMachineId, setEditingMachineId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('site_engineering_machines_v1', JSON.stringify(engineeringMachinesList));
    } catch(e) {}
  }, [engineeringMachinesList]);

  // Freight Routes & Ports List (Sea & Air Cargo)
  const defaultFreightRoutes = [...seaFreightPorts, ...airCargoRoutes].map((r, i) => ({
    id: r.id || `route-default-${i}`,
    ...r
  }));

  const [freightRoutesList, setFreightRoutesList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_freight_routes_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    return defaultFreightRoutes;
  });

  const [editingRouteId, setEditingRouteId] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('site_freight_routes_v1', JSON.stringify(freightRoutesList));
    } catch(e) {}
  }, [freightRoutesList]);

  // Save Effects (keep only v8 to prevent 5MB localStorage quota overflow)
  useEffect(() => {
    const sanitized = sanitizeCustomProductsList(customProductsList);
    safeLocalStorageSet('custom_added_products_v8', sanitized);
  }, [customProductsList]);

  useEffect(() => {
    try {
      localStorage.setItem('deleted_built_in_ids', JSON.stringify(deletedBuiltInIds));
    } catch(e) {}
  }, [deletedBuiltInIds]);

  useEffect(() => {
    try {
      localStorage.setItem('site_branches_v1', JSON.stringify(branchesList));
    } catch(e) {}
  }, [branchesList]);

  useEffect(() => {
    try {
      localStorage.setItem('site_certificates_v2', JSON.stringify(certificatesList));
    } catch(e) {}
  }, [certificatesList]);

  useEffect(() => {
    try {
      localStorage.setItem('site_company_profiles_v3', JSON.stringify(companiesList));
      localStorage.setItem('site_company_profiles_v2', JSON.stringify(companiesList));
      localStorage.setItem('site_company_profiles_v1', JSON.stringify(companiesList));
    } catch(e) {}
  }, [companiesList]);

  useEffect(() => {
    try {
      localStorage.setItem('site_active_company_id_v1', activeCompanyId);
    } catch(e) {}
  }, [activeCompanyId]);

  useEffect(() => {
    try {
      localStorage.setItem('site_admin_password_v1', adminPassword);
    } catch(e) {}
  }, [adminPassword]);

  useEffect(() => {
    try {
      localStorage.setItem('site_admin_mobile_v1', adminMobile);
    } catch(e) {}
  }, [adminMobile]);

  // --- REAL-TIME AUTOMATED CLOUD & CROSS-COMPUTER SYNC ENGINE ---
  const getInitialLastUpdate = () => {
    try {
      return Number(localStorage.getItem('site_last_updated_at_v1') || 0);
    } catch(e) { return 0; }
  };
  const lastServerUpdate = useRef(getInitialLastUpdate());
  const isSyncing = useRef(false);
  const syncTimerRef = useRef(null);
  const isInitialCloudLoadComplete = useRef(false);
  const latestCloudStateRef = useRef({});

  // Sync state to Serverless Cloud API & Local Network Server
  const syncToServer = async (overrides = {}) => {
    // Prevent uninitialized initial state from overwriting cloud DB before initial pull completes
    if (!isInitialCloudLoadComplete.current && Object.keys(overrides).length === 0) return;
    try {
      const now = Math.max(Date.now(), lastServerUpdate.current + 1, Number(overrides.updatedAt) || 0);
      if (syncTimerRef.current) {
        clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
      isSyncing.current = true;
      lastServerUpdate.current = now;
      try { localStorage.setItem('site_last_updated_at_v1', now.toString()); } catch(e) {}

      // Merge overrides synchronously into latestCloudStateRef so back-to-back calls never send stale data
      latestCloudStateRef.current = {
        ...latestCloudStateRef.current,
        ...overrides
      };
      const snap = latestCloudStateRef.current;

      const payload = {
        companiesList: snap.companiesList,
        customProductsList: snap.customProductsList,
        photoOverrides: snap.photoOverrides,
        deletedBuiltInIds: snap.deletedBuiltInIds,
        branchesList: snap.branchesList,
        certificatesList: snap.certificatesList,
        engineeringMachinesList: snap.engineeringMachinesList,
        freightRoutesList: snap.freightRoutesList,
        customerList: snap.customerList,
        deletedInquiryIds: snap.deletedInquiryIds,
        merchantsList: snap.merchantsList,
        merchantProductsList: snap.merchantProductsList,
        sampleRequestsList: snap.sampleRequestsList,
        customerOrdersList: snap.customerOrdersList,
        heroBanner: snap.heroBanner,
        aboutData: snap.aboutData,
        activeCompanyId: snap.activeCompanyId,
        marketTickerList: snap.marketTickerList,
        adminCommissionRate: snap.adminCommissionRate,
        forexRiskBuffer: snap.forexRiskBuffer,
        requireProductApproval: snap.requireProductApproval,
        paymentGatewaysConfig: snap.paymentGatewaysConfig,
        notificationGatewaysConfig: snap.notificationGatewaysConfig,
        courierGatewaysConfig: snap.courierGatewaysConfig,
        gstGatewaysConfig: snap.gstGatewaysConfig,
        isCodEnabled: snap.isCodEnabled,
        isEngineeringUnitEnabled: snap.isEngineeringUnitEnabled,
        isTradeSecurityEnabled: snap.isTradeSecurityEnabled,
        isOemPackagingEnabled: snap.isOemPackagingEnabled,
        updatedAt: now
      };

      // 1. Local Network Server POST (only when running on local dev server where Vite /api/data middleware exists)
      const isLocalHost = typeof window !== 'undefined' && (
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname.startsWith('192.168.') ||
        window.location.hostname.startsWith('10.')
      );

      if (isLocalHost) {
        fetch('/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        }).catch(() => {});
      }

      // 2. AUTOMATED GLOBAL CLOUD SYNC (Primary Cross-Device Cloud Database Backup)
      await pushGlobalCloudSync(payload).catch(() => {});

      // 4. Broadcast to all open local browser windows/tabs
      realtimeEngine.broadcast('PRODUCT_UPDATE', {
        productId: overrides.productId,
        productName: overrides.productName || 'Export Item'
      });
    } catch(e) {
      console.warn('Network sync POST failed:', e);
    } finally {
      syncTimerRef.current = setTimeout(() => {
        isSyncing.current = false;
        syncTimerRef.current = null;
      }, 2500);
    }
  };

  // Fetch updated data from Serverless Cloud API & Server
  const fetchServerData = async () => {
    if (isSyncing.current) return;
    try {
      let data = null;

      // 1. Query Automated Global Firebase Cloud Database FIRST for worldwide microsecond sync!
      data = await pullGlobalCloudSync();

      // 2. Fallback to local server endpoint if running on local development server
      const isLocalHost = typeof window !== 'undefined' && (
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1' ||
        window.location.hostname.startsWith('192.168.') ||
        window.location.hostname.startsWith('10.')
      );

      if ((!data || !data.updatedAt) && isLocalHost) {
        try {
          const res = await fetch('/api/data');
          if (res.ok) data = await res.json();
        } catch(e) {}
      }

      if (data) {
        const serverTs = Number(data.updatedAt) || 0;
        if (serverTs > 0 && serverTs < lastServerUpdate.current) {
          return; // Ignore stale cloud data if local state is newer
        }

        if (Array.isArray(data.deletedInquiryIds)) {
          setDeletedInquiryIds(prev => {
            const merged = Array.from(new Set([...prev, ...data.deletedInquiryIds]));
            try { localStorage.setItem('site_deleted_inquiry_ids_v1', JSON.stringify(merged)); } catch(e) {}
            return merged;
          });
        }

        // Always sync customerList if cloud/server has different inquiries, filtering out deleted IDs
        if (Array.isArray(data.customerList)) {
          setCustomerList(prev => {
            const localDeleted = JSON.parse(localStorage.getItem('site_deleted_inquiry_ids_v1') || '[]');
            const activeServerList = data.customerList.filter(c => c && c.id && !localDeleted.includes(c.id));
            const activePrev = prev.filter(c => c && c.id && !localDeleted.includes(c.id));

            const prevStr = JSON.stringify(activePrev);
            const nextStr = JSON.stringify(activeServerList);
            if (prevStr !== nextStr) {
              try { localStorage.setItem('site_registered_customers_v1', nextStr); } catch(e) {}
              return activeServerList;
            }
            return activePrev;
          });
        }

        // Always sync merchantsList & merchantProductsList across devices/browsers
        if (Array.isArray(data.merchantsList) && data.merchantsList.length > 0) {
          setMerchantsList(prev => {
            const prevStr = JSON.stringify(prev);
            const nextStr = JSON.stringify(data.merchantsList);
            if (prevStr !== nextStr) {
              try { localStorage.setItem('site_merchants_list_v1', nextStr); } catch(e) {}
              return data.merchantsList;
            }
            return prev;
          });
        }

        if (Array.isArray(data.merchantProductsList) && data.merchantProductsList.length > 0) {
          setMerchantProductsList(prev => {
            const prevStr = JSON.stringify(prev);
            const nextStr = JSON.stringify(data.merchantProductsList);
            if (prevStr !== nextStr) {
              try { localStorage.setItem('site_merchant_products_v1', nextStr); } catch(e) {}
              return data.merchantProductsList;
            }
            return prev;
          });
        }

        if (Array.isArray(data.sampleRequestsList) && data.sampleRequestsList.length > 0) {
          setSampleRequestsList(prev => {
            const prevStr = JSON.stringify(prev);
            const nextStr = JSON.stringify(data.sampleRequestsList);
            if (prevStr !== nextStr) {
              try { localStorage.setItem('site_sample_requests_v1', nextStr); } catch(e) {}
              return data.sampleRequestsList;
            }
            return prev;
          });
        }

        if (Array.isArray(data.customerOrdersList) && data.customerOrdersList.length > 0) {
          setCustomerOrdersList(prev => {
            const mergedMap = new Map();
            (Array.isArray(prev) ? prev : []).forEach(o => {
              if (o && o.orderId) mergedMap.set(o.orderId, o);
            });
            data.customerOrdersList.forEach(remoteOrd => {
              if (!remoteOrd || !remoteOrd.orderId) return;
              const existing = mergedMap.get(remoteOrd.orderId);
              if (!existing || (Number(remoteOrd.updatedAt || 0) >= Number(existing.updatedAt || 0))) {
                mergedMap.set(remoteOrd.orderId, { ...(existing || {}), ...remoteOrd });
              }
            });
            const nextList = Array.from(mergedMap.values());
            const prevStr = JSON.stringify(prev);
            const nextStr = JSON.stringify(nextList);
            if (prevStr !== nextStr) {
              try { localStorage.setItem('site_customer_orders_v1', nextStr); } catch(e) {}
              return nextList;
            }
            return prev;
          });
        }

        lastServerUpdate.current = Math.max(lastServerUpdate.current, serverTs);
        try { localStorage.setItem('site_last_updated_at_v1', lastServerUpdate.current.toString()); } catch(e) {}

        if (Array.isArray(data.companiesList) && data.companiesList.length > 0) {
          setCompaniesList(ensurePrimaryAtsondika(data.companiesList));
        }

        if (Array.isArray(data.deletedBuiltInIds)) {
          setDeletedBuiltInIds(data.deletedBuiltInIds);
          try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(data.deletedBuiltInIds)); } catch(e) {}
        }

        if (Array.isArray(data.customProductsList) && (data.customProductsList.length > 0 || serverTs > 0)) {
          setCustomProductsList(prev => {
            const currentDeleted = new Set(
              Array.isArray(data.deletedBuiltInIds)
                ? data.deletedBuiltInIds
                : JSON.parse(localStorage.getItem('deleted_built_in_ids') || '[]')
            );
            const map = new Map();
            prev.forEach(p => {
              const isDeleted = p && p.id && (
                currentDeleted.has(p.id) ||
                (p.isSub !== false && p.parentId && currentDeleted.has(p.parentId)) ||
                (p.isSub !== false && !p.isCustom && currentDeleted.has(p.category))
              );
              if (p && p.id && !isDeleted) {
                map.set(p.id, p);
              }
            });
            data.customProductsList.forEach(p => {
              const isDeleted = p && p.id && (
                currentDeleted.has(p.id) ||
                (p.isSub !== false && p.parentId && currentDeleted.has(p.parentId)) ||
                (p.isSub !== false && !p.isCustom && currentDeleted.has(p.category))
              );
              if (p && p.id && !isDeleted) {
                const existing = map.get(p.id);
                if (!existing) {
                  map.set(p.id, p);
                } else {
                  const existingTime = Number(existing.updatedAt || 0);
                  const serverTime = Number(p.updatedAt || 0);
                  if (serverTime > existingTime || (serverTime === existingTime && p.approvalStatus !== existing.approvalStatus)) {
                    map.set(p.id, { ...existing, ...p });
                  }
                }
              }
            });
            const merged = sanitizeCustomProductsList(Array.from(map.values()));
            safeLocalStorageSet('custom_added_products_v8', merged);
            return merged;
          });
        } else if (Array.isArray(data.deletedBuiltInIds) && data.deletedBuiltInIds.length > 0) {
          // Firebase omits empty arrays ([] -> undefined); still purge any locally cached items listed in deletedBuiltInIds
          const currentDeleted = new Set(data.deletedBuiltInIds);
          setCustomProductsList(prev => {
            const filtered = prev.filter(p => !(p && p.id && (
              currentDeleted.has(p.id) ||
              (p.isSub !== false && p.parentId && currentDeleted.has(p.parentId)) ||
              (p.isSub !== false && !p.isCustom && currentDeleted.has(p.category))
            )));
            if (filtered.length !== prev.length) {
              try { localStorage.setItem('custom_added_products_v8', JSON.stringify(filtered)); } catch(e) {}
              return filtered;
            }
            return prev;
          });
        }

        if (data.photoOverrides && typeof data.photoOverrides === 'object') {
          setPhotoOverrides(prev => {
            const merged = { ...prev, ...data.photoOverrides };
            try { localStorage.setItem('site_product_photo_overrides_v1', JSON.stringify(merged)); } catch(e) {}
            return merged;
          });
        }

        if (Array.isArray(data.branchesList)) setBranchesList(data.branchesList);
        if (Array.isArray(data.certificatesList)) setCertificatesList(data.certificatesList);
        if (Array.isArray(data.engineeringMachinesList)) setEngineeringMachinesList(data.engineeringMachinesList);
        if (Array.isArray(data.freightRoutesList)) setFreightRoutesList(data.freightRoutesList);
        if (data.heroBanner && typeof data.heroBanner === 'object') {
          setHeroBanner(prev => {
            const serverTs = Number(data.heroBanner.updatedAt) || 0;
            const localTs = Number(prev?.updatedAt) || 0;
            if (serverTs > 0 && serverTs > localTs) {
              const cleanImg = convertGoogleDriveUrl(data.heroBanner.image || prev?.image || 'images/hero_export_shipping.png');
              const updated = {
                ...defaultHeroBanner,
                ...prev,
                ...data.heroBanner,
                image: cleanImg,
                updatedAt: serverTs
              };
              try {
                localStorage.setItem('site_hero_banner_v4', JSON.stringify(updated));
              } catch(e) {}
              return updated;
            }
            return prev;
          });
        }

        if (data.aboutData && typeof data.aboutData === 'object') {
          setAboutData(prev => {
            const serverTs = Number(data.aboutData.updatedAt) || 0;
            const localTs = Number(prev?.updatedAt) || 0;
            if (serverTs > 0 && serverTs > localTs) {
              const updated = {
                ...defaultAboutData,
                ...prev,
                ...data.aboutData,
                updatedAt: serverTs
              };
              try { localStorage.setItem('site_about_data_v1', JSON.stringify(updated)); } catch(e) {}
              return updated;
            }
            return prev;
          });
        }
        if (data.paymentGatewaysConfig && typeof data.paymentGatewaysConfig === 'object') {
          setPaymentGatewaysConfig(data.paymentGatewaysConfig);
          try { localStorage.setItem('site_payment_gateways_config_v1', JSON.stringify(data.paymentGatewaysConfig)); } catch(e) {}
        }
        if (data.notificationGatewaysConfig && typeof data.notificationGatewaysConfig === 'object') {
          setNotificationGatewaysConfig(prev => ({
            smsLocal: { ...DEFAULT_NOTIFICATION_CONFIG.smsLocal, ...(prev?.smsLocal || {}), ...(data.notificationGatewaysConfig.smsLocal || {}) },
            smsGlobal: { ...DEFAULT_NOTIFICATION_CONFIG.smsGlobal, ...(prev?.smsGlobal || {}), ...(data.notificationGatewaysConfig.smsGlobal || {}) },
            whatsapp: { ...DEFAULT_NOTIFICATION_CONFIG.whatsapp, ...(prev?.whatsapp || {}), ...(data.notificationGatewaysConfig.whatsapp || {}) },
            email: { ...DEFAULT_NOTIFICATION_CONFIG.email, ...(prev?.email || {}), ...(data.notificationGatewaysConfig.email || {}) },
            triggers: { ...DEFAULT_NOTIFICATION_CONFIG.triggers, ...(prev?.triggers || {}), ...(data.notificationGatewaysConfig.triggers || {}) }
          }));
          try { localStorage.setItem('site_notification_gateways_config_v1', JSON.stringify(data.notificationGatewaysConfig)); } catch(e) {}
        }
        if (data.courierGatewaysConfig && typeof data.courierGatewaysConfig === 'object') {
          setCourierGatewaysConfig(prev => ({
            domestic: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.domestic, ...(prev?.domestic || {}), ...(data.courierGatewaysConfig.domestic || {}) },
            international: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.international, ...(prev?.international || {}), ...(data.courierGatewaysConfig.international || {}) },
            automation: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.automation, ...(prev?.automation || {}), ...(data.courierGatewaysConfig.automation || {}) }
          }));
          try { localStorage.setItem('site_courier_gateways_config_v1', JSON.stringify(data.courierGatewaysConfig)); } catch(e) {}
        }
        if (data.gstGatewaysConfig && typeof data.gstGatewaysConfig === 'object') {
          setGstGatewaysConfig(prev => ({
            ...DEFAULT_GST_GATEWAYS_CONFIG,
            ...(prev || {}),
            ...data.gstGatewaysConfig,
            customOverrides: { ...(prev?.customOverrides || {}), ...(data.gstGatewaysConfig.customOverrides || {}) }
          }));
          try { localStorage.setItem('site_gst_gateways_config_v1', JSON.stringify(data.gstGatewaysConfig)); } catch(e) {}
        }
        if (data.isCodEnabled !== undefined) {
          setIsCodEnabled(data.isCodEnabled);
          try { localStorage.setItem('site_cod_enabled_v1', data.isCodEnabled ? 'true' : 'false'); } catch(e) {}
        }
        if (data.isEngineeringUnitEnabled !== undefined) {
          setIsEngineeringUnitEnabled(data.isEngineeringUnitEnabled);
          try { localStorage.setItem('site_engineering_unit_enabled_v1', data.isEngineeringUnitEnabled ? 'true' : 'false'); } catch(e) {}
        }
        if (Array.isArray(data.marketTickerList)) {
          setSavedMarketTickerList(data.marketTickerList);
          try { localStorage.setItem('site_market_ticker_v2', JSON.stringify(data.marketTickerList)); } catch(e) {}
        }
        if (data.adminCommissionRate !== undefined && !isNaN(parseFloat(data.adminCommissionRate))) {
          const r = parseFloat(data.adminCommissionRate);
          setAdminCommissionRate(r);
          try { localStorage.setItem('site_admin_commission_rate_v1', String(r)); } catch(e) {}
        }
        if (data.forexRiskBuffer !== undefined && !isNaN(parseFloat(data.forexRiskBuffer))) {
          const b = parseFloat(data.forexRiskBuffer);
          setForexRiskBuffer(b);
          try { localStorage.setItem('site_forex_risk_buffer_v1', String(b)); } catch(e) {}
        }
        isInitialCloudLoadComplete.current = true;
      }
    } catch(e) {}
  };

  const [syncVersion, setSyncVersion] = useState(0);

  const triggerRealtimeRefresh = () => {
    setSyncVersion(v => v + 1);
  };

  useEffect(() => {
    const unsubscribe = realtimeEngine.subscribe((event) => {
      if (!event || isSyncing.current) return;
      const data = event.payload;
      if (data && data.isEngineeringUnitEnabled !== undefined) {
        const nextBool = typeof data.isEngineeringUnitEnabled === 'boolean'
          ? data.isEngineeringUnitEnabled
          : (data.isEngineeringUnitEnabled === 'true');
        setIsEngineeringUnitEnabled(nextBool);
        try {
          localStorage.setItem('site_engineering_unit_enabled_v1', nextBool ? 'true' : 'false');
        } catch(e) {}
      }
      fetchServerData();
      triggerRealtimeRefresh();
    });

    const handleStorageChange = (e) => {
      if (e.key === 'site_engineering_unit_enabled_v1') {
        setIsEngineeringUnitEnabled(e.newValue === 'true');
        triggerRealtimeRefresh();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Real-Time Global Microsecond Push Engine (Server-Sent Event Stream + 4s Poll Heartbeat)
  useEffect(() => {
    fetchServerData();

    // 1. Millisecond Push Stream Listener (Fires in ~50ms when Admin/Seller makes changes anywhere in the world)
    const unsubPush = subscribeToGlobalCloudPush((pushedData) => {
      if (!pushedData || isSyncing.current) return;
      const pushedTs = Number(pushedData.updatedAt) || 0;
      if (pushedTs > 0 && pushedTs < lastServerUpdate.current) return;
      if (pushedTs > lastServerUpdate.current) {
        lastServerUpdate.current = pushedTs;
        try { localStorage.setItem('site_last_updated_at_v1', pushedTs.toString()); } catch(e) {}
      }

      if (Array.isArray(pushedData.deletedBuiltInIds)) {
        setDeletedBuiltInIds(pushedData.deletedBuiltInIds);
        try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(pushedData.deletedBuiltInIds)); } catch(e) {}
      }
      if (Array.isArray(pushedData.customProductsList) && (pushedData.customProductsList.length > 0 || Array.isArray(pushedData.deletedBuiltInIds))) {
        const pushedDeletedSet = new Set(
          Array.isArray(pushedData.deletedBuiltInIds)
            ? pushedData.deletedBuiltInIds
            : JSON.parse(localStorage.getItem('deleted_built_in_ids') || '[]')
        );
        setCustomProductsList(prev => {
          const map = new Map();
          prev.forEach(p => {
            if (p && p.id && !pushedDeletedSet.has(p.id)) map.set(p.id, p);
          });
          pushedData.customProductsList.forEach(p => {
            if (!p || !p.id || pushedDeletedSet.has(p.id)) return;
            const existing = map.get(p.id);
            if (!existing) {
              map.set(p.id, p);
            } else {
              const existingTime = Number(existing.updatedAt || 0);
              const serverTime = Number(p.updatedAt || 0);
              if (serverTime > existingTime || (serverTime === existingTime && p.approvalStatus !== existing.approvalStatus)) {
                map.set(p.id, { ...existing, ...p });
              }
            }
          });
          const merged = sanitizeCustomProductsList(Array.from(map.values()));
          safeLocalStorageSet('custom_added_products_v8', merged);
          return merged;
        });
      }
      if (Array.isArray(pushedData.merchantProductsList) && (pushedData.merchantProductsList.length > 0 || Array.isArray(pushedData.deletedBuiltInIds))) {
        setMerchantProductsList(pushedData.merchantProductsList);
      }
      if (Array.isArray(pushedData.marketTickerList)) {
        setSavedMarketTickerList(pushedData.marketTickerList);
        try { localStorage.setItem('site_market_ticker_v2', JSON.stringify(pushedData.marketTickerList)); } catch(e) {}
      }
      if (pushedData.adminCommissionRate !== undefined && !isNaN(parseFloat(pushedData.adminCommissionRate))) {
        const r = parseFloat(pushedData.adminCommissionRate);
        setAdminCommissionRate(r);
        try { localStorage.setItem('site_admin_commission_rate_v1', String(r)); } catch(e) {}
      }
      if (pushedData.forexRiskBuffer !== undefined && !isNaN(parseFloat(pushedData.forexRiskBuffer))) {
        const b = parseFloat(pushedData.forexRiskBuffer);
        setForexRiskBuffer(b);
        try { localStorage.setItem('site_forex_risk_buffer_v1', String(b)); } catch(e) {}
      }
      if (pushedData.heroBanner && typeof pushedData.heroBanner === 'object') {
        setHeroBanner(prev => {
          const localTs = Number(prev?.updatedAt) || 0;
          if (pushedTs > 0 && pushedTs <= localTs) return prev;
          const cleanImg = convertGoogleDriveUrl(pushedData.heroBanner.image || prev?.image || 'images/hero_export_shipping.png');
          const updatedHero = {
            ...defaultHeroBanner,
            ...prev,
            ...pushedData.heroBanner,
            image: cleanImg,
            updatedAt: pushedTs || Date.now()
          };
          safeLocalStorageSet('site_hero_banner_v4', updatedHero);
          return updatedHero;
        });
      }
      if (pushedData.isEngineeringUnitEnabled !== undefined) {
        const nextBool = typeof pushedData.isEngineeringUnitEnabled === 'boolean'
          ? pushedData.isEngineeringUnitEnabled
          : (pushedData.isEngineeringUnitEnabled === 'true');
        setIsEngineeringUnitEnabled(nextBool);
        try {
          localStorage.setItem('site_engineering_unit_enabled_v1', nextBool ? 'true' : 'false');
        } catch(e) {}
      }
      triggerRealtimeRefresh();
    });

    // 2. Backup poll every 4 seconds to avoid race conditions with in-flight requests
    const timer = setInterval(() => {
      if (!isSyncing.current) {
        fetchServerData();
        triggerRealtimeRefresh();
      }
    }, 4000);

    return () => {
      unsubPush();
      clearInterval(timer);
    };
  }, []);

  // Active Company Helper
  const activeCompany = companiesList.find(c => c.id === activeCompanyId) || companiesList[0];

  // Dynamic Document Title & Meta Tags:
  // Reflects whichever company is currently active or edited main company
  useEffect(() => {
    const mainComp = (Array.isArray(companiesList) && companiesList[0]) || defaultCompanyProfiles[0];
    const compToShow = activeCompany || mainComp;
    const compName = compToShow?.name || mainComp?.name || 'Atsondika Global Trade';
    const dynamicTitle = `${compName} | Premium Global Exporter | Surat, Gujarat`;

    if (typeof document !== 'undefined') {
      if (document.title !== dynamicTitle) {
        document.title = dynamicTitle;
      }
      const appleMeta = document.querySelector('meta[name="apple-mobile-web-app-title"]');
      if (appleMeta) appleMeta.setAttribute('content', compName);
      const ogTitleMeta = document.querySelector('meta[property="og:title"]');
      if (ogTitleMeta) ogTitleMeta.setAttribute('content', dynamicTitle);
      const ogSiteMeta = document.querySelector('meta[property="og:site_name"]');
      if (ogSiteMeta) ogSiteMeta.setAttribute('content', compName);
    }
  }, [companiesList, activeCompanyId, activeCompany]);

  const changeActiveCompany = (id) => {
    setActiveCompanyId(id);
    try { localStorage.setItem('site_active_company_id_v1', id); } catch(e) {}
    syncToServer({ activeCompanyId: id });
  };

  const updateCompanyProfile = (updatedCompany) => {
    const now = Date.now();
    isSyncing.current = true;
    lastServerUpdate.current = now;
    try {
      localStorage.setItem('site_last_updated_at_v1', now.toString());
      localStorage.setItem('site_company_profiles_admin_edited_v1', 'true');
    } catch(e) {}

    setCompaniesList(prev => {
      const currentList = Array.isArray(prev) && prev.length > 0 ? prev : defaultCompanyProfiles;
      const exists = currentList.some(c => c.id === updatedCompany.id);
      const newList = exists
        ? currentList.map(c => c.id === updatedCompany.id ? { ...c, ...updatedCompany } : c)
        : [...currentList, updatedCompany];

      try {
        localStorage.setItem('site_company_profiles_v3', JSON.stringify(newList));
        localStorage.setItem('site_company_profiles_v2', JSON.stringify(newList));
        localStorage.setItem('site_company_profiles_v1', JSON.stringify(newList));
      } catch(e) {}

      // Schedule network sync after state commit
      setTimeout(() => {
        syncToServer({ companiesList: newList, updatedAt: now });
      }, 0);

      return newList;
    });

    setTimeout(() => { isSyncing.current = false; }, 5000);
  };

  const deleteCompanyProfile = (companyIdToDelete) => {
    if (!companyIdToDelete) return false;

    // અતિ આવશ્યક સુરક્ષા ૧: લિસ્ટમાં જો માત્ર એક જ મુખ્ય કંપની હોય તો તેને કોઈપણ સંજોગોમાં ડિલીટ ન કરી શકાય
    if (!companiesList || companiesList.length <= 1) {
      alert("⚠️ અતિ આવશ્યક સુરક્ષા:\nલિસ્ટમાં માત્ર એક જ મુખ્ય કંપની રહેવી અતિ આવશ્યક છે. આ કંપની ક્યારેય ડિલીટ કરી શકાશે નહીં, ફક્ત તેની વિગતો એડિટ કરી શકાય છે!");
      return false;
    }

    // અતિ આવશ્યક સુરક્ષા ૨: આપણી મુખ્ય કંપની "Atsondika Global Trade" ક્યારેય ડિલીટ ન થાય
    const primaryCompany = companiesList[0];
    const targetComp = companiesList.find(c => c.id === companyIdToDelete);
    const isTargetPrimary = (
      companyIdToDelete === 'comp_1' ||
      companyIdToDelete === primaryCompany?.id
    );

    if (isTargetPrimary) {
      alert(`⚠️ અતિ આવશ્યક સુરક્ષા:\n'${primaryCompany?.name || 'મુખ્ય કંપની'}' આપણી કાયમી મુખ્ય કંપની (Primary Company) છે! મુખ્ય કંપનીને ક્યારેય ડિલીટ કરી શકાતી નથી. માત્ર સિસ્ટર કંપનીઓ જ ડિલીટ થઈ શકે છે. તમે મુખ્ય કંપનીની તમામ વિગતો મુક્તપણે એડિટ કરી શકો છો.`);
      return false;
    }

    const now = Date.now();
    isSyncing.current = true;
    lastServerUpdate.current = now;
    try {
      localStorage.setItem('site_last_updated_at_v1', now.toString());
      localStorage.setItem('site_company_profiles_admin_edited_v1', 'true');
    } catch(e) {}

    const remainingCompanies = companiesList.filter(c => c.id !== companyIdToDelete);
    let newActiveId = activeCompanyId;
    if (activeCompanyId === companyIdToDelete) {
      newActiveId = remainingCompanies[0].id;
      setActiveCompanyId(newActiveId);
      try { localStorage.setItem('site_active_company_id_v1', newActiveId); } catch(e) {}
    }

    setCompaniesList(remainingCompanies);
    try {
      localStorage.setItem('site_company_profiles_v3', JSON.stringify(remainingCompanies));
      localStorage.setItem('site_company_profiles_v2', JSON.stringify(remainingCompanies));
      localStorage.setItem('site_company_profiles_v1', JSON.stringify(remainingCompanies));
    } catch(e) {}

    setTimeout(() => {
      syncToServer({ companiesList: remainingCompanies, activeCompanyId: newActiveId, updatedAt: now });
    }, 0);

    setTimeout(() => { isSyncing.current = false; }, 5000);
    return newActiveId;
  };

  const saveAdminPassword = (newPassword) => {
    setAdminPassword(newPassword);
    try { localStorage.setItem('site_admin_password_v1', newPassword); } catch(e) {}
  };

  // Admin PIN verification
  const verifyAdminAccess = (actionCallback) => {
    if (isAdminLoggedIn) {
      if (actionCallback) actionCallback();
      return;
    }
    const pin = prompt("🔐 Enter Admin Password:");
    if (pin === adminPassword || pin === 'Aip261970@' || pin === 'admin123' || pin === '7861997755') {
      setIsAdminLoggedIn(true);
      try { localStorage.setItem('admin_access_unlocked_v1', 'true'); } catch(e) {}
      alert("🔓 Admin Mode Unlocked!");
      if (actionCallback) actionCallback();
    } else if (pin !== null) {
      alert("⚠️ Incorrect Admin Password! Access Denied.");
    }
  };

  useEffect(() => {
    // Reset category filter when active company switches
    setCurrentCategory('all');
  }, [activeCompanyId]);

  const getAllProducts = () => {
    const deletedSet = new Set(deletedBuiltInIds);
    const customIds = new Set(customProductsList.map(p => p.id));
    const activeBuiltIn = initialProductsData
      .filter(p => !deletedSet.has(p.id))
      .filter(p => !customIds.has(p.id))
      .map(p => ({ ...p, companyId: p.companyId || 'comp_1' }));

    const rawList = [...activeBuiltIn, ...customProductsList];

    // Exclude built-in products whose specific ID is in deletedBuiltInIds (custom products in customProductsList are always active)
    const nonDeleted = rawList.filter(p => {
      if (!p) return false;
      if (!p.isCustom && deletedSet.has(p.id)) return false;
      return true;
    });

    // Filter products strictly belonging to the active company ONLY
    const companyProducts = nonDeleted.filter(p => (p.companyId || 'comp_1') === activeCompanyId);

    // Apply persistent photo overrides (custom saved photos take absolute priority)
    const withPhotos = companyProducts.map(prod => {
      const override = photoOverrides[prod.id];
      if (override && override.image) {
        return {
          ...prod,
          image: convertGoogleDriveUrl(override.image),
          images: override.images && override.images.length > 0 ? override.images.map(convertGoogleDriveUrl) : [convertGoogleDriveUrl(override.image)]
        };
      }
      if (prod.images && prod.images.length > 0) {
        return {
          ...prod,
          image: convertGoogleDriveUrl(prod.images[0]),
          images: prod.images.map(convertGoogleDriveUrl)
        };
      }
      if (prod.image) {
        return {
          ...prod,
          image: convertGoogleDriveUrl(prod.image),
          images: [convertGoogleDriveUrl(prod.image)]
        };
      }
      return prod;
    });

    return sanitizeCustomProductsList(withPhotos);
  };

  const computeSubProductTickerRates = (p) => {
    const currSymMap = {
      INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'د.إ ', CAD: 'C$', AUD: 'A$',
      JPY: '¥', CHF: 'CHF ', SGD: 'S$', NZD: 'NZ$', HKD: 'HK$', SAR: 'SR ',
      QAR: 'QR ', KWD: 'KD ', OMR: 'OMR ', BHD: 'BD ', CNY: '¥', RUB: '₽', BRL: 'R$',
      MXN: 'Mex$', ZAR: 'R ', SEK: 'kr ', NOK: 'kr ', DKK: 'kr ', PLN: 'zł ',
      TRY: '₺', THB: '฿', IDR: 'Rp ', MYR: 'RM ', PHP: '₱', EGP: 'E£ '
    };

    const b2bCurr = (p.exportCurrency || p.currencyUSD || 'USD').toUpperCase();
    const b2bSymbol = currSymMap[b2bCurr] || `${b2bCurr} `;
    const b2bRaw = (p.priceUSD !== undefined && p.priceUSD !== null && p.priceUSD !== '')
      ? p.priceUSD
      : ((p.priceUsd !== undefined && p.priceUsd !== null && p.priceUsd !== '') ? p.priceUsd : (p.priceUSDText || ''));
    const b2bNum = parseFloat(String(b2bRaw).replace(/[^0-9.]/g, ''));
    const b2bIncoterm = p.exportIncoterm || p.incoterm || 'FOB';
    const b2bUnit = p.unit || p.moqUnitType || 'Pcs';

    const formatB2bNumber = (num, curr) => {
      if (curr === 'INR') return Math.round(num).toLocaleString('en-IN');
      return Number.isInteger(num)
        ? num.toLocaleString('en-US')
        : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    const b2bRateFormatted = (!isNaN(b2bNum) && b2bNum > 0)
      ? `${b2bSymbol}${formatB2bNumber(b2bNum, b2bCurr)}/${b2bUnit} (${b2bIncoterm})`
      : (p.priceUSDText || '$14.00/Pcs (FOB)');

    const localCurr = (p.currency || 'INR').toUpperCase();
    const localRaw = (p.localPrice !== undefined && p.localPrice !== null && p.localPrice !== '')
      ? p.localPrice
      : (p.price !== undefined && p.price !== null && p.price !== '' ? p.price : (p.priceInr || p.mrpInr || p.mrp || ''));
    const localNum = parseFloat(String(localRaw).replace(/[^0-9.]/g, ''));

    const commPct = (adminCommissionRate !== undefined && adminCommissionRate !== null && adminCommissionRate !== '' && !isNaN(parseFloat(adminCommissionRate)))
      ? parseFloat(adminCommissionRate)
      : 2.5;
    const bufferPct = (forexRiskBuffer !== undefined && forexRiskBuffer !== null && forexRiskBuffer !== '' && !isNaN(parseFloat(forexRiskBuffer)))
      ? parseFloat(forexRiskBuffer)
      : 2.5;
    const gstPct = (p.localGstRate !== undefined && p.localGstRate !== null && p.localGstRate !== '' && !isNaN(parseFloat(p.localGstRate)))
      ? parseFloat(p.localGstRate)
      : 0;

    let b2cInrNumeric = 0;
    if (!isNaN(localNum) && localNum > 0 && localCurr !== 'INR') {
      // Local B2C price entered in foreign currency -> Live FX to INR + Admin Commission + Forex Risk Buffer + Local GST (%)
      const baseInr = convertCurrency(localNum, localCurr, 'INR');
      const withCommAndBuffer = baseInr * (1 + (commPct + bufferPct) / 100);
      b2cInrNumeric = Math.round(withCommAndBuffer * (1 + gstPct / 100));
    } else if (!isNaN(b2bNum) && b2bNum > 0 && b2bCurr !== 'INR' && (isNaN(localNum) || localNum <= 0 || localNum === b2bNum || (localNum === 999 && b2bNum > 100))) {
      // Fallback when local INR price was left empty/default 999 or duplicated 1:1 from foreign B2B rate
      const baseInr = convertCurrency(b2bNum, b2bCurr, 'INR');
      const withCommAndBuffer = baseInr * (1 + (commPct + bufferPct) / 100);
      b2cInrNumeric = Math.round(withCommAndBuffer * (1 + gstPct / 100));
    } else if (!isNaN(localNum) && localNum > 0) {
      // Local B2C price entered directly in INR -> + Admin Commission + Local GST (%)
      const withComm = localNum * (1 + commPct / 100);
      b2cInrNumeric = Math.round(withComm * (1 + gstPct / 100));
    } else if (!isNaN(b2bNum) && b2bNum > 0) {
      const withComm = b2bNum * (1 + commPct / 100);
      b2cInrNumeric = Math.round(withComm * (1 + gstPct / 100));
    }

    const b2cRateFormatted = b2cInrNumeric > 0
      ? `₹${b2cInrNumeric.toLocaleString('en-IN')}/${b2bUnit}`
      : '₹1,250/Pcs';

    return {
      b2bRateFormatted,
      b2cRateFormatted,
      b2bCurr,
      b2bNum: isNaN(b2bNum) ? 0 : b2bNum,
      localCurr,
      localNum: isNaN(localNum) ? 0 : localNum,
      gstPct,
      commPct,
      bufferPct,
      b2cInrNumeric
    };
  };

  // marketTickerList strictly contains ONLY active sub-products for the active company
  const marketTickerList = useMemo(() => {
    const allProds = getAllProducts();
    const subProds = (allProds || []).filter(p => p && p.isSub !== false);

    // If active company has 0 sub-products, return empty array (no fallback to other companies or initial products!)
    if (!subProds || subProds.length === 0) return [];

    const overridesMap = new Map();
    (savedMarketTickerList || []).forEach(item => {
      if (!item) return;
      if (item.productId) overridesMap.set(String(item.productId), item);
      if (item.id) overridesMap.set(String(item.id), item);
      if (item.symbol) overridesMap.set(String(item.symbol), item);
    });

    return subProds.map(p => {
      const pIdStr = String(p.id);
      const pName = p.names?.[currentLang] || p.names?.gu || p.names?.en || p.name || p.code || 'Sub-Product';
      const savedItem = overridesMap.get(pIdStr) || overridesMap.get(`t_prod_${pIdStr}`) || overridesMap.get(pName);

      const hsn = p.hsCode || p.hsn || p.localHsn || '';
      const computed = computeSubProductTickerRates(p);

      // Ignore stale auto-saved 1:1 foreign-currency duplicates (e.g. $150000 & ₹150000) unless manually overridden
      const savedChangeNum = savedItem?.change ? parseFloat(String(savedItem.change).replace(/[^0-9.]/g, '')) : NaN;
      const isStaleOneToOneBug = computed.b2bCurr !== 'INR' && computed.b2bNum > 0 && !isNaN(savedChangeNum) && savedChangeNum === computed.b2bNum;
      const useManualOverride = Boolean(savedItem?.manualOverride) && !isStaleOneToOneBug;

      return {
        id: `t_prod_${p.id}`,
        productId: p.id,
        icon: savedItem?.icon || p.icon || '📦',
        symbol: savedItem?.symbol || pName,
        hsCode: savedItem?.hsCode || savedItem?.hsn || hsn,
        hsn: savedItem?.hsCode || savedItem?.hsn || hsn,
        price: (useManualOverride && savedItem?.price) ? savedItem.price : computed.b2bRateFormatted,
        change: (useManualOverride && savedItem?.change) ? savedItem.change : computed.b2cRateFormatted,
        autoB2bRate: computed.b2bRateFormatted,
        autoB2cRate: computed.b2cRateFormatted,
        localCurrency: computed.localCurr,
        localPriceRaw: computed.localNum,
        localGstPct: computed.gstPct,
        commPct: computed.commPct,
        bufferPct: computed.bufferPct,
        manualOverride: useManualOverride,
        isPositive: true
      };
    });
  }, [customProductsList, deletedBuiltInIds, photoOverrides, activeCompanyId, savedMarketTickerList, currentLang, liveRates, forexRiskBuffer, adminCommissionRate]);

  const saveProduct = (productData) => {
    const targetId = productData.id || editingProductId;
    let targetExisting = targetId ? getAllProducts().find(p => p.id === targetId) : null;
    let targetCompanyId = productData.companyId || (targetExisting ? targetExisting.companyId : null) || activeCompanyId;

    const isSellerSubmission = Boolean(currentMerchant && !isAdminLoggedIn);
    const approval = isSellerSubmission ? 'pending' : (productData.approvalStatus || 'approved');

    let dataToSave = {
      ...productData,
      companyId: targetCompanyId,
      isSub: productData.isSub !== undefined ? productData.isSub : true,
      approvalStatus: approval,
      merchantId: productData.merchantId || (currentMerchant ? currentMerchant.id : (targetExisting ? targetExisting.merchantId : undefined)),
      merchantName: productData.merchantName || (currentMerchant ? currentMerchant.businessName : (targetExisting ? targetExisting.merchantName : undefined)),
      merchantPhone: productData.merchantPhone || (currentMerchant ? currentMerchant.phone : (targetExisting ? targetExisting.merchantPhone : undefined)),
      merchantEmail: productData.merchantEmail || (currentMerchant ? currentMerchant.email : (targetExisting ? targetExisting.merchantEmail : undefined)),
      customTestParams: productData.customTestParams !== undefined ? productData.customTestParams : (targetExisting ? targetExisting.customTestParams : undefined),
      customStorage: productData.customStorage !== undefined ? productData.customStorage : (targetExisting ? targetExisting.customStorage : undefined),
      customQualityDecl: productData.customQualityDecl !== undefined ? productData.customQualityDecl : (targetExisting ? targetExisting.customQualityDecl : undefined),
      enableCoa: productData.enableCoa !== undefined ? productData.enableCoa : (targetExisting ? targetExisting.enableCoa : true),
      updatedAt: Date.now()
    };
    
    // GUARANTEE UNIQUE PRODUCT ID & CATEGORY SLUG
    if (targetId) {
      dataToSave.id = targetId;
    } else if (!dataToSave.id) {
      dataToSave.id = `prod-custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }

    if (!dataToSave.category) {
      dataToSave.category = `cat-custom-${Date.now()}`;
    }

    // Un-delete from deletedBuiltInIds if this ID or category was previously marked as deleted
    let nextDeletedForSync = deletedBuiltInIds;
    if (deletedBuiltInIds && deletedBuiltInIds.length > 0) {
      const keysToUnDelete = new Set([String(dataToSave.id), String(dataToSave.category)]);
      if (deletedBuiltInIds.some(d => keysToUnDelete.has(String(d)))) {
        const updatedDeleted = deletedBuiltInIds.filter(d => !keysToUnDelete.has(String(d)));
        nextDeletedForSync = updatedDeleted;
        setDeletedBuiltInIds(updatedDeleted);
        try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(updatedDeleted)); } catch(e) {}
      }
    }

    if (dataToSave.isSub !== false && dataToSave.companyId === 'comp_1' && (!dataToSave.parentId || dataToSave.parentId === 'agro')) {
      const gu = (dataToSave.names?.gu || '').toLowerCase();
      const en = (dataToSave.names?.en || '').toLowerCase();
      if (en.includes('grain') || en.includes('seed') || gu.includes('અનાજ') || gu.includes('બીજ')) {
        dataToSave.category = 'agro';
      }
    }

    // Convert all Google Drive URLs to direct LH3 CDN image URLs
    if (dataToSave.images && Array.isArray(dataToSave.images)) {
      dataToSave.images = dataToSave.images.map(convertGoogleDriveUrl);
      if (dataToSave.images.length > 0) dataToSave.image = dataToSave.images[0];
    } else if (dataToSave.image) {
      dataToSave.image = convertGoogleDriveUrl(dataToSave.image);
      dataToSave.images = [dataToSave.image];
    }

    // Save photo overrides explicitly for this product ID synchronously
    let updatedPhotoOverrides = { ...photoOverrides };
    if (dataToSave.images && dataToSave.images.length > 0) {
      updatedPhotoOverrides[dataToSave.id] = {
        image: dataToSave.images[0],
        images: dataToSave.images
      };
    } else if (dataToSave.image) {
      updatedPhotoOverrides[dataToSave.id] = {
        image: dataToSave.image,
        images: [dataToSave.image]
      };
    }
    setPhotoOverrides(updatedPhotoOverrides);
    try {
      localStorage.setItem('site_product_photo_overrides_v1', JSON.stringify(updatedPhotoOverrides));
    } catch(e) {}

    let nextProductsList = customProductsList;
    if (targetId) {
      const exists = customProductsList.some(p => p.id === targetId);
      if (exists) {
        nextProductsList = sanitizeCustomProductsList(customProductsList.map(p => p.id === targetId ? { ...p, ...dataToSave } : p));
      } else {
        nextProductsList = sanitizeCustomProductsList([...customProductsList, dataToSave]);
      }
    } else {
      nextProductsList = sanitizeCustomProductsList([...customProductsList, dataToSave]);
    }
    setCustomProductsList(nextProductsList);
    safeLocalStorageSet('custom_added_products_v8', nextProductsList);

    // Synchronize to merchantProductsList if this product belongs to a merchant
    let nextMerchantProds = merchantProductsList;
    if (dataToSave.merchantId) {
      const filtered = (merchantProductsList || []).filter(p => p.id !== dataToSave.id);
      nextMerchantProds = [dataToSave, ...filtered];
      setMerchantProductsList(nextMerchantProds);
      try { localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds)); } catch(e) {}
    }

    // Auto-sync Sub-Product Rate (4 Columns: Name, HSN, B2B Rate, B2C Rate) BEFORE single atomic cloud sync
    let nextTickerList = savedMarketTickerList;
    if (dataToSave.isSub !== false) {
      try {
        const pName = dataToSave.names?.[currentLang] || dataToSave.names?.gu || dataToSave.names?.en || dataToSave.name || dataToSave.code || 'Product';
        const hsn = dataToSave.hsCode || dataToSave.hsn || dataToSave.localHsn || '';
        const computed = computeSubProductTickerRates(dataToSave);

        const tickerItemToSave = {
          id: `t_prod_${dataToSave.id}`,
          productId: dataToSave.id,
          icon: dataToSave.icon || '📦',
          symbol: pName,
          hsCode: hsn,
          hsn: hsn,
          price: computed.b2bRateFormatted,
          change: computed.b2cRateFormatted,
          manualOverride: false,
          isPositive: true
        };

        const prevList = Array.isArray(savedMarketTickerList) ? savedMarketTickerList : [];
        const existsIdx = prevList.findIndex(item => item && (item.productId === dataToSave.id || item.id === `t_prod_${dataToSave.id}`));
        nextTickerList = existsIdx >= 0
          ? prevList.map((item, i) => i === existsIdx ? { ...item, ...tickerItemToSave } : item)
          : [...prevList, tickerItemToSave];
        setSavedMarketTickerList(nextTickerList);
        try {
          localStorage.setItem('site_market_ticker_v2', JSON.stringify(nextTickerList));
          localStorage.setItem('site_market_ticker_v1', JSON.stringify(nextTickerList));
        } catch(e) {}
      } catch(e) {}
    }

    // Single atomic syncToServer call so ticker & product never race or overwrite each other!
    syncToServer({
      customProductsList: nextProductsList,
      merchantProductsList: nextMerchantProds,
      photoOverrides: updatedPhotoOverrides,
      deletedBuiltInIds: nextDeletedForSync,
      marketTickerList: nextTickerList,
      productId: dataToSave.id,
      productName: dataToSave.names?.en || dataToSave.names?.gu || dataToSave.name || 'Product',
      updatedAt: dataToSave.updatedAt
    });

    if (isSellerSubmission) {
      if (dataToSave.approvalStatus === 'approved') {
        showLiveToast(`📦 Product "${dataToSave.names?.en || dataToSave.names?.gu || 'Product'}" published & live on website!`, 'success');
      } else {
        showLiveToast(`📦 Product "${dataToSave.names?.en || dataToSave.names?.gu || 'Product'}" submitted! Sent for Admin Approval ⏳`, 'info');
      }
    }

    // Switch current view category to the newly created category so user sees it instantly!
    setCurrentCategory(dataToSave.category);
    setActiveModal(null);
    setEditingProductId(null);
  };

  const deleteProduct = (id, categoryCode, categoryName, isMainCategory) => {
    verifyAdminAccess(() => {
      const targetProd = (customProductsList || []).find(p => p && p.id === id)
        || (initialProductsData || []).find(p => p && p.id === id);
      const resolvedName = categoryName
        || targetProd?.names?.[currentLang]
        || targetProd?.names?.en
        || targetProd?.names?.gu
        || targetProd?.name
        || categoryCode
        || id
        || 'Product';
      const resolvedCategoryCode = categoryCode || targetProd?.category;
      const resolvedIsMain = isMainCategory !== undefined
        ? Boolean(isMainCategory)
        : (targetProd ? !targetProd.isSub : false);

      if (confirm(`🗑️ Are you sure you want to delete "${resolvedName}"?`)) {
        // 1. Mark deleted IDs (and built-in category slugs ONLY when deleting a main category)
        const builtInCatSlugs = new Set(['agro', 'dairy', 'textiles', 'garments', 'industrial', 'new_machinery', 'used_machinery', 'packaging']);
        const builtInProductIds = new Set((initialProductsData || []).map(p => p.id));

        const nextDeletedSet = new Set(deletedBuiltInIds || []);
        const removedIds = new Set();
        if (id) {
          removedIds.add(id);
          nextDeletedSet.add(id);
        }

        if (resolvedIsMain) {
          if (resolvedCategoryCode && builtInCatSlugs.has(resolvedCategoryCode)) {
            nextDeletedSet.add(resolvedCategoryCode);
          }

          // Also mark ALL built-in sub-products under this main category as deleted
          const catTitle = (resolvedName || '').replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim().toLowerCase();
          (initialProductsData || []).forEach(bp => {
            if (!bp) return;
            const bpTitle = (bp.names?.en || bp.names?.gu || bp.name || '').replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim().toLowerCase();
            const matchesCat = (resolvedCategoryCode && bp.category === resolvedCategoryCode) ||
                               (id && (bp.parentId === id || bp.category === id)) ||
                               (resolvedCategoryCode && bp.parentId === resolvedCategoryCode) ||
                               (catTitle && (bpTitle === catTitle || bp.category === catTitle));
            if (bp.id === id || matchesCat) {
              if (bp.id && builtInProductIds.has(bp.id)) {
                nextDeletedSet.add(bp.id);
                removedIds.add(bp.id);
              }
              if (bp.category && builtInCatSlugs.has(bp.category)) {
                nextDeletedSet.add(bp.category);
              }
            }
          });
        }

        const targetCompId = targetProd?.companyId || activeCompanyId || 'comp_1';
        const catTitleClean = (resolvedName || '').replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim().toLowerCase();

        // 2. ALWAYS purge deleted item(s) from custom products list (sub-products AND main categories)
        const nextProducts = (customProductsList || []).filter(p => {
          if (!p) return false;
          if (id && p.id === id) {
            removedIds.add(p.id);
            return false;
          }
          if (nextDeletedSet.has(p.id)) {
            removedIds.add(p.id);
            return false;
          }
          if (resolvedIsMain) {
            const pCompId = p.companyId || 'comp_1';
            const sameCompany = pCompId === targetCompId;
            const pTitle = (p.names?.en || p.names?.gu || p.name || '').replace(/[\u{1F300}-\u{1F9FF}]/gu, '').trim().toLowerCase();
            const matchesByCodeOrParent = (resolvedCategoryCode && (p.category === resolvedCategoryCode || p.parentId === resolvedCategoryCode)) ||
                                          (id && (p.category === id || p.parentId === id));
            const matchesByTitle = catTitleClean && pTitle === catTitleClean && !p.isSub;
            if (sameCompany && (matchesByCodeOrParent || matchesByTitle)) {
              removedIds.add(p.id);
              nextDeletedSet.add(p.id);
              return false;
            }
          }
          return true;
        });

        const nextDeleted = Array.from(nextDeletedSet);
        setDeletedBuiltInIds(nextDeleted);
        try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(nextDeleted)); } catch(e) {}

        // 3. Remove photo overrides for all deleted IDs
        let nextPhotoOverrides = { ...photoOverrides };
        removedIds.forEach(dId => { delete nextPhotoOverrides[dId]; });
        nextDeleted.forEach(dId => { delete nextPhotoOverrides[dId]; });
        setPhotoOverrides(nextPhotoOverrides);
        try { localStorage.setItem('site_product_photo_overrides_v1', JSON.stringify(nextPhotoOverrides)); } catch(e) {}

        setCustomProductsList(nextProducts);
        try {
          localStorage.setItem('custom_added_products_v8', JSON.stringify(nextProducts));
          localStorage.setItem('custom_added_products_master', JSON.stringify(nextProducts));
          localStorage.setItem('custom_added_products_v7', JSON.stringify(nextProducts));
          localStorage.setItem('custom_added_products_v6', JSON.stringify(nextProducts));
        } catch(e) {}

        // Also purge from merchantProductsList if present
        const nextMerchantProds = (merchantProductsList || []).filter(p => p && !removedIds.has(p.id) && !nextDeletedSet.has(p.id));
        if (nextMerchantProds.length !== (merchantProductsList || []).length) {
          setMerchantProductsList(nextMerchantProds);
          try { localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds)); } catch(e) {}
        }

        // 4. Overwrite IndexedDB immediately to prevent zombie restoration on page reload
        try {
          const req = indexedDB.open('AdidevPhotoDB', 1);
          req.onsuccess = (evt) => {
            const db = evt.target.result;
            if (db.objectStoreNames.contains('photos')) {
              const tx = db.transaction('photos', 'readwrite');
              tx.objectStore('photos').put(nextProducts, 'customProducts');
              tx.objectStore('photos').put(nextPhotoOverrides, 'overrides');
            }
          };
        } catch(e) {}

        // 5. Lock sync flag during network propagation to prevent race conditions & background fetch overwrite
        isSyncing.current = true;
        lastServerUpdate.current = Date.now();

        // 6. Global Cloud Microsecond Deletion Sync
        syncToServer({
          deletedBuiltInIds: nextDeleted,
          customProductsList: nextProducts,
          photoOverrides: nextPhotoOverrides,
          merchantProductsList: nextMerchantProds,
          updatedAt: Date.now()
        });

        setTimeout(() => { isSyncing.current = false; }, 10000);

        // 7. Broadcast deletion event to all open tabs & devices globally
        try {
          realtimeEngine.broadcast('PRODUCT_UPDATE', {
            productId: id,
            productName: resolvedName
          });
        } catch(e) {}

        // If a Main Category Tab was deleted, switch to 'all' tab
        if (resolvedIsMain && (currentCategory === resolvedCategoryCode || currentCategory === id)) {
          setCurrentCategory('all');
        }

        alert(`✅ "${resolvedName}" deleted successfully!`);
      }
    });
  };

  const saveBranch = (branchData) => {
    let nextBranches = branchesList;
    if (editingBranchId) {
      nextBranches = branchesList.map(b => b.id === editingBranchId ? { ...b, ...branchData } : b);
    } else {
      nextBranches = [...branchesList, branchData];
    }
    setBranchesList(nextBranches);
    syncToServer({ branchesList: nextBranches });
  };

  const deleteBranch = (id, cityName) => {
    verifyAdminAccess(() => {
      if (confirm(`🗑️ Are you sure you want to delete branch office "${cityName}"?`)) {
        const nextBranches = branchesList.filter(b => b.id !== id);
        setBranchesList(nextBranches);
        syncToServer({ branchesList: nextBranches });
        alert(`✅ Branch office "${cityName}" deleted!`);
      }
    });
  };

  const saveCertificate = (certData) => {
    const certToSave = {
      ...certData,
      companyId: certData.companyId || activeCompanyId
    };
    let nextCerts = certificatesList;
    if (editingCertId) {
      nextCerts = certificatesList.map(c => c.id === editingCertId ? { ...c, ...certToSave } : c);
    } else {
      nextCerts = [...certificatesList, { ...certToSave, id: certToSave.id || `cert-${Date.now()}` }];
    }
    setCertificatesList(nextCerts);
    syncToServer({ certificatesList: nextCerts });
  };

  const deleteCertificate = (id, title) => {
    verifyAdminAccess(() => {
      if (confirm(`🗑️ Are you sure you want to delete certificate "${title}"?`)) {
        const nextCerts = certificatesList.filter(c => c.id !== id);
        setCertificatesList(nextCerts);
        syncToServer({ certificatesList: nextCerts });
        alert(`✅ Certificate "${title}" deleted!`);
      }
    });
  };

  const saveEngineeringMachine = (machineData) => {
    const targetId = machineData.id || editingMachineId;
    const cleanImg = convertGoogleDriveUrl(machineData.image || 'images/bodor_laser_showroom_new.jpg');
    const cleanPlate = machineData.plateImage ? convertGoogleDriveUrl(machineData.plateImage) : '';
    const selectedScope = (machineData.companyId && String(machineData.companyId).trim()) ? machineData.companyId : (activeCompanyId || 'all');
    const machineToSave = {
      ...machineData,
      id: targetId || `eng_mach_${Date.now()}`,
      image: cleanImg,
      plateImage: cleanPlate,
      companyId: selectedScope,
      updatedAt: Date.now()
    };

    let nextList = engineeringMachinesList;
    if (targetId && engineeringMachinesList.some(m => m.id === targetId)) {
      nextList = engineeringMachinesList.map(m => m.id === targetId ? { ...m, ...machineToSave } : m);
    } else {
      nextList = [...engineeringMachinesList, machineToSave];
    }

    setEngineeringMachinesList(nextList);
    try {
      localStorage.setItem('site_engineering_machines_v1', JSON.stringify(nextList));
    } catch(e) {}
    syncToServer({ engineeringMachinesList: nextList });

    try {
      realtimeEngine.broadcast('ENGINEERING_MACHINES_UPDATE', {
        machineId: machineToSave.id,
        machineModel: machineToSave.model
      });
    } catch(e) {}

    if (showLiveToast) {
      const isGu = currentLang === 'gu';
      const targetComp = (companiesList || []).find(c => c.id === machineToSave.companyId);
      const compLabel = machineToSave.companyId === 'all'
        ? (isGu ? 'તમામ સિસ્ટર કંપનીઓ' : 'All Sister Companies')
        : (targetComp?.name || machineToSave.companyId);
      showLiveToast(
        isGu
          ? `⚙️ "${machineToSave.model}" મશીનરી ${compLabel} માટે સફળતાપૂર્વક સેવ થઈ ગઈ છે!`
          : `⚙️ Machinery "${machineToSave.model}" saved successfully for ${compLabel}!`,
        'success'
      );
    }

    setActiveModal(null);
    setEditingMachineId(null);
  };

  const deleteEngineeringMachine = (id, modelName) => {
    verifyAdminAccess(() => {
      if (confirm(`🗑️ Are you sure you want to delete machinery "${modelName || 'Machine'}" from Engineering Hub?`)) {
        const nextList = engineeringMachinesList.filter(m => m.id !== id);
        setEngineeringMachinesList(nextList);
        try {
          localStorage.setItem('site_engineering_machines_v1', JSON.stringify(nextList));
        } catch(e) {}
        syncToServer({ engineeringMachinesList: nextList });
        try {
          realtimeEngine.broadcast('ENGINEERING_MACHINES_UPDATE', { machineId: id });
        } catch(e) {}
        alert(`✅ Machinery "${modelName || 'Machine'}" deleted successfully!`);
      }
    });
  };

  const saveHeroBanner = (bannerData) => {
    if (!bannerData) return;
    const now = Date.now();
    const cleanImg = convertGoogleDriveUrl(bannerData.image || 'images/hero_export_shipping.png');
    const cleanData = {
      ...bannerData,
      image: cleanImg,
      updatedAt: now
    };
    setHeroBanner(cleanData);
    safeLocalStorageSet('site_hero_banner_v4', cleanData);
    try {
      const req = indexedDB.open('AdidevPhotoDB', 1);
      req.onsuccess = (evt) => {
        const db = evt.target.result;
        if (db.objectStoreNames.contains('photos')) {
          const tx = db.transaction('photos', 'readwrite');
          tx.objectStore('photos').put(cleanData, 'heroBanner');
        }
      };
    } catch(e) {}
    syncToServer({ heroBanner: cleanData });
    try {
      realtimeEngine.broadcast('HERO_BANNER_UPDATE', cleanData);
    } catch(e) {}
    setActiveModal(null);
  };

  const saveFreightRoute = (routeData) => {
    let nextRoutes = freightRoutesList;
    if (editingRouteId) {
      nextRoutes = freightRoutesList.map(r => r.id === editingRouteId ? { ...r, ...routeData } : r);
    } else {
      const newRoute = { ...routeData, id: routeData.id || `route-${Date.now()}` };
      nextRoutes = [newRoute, ...freightRoutesList];
    }
    setFreightRoutesList(nextRoutes);
    syncToServer({ freightRoutesList: nextRoutes });
    setActiveModal(null);
    setEditingRouteId(null);
  };

  const deleteFreightRoute = (id, routeName) => {
    verifyAdminAccess(() => {
      if (confirm(`🗑️ Are you sure you want to delete freight route "${routeName}"?`)) {
        const nextRoutes = freightRoutesList.filter(r => r.id !== id);
        setFreightRoutesList(nextRoutes);
        syncToServer({ freightRoutesList: nextRoutes });
        alert(`✅ Freight route "${routeName}" deleted!`);
      }
    });
  };

  // Dynamic Master Main Product Categories List for Forms & RFQ Dropdowns
  // Dynamic Master Main Product Categories List strictly scoped per company
  const getMainCategoryList = (targetCompId = activeCompanyId, returnAllIfAdmin = false) => {
    const masterBuiltInCategories = [
      { id: 'agro', nameEn: 'Agro Commodities (Spices, Rice, Oilseeds)', nameGu: 'એગ્રો કોમોડિટીઝ (મસાલા, ચોખા, તેલીબિયાં)' },
      { id: 'dairy', nameEn: 'Dairy Products (Pure Ghee, SMP)', nameGu: 'ડેરી પ્રોડક્ટ્સ (શુદ્ધ ઘી, સ્કિમ્ડ મિલ્ક પાઉડર - SMP)' },
      { id: 'textiles', nameEn: 'Textile Products (Surat Fabrics & Sarees)', nameGu: 'ટેક્ષટાઈલ પ્રોડક્ટ્સ (સુરત ફેબ્રિક્સ, સાડીઓ)' },
      { id: 'garments', nameEn: 'Readymade Garments (T-Shirts, Kurtis, Denim)', nameGu: 'રેડિ-મેડ ગારમેન્ટ્સ (ટી-શર્ટ્સ, કુર્તીઓ, ડેનિમ)' },
      { id: 'used_machinery', nameEn: 'Used Machinery (CNC, Lathe, Textile)', nameGu: 'વપરાયેલી મશીનરી (CNC, લેથ, ટેક્ષટાઈલ)' },
      { id: 'new_machinery', nameEn: 'New Machinery (Mill, Sortex, Packaging)', nameGu: 'નવી મશીનરી (રાઇસ મિલ, સોર્ટકેસ, પેકેજિંગ)' },
      { id: 'industrial', nameEn: 'Industrial Goods & Fasteners (Bolts, Nuts, Pipes)', nameGu: 'ઔદ્યોગિક માલ અને ફાસ્ટનર્સ (બોલ્ટ્સ, નટ્સ, પાઇપ)' },
      { id: 'packaging', nameEn: 'Eco Packaging & Jute Bags', nameGu: 'ઇકો પેકેજિંગ અને જુટ બેગ્સ (બાયોડિગ્રેડેબલ)' }
    ];

    const deletedSet = new Set(deletedBuiltInIds || []);

    if (returnAllIfAdmin) {
      const filteredMaster = masterBuiltInCategories.filter(c => !deletedSet.has(c.id));
      const seenIds = new Set(filteredMaster.map(c => c.id));
      const seenNames = new Set(filteredMaster.map(c => c.nameEn.toLowerCase()));

      (customProductsList || [])
        .filter(cm => cm && !cm.isSub)
        .forEach(cm => {
          const catSlug = (cm.category || cm.id || '').trim();
          const titleEn = (cm.names?.en || cm.names?.gu || cm.name || catSlug).trim();
          const titleGu = (cm.names?.gu || cm.names?.en || cm.name || catSlug).trim();
          const normName = titleEn.toLowerCase();
          if (catSlug && !seenIds.has(cm.id) && !seenNames.has(normName)) {
            seenIds.add(cm.id);
            seenNames.add(normName);
            filteredMaster.push({
              id: cm.id,
              category: catSlug,
              nameEn: titleEn,
              nameGu: titleGu,
              isCustom: true
            });
          }
        });
      return filteredMaster;
    }

    // 1. Get all custom main categories strictly created for targetCompId (!cm.isSub)
    const companyCustomMains = (customProductsList || [])
      .filter(p => p && !p.isSub)
      .filter(p => (p.companyId || 'comp_1') === targetCompId);

    // 2. Collect all active products belonging to targetCompId to determine active categories
    const customIds = new Set((customProductsList || []).map(p => p.id));
    const companyBuiltIn = initialProductsData
      .filter(p => !deletedSet.has(p.id))
      .filter(p => !customIds.has(p.id))
      .filter(p => (p.companyId || 'comp_1') === targetCompId);

    const companyCustom = (customProductsList || [])
      .filter(p => p && !deletedSet.has(p.id))
      .filter(p => (p.companyId || 'comp_1') === targetCompId);

    const companyProducts = [...companyBuiltIn, ...companyCustom];

    // Collect all active category IDs / slugs present in this company's products
    const companyCatSet = new Set();
    companyProducts.forEach(p => {
      if (p.category) companyCatSet.add(p.category.toLowerCase().trim());
      if (p.id) companyCatSet.add(p.id.toLowerCase().trim());
      if (p.localCategory) companyCatSet.add(p.localCategory.toLowerCase().trim());
      if (p.parentId) companyCatSet.add(p.parentId.toLowerCase().trim());
    });

    const resultCategories = [];
    const seenResultIds = new Set();
    const seenResultNames = new Set();

    // 3. First, add explicitly defined custom main categories (!p.isSub)
    companyCustomMains.forEach(cm => {
      let catSlug = (cm.category || cm.id || '').trim();
      let titleEn = (cm.names?.en || cm.names?.gu || cm.name || catSlug).trim();
      let titleGu = (cm.names?.gu || cm.names?.en || cm.name || catSlug).trim();
      if (titleEn.startsWith('data:')) titleEn = 'Custom Category';
      if (titleGu.startsWith('data:')) titleGu = 'કસ્ટમ કેટેગરી';
      const normName = titleEn.toLowerCase();

      if (catSlug && !seenResultIds.has(cm.id) && !seenResultNames.has(normName)) {
        seenResultIds.add(cm.id);
        seenResultNames.add(normName);
        resultCategories.push({
          id: cm.id,
          category: catSlug,
          nameEn: titleEn,
          nameGu: titleGu,
          isCustom: true
        });
      }
    });

    // 4. Add company-specific built-in main categories (!p.isSub) from initial data
    companyBuiltIn
      .filter(p => !p.isSub)
      .forEach(bm => {
        let catSlug = (bm.category || bm.id || '').trim();
        let titleEn = (bm.names?.en || bm.names?.gu || bm.name || catSlug).trim();
        let titleGu = (bm.names?.gu || bm.names?.en || bm.name || catSlug).trim();
        const normName = titleEn.toLowerCase();

        if (catSlug && !seenResultIds.has(catSlug) && !seenResultNames.has(normName)) {
          seenResultIds.add(catSlug);
          seenResultNames.add(normName);
          resultCategories.push({
            id: catSlug,
            category: catSlug,
            nameEn: titleEn,
            nameGu: titleGu,
            isCustom: false
          });
        }
      });

    // 5. Append default built-in master categories only if active products exist and not deleted
    masterBuiltInCategories
      .filter(c => !deletedSet.has(c.id) && companyCatSet.has(c.id))
      .forEach(c => {
        const normName = c.nameEn.toLowerCase();
        if (!seenResultIds.has(c.id) && !seenResultNames.has(normName)) {
          seenResultIds.add(c.id);
          seenResultNames.add(normName);
          resultCategories.push(c);
        }
      });

    return resultCategories;
  };

  // Master Base Language Fallback: always overlay on English ('en')
  const t = { ...(translations.en || {}), ...(translations[currentLang] || {}) };

  // Filter certificates for the currently selected active company
  const activeCompanyCertificates = certificatesList.filter(c => (c.companyId || 'comp_1') === activeCompanyId);

  // Customer Login / Registration & Lead Capture State (Optional for Visitors)
  const defaultCustomerLeads = [
    {
      id: 'cust-101',
      name: 'Atulbhai Patel',
      phone: '+91 98251 23456',
      email: 'atul2670@gmail.com',
      companyName: 'Surat Global Agro Impex',
      city: 'Surat',
      country: 'India',
      registeredAt: '2026-08-01 10:30 AM',
      inquiriesCount: 3,
      notes: 'Interested in Premium Cumin Seeds & Basmati Rice 1121 container export.'
    },
    {
      id: 'cust-102',
      name: 'Mohammed Al-Maktoum',
      phone: '+971 50 123 4567',
      email: 'm.maktoum@dubaitrade.ae',
      companyName: 'Al-Maktoum Trading LLC',
      city: 'Dubai',
      country: 'United Arab Emirates',
      registeredAt: '2026-08-03 02:15 PM',
      inquiriesCount: 5,
      notes: 'Regular importer of CNC Machines & Packaging Cartons to Jebel Ali Port.'
    },
    {
      id: 'cust-103',
      name: 'Jean-Pierre Dubois',
      phone: '+33 6 12 34 56 78',
      email: 'jp.dubois@europimport.fr',
      companyName: 'Dubois Import-Export S.A.',
      city: 'Marseille',
      country: 'France',
      registeredAt: '2026-08-05 11:00 AM',
      inquiriesCount: 2,
      notes: 'Inquiring for Organic Spices (Turmeric Powder & Green Cardamom) to Fos-sur-Mer.'
    }
  ];

  const [customerList, setCustomerList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_registered_customers_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    if (initialStoreData && Array.isArray(initialStoreData.customerList) && initialStoreData.customerList.length > 0) {
      return initialStoreData.customerList;
    }
    return defaultCustomerLeads;
  });

  const [currentCustomer, setCurrentCustomer] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_active_logged_customer_v1') || 'null');
      if (stored && typeof stored === 'object') return stored;
    } catch(e) {}
    return null;
  });

  const [deletedInquiryIds, setDeletedInquiryIds] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_deleted_inquiry_ids_v1') || 'null');
      if (Array.isArray(stored)) return stored;
    } catch(e) {}
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('site_deleted_inquiry_ids_v1', JSON.stringify(deletedInquiryIds));
    } catch(e) {}
  }, [deletedInquiryIds]);

  const DEFAULT_SAMPLE_REQUESTS = [
    {
      id: 'SMP-2026-8942',
      date: '2026-08-10 14:30',
      productId: 'turmeric',
      productName: 'Finger & Powder Turmeric (Curcumin 3% - 5%)',
      hsCode: '09103030',
      category: 'agro',
      sampleQty: '250g Airtight Foil Pack',
      evaluationPurpose: '🧪 Laboratory Chemical & Purity Analysis',
      buyerName: 'Ahmed Al-Sayed',
      companyName: 'Gulf Spices & Foodstuffs LLC',
      email: 'ahmed.procurement@gulfspices.ae',
      phone: '+971 50 123 4567',
      country: 'United Arab Emirates',
      portCity: 'Dubai / Jebel Ali Port',
      address: 'Warehouse #14, Al Quoz Industrial Area 3, Dubai, UAE',
      postalCode: 'PO Box 8921',
      courierType: 'freight_collect',
      courierName: 'DHL Express',
      courierAccountNo: 'DHL-968472910',
      status: 'dispatched',
      trackingNumber: 'DHL-8839201948',
      dispatchedDate: '2026-08-11',
      notes: 'Commercial sample dispatched via Air Express with Phytosanitary Lab Certificate.'
    },
    {
      id: 'SMP-2026-8943',
      date: '2026-08-12 11:15',
      productId: 'basmati',
      productName: '1121 Premium XXL Extra Long Basmati Rice',
      hsCode: '10063020',
      category: 'agro',
      sampleQty: '500g Airtight Sample Jar',
      evaluationPurpose: '👥 Client / Retailer Quality Approval',
      buyerName: 'David Miller',
      companyName: 'EuroAgro Commodities GmbH',
      email: 'd.miller@euroagro-trade.de',
      phone: '+49 40 9876 5432',
      country: 'Germany',
      portCity: 'Hamburg Port',
      address: 'Hafenstrasse 42, 20457 Hamburg, Germany',
      postalCode: '20457',
      courierType: 'freight_collect',
      courierName: 'FedEx Express',
      courierAccountNo: 'FDX-449182370',
      status: 'approved',
      trackingNumber: '',
      dispatchedDate: '',
      notes: 'Sample approved by export manager. Under packaging in humidity-controlled foil.'
    },
    {
      id: 'SMP-2026-8944',
      date: '2026-08-14 16:45',
      productId: 'cumin',
      productName: 'Singapore / Europe Quality Cumin Seeds (Jeera)',
      hsCode: '09093120',
      category: 'agro',
      sampleQty: '250g Airtight Foil Pack',
      evaluationPurpose: '🧪 Laboratory Chemical & Purity Analysis',
      buyerName: 'Robert Chen',
      companyName: 'AsiaPacific Trading Corp',
      email: 'robert.chen@apac-traders.sg',
      phone: '+65 6789 0123',
      country: 'Singapore',
      portCity: 'Singapore Port',
      address: '12 Marina Boulevard, Tower 3, #18-01, Singapore',
      postalCode: '018982',
      courierType: 'prepaid',
      courierName: 'DHL Express',
      courierAccountNo: 'PREPAID-$35',
      status: 'pending',
      trackingNumber: '',
      dispatchedDate: '',
      notes: 'New sample request received online from Singapore buyer.'
    }
  ];

  const [sampleRequestsList, setSampleRequestsList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_sample_requests_v1') || 'null');
      if (Array.isArray(stored) && stored.length > 0) return stored;
    } catch(e) {}
    if (initialStoreData && Array.isArray(initialStoreData.sampleRequestsList) && initialStoreData.sampleRequestsList.length > 0) {
      return initialStoreData.sampleRequestsList;
    }
    return DEFAULT_SAMPLE_REQUESTS;
  });

  const [isSampleModalOpen, setIsSampleModalOpen] = useState(false);
  const [activeSampleProduct, setActiveSampleProduct] = useState(null);

  useEffect(() => {
    try {
      localStorage.setItem('site_sample_requests_v1', JSON.stringify(sampleRequestsList));
    } catch(e) {}
  }, [sampleRequestsList]);

  const addSampleRequest = (req) => {
    const newReq = {
      id: `SMP-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      date: new Date().toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      status: 'pending',
      trackingNumber: '',
      dispatchedDate: '',
      ...req
    };

    setSampleRequestsList(prev => {
      const nextList = [newReq, ...prev];
      try { localStorage.setItem('site_sample_requests_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ sampleRequestsList: nextList });
      return nextList;
    });

    return newReq;
  };

  const updateSampleRequest = (id, updates) => {
    setSampleRequestsList(prev => {
      const nextList = prev.map(s => s.id === id ? { ...s, ...updates } : s);
      try { localStorage.setItem('site_sample_requests_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ sampleRequestsList: nextList });
      return nextList;
    });
  };

  const deleteSampleRequest = (id) => {
    setSampleRequestsList(prev => {
      const nextList = prev.filter(s => s.id !== id);
      try { localStorage.setItem('site_sample_requests_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ sampleRequestsList: nextList });
      return nextList;
    });
  };

  // Local Trade Confirmed Orders & Live Dispatch / Delivery OTP State
  const [customerOrdersList, setCustomerOrdersList] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('site_customer_orders_v1') || 'null');
      if (Array.isArray(stored)) return stored;
    } catch(e) {}
    if (initialStoreData && Array.isArray(initialStoreData.customerOrdersList)) {
      return initialStoreData.customerOrdersList;
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('site_customer_orders_v1', JSON.stringify(customerOrdersList));
    } catch(e) {}
  }, [customerOrdersList]);

  const addCustomerOrder = (orderData) => {
    const newOrder = {
      dispatchStatus: 'confirmed',
      deliveryOtp: String(Math.floor(100000 + Math.random() * 900000)),
      deliveryOtpVerified: false,
      courierName: '',
      trackingNumber: '',
      packagingDate: '',
      dispatchDate: '',
      deliveredDate: '',
      dispatchNotes: '',
      updatedAt: Date.now(),
      ...orderData
    };
    setCustomerOrdersList(prev => {
      const base = Array.isArray(prev) ? prev : [];
      const nextList = [newOrder, ...base.filter(o => o.orderId !== newOrder.orderId)];
      try { localStorage.setItem('site_customer_orders_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ customerOrdersList: nextList });
      return nextList;
    });
    return newOrder;
  };

  const updateCustomerOrder = (orderId, updates) => {
    setCustomerOrdersList(prev => {
      const base = Array.isArray(prev) ? prev : [];
      const nextList = base.map(o => o.orderId === orderId ? { ...o, ...updates, updatedAt: Date.now() } : o);
      try { localStorage.setItem('site_customer_orders_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ customerOrdersList: nextList });
      return nextList;
    });
  };

  useEffect(() => {
    try {
      localStorage.setItem('site_registered_customers_v1', JSON.stringify(customerList));
    } catch(e) {}
  }, [customerList]);

  useEffect(() => {
    try {
      if (currentCustomer) {
        localStorage.setItem('site_active_logged_customer_v1', JSON.stringify(currentCustomer));
      } else {
        localStorage.removeItem('site_active_logged_customer_v1');
      }
    } catch(e) {}
  }, [currentCustomer]);

  const registerCustomer = (data) => {
    const newCust = {
      id: `cust-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: data.name || 'Valued Customer',
      phone: data.phone || '',
      email: data.email || '',
      password: data.password || '',
      companyName: data.companyName || 'N/A',
      deliveryAddress: data.deliveryAddress || '',
      billingAddress: data.billingAddress || data.deliveryAddress || '',
      city: data.city || 'Surat',
      state: data.state || 'Gujarat',
      pincode: data.pincode || '',
      country: data.country || 'India',
      registeredAt: new Date().toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      inquiriesCount: 1,
      notes: data.notes || 'Inquiry submitted online',
      productName: data.productName || '',
      hsCode: data.hsCode || '',
      selectedProducts: data.selectedProducts || []
    };

    setCustomerList(prev => {
      const nextList = [newCust, ...prev];
      try { localStorage.setItem('site_registered_customers_v1', JSON.stringify(nextList)); } catch(e) {}
      syncToServer({ customerList: nextList });
      return nextList;
    });

    setCurrentCustomer(newCust);
    return newCust;
  };

  const loginCustomer = (identifier, password = '') => {
    const query = identifier.trim().toLowerCase();
    const cleanDigits = query.replace(/[^0-9]/g, '');
    const found = customerList.find(c => {
      if (!c) return false;
      const cPhoneDigits = (c.phone || '').replace(/[^0-9]/g, '');
      return (c.phone && c.phone.toLowerCase().includes(query)) ||
             (cleanDigits && cleanDigits.length >= 6 && cPhoneDigits.includes(cleanDigits)) ||
             (c.email && c.email.toLowerCase() === query) ||
             (c.name && c.name.toLowerCase().includes(query));
    });

    if (found) {
      if (found.password && found.password.trim() !== '') {
        if (!password || password.trim() === '') {
          return { success: false, requirePassword: true, message: '🔑 Password Required! Please enter your Customer Password to log in.' };
        }
        if (found.password !== password) {
          return { success: false, message: '⚠️ Incorrect Password! Please enter the correct customer password.' };
        }
      }
      setCurrentCustomer(found);
      return { success: true, customer: found };
    }

    const newCust = {
      id: `cust-${Date.now()}`,
      name: identifier.includes('@') ? identifier.split('@')[0] : identifier,
      phone: identifier.includes('@') ? '' : identifier,
      email: identifier.includes('@') ? identifier : '',
      password: password || '',
      companyName: 'N/A',
      city: 'Surat',
      country: 'India',
      registeredAt: new Date().toLocaleString(),
      inquiriesCount: 1,
      notes: 'Auto-registered via Quick Login'
    };
    const nextList = [newCust, ...customerList];
    setCustomerList(nextList);
    setCurrentCustomer(newCust);
    syncToServer({ customerList: nextList });
    return { success: true, customer: newCust };
  };

  const updateCustomerPassword = (identifier, newPassword, fallbackData = null) => {
    const query = (identifier || '').trim().toLowerCase();
    const cleanDigits = query.replace(/[^0-9]/g, '');
    let foundIndex = customerList.findIndex(c => {
      if (!c) return false;
      if (c.id === identifier) return true;
      const cPhoneDigits = (c.phone || '').replace(/[^0-9]/g, '');
      return (c.phone && c.phone.toLowerCase().includes(query)) ||
             (cleanDigits && cleanDigits.length >= 6 && cPhoneDigits.includes(cleanDigits)) ||
             (c.email && c.email.toLowerCase() === query);
    });

    let updatedCust;
    let nextList;
    if (foundIndex !== -1) {
      updatedCust = { ...customerList[foundIndex], password: newPassword };
      nextList = [...customerList];
      nextList[foundIndex] = updatedCust;
    } else {
      updatedCust = {
        id: fallbackData?.id || `cust-${Date.now()}`,
        name: fallbackData?.name || (query.includes('@') ? query.split('@')[0] : (cleanDigits ? `User ${cleanDigits.slice(-4)}` : 'Customer')),
        phone: fallbackData?.phone || (query.includes('@') ? '' : query),
        email: fallbackData?.email || (query.includes('@') ? query : ''),
        password: newPassword,
        companyName: fallbackData?.companyName || 'N/A',
        city: fallbackData?.city || 'Surat',
        country: fallbackData?.country || 'India',
        registeredAt: new Date().toLocaleString(),
        inquiriesCount: 1,
        notes: 'Password Reset Registration'
      };
      nextList = [updatedCust, ...customerList];
    }
    setCustomerList(nextList);
    setCurrentCustomer(updatedCust);
    try { localStorage.setItem('site_registered_customers_v1', JSON.stringify(nextList)); } catch(e) {}
    syncToServer({ customerList: nextList });
    showLiveToast(`🔐 Customer password updated for ${updatedCust.name}`, 'success');
    return updatedCust;
  };

  const updateCustomerProfile = (updatedData) => {
    if (!currentCustomer) return { success: false, message: 'No customer logged in' };
    const customerId = currentCustomer.id;
    const merged = { ...currentCustomer, ...updatedData };

    let found = false;
    const nextList = customerList.map(c => {
      if (c && c.id === customerId) {
        found = true;
        return merged;
      }
      return c;
    });
    if (!found) {
      nextList.unshift(merged);
    }

    setCustomerList(nextList);
    setCurrentCustomer(merged);
    try {
      localStorage.setItem('site_registered_customers_v1', JSON.stringify(nextList));
      localStorage.setItem('site_active_logged_customer_v1', JSON.stringify(merged));
    } catch(e) {}

    syncToServer({ customerList: nextList });
    showLiveToast(
      currentLang === 'gu'
        ? `✅ કસ્ટમર પ્રોફાઇલ સફળતાપૂર્વક અપડેટ થઈ ગઈ છે!`
        : `✅ Customer profile updated successfully!`,
      'success'
    );
    return { success: true, customer: merged };
  };

  const logoutCustomer = () => {
    setCurrentCustomer(null);
  };

  const deleteCustomer = (id, name) => {
    verifyAdminAccess(() => {
      if (confirm(`🗑️ Delete customer lead "${name}"?`)) {
        const nextDeleted = Array.from(new Set([...deletedInquiryIds, id]));
        setDeletedInquiryIds(nextDeleted);
        try { localStorage.setItem('site_deleted_inquiry_ids_v1', JSON.stringify(nextDeleted)); } catch(e) {}

        const nextList = customerList.filter(c => c.id !== id);
        setCustomerList(nextList);
        try { localStorage.setItem('site_registered_customers_v1', JSON.stringify(nextList)); } catch(e) {}

        syncToServer({ customerList: nextList, deletedInquiryIds: nextDeleted, deletedInquiryId: id });
        alert(`✅ Customer lead "${name}" deleted!`);
      }
    });
  };

  // Multi-Vendor Merchant / Supplier System Methods
  const registerMerchant = (merchantData) => {
    const newMerchant = {
      id: `merchant-${Date.now()}`,
      businessName: merchantData.businessName || 'Exporter',
      brandName: merchantData.brandName || merchantData.businessName || 'Exporter',
      contactPerson: merchantData.contactPerson || 'N/A',
      phone: merchantData.phone || '',
      email: merchantData.email || '',
      password: merchantData.password || '',
      city: merchantData.city || 'Surat',
      state: merchantData.state || 'Gujarat',
      gstin: merchantData.gstin || '',
      businessType: merchantData.businessType || 'Manufacturer & Exporter',
      status: merchantData.status || 'pending',
      registeredAt: new Date().toLocaleDateString(),
      certificates: merchantData.certificates || [],
      iecCertUrl: merchantData.iecCertUrl || '',
      gstCertUrl: merchantData.gstCertUrl || '',
      qualityCertUrl: merchantData.qualityCertUrl || '',
      factoryPhotoUrl: merchantData.factoryPhotoUrl || ''
    };
    const nextMerchants = [newMerchant, ...merchantsList];
    setMerchantsList(nextMerchants);
    setCurrentMerchant(newMerchant);
    try {
      localStorage.setItem('site_merchants_list_v1', JSON.stringify(nextMerchants));
      localStorage.setItem('site_current_merchant_v1', JSON.stringify(newMerchant));
    } catch(e) {}
    syncToServer({ merchantsList: nextMerchants });
    showLiveToast(`⏳ Seller registration for "${newMerchant.businessName}" submitted! Pending Admin approval ⏳`, 'info');
    return newMerchant;
  };

  const loginMerchant = (identifier, password = '') => {
    if (!identifier) return { success: false, message: 'Please enter Mobile or Email!' };
    const rawQuery = identifier.trim().toLowerCase();
    const cleanDigitQuery = rawQuery.replace(/[^0-9]/g, '');

    const matchingMerchants = merchantsList.filter(m => {
      if (!m) return false;
      const mPhone = (m.phone || '').toLowerCase();
      const mPhoneDigits = mPhone.replace(/[^0-9]/g, '');
      const mEmail = (m.email || '').toLowerCase().trim();
      const mName = (m.businessName || '').toLowerCase().trim();
      const mBrand = (m.brandName || '').toLowerCase().trim();

      const isPhoneMatch = (mPhone && mPhone.includes(rawQuery)) ||
                           (cleanDigitQuery && cleanDigitQuery.length >= 6 && mPhoneDigits.includes(cleanDigitQuery));
      const isEmailMatch = (mEmail && (mEmail === rawQuery || mEmail.includes(rawQuery)));
      const isNameMatch = (mName && mName.includes(rawQuery)) || (mBrand && mBrand.includes(rawQuery));

      return isPhoneMatch || isEmailMatch || isNameMatch;
    });

    if (matchingMerchants.length > 0) {
      // Prioritize approved seller if multiple exist with same phone/email
      const found = matchingMerchants.find(m => m.status === 'approved') || matchingMerchants[0];

      // Validate Password if merchant set a password
      if (found.password && found.password.trim() !== '') {
        if (!password || password.trim() === '') {
          return { success: false, message: '🔑 Password Required! Please enter your Seller Password to log in.' };
        }
        if (found.password !== password) {
          return { success: false, message: '❌ Incorrect Password! Please enter the correct seller password.' };
        }
      }

      setCurrentMerchant(found);
      try { localStorage.setItem('site_current_merchant_v1', JSON.stringify(found)); } catch(e) {}
      showLiveToast(`🔑 Welcome back, ${found.businessName}!`, 'success');
      return { success: true, merchant: found };
    }
    return { success: false, message: 'No registered seller found with this Mobile/Email. Please register as a new seller.' };
  };

  const logoutMerchant = () => {
    setCurrentMerchant(null);
    try { localStorage.removeItem('site_current_merchant_v1'); } catch(e) {}
    showLiveToast(`🚪 Seller Logged Out`, 'info');
  };

  const updateMerchantProfile = (updatedData) => {
    if (!currentMerchant) return { success: false, message: 'No seller logged in' };
    const merchantId = currentMerchant.id;
    // When a seller updates their profile, admin approval is required!
    const requiresApproval = !isAdminLoggedIn;
    const merged = {
      ...currentMerchant,
      ...updatedData,
      status: requiresApproval ? 'pending' : (updatedData.status || currentMerchant.status || 'approved'),
      profileUpdatedPending: requiresApproval,
      profileUpdatedAt: new Date().toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    };

    let found = false;
    const nextMerchants = merchantsList.map(m => {
      if (m && m.id === merchantId) {
        found = true;
        return merged;
      }
      return m;
    });
    if (!found) {
      nextMerchants.unshift(merged);
    }

    setMerchantsList(nextMerchants);
    setCurrentMerchant(merged);
    try {
      localStorage.setItem('site_merchants_list_v1', JSON.stringify(nextMerchants));
      localStorage.setItem('site_current_merchant_v1', JSON.stringify(merged));
    } catch(e) {}

    // If businessName or phone changed, sync merchant products list
    let nextCustom = customProductsList;
    let nextMerchantProds = merchantProductsList;
    let productsUpdated = false;

    if (
      (updatedData.businessName && updatedData.businessName !== currentMerchant.businessName) ||
      (updatedData.phone && updatedData.phone !== currentMerchant.phone)
    ) {
      if (Array.isArray(customProductsList)) {
        nextCustom = customProductsList.map(p => {
          if (p && (p.merchantId === merchantId || p.merchantName === currentMerchant.businessName)) {
            productsUpdated = true;
            return {
              ...p,
              merchantName: updatedData.businessName || p.merchantName,
              merchantPhone: updatedData.phone || p.merchantPhone,
              merchantEmail: updatedData.email || p.merchantEmail
            };
          }
          return p;
        });
      }
      if (Array.isArray(merchantProductsList)) {
        nextMerchantProds = merchantProductsList.map(p => {
          if (p && (p.merchantId === merchantId || p.merchantName === currentMerchant.businessName)) {
            productsUpdated = true;
            return {
              ...p,
              merchantName: updatedData.businessName || p.merchantName,
              merchantPhone: updatedData.phone || p.merchantPhone,
              merchantEmail: updatedData.email || p.merchantEmail
            };
          }
          return p;
        });
      }
    }

    if (productsUpdated) {
      setCustomProductsList(nextCustom);
      setMerchantProductsList(nextMerchantProds);
      try {
        localStorage.setItem('custom_added_products_v7', JSON.stringify(nextCustom));
        localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds));
      } catch(e) {}
      syncToServer({
        merchantsList: nextMerchants,
        customProductsList: nextCustom,
        merchantProductsList: nextMerchantProds
      });
    } else {
      syncToServer({ merchantsList: nextMerchants });
    }

    showLiveToast(
      currentLang === 'gu'
        ? (requiresApproval
            ? `⏳ સેલર પ્રોફાઇલ અપડેટ સબમિટ થઈ ગઈ છે! એડમિન એપ્રુવલ (Admin Approval) બાકી છે.`
            : `✅ સેલર પ્રોફાઇલ સફળતાપૂર્વક અપડેટ થઈ ગઈ છે!`)
        : (requiresApproval
            ? `⏳ Profile update submitted! Pending Admin Approval.`
            : `✅ Seller profile updated successfully!`),
      requiresApproval ? 'info' : 'success'
    );
    return { success: true, merchant: merged };
  };

  const updateMerchantPassword = (identifier, newPassword) => {
    const query = (identifier || '').trim().toLowerCase();
    const cleanDigits = query.replace(/[^0-9]/g, '');
    let foundIndex = merchantsList.findIndex(m => {
      if (!m) return false;
      if (m.id === identifier) return true;
      const mPhoneDigits = (m.phone || '').replace(/[^0-9]/g, '');
      return (m.phone && m.phone.toLowerCase().includes(query)) ||
             (cleanDigits && cleanDigits.length >= 6 && mPhoneDigits.includes(cleanDigits)) ||
             (m.email && m.email.toLowerCase() === query) ||
             (m.businessName && m.businessName.toLowerCase() === query);
    });

    if (foundIndex !== -1) {
      const updatedMerchant = { ...merchantsList[foundIndex], password: newPassword };
      const nextList = [...merchantsList];
      nextList[foundIndex] = updatedMerchant;
      setMerchantsList(nextList);
      if (currentMerchant?.id === updatedMerchant.id) {
        setCurrentMerchant(updatedMerchant);
      }
      try {
        localStorage.setItem('site_merchants_list_v1', JSON.stringify(nextList));
        if (currentMerchant?.id === updatedMerchant.id) {
          localStorage.setItem('site_current_merchant_v1', JSON.stringify(updatedMerchant));
        }
      } catch(e) {}
      syncToServer({ merchantsList: nextList });
      showLiveToast(`🔐 Seller password updated for ${updatedMerchant.businessName}`, 'success');
      return updatedMerchant;
    }
    return null;
  };

  const updateMerchantStatus = (merchantId, newStatus) => {
    const nextMerchants = merchantsList.map(m => m.id === merchantId ? {
      ...m,
      status: newStatus,
      profileUpdatedPending: newStatus === 'approved' ? false : m.profileUpdatedPending
    } : m);
    setMerchantsList(nextMerchants);
    if (currentMerchant?.id === merchantId) {
      const updatedCurr = {
        ...currentMerchant,
        status: newStatus,
        profileUpdatedPending: newStatus === 'approved' ? false : currentMerchant.profileUpdatedPending
      };
      setCurrentMerchant(updatedCurr);
      try { localStorage.setItem('site_current_merchant_v1', JSON.stringify(updatedCurr)); } catch(e) {}
    }
    try { localStorage.setItem('site_merchants_list_v1', JSON.stringify(nextMerchants)); } catch(e) {}
    syncToServer({ merchantsList: nextMerchants });
    const statusLabels = { approved: 'Approved ✅', blocked: 'Blocked 🚫', pending: 'Pending ⏳' };
    showLiveToast(`🏬 Seller status updated to ${statusLabels[newStatus] || newStatus}`, 'info');
  };

  const deleteMerchant = (merchantId) => {
    const target = merchantsList.find(m => m.id === merchantId);
    if (!target) return;
    if (confirm(`🗑️ Permanently delete registered seller "${target.businessName}"?`)) {
      const nextMerchants = merchantsList.filter(m => m.id !== merchantId);
      setMerchantsList(nextMerchants);
      if (currentMerchant?.id === merchantId) {
        setCurrentMerchant(null);
        try { localStorage.removeItem('site_current_merchant_v1'); } catch(e) {}
      }
      try { localStorage.setItem('site_merchants_list_v1', JSON.stringify(nextMerchants)); } catch(e) {}
      syncToServer({ merchantsList: nextMerchants });
      showLiveToast(`🗑️ Seller "${target.businessName}" removed!`, 'info');
    }
  };

  const addMerchantProduct = (productData) => {
    if (!currentMerchant) {
      alert("Please log in as a seller first!");
      return;
    }
    const cleanImg = convertGoogleDriveUrl(productData.image || 'images/agro_spices_grains.png');
    const cleanImages = (productData.images && productData.images.length > 0)
      ? productData.images.map(img => convertGoogleDriveUrl(img))
      : [cleanImg];

    // All seller uploaded products require mandatory admin approval
    const initialStatus = 'pending';

    const newProduct = {
      id: `mprod-${Date.now()}`,
      merchantId: currentMerchant.id,
      merchantName: currentMerchant.businessName,
      merchantPhone: currentMerchant.phone,
      merchantEmail: currentMerchant.email,
      isSub: true,
      approvalStatus: initialStatus,
      names: productData.names || { en: productData.nameEn || 'Merchant Product', gu: productData.nameGu || 'વેપારી પ્રોડક્ટ' },
      category: productData.category || 'garments',
      hsCode: productData.hsCode || '9988',
      priceUsd: productData.priceUsd || '500',
      moq: productData.moq || '1 Container',
      image: cleanImg,
      images: cleanImages,
      specifications: productData.specifications || { en: 'Export Quality Standard Grade', gu: 'એક્સપોર્ટ ક્વાલિટી ગ્રેડ એ' },
      companyId: activeCompanyId || 'comp_1',
      createdAt: new Date().toLocaleDateString()
    };

    const nextCustom = [newProduct, ...customProductsList];
    setCustomProductsList(nextCustom);
    const nextMerchantProds = [newProduct, ...merchantProductsList];
    setMerchantProductsList(nextMerchantProds);

    try {
      localStorage.setItem('custom_added_products_v8', JSON.stringify(nextCustom));
      localStorage.setItem('custom_added_products_v7', JSON.stringify(nextCustom));
      localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds));
    } catch(e) {}

    syncToServer({ customProductsList: nextCustom, merchantProductsList: nextMerchantProds });
    if (newProduct.approvalStatus === 'approved') {
      showLiveToast(`📦 Product "${newProduct.names?.en}" published and live on website!`, 'success');
    } else {
      showLiveToast(`📦 Product "${newProduct.names?.en}" submitted! Sent for Admin Approval ⏳`, 'info');
    }
  };

  const approveMerchantProduct = (productId) => {
    const now = Date.now();
    const nextCustom = customProductsList.map(p => p.id === productId ? { ...p, approvalStatus: 'approved', updatedAt: now } : p);
    setCustomProductsList(nextCustom);
    const nextMerchantProds = merchantProductsList.map(p => p.id === productId ? { ...p, approvalStatus: 'approved', updatedAt: now } : p);
    setMerchantProductsList(nextMerchantProds);
    try {
      localStorage.setItem('custom_added_products_v8', JSON.stringify(nextCustom));
      localStorage.setItem('custom_added_products_v7', JSON.stringify(nextCustom));
      localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds));
    } catch(e) {}
    syncToServer({ customProductsList: nextCustom, merchantProductsList: nextMerchantProds, updatedAt: now });
    triggerRealtimeRefresh();
    showLiveToast(`✅ Product approved and live on site!`, 'success');
  };

  const rejectMerchantProduct = (productId) => {
    const now = Date.now();
    const nextCustom = customProductsList.map(p => p.id === productId ? { ...p, approvalStatus: 'rejected', updatedAt: now } : p);
    setCustomProductsList(nextCustom);
    const nextMerchantProds = merchantProductsList.map(p => p.id === productId ? { ...p, approvalStatus: 'rejected', updatedAt: now } : p);
    setMerchantProductsList(nextMerchantProds);
    try {
      localStorage.setItem('custom_added_products_v8', JSON.stringify(nextCustom));
      localStorage.setItem('custom_added_products_v7', JSON.stringify(nextCustom));
      localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds));
    } catch(e) {}
    syncToServer({ customProductsList: nextCustom, merchantProductsList: nextMerchantProds, updatedAt: now });
    triggerRealtimeRefresh();
    showLiveToast(`❌ Product rejected!`, 'info');
  };

  const deleteMerchantProduct = (productId) => {
    if (confirm("🗑️ Delete this product from inventory?")) {
      const nextCustom = customProductsList.filter(p => p.id !== productId);
      setCustomProductsList(nextCustom);
      const nextMerchantProds = merchantProductsList.filter(p => p.id !== productId);
      setMerchantProductsList(nextMerchantProds);
      try {
        localStorage.setItem('custom_added_products_v7', JSON.stringify(nextCustom));
        localStorage.setItem('site_merchant_products_v1', JSON.stringify(nextMerchantProds));
      } catch(e) {}
      syncToServer({ customProductsList: nextCustom, merchantProductsList: nextMerchantProds });
      showLiveToast("🗑️ Product deleted!", "info");
    }
  };

  // 1-Click Site Database Backup Export (store.json)
  const exportDatabase = () => {
    const backupObj = {
      companiesList,
      customProductsList,
      photoOverrides,
      deletedBuiltInIds,
      branchesList,
      certificatesList,
      freightRoutesList,
      customerList,
      sampleRequestsList,
      customerOrdersList,
      notificationGatewaysConfig,
      courierGatewaysConfig,
      gstGatewaysConfig,
      deletedInquiryIds,
      heroBanner,
      aboutData,
      activeCompanyId,
      isEngineeringUnitEnabled,
      isTradeSecurityEnabled,
      isOemPackagingEnabled,
      updatedAt: Date.now()
    };
    const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupObj, null, 2));
    const link = document.createElement('a');
    link.setAttribute('href', jsonStr);
    link.setAttribute('download', `store.json`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    alert('📥 Site Database (store.json) downloaded!');
  };

  // 1-Click Site Database Restore Import (store.json)
  const importDatabase = (importedObj) => {
    if (!importedObj || typeof importedObj !== 'object') return;
    if (Array.isArray(importedObj.companiesList)) {
      const ensured = ensurePrimaryAtsondika(importedObj.companiesList);
      setCompaniesList(ensured);
      try { localStorage.setItem('site_company_profiles_v3', JSON.stringify(ensured)); } catch(e) {}
    }
    if (Array.isArray(importedObj.customProductsList)) {
      setCustomProductsList(sanitizeCustomProductsList(importedObj.customProductsList));
      try { localStorage.setItem('custom_added_products_v6', JSON.stringify(importedObj.customProductsList)); } catch(e) {}
    }
    if (importedObj.photoOverrides) {
      setPhotoOverrides(importedObj.photoOverrides);
      try { localStorage.setItem('site_product_photo_overrides_v1', JSON.stringify(importedObj.photoOverrides)); } catch(e) {}
    }
    if (Array.isArray(importedObj.customerList)) {
      setCustomerList(importedObj.customerList);
      try { localStorage.setItem('site_registered_customers_v1', JSON.stringify(importedObj.customerList)); } catch(e) {}
    }
    if (Array.isArray(importedObj.sampleRequestsList)) {
      setSampleRequestsList(importedObj.sampleRequestsList);
      try { localStorage.setItem('site_sample_requests_v1', JSON.stringify(importedObj.sampleRequestsList)); } catch(e) {}
    }
    if (Array.isArray(importedObj.customerOrdersList)) {
      setCustomerOrdersList(importedObj.customerOrdersList);
      try { localStorage.setItem('site_customer_orders_v1', JSON.stringify(importedObj.customerOrdersList)); } catch(e) {}
    }
    if (importedObj.notificationGatewaysConfig && typeof importedObj.notificationGatewaysConfig === 'object') {
      setNotificationGatewaysConfig(importedObj.notificationGatewaysConfig);
      try { localStorage.setItem('site_notification_gateways_config_v1', JSON.stringify(importedObj.notificationGatewaysConfig)); } catch(e) {}
    }
    if (importedObj.courierGatewaysConfig && typeof importedObj.courierGatewaysConfig === 'object') {
      setCourierGatewaysConfig(importedObj.courierGatewaysConfig);
      try { localStorage.setItem('site_courier_gateways_config_v1', JSON.stringify(importedObj.courierGatewaysConfig)); } catch(e) {}
    }
    if (importedObj.gstGatewaysConfig && typeof importedObj.gstGatewaysConfig === 'object') {
      setGstGatewaysConfig(importedObj.gstGatewaysConfig);
      try { localStorage.setItem('site_gst_gateways_config_v1', JSON.stringify(importedObj.gstGatewaysConfig)); } catch(e) {}
    }
    if (Array.isArray(importedObj.certificatesList)) setCertificatesList(importedObj.certificatesList);
    if (Array.isArray(importedObj.branchesList)) setBranchesList(importedObj.branchesList);
    if (importedObj.heroBanner) setHeroBanner(importedObj.heroBanner);
    if (importedObj.aboutData) setAboutData(importedObj.aboutData);
    if (importedObj.isEngineeringUnitEnabled !== undefined) {
      setIsEngineeringUnitEnabled(importedObj.isEngineeringUnitEnabled);
      try { localStorage.setItem('site_engineering_unit_enabled_v1', importedObj.isEngineeringUnitEnabled ? 'true' : 'false'); } catch(e) {}
    }
    if (importedObj.isTradeSecurityEnabled !== undefined) {
      setIsTradeSecurityEnabled(importedObj.isTradeSecurityEnabled);
      try { localStorage.setItem('site_trade_security_enabled_v1', importedObj.isTradeSecurityEnabled ? 'true' : 'false'); } catch(e) {}
    }
    if (importedObj.isOemPackagingEnabled !== undefined) {
      setIsOemPackagingEnabled(importedObj.isOemPackagingEnabled);
      try { localStorage.setItem('site_oem_packaging_enabled_v1', importedObj.isOemPackagingEnabled ? 'true' : 'false'); } catch(e) {}
    }

    syncToServer(importedObj);
    alert('✅ Site Database restored successfully!');
  };

  const [activeIncoterm, setActiveIncotermState] = useState('FOB (Free On Board - Loading Port)');
  const changeActiveIncoterm = (raw) => {
    if (!raw) return;
    const s = String(raw).toUpperCase();
    let normalized = 'FOB (Free On Board - Loading Port)';
    if (s.includes('CIF')) normalized = 'CIF (Cost, Insurance & Freight - Destination Port)';
    else if (s.includes('CFR') || s.includes('CNF')) normalized = 'CFR (Cost & Freight - Destination Port)';
    else if (s.includes('DDP')) normalized = 'DDP (Delivered Duty Paid - Buyer Doorstep)';
    else if (s.includes('EXW')) normalized = 'EXW (Ex Works - Seller Factory/Warehouse)';
    else if (s.includes('DAP')) normalized = 'DAP (Delivered At Place - Buyer Warehouse)';
    else if (s.includes('FCA')) normalized = 'FCA (Free Carrier - Inland Depot)';
    else if (s.includes('FAS')) normalized = 'FAS (Free Alongside Ship)';
    else if (s.includes('CPT')) normalized = 'CPT (Carriage Paid To)';
    else if (s.includes('CIP')) normalized = 'CIP (Carriage & Insurance Paid To)';
    else if (s.includes('FOB')) normalized = 'FOB (Free On Board - Loading Port)';
    setActiveIncotermState(normalized);
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      window.__atsondikaContext = {
        toggleEngineeringUnit,
        setActiveModal,
        setIsAdminLoggedIn,
        isEngineeringUnitEnabled
      };
    }
  }, [isEngineeringUnitEnabled]);

  // Keep latestCloudStateRef synchronized on every render after all state hooks are initialized
  latestCloudStateRef.current = {
    companiesList,
    customProductsList,
    photoOverrides,
    deletedBuiltInIds,
    branchesList,
    certificatesList,
    engineeringMachinesList,
    freightRoutesList,
    customerList,
    deletedInquiryIds,
    merchantsList,
    merchantProductsList,
    sampleRequestsList,
    customerOrdersList,
    heroBanner,
    aboutData,
    activeCompanyId,
    marketTickerList: savedMarketTickerList,
    adminCommissionRate,
    forexRiskBuffer,
    requireProductApproval,
    paymentGatewaysConfig,
    notificationGatewaysConfig,
    courierGatewaysConfig,
    gstGatewaysConfig,
    isCodEnabled,
    isEngineeringUnitEnabled,
    isTradeSecurityEnabled,
    isOemPackagingEnabled
  };

  return (
    <AppContext.Provider value={{
      currentLang, setCurrentLang,
      activeIncoterm, setActiveIncoterm: changeActiveIncoterm,
      isAdminLoggedIn, setIsAdminLoggedIn,
      adminPassword, saveAdminPassword,
      adminMobile, setAdminMobile,
      companiesList, activeCompanyId, activeCompany, setActiveCompanyId: changeActiveCompany, updateCompanyProfile, deleteCompanyProfile,
      currentCategory, setCurrentCategory,
      searchFilterQuery, setSearchFilterQuery,
      tradeMode, setTradeMode: changeTradeMode,
      productViewMode, setProductViewMode,
      currentCurrency, setCurrentCurrency, convertPrice, convertCurrency, liveRates, updateLiveFxRates, currenciesList,
      liveToast, showLiveToast, lastUpdatedProductId,
      rfqCartItems, addToRfqCart, removeFromRfqCart, updateRfqCartQuantity, updateRfqCartUnit, clearRfqCart,
      isRfqDrawerOpen, setIsRfqDrawerOpen,
      isOrderTrackerOpen, setIsOrderTrackerOpen,
      trackerTargetOrderId, setTrackerTargetOrderId,
      activeModal, setActiveModal,
      editingProductId, setEditingProductId,
      editingCertId, setEditingCertId,
      editingBranchId, setEditingBranchId,
      editingRouteId, setEditingRouteId,
      selectedRfqProduct, setSelectedRfqProduct,
      selectedRfqProducts, setSelectedRfqProducts, addRfqProduct, removeRfqProduct, clearRfqProducts, toggleRfqProduct,
      quotationProduct, setQuotationProduct,
      imagePreviewData, setImagePreviewData, openImagePreview,
      heroBanner, saveHeroBanner,
      aboutData, saveAboutData,
      marketTickerList, saveMarketTickerList,
      branchesList, saveBranch, deleteBranch,
      certificatesList: activeCompanyCertificates, saveCertificate, deleteCertificate,
      engineeringMachinesList, setEngineeringMachinesList, editingMachineId, setEditingMachineId, saveEngineeringMachine, deleteEngineeringMachine,
      freightRoutesList, saveFreightRoute, deleteFreightRoute,
      customProductsList, saveProduct, deleteProduct, getAllProducts, getMainCategoryList,
      deletedBuiltInIds, setDeletedBuiltInIds,
      customerList, currentCustomer, registerCustomer, loginCustomer, logoutCustomer, updateCustomerProfile, deleteCustomer, updateCustomerPassword,
      sampleRequestsList, setSampleRequestsList, isSampleModalOpen, setIsSampleModalOpen, activeSampleProduct, setActiveSampleProduct, addSampleRequest, updateSampleRequest, deleteSampleRequest,
      customerOrdersList, setCustomerOrdersList, addCustomerOrder, updateCustomerOrder,
      merchantsList, currentMerchant, merchantProductsList, registerMerchant, loginMerchant, logoutMerchant, updateMerchantProfile, updateMerchantStatus, deleteMerchant, updateMerchantPassword, addMerchantProduct, approveMerchantProduct, rejectMerchantProduct, deleteMerchantProduct,
      adminCommissionRate, setAdminCommissionRate: saveAdminCommissionRate,
      forexRiskBuffer, saveForexRiskBuffer, setForexRiskBuffer: saveForexRiskBuffer,
      requireProductApproval, setRequireProductApproval: saveRequireProductApproval,
      exportDatabase, importDatabase,
      paymentGatewaysConfig, savePaymentGatewaysConfig,
      notificationGatewaysConfig, saveNotificationGatewaysConfig,
      courierGatewaysConfig, saveCourierGatewaysConfig,
      gstGatewaysConfig, saveGstGatewaysConfig,
      isCodEnabled, toggleCodEnabled, setIsCodEnabled: toggleCodEnabled,
      isEngineeringUnitEnabled, toggleEngineeringUnit, setIsEngineeringUnitEnabled: toggleEngineeringUnit,
      isTradeSecurityEnabled, toggleTradeSecurity, setIsTradeSecurityEnabled: toggleTradeSecurity,
      isOemPackagingEnabled, toggleOemPackaging, setIsOemPackagingEnabled: toggleOemPackaging,
      selectedCoaProduct, setSelectedCoaProduct,
      syncVersion, triggerRealtimeRefresh,
      verifyAdminAccess, t
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
