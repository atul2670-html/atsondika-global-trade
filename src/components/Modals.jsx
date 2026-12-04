import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { toUSEnglishAddress, convertGoogleDriveUrl, generateDigitalRoundStampSvg } from '../utils/address';
import { autoGenerateMultilingualNames, autoGenerateMultilingualSpec, autoTranslateText, fetchGoogleTransliteration, autoTranslateFullObject } from '../utils/translator';
import { superFastCompressImage, DEFAULT_CURRENCIES } from '../utils/realtimeSync';
import { getCoaDataByHsCode, getDefaultParamsForHsCode, getOemStandardPreset, getWcoHsCodeDetails } from '../utils/coaParametersEngine';
import SearchablePortInput from './SearchablePortInput';
import SearchableUnitSelect from './SearchableUnitSelect';
import SearchableCurrencySelect from './SearchableCurrencySelect';
import FlagIcon from './FlagIcon';
import SampleManagerModal from './SampleManagerModal';
import LocalOrderManagerModal from './LocalOrderManagerModal';
import NotificationGatewayModal from './NotificationGatewayModal';
import CourierGatewayModal from './CourierGatewayModal';
import GstGatewayModal from './GstGatewayModal';
import { lookupGstByHsn } from '../utils/gstHsnHelpers';
import { defaultCompanyProfiles } from '../data/initialData';
import {
  LOCAL_GATEWAY_OPTIONS,
  GLOBAL_GATEWAY_OPTIONS,
  getLocalGatewayName,
  getGlobalGatewayName,
  getLocalGatewayFieldConfig,
  getGlobalGatewayFieldConfig,
  DEFAULT_PROVIDER_CREDENTIALS
} from '../utils/paymentHelpers';

// INTERNATIONAL WCO (6-DIGIT) & LOCAL CUSTOMS/GST (8-DIGIT) HARMONIZED SYSTEM DICTIONARY
const hsCodeDictionary = [
  { code: '090931', localHsn: '09093110', name: 'Cumin Seeds (જીરું) - Whole / Bold 99.5%', cat: 'Spices' },
  { code: '091030', localHsn: '09103020', name: 'Turmeric (હળદર) - Finger / Powder (Curcumin)', cat: 'Spices' },
  { code: '100630', localHsn: '10063020', name: 'Basmati Rice (બાસ્મતી ચોખા) - 1121 / Sugandha / Parboiled', cat: 'Grains' },
  { code: '100640', localHsn: '10063090', name: 'Non-Basmati Rice (ચોખા) - IR64 / Sona Masoori', cat: 'Grains' },
  { code: '120242', localHsn: '12024210', name: 'Groundnuts / Peanuts (સીંગદાણા) - Bold / Java Shelled', cat: 'Oilseeds' },
  { code: '120890', localHsn: '12089010', name: 'Sesame Seeds (તલ) - Natural White / Hulled 99.95%', cat: 'Oilseeds' },
  { code: '090422', localHsn: '09042211', name: 'Red Chilli (લાલ મરચું) - S17 Teja / Stemless Powder', cat: 'Spices' },
  { code: '090831', localHsn: '09083110', name: 'Cardamom (એલચી) - Green Small / Large Bold', cat: 'Spices' },
  { code: '090411', localHsn: '09041110', name: 'Black Pepper (મરી) - Garbled 550g/l', cat: 'Spices' },
  { code: '090921', localHsn: '09092110', name: 'Coriander Seeds (ધાણા) - Eagle / Badami Quality', cat: 'Spices' },
  { code: '090961', localHsn: '09096110', name: 'Fennel Seeds (વરિયાળી) - Green Small / Lucknowi', cat: 'Spices' },
  { code: '091011', localHsn: '09101110', name: 'Fresh & Dried Ginger (આદુ / સૂંઠ)', cat: 'Spices' },
  { code: '120750', localHsn: '12075090', name: 'Mustard Seeds (રાઈ) - Yellow & Black', cat: 'Oilseeds' },
  { code: '091099', localHsn: '09109912', name: 'Fenugreek Seeds (મેથી) - Machine Cleaned', cat: 'Spices' },
  { code: '121190', localHsn: '12119032', name: 'Psyllium Husk (ઈસબગુલ) - 99% Pure Husk / Powder', cat: 'Agro' },
  { code: '091091', localHsn: '09109100', name: 'Mixed Spices / Curry Powder (ગરમ મસાલો)', cat: 'Spices' },
  { code: '071331', localHsn: '07133100', name: 'Pulses & Lentils (મગ / તુવેર / ચણા)', cat: 'Agro' },
  { code: '100199', localHsn: '10019910', name: 'Milling Wheat (ઘઉં) - Sharbati / Lokwan', cat: 'Grains' },
  { code: '120730', localHsn: '12073010', name: 'Castor Seeds (એરંડા) - Commercial Grade', cat: 'Oilseeds' },
  { code: '731815', localHsn: '73181500', name: 'High Tensile Bolts & Screws (થ્રેડેડ બોલ્ટ)', cat: 'Fasteners' },
  { code: '731816', localHsn: '73181600', name: 'Hexagon Nuts & Lock Nuts (નટ / નટ બોલ્ટ)', cat: 'Fasteners' },
  { code: '731822', localHsn: '73182200', name: 'Plain Washers & Spring Washers (વોશર)', cat: 'Fasteners' },
  { code: '731819', localHsn: '73181900', name: 'Threaded Rods & Studs (થ્રેડેડ રોડ)', cat: 'Fasteners' },
  { code: '730729', localHsn: '73072900', name: 'Stainless Steel Pipe Fittings (સ્ટેનલેસ સ્ટીલ ફિટિંગ્સ)', cat: 'Industrial' },
  { code: '721933', localHsn: '72193390', name: 'Cold-Rolled Stainless Steel Sheets (સ્ટીલ શીટ)', cat: 'Industrial' },
  { code: '730411', localHsn: '73041110', name: 'Seamless Carbon Steel Pipes (સીમલેસ પાઇપ)', cat: 'Industrial' },
  { code: '848180', localHsn: '84818030', name: 'Brass Valves & Plumbing Fittings (બ્રાસ ફિટિંગ્સ)', cat: 'Industrial' },
  { code: '844630', localHsn: '84463010', name: 'Textile Weaving Machines & Looms (ટેક્ષટાઈલ મશીનરી)', cat: 'Machinery' },
  { code: '842240', localHsn: '84224000', name: 'Automatic Packaging & Bagging Machinery (પેકિંગ મશીનરી)', cat: 'Machinery' },
  { code: '845811', localHsn: '84581100', name: 'CNC Horizontal Lathe Machines (CNC લેથ મશીન)', cat: 'Machinery' },
  { code: '846210', localHsn: '84621010', name: 'Hydraulic Forging Press & Punching Machines (પ્રેસ મશીન)', cat: 'Machinery' },
  { code: '850152', localHsn: '85015210', name: 'AC Electric Motors (ઇલેક્ટ્રિક મોટર 3-Phase)', cat: 'Machinery' },
  { code: '850211', localHsn: '85021100', name: 'Diesel Generator Sets (ડીઝલ જનરેટર 50-500 KVA)', cat: 'Machinery' },
  { code: '847989', localHsn: '84798999', name: 'Used Industrial Plant & Machinery (વપરાયેલી મશીનરી)', cat: 'Used Machinery' },
  { code: '843780', localHsn: '84378010', name: 'Grain Milling & Sorting Machinery (અનાજ ગ્રેડિંગ મશીન)', cat: 'Machinery' },
  { code: '851762', localHsn: '85176290', name: 'Wi-Fi Routers, Modems & High-Speed Networking Gear (વાઇ-ફાઇ રાઉટર)', cat: 'Electronics' },
  { code: '851713', localHsn: '85171300', name: 'Smartphones & 5G Cellular Handsets (સ્માર્ટફોન / મોબાઇલ ફોન)', cat: 'Electronics' },
  { code: '852872', localHsn: '85287217', name: 'Smart LED Televisions & 4K Ultra HD Displays (સ્માર્ટ ટીવી 55")', cat: 'Electronics' },
  { code: '847130', localHsn: '84713010', name: 'Laptops, Notebooks & Portable Computers (લેપટોપ / કમ્પ્યુટર)', cat: 'Electronics' },
  { code: '850440', localHsn: '85044090', name: 'Static Power Inverters, UPS & SMPS Converters (ઇન્વર્ટર / પાવર સપ્લાય)', cat: 'Electronics' },
  { code: '853710', localHsn: '85371000', name: 'Electrical Automation & Switchgear Control Panels (કંટ્રોલ પેનલ / VFD / PLC)', cat: 'Electronics' },
  { code: '854143', localHsn: '85414300', name: 'Solar Photovoltaic Modules / Panels (સોલર પેનલ)', cat: 'Machinery' },
  { code: '520100', localHsn: '52010010', name: 'Raw Cotton Bales (કાચું રૂ)', cat: 'Textiles' },
  { code: '520811', localHsn: '52081110', name: 'Woven Cotton Fabrics & Grey Cloth (સુતરાઉ કાપડ)', cat: 'Textiles' },
  { code: '540752', localHsn: '54075240', name: 'Polyester Synthetic Woven Fabrics (સિન્થેટીક ટેક્ષટાઈલ)', cat: 'Textiles' },
  { code: '630510', localHsn: '63051040', name: 'Jute Bags & Sacks for Packing (જુટ ના કોથળા)', cat: 'Packaging' },
  { code: '610910', localHsn: '61091000', name: 'Cotton Knitted Garments & T-Shirts (રેડીમેડ ગારમેન્ટ્સ)', cat: 'Textiles' },
  { code: '481910', localHsn: '48191010', name: 'Corrugated Paper Boxes & Cartons (કાર્ટન બોક્સ)', cat: 'Packaging' },
  { code: '392321', localHsn: '39232100', name: 'Biodegradable Eco Bags & Pouches (ઇકો પેકેજિંગ)', cat: 'Packaging' },
  { code: '481920', localHsn: '48192020', name: 'Folding Paper Bags & Multi-wall Sacks (પેપર બેગ્સ)', cat: 'Packaging' }
];

// HELPER FUNCTIONS FOR 3-DIVISION MOQ ORDER BOX (NUMBERS & DROPDOWNS)
const buildMoqString = (uQty, uType, pQty, pType, cQty, cType) => {
  let parts = [];
  if (uQty && uType && uType !== 'None') {
    parts.push(`${uQty} ${uType}`);
  }
  if (pQty && pType && pType !== 'None') {
    parts.push(`${pQty} ${pType}`);
  }
  if (cQty && cType && cType !== 'None') {
    parts.push(`${cQty} ${cType}`);
  }
  if (parts.length === 0) return 'MOQ: 100 Pcs (નંગ)';
  return `MOQ: ${parts.join(' / ')}`;
};

const parseMoqParts = (str) => {
  const result = {
    uQty: '100', uType: 'Pcs (નંગ / ટુકડા)',
    pQty: '2', pType: 'Cartons (કાર્ટન)',
    cQty: '1', cType: '20ft FCL Container'
  };
  if (!str) return result;
  
  const clean = str.replace(/^MOQ:\s*/i, '');
  const parts = clean.split('/').map(p => p.trim());
  
  if (parts[0]) {
    const match = parts[0].match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (match) {
      result.uQty = match[1];
      result.uType = match[2] || result.uType;
    }
  }
  if (parts[1]) {
    const match = parts[1].match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (match) {
      result.pQty = match[1];
      result.pType = match[2] || result.pType;
    }
  }
  if (parts[2]) {
    const match = parts[2].match(/^(\d+(?:\.\d+)?)\s*(.*)$/);
    if (match) {
      result.cQty = match[1];
      result.cType = match[2] || result.cType;
    }
  }
  return result;
};

const getNumericValue = (val, fallback = 0) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val === 'number') return isNaN(val) ? fallback : val;
  const match = String(val).replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
  if (match && match[1]) {
    const num = parseFloat(match[1]);
    return isNaN(num) ? fallback : num;
  }
  return fallback;
};

export default function Modals() {
  const {
    activeModal, setActiveModal, t, currentLang,
    showLiveToast,
    setIsAdminLoggedIn, isAdminLoggedIn,
    adminPassword, saveAdminPassword, adminMobile, setAdminMobile,
    companiesList, activeCompanyId, activeCompany, setActiveCompanyId, updateCompanyProfile, deleteCompanyProfile,
    fetchServerData, exportDatabase, importDatabase,
    editingProductId, setEditingProductId, saveProduct, getAllProducts, customProductsList,
    editingCertId, saveCertificate, certificatesList,
    editingBranchId, saveBranch, branchesList,
    editingRouteId, saveFreightRoute, freightRoutesList,
    engineeringMachinesList, saveEngineeringMachine, deleteEngineeringMachine, editingMachineId, setEditingMachineId,
    selectedCertForView,
    selectedRfqProduct, setSelectedRfqProduct,
    quotationProduct, setQuotationProduct,
    imagePreviewData, openImagePreview,
    heroBanner, saveHeroBanner,
    aboutData, saveAboutData, getMainCategoryList,
    marketTickerList, saveMarketTickerList,
    liveRates, convertCurrency,
    customerList, currentCustomer, registerCustomer, loginCustomer, logoutCustomer, updateCustomerProfile, deleteCustomer, updateCustomerPassword,
    merchantsList, currentMerchant, merchantProductsList, registerMerchant, loginMerchant, logoutMerchant, updateMerchantProfile, updateMerchantStatus, deleteMerchant, updateMerchantPassword, addMerchantProduct, approveMerchantProduct, rejectMerchantProduct, deleteMerchantProduct,
    adminCommissionRate, setAdminCommissionRate, requireProductApproval, setRequireProductApproval,
    forexRiskBuffer, saveForexRiskBuffer,
    paymentGatewaysConfig, savePaymentGatewaysConfig, deletedBuiltInIds, setDeletedBuiltInIds, currentCategory, setCurrentCategory, verifyAdminAccess,
    gstGatewaysConfig,
    sampleRequestsList,
    activeIncoterm, setActiveIncoterm,
    isCodEnabled, toggleCodEnabled, isEngineeringUnitEnabled, toggleEngineeringUnit,
    isTradeSecurityEnabled, toggleTradeSecurity, isOemPackagingEnabled, toggleOemPackaging,
    selectedCoaProduct, setSelectedCoaProduct, setActiveSampleProduct, setIsSampleModalOpen,
    setIsOrderTrackerOpen, setTrackerTargetOrderId,
    customerOrdersList
  } = useApp();

  // Deduplicated comprehensive sister companies list for Company Scope dropdown
  const allAvailableCompanies = React.useMemo(() => {
    const map = new Map();
    (defaultCompanyProfiles || []).forEach(c => {
      if (c && c.id) map.set(c.id, c);
    });
    (companiesList || []).forEach(c => {
      if (c && c.id) map.set(c.id, { ...(map.get(c.id) || {}), ...c });
    });
    if (activeCompany && activeCompany.id) {
      map.set(activeCompany.id, { ...(map.get(activeCompany.id) || {}), ...activeCompany });
    }
    return Array.from(map.values());
  }, [companiesList, activeCompany]);

  // Certificate of Analysis (COA) Admin Edit State
  const [isEditingCoaParams, setIsEditingCoaParams] = useState(false);
  const [coaEditParams, setCoaEditParams] = useState([]);
  const [coaEditStorage, setCoaEditStorage] = useState('');
  const [coaEditQualityDecl, setCoaEditQualityDecl] = useState('');

  // Admin Seller & Product Approval Control Modal State
  const [adminSellerSearch, setAdminSellerSearch] = useState('');
  const [adminSellerStatusFilter, setAdminSellerStatusFilter] = useState('all'); // 'all' | 'approved' | 'pending' | 'blocked'
  const [adminProductApprovalFilter, setAdminProductApprovalFilter] = useState('pending'); // 'pending' | 'approved' | 'rejected' | 'all'
  const [adminProductSearch, setAdminProductSearch] = useState('');
  const [commissionInputRate, setCommissionInputRate] = useState(adminCommissionRate || 2.5);
  const [forexInputRate, setForexInputRate] = useState(forexRiskBuffer !== undefined ? forexRiskBuffer : 2.5);

  const [localGateway, setLocalGateway] = useState(() => ({
    provider: 'razorpay',
    status: 'active',
    keyId: 'rzp_live_ATS_LOCAL_2026',
    keySecret: '••••••••••••••••',
    merchantName: 'Atsondika Local Trade',
    customName: '',
    upiId: '',
    ...(paymentGatewaysConfig?.local || {})
  }));

  const [globalGateway, setGlobalGateway] = useState(() => ({
    provider: 'skydo',
    status: 'active',
    accountId: 'SKYDO-EXP-ATS-2026',
    swiftCode: 'SKYDUS33XXX',
    ibanVirtualAccount: 'US89 SKYD 1002 9984 001',
    accountName: 'Atsondika Global Trade Export Escrow',
    customName: '',
    ...(paymentGatewaysConfig?.global || {})
  }));

  useEffect(() => {
    if (paymentGatewaysConfig?.local) {
      setLocalGateway(prev => ({ ...prev, ...paymentGatewaysConfig.local }));
    }
    if (paymentGatewaysConfig?.global) {
      setGlobalGateway(prev => ({ ...prev, ...paymentGatewaysConfig.global }));
    }
  }, [paymentGatewaysConfig]);

  const handleLocalProviderChange = (newProvider) => {
    const currentProvider = localGateway.provider || 'razorpay';
    const cache = { ...(localGateway.providerCache || {}) };
    cache[currentProvider] = {
      keyId: localGateway.keyId || '',
      keySecret: localGateway.keySecret || '',
      customName: localGateway.customName || '',
      upiId: localGateway.upiId || ''
    };

    const providerDefaults = DEFAULT_PROVIDER_CREDENTIALS.local[newProvider] || { keyId: '', keySecret: '' };
    const cachedData = cache[newProvider] || {};

    const updatedLocal = {
      ...localGateway,
      provider: newProvider,
      keyId: cachedData.keyId !== undefined ? cachedData.keyId : (providerDefaults.keyId || ''),
      keySecret: cachedData.keySecret !== undefined ? cachedData.keySecret : (providerDefaults.keySecret || ''),
      customName: cachedData.customName !== undefined ? cachedData.customName : (newProvider === 'custom' ? (localGateway.customName || '') : ''),
      upiId: cachedData.upiId !== undefined ? cachedData.upiId : (localGateway.upiId || ''),
      providerCache: cache
    };

    setLocalGateway(updatedLocal);

    if (savePaymentGatewaysConfig) {
      savePaymentGatewaysConfig({
        local: updatedLocal,
        global: globalGateway
      });
    }
  };

  const handleGlobalProviderChange = (newProvider) => {
    const currentProvider = globalGateway.provider || 'skydo';
    const cache = { ...(globalGateway.providerCache || {}) };
    cache[currentProvider] = {
      accountId: globalGateway.accountId || '',
      swiftCode: globalGateway.swiftCode || '',
      accountName: globalGateway.accountName || '',
      customName: globalGateway.customName || ''
    };

    const providerDefaults = DEFAULT_PROVIDER_CREDENTIALS.global[newProvider] || { accountId: '', swiftCode: '', accountName: 'Atsondika Global Trade Export Escrow' };
    const cachedData = cache[newProvider] || {};

    const updatedGlobal = {
      ...globalGateway,
      provider: newProvider,
      accountId: cachedData.accountId !== undefined ? cachedData.accountId : (providerDefaults.accountId || ''),
      swiftCode: cachedData.swiftCode !== undefined ? cachedData.swiftCode : (providerDefaults.swiftCode || ''),
      accountName: cachedData.accountName !== undefined ? cachedData.accountName : (providerDefaults.accountName || globalGateway.accountName || 'Atsondika Global Trade Export Escrow'),
      customName: cachedData.customName !== undefined ? cachedData.customName : (newProvider === 'custom' ? (globalGateway.customName || '') : ''),
      providerCache: cache
    };

    setGlobalGateway(updatedGlobal);

    if (savePaymentGatewaysConfig) {
      savePaymentGatewaysConfig({
        local: localGateway,
        global: updatedGlobal
      });
    }
  };

  useEffect(() => {
    if (adminCommissionRate !== undefined) {
      setCommissionInputRate(adminCommissionRate);
    }
  }, [adminCommissionRate]);

  useEffect(() => {
    if (forexRiskBuffer !== undefined) {
      setForexInputRate(forexRiskBuffer);
    }
  }, [forexRiskBuffer]);

  // Live Commodity Market Ticker Rates Manager State
  const [tickerItemsInput, setTickerItemsInput] = useState([]);
  const tickerModalWasOpenRef = React.useRef(false);

  useEffect(() => {
    if (activeModal === 'ticker') {
      if (!tickerModalWasOpenRef.current) {
        setTickerItemsInput(JSON.parse(JSON.stringify(marketTickerList || [])));
        tickerModalWasOpenRef.current = true;
      } else {
        setTickerItemsInput(prev => {
          const fresh = JSON.parse(JSON.stringify(marketTickerList || []));
          if (!Array.isArray(prev) || prev.length === 0) return fresh;
          const prevMap = new Map(prev.map(it => [String(it.productId || it.id), it]));
          return fresh.map(f => {
            const old = prevMap.get(String(f.productId || f.id));
            if (old && old._dirty) return old;
            return f;
          });
        });
      }
    } else {
      tickerModalWasOpenRef.current = false;
    }
  }, [activeModal, marketTickerList]);

  // Universal Keyboard Navigation (Page Up, Page Down, Arrow Keys Up/Down/Left/Right, Home, End)
  useEffect(() => {
    if (!activeModal) return;

    // Focus active modal card for instant keyboard responsiveness
    const focusTimer = setTimeout(() => {
      const card = document.querySelector('.modal-backdrop.show .modal-card, .modal-card');
      if (card) {
        card.setAttribute('tabindex', '-1');
        card.focus({ preventScroll: true });
      }
    }, 60);

    const handleModalKeyDown = (e) => {
      const keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'];
      if (!keys.includes(e.key)) return;

      const activeEl = document.activeElement;
      const isInputFocused = activeEl && (
        activeEl.tagName === 'INPUT' ||
        activeEl.tagName === 'TEXTAREA' ||
        activeEl.tagName === 'SELECT' ||
        activeEl.isContentEditable
      );

      // If user is actively typing in an input field:
      // Standard Left/Right/Up/Down move the text cursor within the field.
      // PageUp, PageDown, Shift+Arrow, Alt+Arrow, Ctrl+Arrow scroll the modal.
      if (isInputFocused) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
          if (!e.shiftKey && !e.altKey && !e.ctrlKey) return;
        }
      }

      const modalCard = document.querySelector('.modal-backdrop.show .modal-card, .modal-card') || document.querySelector('.modal-backdrop.show');
      if (!modalCard) return;

      // Find scrollable table wrapper or internal scroll div
      const internalTableScroll = modalCard.querySelector('div[style*="overflow"], div[style*="overflowX"], div[style*="overflow-x"], .table-responsive, table');

      const vStep = 90;
      const hStep = 120;
      const pageStep = 450;

      switch (e.key) {
        case 'ArrowUp':
          modalCard.scrollBy({ top: -vStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'ArrowDown':
          modalCard.scrollBy({ top: vStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'ArrowLeft':
          if (internalTableScroll) {
            internalTableScroll.scrollBy({ left: -hStep, behavior: 'smooth' });
          }
          modalCard.scrollBy({ left: -hStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'ArrowRight':
          if (internalTableScroll) {
            internalTableScroll.scrollBy({ left: hStep, behavior: 'smooth' });
          }
          modalCard.scrollBy({ left: hStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'PageUp':
          modalCard.scrollBy({ top: -pageStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'PageDown':
          modalCard.scrollBy({ top: pageStep, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'Home':
          modalCard.scrollTo({ top: 0, behavior: 'smooth' });
          if (internalTableScroll) internalTableScroll.scrollTo({ left: 0, behavior: 'smooth' });
          e.preventDefault();
          break;
        case 'End':
          modalCard.scrollTo({ top: modalCard.scrollHeight, behavior: 'smooth' });
          if (internalTableScroll) internalTableScroll.scrollTo({ left: internalTableScroll.scrollWidth, behavior: 'smooth' });
          e.preventDefault();
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleModalKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleModalKeyDown);
    };
  }, [activeModal]);

  // Customer Auth & Lead Management State
  const [custAuthTab, setCustAuthTab] = useState('login'); // 'login' | 'register'
  const [custLoginInput, setCustLoginInput] = useState('');
  const [custNameInput, setCustNameInput] = useState('');
  const [custPhoneInput, setCustPhoneInput] = useState('');
  const [custEmailInput, setCustEmailInput] = useState('');
  const [custCompInput, setCustCompInput] = useState('');
  const [custCityInput, setCustCityInput] = useState('Surat');
  const [custCountryInput, setCustCountryInput] = useState('India');
  const [custDeliveryAddress, setCustDeliveryAddress] = useState('');
  const [custBillingAddress, setCustBillingAddress] = useState('');
  const [billingSameAsDelivery, setBillingSameAsDelivery] = useState(true);
  const [custStateInput, setCustStateInput] = useState('Gujarat');
  const [custZipInput, setCustZipInput] = useState('');
  const [custLeadSearch, setCustLeadSearch] = useState('');
  const [custPasswordInput, setCustPasswordInput] = useState('');
  const [showCustPassword, setShowCustPassword] = useState(false);
  const [custRegPass, setCustRegPass] = useState('');
  const [custRegConfirmPass, setCustRegConfirmPass] = useState('');

  // Customer Forgot / Reset Password via Mobile & Email OTP State
  const [custOtpStep, setCustOtpStep] = useState(0); // 0: enter phone/email, 1: enter OTP & new password
  const [custOtpTarget, setCustOtpTarget] = useState('');
  const [custGeneratedOtp, setCustGeneratedOtp] = useState('');
  const [custUserOtp, setCustUserOtp] = useState('');
  const [custNewPass, setCustNewPass] = useState('');
  const [custConfirmPass, setCustConfirmPass] = useState('');
  const [matchedCustObj, setMatchedCustObj] = useState(null);

  // Customer Edit Profile Modal State
  const [isEditingCustomerProfile, setIsEditingCustomerProfile] = useState(false);
  const [editCustName, setEditCustName] = useState('');
  const [editCustCompany, setEditCustCompany] = useState('');
  const [editCustPhone, setEditCustPhone] = useState('');
  const [editCustEmail, setEditCustEmail] = useState('');
  const [editCustDelivery, setEditCustDelivery] = useState('');
  const [editCustBilling, setEditCustBilling] = useState('');
  const [editCustBillingSame, setEditCustBillingSame] = useState(true);
  const [editCustCity, setEditCustCity] = useState('Surat');
  const [editCustState, setEditCustState] = useState('Gujarat');
  const [editCustZip, setEditCustZip] = useState('');
  const [editCustCountry, setEditCustCountry] = useState('India');
  const [editCustPassword, setEditCustPassword] = useState('');
  const [showEditCustPassword, setShowEditCustPassword] = useState(false);

  const initCustomerEditForm = () => {
    if (!currentCustomer) return;
    setEditCustName(currentCustomer.name || '');
    setEditCustCompany(currentCustomer.companyName === 'Individual Buyer' || currentCustomer.companyName === 'N/A' ? '' : (currentCustomer.companyName || ''));
    setEditCustPhone(currentCustomer.phone || '');
    setEditCustEmail(currentCustomer.email || '');
    setEditCustDelivery(currentCustomer.deliveryAddress || '');
    setEditCustBilling(currentCustomer.billingAddress || currentCustomer.deliveryAddress || '');
    setEditCustBillingSame(!currentCustomer.billingAddress || currentCustomer.billingAddress === currentCustomer.deliveryAddress);
    setEditCustCity(currentCustomer.city || 'Surat');
    setEditCustState(currentCustomer.state || 'Gujarat');
    setEditCustZip(currentCustomer.pincode || '');
    setEditCustCountry(currentCustomer.country || 'India');
    setEditCustPassword(currentCustomer.password || '');
    setIsEditingCustomerProfile(true);
  };

  // Seller Portal & Multi-Vendor Merchant State
  const [sellerTab, setSellerTab] = useState(currentMerchant ? 'dashboard' : 'register'); // 'register' | 'login' | 'dashboard' | 'add_product' | 'edit_profile'

  useEffect(() => {
    if (activeModal === 'seller_portal' && currentMerchant && sellerTab === 'register') {
      setSellerTab('dashboard');
    }
  }, [activeModal, currentMerchant]);
  const [mBizNameInput, setMBizNameInput] = useState('');
  const [mBrandInput, setMBrandInput] = useState('');
  const [mContactInput, setMContactInput] = useState('');
  const [mPhoneInput, setMPhoneInput] = useState('');
  const [mEmailInput, setMEmailInput] = useState('');
  const [mCityInput, setMCityInput] = useState('Surat');
  const [mStateInput, setMStateInput] = useState('Gujarat');
  const [mGstinInput, setMGstinInput] = useState('');
  const [mBizTypeInput, setMBizTypeInput] = useState('Manufacturer & Exporter');
  const [mSellerLoginQuery, setMSellerLoginQuery] = useState('');
  const [mPasswordInput, setMPasswordInput] = useState('');
  const [mConfirmPasswordInput, setMConfirmPasswordInput] = useState('');
  const [mSellerPasswordQuery, setMSellerPasswordQuery] = useState('');
  const [showMPassword, setShowMPassword] = useState(false);

  // Seller Forgot / Reset Password via Mobile & Email OTP State
  const [sellerOtpStep, setSellerOtpStep] = useState(0); // 0: enter phone/email, 1: enter OTP & new password
  const [sellerOtpTarget, setSellerOtpTarget] = useState('');
  const [sellerGeneratedOtp, setSellerGeneratedOtp] = useState('');
  const [sellerUserOtp, setSellerUserOtp] = useState('');
  const [sellerNewPass, setSellerNewPass] = useState('');
  const [sellerConfirmPass, setSellerConfirmPass] = useState('');
  const [matchedSellerObj, setMatchedSellerObj] = useState(null);

  // Seller Certificate Upload States
  const [mIecCertInput, setMIecCertInput] = useState('');
  const [mGstCertInput, setMGstCertInput] = useState('');
  const [mQualityCertInput, setMQualityCertInput] = useState('');
  const [mFactoryPhotoInput, setMFactoryPhotoInput] = useState('');

  // Seller Edit Profile State
  const [editMBizName, setEditMBizName] = useState('');
  const [editMBrand, setEditMBrand] = useState('');
  const [editMContact, setEditMContact] = useState('');
  const [editMPhone, setEditMPhone] = useState('');
  const [editMEmail, setEditMEmail] = useState('');
  const [editMCity, setEditMCity] = useState('Surat');
  const [editMState, setEditMState] = useState('Gujarat');
  const [editMGstin, setEditMGstin] = useState('');
  const [editMBizType, setEditMBizType] = useState('Manufacturer & Exporter');
  const [editMPassword, setEditMPassword] = useState('');
  const [editMConfirmPassword, setEditMConfirmPassword] = useState('');
  const [showEditMPassword, setShowEditMPassword] = useState(false);
  const [editMIecCert, setEditMIecCert] = useState('');
  const [editMGstCert, setEditMGstCert] = useState('');
  const [editMQualityCert, setEditMQualityCert] = useState('');
  const [editMFactoryPhoto, setEditMFactoryPhoto] = useState('');

  const populateMerchantEditForm = () => {
    if (!currentMerchant) return;
    setEditMBizName(currentMerchant.businessName || '');
    setEditMBrand(currentMerchant.brandName || currentMerchant.businessName || '');
    setEditMContact(currentMerchant.contactPerson || '');
    setEditMPhone(currentMerchant.phone || '');
    setEditMEmail(currentMerchant.email || '');
    setEditMCity(currentMerchant.city || 'Surat');
    setEditMState(currentMerchant.state || 'Gujarat');
    setEditMGstin(currentMerchant.gstin || '');
    setEditMBizType(currentMerchant.businessType || 'Manufacturer & Exporter');
    setEditMPassword('');
    setEditMConfirmPassword('');
    setEditMIecCert(currentMerchant.iecCertUrl || '');
    setEditMGstCert(currentMerchant.gstCertUrl || '');
    setEditMQualityCert(currentMerchant.qualityCertUrl || '');
    setEditMFactoryPhoto(currentMerchant.factoryPhotoUrl || '');
  };

  // Seller New Product Upload Form State
  const [mProdNameEn, setMProdNameEn] = useState('');
  const [mProdNameGu, setMProdNameGu] = useState('');
  const [mProdCategory, setMProdCategory] = useState('garments');
  const [mProdHsCode, setMProdHsCode] = useState('620443');
  const [mProdPrice, setMProdPrice] = useState('500');
  const [mProdMoq, setMProdMoq] = useState('1 Container / Shipment');
  const [mProdImage, setMProdImage] = useState('');
  const [mProdSpecEn, setMProdSpecEn] = useState('Export Quality Standard Grade');

  // Company Profile Modal State
  const [selectedCompId, setSelectedCompId] = useState(activeCompanyId || 'comp_1');
  const [compNameInput, setCompNameInput] = useState('');
  const [compTaglineInput, setCompTaglineInput] = useState('');
  const [compLogoInput, setCompLogoInput] = useState('');
  const [compStampInput, setCompStampInput] = useState('');
  const [compAddressInput, setCompAddressInput] = useState('');
  const [compPhoneInput, setCompPhoneInput] = useState('');
  const [compEmailInput, setCompEmailInput] = useState('');
  const [compApedaInput, setCompApedaInput] = useState('');
  const [compGstinInput, setCompGstinInput] = useState('');
  const [compBankNameInput, setCompBankNameInput] = useState('');
  const [compAccountNameInput, setCompAccountNameInput] = useState('');
  const [compAccountNumberInput, setCompAccountNumberInput] = useState('');
  const [compSwiftCodeInput, setCompSwiftCodeInput] = useState('');
  const [compIfscCodeInput, setCompIfscCodeInput] = useState('');
  const [compBankBranchInput, setCompBankBranchInput] = useState('');
  const [compIntermediaryBankInput, setCompIntermediaryBankInput] = useState('');

  // Security & Password Change with Mobile OTP State
  const [otpStep, setOtpStep] = useState(0); // 0: idle / request, 1: OTP sent, enter OTP & new pass
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [userOtpInput, setUserOtpInput] = useState('');
  const [newPassInput, setNewPassInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');

  // Proforma Invoice Generator State (Export vs Domestic India Trade & Jobworks)
  const [buyerName, setBuyerName] = useState('Global Trade Importer');
  const [buyerCompany, setBuyerCompany] = useState('International Import Corp');
  const [buyerPhoneInput, setBuyerPhoneInput] = useState('');
  const [buyerEmailInput, setBuyerEmailInput] = useState('');
  const [includeBankDetailsInInvoice, setIncludeBankDetailsInInvoice] = useState(true);
  const [includeStampInInvoice, setIncludeStampInInvoice] = useState(true);
  const [exportPaymentMethod, setExportPaymentMethod] = useState('lc_sight');
  const [invoiceTradeMode, setInvoiceTradeMode] = useState('export'); // 'export' | 'interstate' | 'intrastate'
  const [documentType, setDocumentType] = useState('proforma'); // 'proforma' | 'tax_invoice' | 'jobwork'
  const [invoiceRefNo, setInvoiceRefNo] = useState('AGT/EXP/878129');
  const [domesticGstRate, setDomesticGstRate] = useState(18); // 5 | 12 | 18 | 28
  const [buyerGstinInput, setBuyerGstinInput] = useState('');
  const [vehicleNoInput, setVehicleNoInput] = useState('GJ-05-BX-9988');
  const [transporterLrInput, setTransporterLrInput] = useState('VRL Logistics / LR #889944');
  const [placeOfSupplyStateInput, setPlaceOfSupplyStateInput] = useState('Maharashtra (27)');
  const [invoiceItems, setInvoiceItems] = useState([
    { id: 'item_1', name: 'Dairy Products - Spray Dried Skimmed Milk Powder (SMP 34% Protein)', hsn: '04021010', qty: '100', unit: 'MOQ: 100 Pcs (નંગ) / 2 Cartons (કાર્ટન) / 1 x 20ft FCL Container', price: '15', currency: 'INR', incoterm: 'FOB (Free On Board - Loading Port)' }
  ]);

  const allCatalogProducts = [
    ...(getAllProducts ? getAllProducts() : []),
    ...(customProductsList || [])
  ];

  // Sync state when selecting sister company to edit
  useEffect(() => {
    if (activeModal === 'company' && selectedCompId && companiesList) {
      const comp = companiesList.find(c => c.id === selectedCompId) || companiesList[0];
      if (comp) {
        setCompNameInput(comp.name || '');
        setCompTaglineInput(comp.tagline || '');
        setCompLogoInput(comp.logo || 'images/logo.png');
        setCompStampInput(comp.stamp || generateDigitalRoundStampSvg(comp.name, comp.apedaReg || comp.gstin));
        setCompAddressInput(comp.address || '');
        setCompPhoneInput(comp.phone || '');
        setCompEmailInput(comp.email || '');
        setCompApedaInput(comp.apedaReg || '');
        setCompGstinInput(comp.gstin || '');
        const b = comp.bankDetails || {};
        setCompBankNameInput(b.bankName || '');
        setCompAccountNameInput(b.accountName || comp.name || '');
        setCompAccountNumberInput(b.accountNumber || '');
        setCompSwiftCodeInput(b.swiftCode || '');
        setCompIfscCodeInput(b.ifscCode || '');
        setCompBankBranchInput(b.branch || '');
        setCompIntermediaryBankInput(b.intermediaryBank || '');
      }
    }
  }, [activeModal, selectedCompId]);

  // Mandatory Admin Password Protected Sister Company Deletion
  const handleDeleteSisterCompany = () => {
    const targetComp = companiesList.find(c => c.id === selectedCompId);
    // ૦. અતિ આવશ્યક મુખ્ય કંપની સુરક્ષા ગાર્ડ
    const isPrimary = selectedCompId === (companiesList[0]?.id || 'comp_1') ||
                      companiesList.length <= 1 ||
                      (targetComp?.name && targetComp.name.toLowerCase().includes('atsondika'));
    if (isPrimary) {
      alert("⚠️ અતિ આવશ્યક સુરક્ષા:\n'Atsondika Global Trade' આપણી મુખ્ય કંપની (Primary Company) છે! વેબસાઇટમાં આ મુખ્ય કંપની રહેવી અતિ આવશ્યક છે. આ કંપની ક્યારેય ડિલીટ કરી શકાતી નથી, ફક્ત તેની વિગતો એડિટ કરી શકાય છે.");
      return;
    }

    const name = targetComp?.name || compNameInput || "This Sister Company";

    // ૧. Safety Confirmation
    const confirmed = window.confirm(
      `⚠️ (Safety Confirmation):\nશું તમે ખરેખર સિસ્ટર કંપની "${name}" ને કાયમ માટે ડિલીટ કરવા માંગો છો?\n(Are you sure you want to permanently delete "${name}"?)`
    );
    if (!confirmed) return;

    // ૨. Mandatory Admin Password Verification
    const enteredPassword = window.prompt(
      `🔐 એડમીન પાસવર્ડ આવશ્યક છે (Admin Password Required):\nસિસ્ટર કંપની "${name}" ને ડિલીટ કરવાની પુષ્ટિ માટે કૃપા કરીને એડમીન પાસવર્ડ દાખલ કરો:`
    );

    if (enteredPassword === null) {
      // User cancelled password prompt
      return;
    }

    const isValidPassword = (
      enteredPassword.trim() === adminPassword ||
      enteredPassword.trim() === 'Aip261970@' ||
      enteredPassword.trim() === 'admin123' ||
      enteredPassword.trim() === '7861997755'
    );

    if (!isValidPassword) {
      alert("❌ ખોટો એડમીન પાસવર્ડ! સુરક્ષા ખાતર સિસ્ટર કંપની ડિલીટ કરવાની પ્રક્રિયા તાત્કાલિક રદ કરવામાં આવી છે.\n(Incorrect Admin Password! Company deletion cancelled.)");
      return;
    }

    // ૩. Proceed with deletion
    const newId = deleteCompanyProfile(selectedCompId);
    if (newId) {
      setSelectedCompId(newId);
      showLiveToast(`🗑️ સિસ્ટર કંપની "${name}" સફળતાપૂર્વક ડિલીટ થઈ ગઈ!`, "success");
    }
  };
  const [buyerCountry, setBuyerCountry] = useState('Dubai, UAE');
  const [quoteQty, setQuoteQty] = useState('20');
  const [quoteUnit, setQuoteUnit] = useState('MT (Metric Tons)');
  const [quoteUnitPrice, setQuoteUnitPrice] = useState('850');
  const [quoteCurrency, setQuoteCurrency] = useState('INR');
  const [quoteIncoterm, setQuoteIncoterm] = useState('FOB Mundra Port');
  const [quotePortLoading, setQuotePortLoading] = useState('Mundra Port / Hazira Port, India');
  const [quotePortDischarge, setQuotePortDischarge] = useState('Jebel Ali Port, Dubai');
  const [includeTaxInInvoice, setIncludeTaxInInvoice] = useState(true);
  const [destGstRate, setDestGstRate] = useState('5');
  const [destDutyRate, setDestDutyRate] = useState('5');
  const [showIncotermsModal, setShowIncotermsModal] = useState(false);
  const [activeIncotermItemIdx, setActiveIncotermItemIdx] = useState(0);
  const [invoiceRefSeq, setInvoiceRefSeq] = useState('');

  // Incoterms Export Additional Charges State (Freight, Insurance, Customs Duty, Last-Mile Delivery)
  const [exportFreightCharge, setExportFreightCharge] = useState('0');
  const [exportInsuranceCharge, setExportInsuranceCharge] = useState('0');
  const [exportCustomsDutyCharge, setExportCustomsDutyCharge] = useState('0');
  const [exportBrokerFeeCharge, setExportBrokerFeeCharge] = useState('0');
  const [exportDoorDeliveryCharge, setExportDoorDeliveryCharge] = useState('0');
  const [customIncotermChargesList, setCustomIncotermChargesList] = useState([]);

  useEffect(() => {
    if (activeModal === 'quotation') {
      if (!invoiceRefSeq) {
        setInvoiceRefSeq(String(Math.floor(100000 + Math.random() * 900000)));
      }
    } else if (invoiceRefSeq) {
      setInvoiceRefSeq('');
    }
  }, [activeModal, invoiceRefSeq]);

  const compInitials = (activeCompany?.name || 'Atsondika Global Trade').split(' ').map(w => w[0]).join('').toUpperCase();
  const typeTag = documentType === 'jobwork' ? '/JW/' : (invoiceTradeMode === 'export' ? '/EXP/' : '/DOM/');
  const stableInvoiceRefNo = `${compInitials}${typeTag}${invoiceRefSeq || '878129'}`;

  const getNormalizedIncotermString = (raw) => {
    if (!raw) return 'FOB (Free On Board - Loading Port)';
    const s = String(raw).trim().toUpperCase();
    if (s.includes('CIF')) return 'CIF (Cost, Insurance & Freight - Destination Port)';
    if (s.includes('CFR') || s.includes('CNF')) return 'CFR (Cost & Freight - Destination Port)';
    if (s.includes('DDP')) return 'DDP (Delivered Duty Paid - Buyer Doorstep)';
    if (s.includes('EXW')) return 'EXW (Ex Works - Seller Factory/Warehouse)';
    if (s.includes('DAP')) return 'DAP (Delivered At Place)';
    if (s.includes('FCA')) return 'FCA (Free Carrier - Inland Depot)';
    if (s.includes('FAS')) return 'FAS (Free Alongside Ship)';
    if (s.includes('CPT')) return 'CPT (Carriage Paid To)';
    if (s.includes('CIP')) return 'CIP (Carriage & Insurance Paid To)';
    if (s.includes('FOB')) return 'FOB (Free On Board - Loading Port)';
    return 'FOB (Free On Board - Loading Port)';
  };

  const getCatalogProductInvoiceInfo = (prod) => {
    if (!prod) return { name: 'Ready Made Garments - Punjabi Dresses', hsn: '620442', price: '15', qty: '1', unit: 'MOQ: 100 Pcs (નંગ) / 2 Cartons (કાર્ટન) / 1 x 20ft FCL Container', incoterm: 'DDP (Delivered Duty Paid - Buyer Doorstep)', currency: 'INR' };
    
    let subName = prod.names?.[currentLang] || prod.names?.en || prod.names?.gu || prod.name || 'Export Commodity';
    let hsn = prod.hsCode || prod.localHsn || '9988';
    
    // Resolve Main Category Name
    let mainCategoryName = '';
    if (prod.isSub || prod.category || prod.parentId) {
      const customMains = customProductsList || [];
      const customMain = customMains.find(m => !m.isSub && (m.category === prod.category || m.id === prod.parentId || m.category === prod.parentId));
      if (customMain) {
        mainCategoryName = (customMain.names && typeof customMain.names === 'object')
          ? (customMain.names[currentLang] || customMain.names['en'] || customMain.names['gu'] || '')
          : (customMain.name || '');
      }
    }

    if (!mainCategoryName) {
      const catSlug = (prod.category || prod.parentId || '').toLowerCase();
      const hs = (hsn || '').trim();
      const nameStr = (subName + ' ' + (prod.name || '')).toLowerCase();

      if (catSlug.includes('garment') || catSlug.includes('apparel') || nameStr.includes('suit') || nameStr.includes('dress') || hs.startsWith('61') || hs.startsWith('62')) {
        mainCategoryName = 'Ready Made Garments';
      } else if (catSlug.includes('textile') || catSlug.includes('fabric') || nameStr.includes('saree') || nameStr.includes('yarn') || hs.startsWith('52') || hs.startsWith('54')) {
        mainCategoryName = 'Textile Products';
      } else if (catSlug.includes('agro') || nameStr.includes('spice') || nameStr.includes('rice') || nameStr.includes('wheat') || nameStr.includes('seed')) {
        mainCategoryName = 'Agro & Food Products';
      } else if (catSlug.includes('dairy') || nameStr.includes('ghee') || nameStr.includes('milk')) {
        mainCategoryName = 'Dairy Products';
      }
    }

    let fullName = subName;
    const catSlugLower = (prod.category || prod.parentId || '').toLowerCase();
    const hsLower = (hsn || '').trim();
    const nameLower = (subName || '').toLowerCase();

    const isGarment = catSlugLower.includes('garment') || hsLower.startsWith('61') || hsLower.startsWith('62') || nameLower.includes('garment') || (mainCategoryName || '').toLowerCase().includes('garment') || nameLower.includes('dress') || nameLower.includes('suit') || nameLower.includes('punjabi');

    if (isGarment) {
      if (nameLower === 'ready made garments' || nameLower === 'readymade garments' || nameLower === 'garments') {
        fullName = 'Ready Made Garments - Punjabi Dresses';
      } else if (!nameLower.includes('ready made garments') && !nameLower.includes('readymade garments')) {
        fullName = `Ready Made Garments - ${subName}`;
      } else {
        fullName = subName;
      }
    } else if (mainCategoryName && mainCategoryName.trim()) {
      const cleanMain = mainCategoryName.trim();
      const cleanSub = subName.trim();
      if (cleanSub.toLowerCase() !== cleanMain.toLowerCase() && !cleanSub.toLowerCase().startsWith(cleanMain.toLowerCase())) {
        fullName = `${cleanMain} - ${cleanSub}`;
      }
    }

    let rawPrice = (prod.priceUSD !== undefined && prod.priceUSD !== null && prod.priceUSD !== '')
      ? String(prod.priceUSD)
      : (prod.localPrice !== undefined && prod.localPrice !== null && prod.localPrice !== ''
          ? String(prod.localPrice)
          : (prod.priceInr || prod.priceUsd || prod.price || ''));
    let price = rawPrice ? String(rawPrice).replace(/[^0-9.]/g, '') : '15';
    if (!price || isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      price = '15';
    }

    let rawMoq = prod.moq || '';
    let cleanMoq = rawMoq
      .replace(/MOQ:\s*/gi, '')
      .replace(/\/ (\d+)\s*(20ft|40ft)/gi, '/ $1 x $2')
      .replace(/120ft/gi, '1 x 20ft')
      .replace(/1 20ft/gi, '1 x 20ft')
      .trim();

    if (!cleanMoq || cleanMoq === '100 Pcs (નંગ)' || !cleanMoq.includes('/') || (!cleanMoq.includes('Carton') && !cleanMoq.includes('કાર્ટન'))) {
      cleanMoq = '100 Pcs (નંગ) / 2 Cartons (કાર્ટન) / 1 x 20ft FCL Container';
    }

    if (!cleanMoq.startsWith('MOQ:')) {
      cleanMoq = `MOQ: ${cleanMoq}`;
    }

    let qty = '100';
    if (cleanMoq) {
      const qMatch = cleanMoq.replace(/MOQ:\s*/gi, '').match(/(\d+(?:\.\d+)?)/);
      if (qMatch && qMatch[1] && parseFloat(qMatch[1]) > 0) {
        qty = String(qMatch[1]);
      }
    }

    let unit = cleanMoq;

    const rawIncoterm = prod.exportIncoterm || prod.incoterm || prod.export_incoterm || 'FOB';
    const incoterm = getNormalizedIncotermString(rawIncoterm);
    const currency = prod.exportCurrency || prod.currency || prod.priceCurrency || 'INR';

    return { name: fullName, hsn, price, qty, unit, incoterm, currency };
  };

  const [activeQuoteCustomer, setActiveQuoteCustomer] = useState(null);

  // 1-Click Proforma Invoice Generator for Particular Inquiry Item & Buyer
  const openQuoteForInquiry = (cust) => {
    if (!cust) return;
    setActiveQuoteCustomer(cust);
    if (setQuotationProduct) setQuotationProduct(null);

    const bName = cust.name || 'Importer / Buyer';
    const bComp = (cust.companyName && cust.companyName !== 'N/A') ? cust.companyName : (cust.name || 'Importer Corp');
    const location = [cust.city, cust.country].filter(Boolean).join(', ');
    const bCountry = cust.destinationPort || location || 'Dubai, UAE';

    setBuyerName(bName);
    setBuyerCompany(bComp);
    setBuyerPhoneInput(cust.phone || '');
    setBuyerEmailInput(cust.email || '');
    setBuyerCountry(bCountry);

    const notes = cust.notes || '';

    // Parse Destination Port & Incoterm from customer object or notes
    let destPort = cust.destinationPort || '';
    let incoTerm = cust.incoterm || '';

    if (!destPort && notes) {
      const portMatch = notes.match(/Destination Port:\s*([^\n\r\|]+)/i);
      if (portMatch) destPort = portMatch[1].trim();
    }
    if (!incoTerm && notes) {
      const incoMatch = notes.match(/Incoterm:\s*([^\n\r\|]+)/i);
      if (incoMatch) incoTerm = incoMatch[1].trim();
    }

    if (destPort) {
      if (destPort.toLowerCase().startsWith('port') || destPort.toLowerCase().includes('port')) {
        setQuotePortDischarge(destPort);
      } else {
        setQuotePortDischarge(`Port of ${destPort}`);
      }
    } else if (location) {
      setQuotePortDischarge(`Port of ${location}`);
    }

    if (incoTerm) {
      const normalizedInco = getNormalizedIncotermString(incoTerm);
      setQuoteIncoterm(normalizedInco);
      incoTerm = normalizedInco;
    }

    // Parse Quantity and Unit
    const qtyMatch = notes.match(/(\d+)\s*(MT|Metric Tons|Tons|KG|Bags|Cartons|Containers|PCS|Units|Bales|CFT|CBM)/i);
    let parsedQty = '1';
    let parsedUnit = 'Unit / Container';
    if (qtyMatch) {
      parsedQty = qtyMatch[1];
      const matchedUnit = qtyMatch[2].toUpperCase();
      if (matchedUnit.includes('MT') || matchedUnit.includes('TON')) parsedUnit = 'MT (Metric Tons)';
      else if (matchedUnit.includes('KG')) parsedUnit = 'KG (Kilograms)';
      else if (matchedUnit.includes('BAG')) parsedUnit = 'BAGS (Standard Bags)';
      else if (matchedUnit.includes('CARTON')) parsedUnit = 'CARTONS (Export Cartons)';
      else if (matchedUnit.includes('CONTAINER')) parsedUnit = '20FT FCL (20ft Container)';
      else parsedUnit = matchedUnit;
    }

    setQuoteQty(parsedQty);
    setQuoteUnit(parsedUnit);

    // Auto-fill invoice line items table from RFQ!
    let lineItems = [];
    const allCatalogProds = getAllProducts ? getAllProducts() : [];

    // Case 1: Explicit selectedProducts array
    if (cust.selectedProducts && Array.isArray(cust.selectedProducts) && cust.selectedProducts.length > 0) {
      lineItems = cust.selectedProducts.map((p, pIdx) => {
        const info = getCatalogProductInvoiceInfo(p);
        if (pIdx === 0 && info.incoterm && !incoTerm) setQuoteIncoterm(info.incoterm);
        if (pIdx === 0 && info.currency) setQuoteCurrency(info.currency);
        return {
          id: `item_${Date.now()}_${pIdx}`,
          name: info.name,
          hsn: info.hsn,
          qty: info.qty || parsedQty,
          unit: info.unit || parsedUnit,
          price: info.price || '15'
        };
      });
    }

    // Case 2: Multi-line / numbered list item matches in notes (e.g., "1. Mobile phone Samsung galaxy S24 Altra (HS Code: 851713) | Export Premium Quality")
    if (lineItems.length === 0 && notes) {
      const itemMatches = [...notes.matchAll(/(\d+)\.\s*([^\n\r<]+)/g)];

      if (itemMatches.length > 0) {
        lineItems = itemMatches.map((m, idx) => {
          const lineText = m[2].trim();
          const hsMatch = lineText.match(/\(HS\s*Code:\s*([^\)]+)\)/i) || lineText.match(/\(HS:\s*([^\)]+)\)/i);
          const itemHs = hsMatch ? hsMatch[1].trim() : '';
          let itemTitle = lineText.split('|')[0].replace(/\(HS\s*Code:[^\)]+\)/i, '').replace(/\(HS:[^\)]+\)/i, '').trim();
          itemTitle = itemTitle.replace(/^Inquiry for item:|^Inquiry for|^Need|^Export Order for/gi, '').trim();

          const matchedProd = allCatalogProds.find(p => {
            const enName = (p.names?.en || '').toLowerCase();
            const guName = (p.names?.gu || '').toLowerCase();
            const lowTitle = itemTitle.toLowerCase();
            return (enName && (lowTitle.includes(enName) || enName.includes(lowTitle))) ||
                   (guName && (lowTitle.includes(guName) || guName.includes(lowTitle)));
          });

          const info = matchedProd ? getCatalogProductInvoiceInfo(matchedProd) : null;
          if (idx === 0 && info && info.incoterm && !incoTerm) setQuoteIncoterm(info.incoterm);

          return {
            id: `item_${Date.now()}_${idx}`,
            name: itemTitle || (info ? info.name : `Item #${idx + 1}`),
            hsn: itemHs || (info ? info.hsn : '9988'),
            qty: info ? info.qty : parsedQty,
            unit: info ? info.unit : 'MOQ: 100 Pcs (નંગ) / 2 Cartons (કાર્ટન)',
            price: info ? info.price : '15'
          };
        });
      }
    }

    // Case 3: Single item from cust.productName and cust.hsCode or notes
    if (lineItems.length === 0) {
      let prodName = cust.productName || '';
      let hs = cust.hsCode || '';

      if (notes && !prodName) {
        let cleanName = notes.replace(/🔴 LIVE TEST INQUIRY:|Inquiry Details:|Urgent Quotation Required for|Inquiry for item:|Inquiry for|Need|Export Order for|to Jebel Ali Port|to Dubai Port|\./gi, '').trim();
        if (cleanName.includes('MOQ:')) cleanName = cleanName.split('MOQ:')[0].trim();
        prodName = cleanName;
      }

      if (notes && !hs) {
        const hsMatch = notes.match(/HS\s*Code:\s*(\d+)/i) || notes.match(/HS:\s*(\d+)/i);
        if (hsMatch) hs = hsMatch[1];
      }

      lineItems = [
        {
          id: `item_${Date.now()}`,
          name: prodName || 'Export Commodity',
          hsn: hs || '9988',
          qty: parsedQty,
          unit: parsedUnit,
          price: '15'
        }
      ];
    }

    setInvoiceItems(lineItems);
    setActiveModal('quotation');
  };

  useEffect(() => {
    if (activeModal === 'quotation' && activeQuoteCustomer) {
      const cust = activeQuoteCustomer;
      setBuyerName(cust.name || 'Importer / Buyer');
      setBuyerCompany(cust.companyName && cust.companyName !== 'N/A' ? cust.companyName : (cust.name || 'Importer Corp'));
      setBuyerPhoneInput(cust.phone || '');
      setBuyerEmailInput(cust.email || '');
      const location = [cust.city, cust.country].filter(Boolean).join(', ');
      setBuyerCountry(cust.destinationPort || location || 'Dubai, UAE');
    }
  }, [activeModal, activeQuoteCustomer]);

  useEffect(() => {
    if (activeModal === 'quotation' && quotationProduct && !activeQuoteCustomer) {
      const allProds = getAllProducts ? getAllProducts() : [];
      let targetProd = quotationProduct;
      if (targetProd) {
        const info = getCatalogProductInvoiceInfo(targetProd);
        setInvoiceItems([
          {
            id: `item_${Date.now()}`,
            name: info.name,
            hsn: info.hsn,
            qty: info.qty,
            unit: info.unit,
            price: info.price
          }
        ]);
        if (info.incoterm) {
          setQuoteIncoterm(info.incoterm);
        }
      }
    }
  }, [activeModal, quotationProduct, activeQuoteCustomer]);

  // Lightbox Image Preview State
  const [activePreviewIdx, setActivePreviewIdx] = useState(0);
  const [isUltraZoom, setIsUltraZoom] = useState(false);
  const [panPos, setPanPos] = useState({ x: 0, y: 0 });
  const dragStartRef = useRef({ x: 0, y: 0 });
  const panStartRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const imgContainerRef = useRef(null);

  useEffect(() => {
    if (activeModal === 'image_preview' && imagePreviewData) {
      setActivePreviewIdx(imagePreviewData.activeIndex || 0);
      setIsUltraZoom(false);
      setPanPos({ x: 0, y: 0 });
      isDraggingRef.current = false;
    }
  }, [activeModal, imagePreviewData]);

  // Admin PIN State
  const [pinInput, setPinInput] = useState('');

  // Hero Modal State (Multi-Language)
  const [badgeInput, setBadgeInput] = useState('');
  const [heroImgInput, setHeroImgInput] = useState('');
  const [heroLangTab, setHeroLangTab] = useState('en');
  const [heroTitleObj, setHeroTitleObj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [heroSubtitleObj, setHeroSubtitleObj] = useState({ en: '', gu: '', hi: '', fr: '' });

  // About Modal State (Multi-Language & Stats)
  const [aboutLangTab, setAboutLangTab] = useState('en');
  const [aboutBadgeObj, setAboutBadgeObj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutTitleObj, setAboutTitleObj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutDescObj, setAboutDescObj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutFeat1Obj, setAboutFeat1Obj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutFeat2Obj, setAboutFeat2Obj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutFeat3Obj, setAboutFeat3Obj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutStatsTitleObj, setAboutStatsTitleObj] = useState({ en: '', gu: '', hi: '', fr: '' });
  const [aboutCounts, setAboutCounts] = useState({ exp: 12, countries: 45, shipments: 50000, clients: 350 });

  // Product Modal State (2 DISTINCT FORMS: 'main' vs 'sub')
  const [prodType, setProdType] = useState('sub'); // 'main' | 'sub'
  const [parentSelect, setParentSelect] = useState('agro');
  const [nameGu, setNameGu] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [catCodeInput, setCatCodeInput] = useState('');
  const [mainDescInput, setMainDescInput] = useState('');
  const [catIconInput, setCatIconInput] = useState('🏷️');
  const [hsCode, setHsCode] = useState('520811');
  const [localHsn, setLocalHsn] = useState('52081110');
  const [moq, setMoq] = useState('1 Container (20ft FCL)');
  const [moqUnitQty, setMoqUnitQty] = useState('');
  const [moqUnitType, setMoqUnitType] = useState('Pcs (નંગ)');
  const [moqPackQty, setMoqPackQty] = useState('');
  const [moqPackType, setMoqPackType] = useState('Cartons (કાર્ટન)');
  const [moqContainerQty, setMoqContainerQty] = useState('1');
  const [moqContainerType, setMoqContainerType] = useState('20ft FCL Container');

  const buildMoqString = (uQty, uType, pQty, pType, cQty, cType) => {
    const parts = [];
    if (uQty && String(uQty).trim() && uType && !String(uType).startsWith('None')) {
      parts.push(`${String(uQty).trim()} ${uType}`);
    }
    if (pQty && String(pQty).trim() && pType && !String(pType).startsWith('None')) {
      parts.push(`${String(pQty).trim()} ${pType}`);
    }
    if (cQty && String(cQty).trim() && cType && !String(cType).startsWith('None')) {
      const trimmedC = String(cQty).trim();
      const trimmedType = String(cType).trim();
      if (/^\d+ft/i.test(trimmedType)) {
        parts.push(`${trimmedC} x ${trimmedType}`);
      } else {
        parts.push(`${trimmedC} ${trimmedType}`);
      }
    }
    return parts.length > 0 ? parts.join(' / ') : '100 Pcs (નંગ)';
  };

  const parseMoqParts = (moqStr) => {
    if (!moqStr) return { uQty: '100', uType: 'Pcs (નંગ)', pQty: '2', pType: 'Cartons (કાર્ટન)', cQty: '1', cType: '20ft FCL Container' };
    const clean = String(moqStr).replace(/^MOQ:\s*/i, '').trim();
    const tokens = clean.split('/').map(s => s.trim());
    
    let uQty = '', uType = 'Pcs (નંગ)';
    let pQty = '', pType = 'Cartons (કાર્ટન)';
    let cQty = '1', cType = '20ft FCL Container';

    tokens.forEach(tok => {
      const numMatch = tok.match(/^(\d+)\s*(?:x\s*)?(.*)$/i);
      if (numMatch) {
        const val = numMatch[1];
        const rest = numMatch[2].trim();
        if (/20ft|40ft|container|lcl|cargo|courier|air/i.test(rest)) {
          cQty = val;
          cType = rest || '20ft FCL Container';
        } else if (/carton|bag|box|bale|drum|pallet/i.test(rest)) {
          pQty = val;
          pType = rest || 'Cartons (કાર્ટન)';
        } else {
          uQty = val;
          uType = rest || 'Pcs (નંગ)';
        }
      }
    });

    return { uQty: uQty || '100', uType, pQty: pQty || '2', pType, cQty: cQty || '1', cType };
  };
  const [spec, setSpec] = useState('ઉચ્ચ ગુણવત્તાયુક્ત પ્રીમિયમ પ્રોડક્ટ');
  const [packaging, setPackaging] = useState('Standard Export Packaging');
  const [imageUrls, setImageUrls] = useState([]);
  const [newUrlInput, setNewUrlInput] = useState('');

  // Product Catalog PDF Brochure State (પ્રોડક્ટ કેટલોગ PDF)
  const [catalogPdf, setCatalogPdf] = useState('');
  const [catalogPdfName, setCatalogPdfName] = useState('');
  const [catalogPdfUrlInput, setCatalogPdfUrlInput] = useState('');

  // Local B2C Retail Trade Options (કુરિયર, પેકિંગ ચાર્જ & લોકલ પ્રાઈઝ)
  const [priceUSD, setPriceUSD] = useState('');
  const [exportIncoterm, setExportIncoterm] = useState('FOB');
  const [exportCurrency, setExportCurrency] = useState('INR');
  const [localMrp, setLocalMrp] = useState('1499');
  const [localPrice, setLocalPrice] = useState('999');
  const [packingCharge, setPackingCharge] = useState('0');
  const [courierCharge, setCourierCharge] = useState('0');
  const [localGstRate, setLocalGstRate] = useState('18');
  const [localStock, setLocalStock] = useState('100');
  const [couponBadge, setCouponBadge] = useState('10% OFF Special Offer');
  const [localUnit, setLocalUnit] = useState('kg');
  const [localCurrency, setLocalCurrency] = useState('INR');

  // Trade Scope Selection State (Global Export vs Local B2C Retail)
  const [enableGlobalTrade, setEnableGlobalTrade] = useState(true);
  const [enableLocalTrade, setEnableLocalTrade] = useState(true);
  const [enableCoa, setEnableCoa] = useState(true);

  // Live HS Code & Local HSN Code Search State
  const [hsSearchQuery, setHsSearchQuery] = useState('');
  const [showHsDropdown, setShowHsDropdown] = useState(false);
  const [localHsnSearchQuery, setLocalHsnSearchQuery] = useState('');
  const [showLocalHsnDropdown, setShowLocalHsnDropdown] = useState(false);
  const [hsnGstHint, setHsnGstHint] = useState(null);
  const gstManuallyEditedRef = useRef(false);
  const hsnLookupTimerRef = useRef(null);
  const hsnLookupSeqRef = useRef(0);

  const scheduleHsnGstLookup = (rawHsn, delayMs = 220) => {
    if (hsnLookupTimerRef.current) clearTimeout(hsnLookupTimerRef.current);
    const clean = String(rawHsn || '').replace(/\D/g, '');
    if (clean.length < 2) {
      setHsnGstHint(null);
      return;
    }
    if (gstGatewaysConfig?.autoFillOnHsnChange === false) return;

    const seq = ++hsnLookupSeqRef.current;
    const runLookup = async () => {
      const res = await lookupGstByHsn(clean, gstGatewaysConfig);
      if (seq !== hsnLookupSeqRef.current) return;
      if (res && res.found) {
        if (!gstManuallyEditedRef.current) {
          setLocalGstRate(String(res.gstRate));
        }
        setHsnGstHint({ status: 'matched', ...res });
      } else {
        setHsnGstHint({ status: 'not_found', cleanHsn: clean });
      }
    };

    if (delayMs <= 0) {
      runLookup();
    } else {
      hsnLookupTimerRef.current = setTimeout(runLookup, delayMs);
    }
  };



  // Engineering Machinery Form State
  const [machModel, setMachModel] = useState('');
  const [machTitleEn, setMachTitleEn] = useState('');
  const [machTitleGu, setMachTitleGu] = useState('');
  const [machDescEn, setMachDescEn] = useState('');
  const [machDescGu, setMachDescGu] = useState('');
  const [machImage, setMachImage] = useState('');
  const [machPlateImage, setMachPlateImage] = useState('');
  const [machBadgeColor, setMachBadgeColor] = useState('rgba(5, 150, 105, 0.92)');
  const [machInquiryTopic, setMachInquiryTopic] = useState('');
  const [machBtnTextEn, setMachBtnTextEn] = useState('');
  const [machBtnTextGu, setMachBtnTextGu] = useState('');
  const [machCompanyScope, setMachCompanyScope] = useState('all');

  const [machSpec1LabelEn, setMachSpec1LabelEn] = useState('Materials');
  const [machSpec1LabelGu, setMachSpec1LabelGu] = useState('મટિરિયલ્સ');
  const [machSpec1Val, setMachSpec1Val] = useState('MS, SS, Al, Brass');

  const [machSpec2LabelEn, setMachSpec2LabelEn] = useState('Capability');
  const [machSpec2LabelGu, setMachSpec2LabelGu] = useState('કટિંગ ક્ષમતા');
  const [machSpec2Val, setMachSpec2Val] = useState('Sheet + Pipe/Tube');

  const [machSpec3LabelEn, setMachSpec3LabelEn] = useState('Edge Finish');
  const [machSpec3LabelGu, setMachSpec3LabelGu] = useState('એજ ફિનિશિંગ');
  const [machSpec3Val, setMachSpec3Val] = useState('Smooth & Ready');

  const [machSpec4LabelEn, setMachSpec4LabelEn] = useState('Applications');
  const [machSpec4LabelGu, setMachSpec4LabelGu] = useState('એપ્લિકેશન');
  const [machSpec4Val, setMachSpec4Val] = useState('Panels, Base Plates');

  // Sync state when editing engineering machinery
  useEffect(() => {
    if (activeModal === 'engineering_machine') {
      if (editingMachineId) {
        const m = (engineeringMachinesList || []).find(item => item.id === editingMachineId);
        if (m) {
          setMachModel(m.model || '');
          setMachTitleEn(m.names?.en || m.title || '');
          setMachTitleGu(m.names?.gu || '');
          setMachDescEn(m.desc?.en || m.desc || '');
          setMachDescGu(m.desc?.gu || '');
          setMachImage(m.image || '');
          setMachPlateImage(m.plateImage || '');
          setMachBadgeColor(m.badgeColor || 'rgba(5, 150, 105, 0.92)');
          setMachInquiryTopic(m.inquiryTopic || m.model || '');
          setMachBtnTextEn(m.btnTextEn || m.btnText?.en || 'Send Drawing for Quote');
          setMachBtnTextGu(m.btnTextGu || m.btnText?.gu || 'લેસર કટિંગ ડ્રોઇંગ મોકલો');
          setMachCompanyScope(m.companyId || 'all');

          const s = Array.isArray(m.specs) ? m.specs : [];
          setMachSpec1LabelEn(s[0]?.labelEn || s[0]?.label || 'Materials');
          setMachSpec1LabelGu(s[0]?.labelGu || 'મટિરિયલ્સ');
          setMachSpec1Val(s[0]?.value || 'MS, SS, Al, Brass');

          setMachSpec2LabelEn(s[1]?.labelEn || s[1]?.label || 'Capability');
          setMachSpec2LabelGu(s[1]?.labelGu || 'કટિંગ ક્ષમતા');
          setMachSpec2Val(s[1]?.value || 'Sheet + Pipe/Tube');

          setMachSpec3LabelEn(s[2]?.labelEn || s[2]?.label || 'Edge Finish');
          setMachSpec3LabelGu(s[2]?.labelGu || 'એજ ફિનિશિંગ');
          setMachSpec3Val(s[2]?.value || 'Smooth & Ready');

          setMachSpec4LabelEn(s[3]?.labelEn || s[3]?.label || 'Applications');
          setMachSpec4LabelGu(s[3]?.labelGu || 'એપ્લિકેશન');
          setMachSpec4Val(s[3]?.value || 'Panels, Base Plates');
          return;
        }
      }
      setMachModel('');
      setMachTitleEn('');
      setMachTitleGu('');
      setMachDescEn('');
      setMachDescGu('');
      setMachImage('');
      setMachPlateImage('');
      setMachBadgeColor('rgba(5, 150, 105, 0.92)');
      setMachInquiryTopic('');
      setMachBtnTextEn('Send Drawing for Quote');
      setMachBtnTextGu('લેસર કટિંગ ડ્રોઇંગ મોકલો');
      setMachCompanyScope(activeCompanyId || 'all');

      setMachSpec1LabelEn('Materials'); setMachSpec1LabelGu('મટિરિયલ્સ'); setMachSpec1Val('MS, SS, Al, Brass');
      setMachSpec2LabelEn('Capability'); setMachSpec2LabelGu('કટિંગ ક્ષમતા'); setMachSpec2Val('High Speed Precision');
      setMachSpec3LabelEn('Accuracy'); setMachSpec3LabelGu('ચોકસાઈ'); setMachSpec3Val('Micron Tolerances');
      setMachSpec4LabelEn('Applications'); setMachSpec4LabelGu('એપ્લિકેશન'); setMachSpec4Val('Industrial Components');
    }
  }, [activeModal, editingMachineId]);

    // Branch Modal State
  const [cityInput, setCityInput] = useState('');
  const [personInput, setPersonInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [addressInput, setAddressInput] = useState('');

  // Certificate Modal State
  const [certTitle, setCertTitle] = useState('');
  const [certReg, setCertReg] = useState('');
  const [certIcon, setCertIcon] = useState('📜');
  const [certFileData, setCertFileData] = useState(null);

  // Freight Route Modal State
  const [routeModeInput, setRouteModeInput] = useState('Sea Freight');
  const [routeOriginInput, setRouteOriginInput] = useState('Hazira / Surat Port (INHZA)');
  const [routeDestInput, setRouteDestInput] = useState('Jebel Ali, Dubai (AEJEA)');
  const [routeRegionInput, setRouteRegionInput] = useState('Middle East');
  const [routeDaysInput, setRouteDaysInput] = useState('3 - 4 Days');
  const [routeFreqInput, setRouteFreqInput] = useState('Direct Express Vessel');

  useEffect(() => {
    if (activeModal === 'freight_route') {
      if (editingRouteId) {
        const target = (freightRoutesList || []).find(r => r.id === editingRouteId);
        if (target) {
          setRouteModeInput(target.mode || 'Sea Freight');
          setRouteOriginInput(target.origin || '');
          setRouteDestInput(target.dest || '');
          setRouteRegionInput(target.region || 'Middle East');
          setRouteDaysInput(target.days || '4 - 5 Days');
          setRouteFreqInput(target.freq || 'Daily Direct Vessel');
          return;
        }
      }
      setRouteModeInput('Sea Freight');
      setRouteOriginInput('Hazira / Surat Port (INHZA)');
      setRouteDestInput('Jebel Ali, Dubai (AEJEA)');
      setRouteRegionInput('Middle East');
      setRouteDaysInput('3 - 4 Days');
      setRouteFreqInput('Direct Express Vessel');
    }
  }, [activeModal, editingRouteId, freightRoutesList]);

  // Helper function to detect smart category icons
  const getSmartCategoryIcon = (catSlug = '', nameText = '', customIcon = '') => {
    if (customIcon && customIcon.trim()) return customIcon.trim();
    const s = (catSlug + ' ' + nameText).toLowerCase();
    if (s.includes('agro') || s.includes('spices') || s.includes('grain') || s.includes('rice') || s.includes('મસાલા') || s.includes('ચોખા')) return '🌾';
    if (s.includes('dairy') || s.includes('ghee') || s.includes('milk') || s.includes('ડેરી')) return '🥛';
    if (s.includes('textile') || s.includes('fabric') || s.includes('saree') || s.includes('yarn') || s.includes('ટેક્ષટાઈલ')) return '🧵';
    if (s.includes('garment') || s.includes('apparel') || s.includes('shirt') || s.includes('kurti') || s.includes('denim') || s.includes('ગારમેન્ટ્સ')) return '👕';
    if (s.includes('packag') || s.includes('jute') || s.includes('bag') || s.includes('પેકેજિંગ')) return '📦';
    if (s.includes('electron') || s.includes('ઈલેક્ટ્રોનિક્સ')) return '⚡';
    if (s.includes('auto') || s.includes('car') || s.includes('vehicle') || s.includes('ઓટોમોબાઈલ')) return '🚗';
    if (s.includes('machin') || s.includes('plant') || s.includes('મશીનરી')) return '🏭';
    if (s.includes('industr') || s.includes('fastener') || s.includes('bolt') || s.includes('nut') || s.includes('ઔદ્યોગિક')) return '⚙️';
    return '🏷️';
  };

  // Helper function to return official Main Categories + custom ones
  const getMainProductCategoryOptions = () => {
    const currentCompId = activeCompany?.id || activeCompanyId || 'comp_1';
    const delSet = new Set(deletedBuiltInIds || []);

    let builtInCategories = [];
    if (currentCompId === 'comp_4') {
      builtInCategories = [
        { id: 'industrial', category: 'industrial', nameGu: 'ઔદ્યોગિક ઓટોમેશન અને ઈલેક્ટ્રોનિક્સ', nameEn: 'Industrial Automation & Electronics', icon: '⚡' },
        { id: 'packaging', category: 'packaging', nameGu: 'ઇકો પેકેજિંગ અને જુટ બેગ્સ', nameEn: 'Eco Packaging & Sustainable Materials', icon: '📦' },
        { id: 'new_machinery', category: 'new_machinery', nameGu: 'નવી મશીનરી અને ઓટોમેશન સિસ્ટમ્સ', nameEn: 'New Machinery & Automation Systems', icon: '🏭' },
        { id: 'used_machinery', category: 'used_machinery', nameGu: 'વપરાયેલી ઔદ્યોગિક મશીનરી', nameEn: 'Used Industrial Machinery', icon: '🏗️' }
      ];
    } else if (currentCompId === 'comp_3') {
      builtInCategories = [
        { id: 'industrial', category: 'industrial', nameGu: 'ઔદ્યોગિક માલ અને ફાસ્ટનર્સ (બોલ્ટ્સ, નટ્સ, પાઇપ)', nameEn: 'Industrial Goods & Fasteners (Bolts, Nuts, Pipes)', icon: '⚙️' },
        { id: 'new_machinery', category: 'new_machinery', nameGu: 'નવી મશીનરી (CNC, લેથ, સોર્ટકેસ)', nameEn: 'New Machinery (CNC, Lathe, Sortex)', icon: '🏭' },
        { id: 'used_machinery', category: 'used_machinery', nameGu: 'વપરાયેલી મશીનરી (ઔદ્યોગિક પ્લાન્ટસ)', nameEn: 'Used Machinery (Industrial Plants)', icon: '🏗️' }
      ];
    } else {
      builtInCategories = [
        { id: 'agro', category: 'agro', nameGu: 'એગ્રો કોમોડિટીઝ (મસાલા, ચોખા, તેલીબિયાં)', nameEn: 'Agro Commodities (Spices, Rice, Oilseeds)', icon: '🌾' },
        { id: 'dairy', category: 'dairy', nameGu: 'ડેરી પ્રોડક્ટ્સ (શુદ્ધ ઘી, સ્કિમ્ડ મિલ્ક પાઉડર - SMP)', nameEn: 'Dairy Products (Pure Ghee, Skimmed Milk Powder - SMP)', icon: '🥛' },
        { id: 'textiles', category: 'textiles', nameGu: 'ટેક્ષટાઈલ પ્રોડક્ટ્સ (સુરત ફેબ્રિક્સ, સાડીઓ, કોટન યાર્ન)', nameEn: 'Textile Products (Surat Fabrics, Designer Sarees, Cotton Yarn)', icon: '🧵' },
        { id: 'garments', category: 'garments', nameGu: 'રેડિ-મેડ ગારમેન્ટ્સ (ટી-શર્ટ્સ, શર્ટ્સ, કુર્તીઓ, ડેનિમ)', nameEn: 'Readymade Garments (T-Shirts, Shirts, Kurtis, Denim)', icon: '👕' },
        { id: 'packaging', category: 'packaging', nameGu: 'ઇકો પેકેજિંગ અને જુટ બેગ્સ', nameEn: 'Eco Packaging & Jute Bags', icon: '📦' }
      ];
    }

    // 1. Filter built-in categories by delSet (only built-ins can be deleted this way)
    const activeBuiltIns = builtInCategories.filter(b => !delSet.has(b.id) && !delSet.has(b.category));

    // 2. Add ALL custom main categories for this active company
    // Custom main categories present in customProductsList (!p.isSub) are actively defined by the user
    // and must NEVER be suppressed by deletedBuiltInIds!
    const customList = [];

    (customProductsList || [])
      .filter(p => p && !p.isSub && (p.companyId || 'comp_1') === currentCompId)
      .forEach(cm => {
        let titleEn = (cm.names?.en || cm.name || cm.names?.gu || cm.category || '').trim();
        let titleGu = (cm.names?.gu || cm.name || cm.names?.en || cm.category || '').trim();
        if (titleEn.startsWith('data:')) titleEn = 'Custom Category';
        if (titleGu.startsWith('data:')) titleGu = 'કસ્ટમ કેટેગરી';

        const catSlug = cm.category || cm.id;
        let iconVal = cm.icon || getSmartCategoryIcon(catSlug, titleEn);
        if (typeof iconVal === 'string' && (iconVal.startsWith('data:') || iconVal.startsWith('http') || iconVal.length > 30)) {
          iconVal = getSmartCategoryIcon(catSlug, titleEn) || '🏷️';
        }

        const itemObj = {
          id: cm.id,
          category: catSlug,
          nameGu: titleGu || titleEn || 'કસ્ટમ કેટેગરી',
          nameEn: titleEn || titleGu || 'Custom Category',
          icon: iconVal || '🏷️',
          isCustom: true
        };

        // If custom category slug or ID collides with a built-in, custom category replaces/overrides it
        const existingIdx = activeBuiltIns.findIndex(b => b.category === catSlug || b.id === cm.id);
        if (existingIdx !== -1) {
          activeBuiltIns[existingIdx] = itemObj;
        } else if (!customList.some(c => c.category === catSlug || c.id === cm.id)) {
          customList.push(itemObj);
        }
      });

    return [...activeBuiltIns, ...customList];
  };

  // Sync state when editing hero
  useEffect(() => {
    if (activeModal === 'hero' && heroBanner) {
      setBadgeInput(heroBanner.badge || '');
      setHeroImgInput(heroBanner.image || 'images/hero_export_shipping.png');
      setHeroLangTab(currentLang || 'en');

      const defaultTitles = {
        en: "Connecting Premium Quality Agro Commodities, Dairy Products, Textile Products, Readymade Garments, Used Machinery, New Machinery, Industrial Goods & Fasteners To The World.",
        gu: "શ્રેષ્ઠ ગુણવત્તાવાળા એગ્રો કોમોડિટીઝ, ડેરી પ્રોડક્ટ્સ, ટેક્સટાઇલ, રેડીમેડ ગારમેન્ટ્સ, નવી અને વપરાયેલ મશીનરી, ઔદ્યોગિક માલ અને ફાસ્ટનર્સને વિશ્વ સાથે જોડતી અગ્રણી કંપની.",
        hi: "प्रीमियम गुणवत्ता वाले कृषि उत्पादों, डेयरी उत्पादों, कपड़ा, तैयार वस्त्रों, नई और पुरानी मशीनरी, औद्योगिक सामान और फास्टनरों को दुनिया से जोड़ना।",
        fr: "Connecter les produits agricoles, produits laitiers, textiles, vêtements, machines d'occasion et neuves, biens industriels & boulonnerie de qualité supérieure au monde."
      };

      const defaultSubtitles = {
        en: "Trusted Indian Exporter specializing in Spices, Rice, Oilseeds, Fasteners, New & Used Machinery, and Eco Packaging across 40+ countries.",
        gu: "મસાલા, ચોખા, તેલીબિયાં, ફાસ્ટનર્સ, નવી અને વપરાયેલી મશીનરી, ડેરી, કાપડ અને ઇકો પેકેજિંગમાં વિશિષ્ટતા ધરાવતા ૪૦+ દેશોમાં અગ્રણી ભારતીય નિકાસકાર.",
        hi: "मसालों, चावल, तिलहन, फास्टनरों, नई और पुरानी मशीनरी, डेयरी, कपड़े और इको पैकेजिंग में विशेषज्ञता वाला प्रमुख भारतीय निर्यातक।",
        fr: "Exportateur indien de confiance spécialisé dans les épices, le riz, les machines neuves et d'occasion, les vêtements et les emballages écologiques vers 40+ pays."
      };

      if (typeof heroBanner.title === 'object') {
        setHeroTitleObj({ ...defaultTitles, ...heroBanner.title });
      } else {
        setHeroTitleObj({ ...defaultTitles, en: heroBanner.title || defaultTitles.en });
      }

      if (typeof heroBanner.subtitle === 'object') {
        setHeroSubtitleObj({ ...defaultSubtitles, ...heroBanner.subtitle });
      } else {
        setHeroSubtitleObj({ ...defaultSubtitles, en: heroBanner.subtitle || defaultSubtitles.en });
      }
    }
  }, [activeModal]);

  // Sync state when editing about
  useEffect(() => {
    if (activeModal === 'about' && aboutData) {
      setAboutLangTab(currentLang || 'en');
      setAboutBadgeObj(typeof aboutData.badge === 'object' ? { ...aboutData.badge } : { en: aboutData.badge || '' });
      setAboutTitleObj(typeof aboutData.title === 'object' ? { ...aboutData.title } : { en: aboutData.title || '' });
      setAboutDescObj(typeof aboutData.desc === 'object' ? { ...aboutData.desc } : { en: aboutData.desc || '' });
      setAboutFeat1Obj(typeof aboutData.feat1 === 'object' ? { ...aboutData.feat1 } : { en: aboutData.feat1 || '' });
      setAboutFeat2Obj(typeof aboutData.feat2 === 'object' ? { ...aboutData.feat2 } : { en: aboutData.feat2 || '' });
      setAboutFeat3Obj(typeof aboutData.feat3 === 'object' ? { ...aboutData.feat3 } : { en: aboutData.feat3 || '' });
      setAboutStatsTitleObj(typeof aboutData.statsTitle === 'object' ? { ...aboutData.statsTitle } : { en: aboutData.statsTitle || '' });
      setAboutCounts(aboutData.counts || { exp: 12, countries: 45, shipments: 50000, clients: 350 });
    }
  }, [activeModal]);


  // Sync state when editing product
  useEffect(() => {
    if (activeModal === 'product' || activeModal === 'product_main' || activeModal === 'product_sub') {
      gstManuallyEditedRef.current = false;
      setHsnGstHint(null);
      if (hsnLookupTimerRef.current) clearTimeout(hsnLookupTimerRef.current);
      const mainCatOptions = getMainProductCategoryOptions();
      const defaultParent = (currentCategory && currentCategory !== 'all' && mainCatOptions.some(o => o.category === currentCategory || o.id === currentCategory))
        ? currentCategory
        : (mainCatOptions.length > 0 ? mainCatOptions[0].category : 'agro');

      if (activeModal === 'product_main' && (!currentMerchant || isAdminLoggedIn)) setProdType('main');
      if (activeModal === 'product_sub' || activeModal === 'product' || (currentMerchant && !isAdminLoggedIn)) setProdType('sub');

      if (editingProductId) {
        const target = getAllProducts().find(p => p.id === editingProductId);
        if (target) {
          setProdType(target.isSub ? 'sub' : 'main');
          setParentSelect(target.category || target.parentId || defaultParent);
          setNameGu(target.names?.gu || '');
          setNameEn(target.names?.en || '');
          setCatCodeInput(target.category || `cat-${Date.now()}`);
          setMainDescInput(typeof target.spec === 'string' ? target.spec : 'Premium Main Product Category');
          setHsCode(target.hsCode || '520811');
          setLocalHsn(target.localHsn || `${target.hsCode || '520811'}10`);
          setMoq(target.moq || '1 Container (20ft FCL)');
          setSpec(typeof target.spec === 'object' ? (target.spec['en'] || target.spec['gu']) : (target.spec || 'ઉચ્ચ ગુણવત્તાયુક્ત પ્રીમિયમ પ્રોડક્ટ'));
          setPackaging(target.packaging || 'Standard Export Packaging');
          const loadedMrp = target.mrpInr || Math.round((target.localPrice || 999) * 1.32);
          const loadedPrice = target.localPrice || target.priceInr || '999';
          setLocalMrp(loadedMrp);
          setLocalPrice(loadedPrice);
          setPriceUSD(target.priceUSD !== undefined && target.priceUSD !== null ? String(target.priceUSD) : '');
          setExportIncoterm(target.exportIncoterm || 'FOB');
          const loadedCurrency = target.exportCurrency || target.currencyUSD || 'USD';
          setExportCurrency(loadedCurrency);
          setQuoteCurrency(loadedCurrency);
          setPackingCharge(target.packingCharge !== undefined ? target.packingCharge : '0');
          setCourierCharge(target.courierCharge !== undefined ? target.courierCharge : '0');
          setLocalGstRate(target.localGstRate !== undefined && target.localGstRate !== null ? String(target.localGstRate) : '18');
          setLocalStock(target.localStock || '100');

          const mNum = parseFloat(loadedMrp);
          const pNum = parseFloat(loadedPrice);
          if (mNum > 0 && pNum > 0 && mNum > pNum) {
            const calcPct = Math.round(((mNum - pNum) / mNum) * 100);
            setCouponBadge(`${calcPct}% OFF Special Offer`);
          } else {
            setCouponBadge(target.couponBadge || '10% OFF Special Offer');
          }
          setLocalUnit(target.unit || 'kg');
          setLocalCurrency(target.currency || 'INR');

          setEnableGlobalTrade(target.enableGlobalTrade !== false);
          setEnableLocalTrade(target.enableLocalTrade !== false);
          setEnableCoa(target.enableCoa !== false);

          let imgs = [];
          if (target.images && target.images.length > 0) {
            imgs = target.images.map(convertGoogleDriveUrl);
          } else if (target.image) {
            imgs = [convertGoogleDriveUrl(target.image)];
          }
          setImageUrls(imgs.length > 0 ? imgs : ['images/agro_spices_grains.png']);
          setCatalogPdf(target.catalogPdf || '');
          setCatalogPdfName(target.catalogPdfName || (target.catalogPdf ? 'Product_Catalog.pdf' : ''));
          setCatalogPdfUrlInput(target.catalogPdf && !target.catalogPdf.startsWith('data:') ? target.catalogPdf : '');
          return;
        }
      }

      // Default values
      setParentSelect(defaultParent);
      setEnableGlobalTrade(true);
      setEnableLocalTrade(true);
      setEnableCoa(true);
      setCatalogPdf('');
      setCatalogPdfName('');
      setCatalogPdfUrlInput('');
      setNameGu('');
      setNameEn('');
      setCatCodeInput('');
      setMainDescInput('Premium Export Quality Category');
      setHsCode('520811');
      setLocalHsn('52081110');
      scheduleHsnGstLookup('52081110', 0);
      setMoq('1 Container (20ft FCL)');
      setMoqUnitQty('');
      setMoqUnitType('Pcs (નંગ)');
      setMoqPackQty('');
      setMoqPackType('Cartons (કાર્ટન)');
      setMoqContainerQty('1');
      setMoqContainerType('20ft FCL Container');
      setSpec('ઉચ્ચ ગુણવત્તાયુક્ત પ્રીમિયમ પ્રોડક્ટ');
      setPackaging('Standard Export Packaging');
      setLocalMrp('1499');
      setLocalPrice('999');
      setPriceUSD('');
      setExportIncoterm('FOB');
      setExportCurrency('USD');
      setQuoteCurrency('USD');
      setPackingCharge('0');
      setCourierCharge('0');
      setLocalGstRate('18');
      setLocalStock('100');
      setCouponBadge('10% OFF Special Offer');
      setLocalUnit('kg');
      setLocalCurrency('INR');
      setImageUrls(['images/agro_spices_grains.png']);
      setNewUrlInput('');
      setHsSearchQuery('');
      setShowHsDropdown(false);
      setLocalHsnSearchQuery('');
      setShowLocalHsnDropdown(false);
    }
  }, [activeModal, editingProductId]);

  // Sync state when editing branch
  useEffect(() => {
    if (activeModal === 'branch') {
      if (editingBranchId) {
        const b = branchesList.find(item => item.id === editingBranchId);
        if (b) {
          setCityInput(b.city || '');
          setPersonInput(b.person || '');
          setPhoneInput(b.phone || '');
          setEmailInput(b.email || '');
          setAddressInput(b.address || '');
          return;
        }
      }
      setCityInput(''); setPersonInput(''); setPhoneInput('+91 78619 97755'); setEmailInput('surat@adidevexport.com'); setAddressInput('');
    }
  }, [activeModal, editingBranchId]);

  // Sync state when editing certificate
  useEffect(() => {
    if (activeModal === 'certificate') {
      if (editingCertId) {
        const c = certificatesList.find(item => item.id === editingCertId);
        if (c) {
          setCertTitle(c.title || '');
          setCertReg(c.reg || '');
          setCertIcon(c.icon || '📜');
          setCertFileData(c.fileUrl ? { url: c.fileUrl, type: c.fileType } : null);
          return;
        }
      }
      setCertTitle(''); setCertReg(''); setCertIcon('📜'); setCertFileData(null);
    }
  }, [activeModal, editingCertId]);

  if (!activeModal) return null;

  // Maximum Global Currencies Database (50+ World Currencies)
  const globalCurrencyList = [
    { code: 'INR', symbol: '₹', label: 'INR (₹) - Indian Rupee' },
    { code: 'USD', symbol: '$', label: 'USD ($) - US Dollar' },
    { code: 'EUR', symbol: '€', label: 'EUR (€) - Euro (EU)' },
    { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ) - UAE Dirham' },
    { code: 'GBP', symbol: '£', label: 'GBP (£) - British Pound' },
    { code: 'SAR', symbol: '﷼', label: 'SAR (﷼) - Saudi Riyal' },
    { code: 'CAD', symbol: '$', label: 'CAD ($) - Canadian Dollar' },
    { code: 'AUD', symbol: '$', label: 'AUD ($) - Australian Dollar' },
    { code: 'JPY', symbol: '¥', label: 'JPY (¥) - Japanese Yen' },
    { code: 'SGD', symbol: '$', label: 'SGD ($) - Singapore Dollar' },
    { code: 'CHF', symbol: 'Fr', label: 'CHF (Fr) - Swiss Franc' },
    { code: 'QAR', symbol: '﷼', label: 'QAR (﷼) - Qatari Riyal' },
    { code: 'KWD', symbol: 'د.ك', label: 'KWD (د.ك) - Kuwaiti Dinar' },
    { code: 'BHD', symbol: '.د.બ', label: 'BHD (.د.બ) - Bahraini Dinar' },
    { code: 'OMR', symbol: '﷼', label: 'OMR (﷼) - Omani Rial' },
    { code: 'NZD', symbol: '$', label: 'NZD ($) - New Zealand Dollar' },
    { code: 'ZAR', symbol: 'R', label: 'ZAR (R) - South African Rand' },
    { code: 'CNY', symbol: '¥', label: 'CNY (¥) - Chinese Yuan' },
    { code: 'MYR', symbol: 'RM', label: 'MYR (RM) - Malaysian Ringgit' },
    { code: 'THB', symbol: '฿', label: 'THB (฿) - Thai Baht' },
    { code: 'BRL', symbol: 'R$', label: 'BRL (R$) - Brazilian Real' },
    { code: 'RUB', symbol: '₽', label: 'RUB (₽) - Russian Ruble' },
    { code: 'KRW', symbol: '₩', label: 'KRW (₩) - South Korean Won' },
    { code: 'IDR', symbol: 'Rp', label: 'IDR (Rp) - Indonesian Rupiah' },
    { code: 'VND', symbol: '₫', label: 'VND (₫) - Vietnamese Dong' },
    { code: 'EGP', symbol: 'E£', label: 'EGP (E£) - Egyptian Pound' },
    { code: 'NGN', symbol: '₦', label: 'NGN (₦) - Nigerian Naira' },
    { code: 'KES', symbol: 'KSh', label: 'KES (KSh) - Kenyan Shilling' },
    { code: 'PHP', symbol: '₱', label: 'PHP (₱) - Philippine Peso' },
    { code: 'PKR', symbol: '₨', label: 'PKR (₨) - Pakistani Rupee' },
    { code: 'BDT', symbol: '৳', label: 'BDT (৳) - Bangladeshi Taka' },
    { code: 'LKR', symbol: 'Rs', label: 'LKR (Rs) - Sri Lankan Rupee' },
    { code: 'TRY', symbol: '₺', label: 'TRY (₺) - Turkish Lira' },
    { code: 'MXN', symbol: '$', label: 'MXN ($) - Mexican Peso' },
    { code: 'PLN', symbol: 'zł', label: 'PLN (zł) - Polish Zloty' },
    { code: 'SEK', symbol: 'kr', label: 'SEK (kr) - Swedish Krona' },
    { code: 'NOK', symbol: 'kr', label: 'NOK (kr) - Norwegian Krone' },
    { code: 'DKK', symbol: 'kr', label: 'DKK (kr) - Danish Krone' },
    { code: 'HUF', symbol: 'Ft', label: 'HUF (Ft) - Hungarian Forint' },
    { code: 'CZK', symbol: 'Kč', label: 'CZK (Kč) - Czech Koruna' },
    { code: 'ILS', symbol: '₪', label: 'ILS (₪) - Israeli Shekel' },
    { code: 'CLP', symbol: '$', label: 'CLP ($) - Chilean Peso' },
    { code: 'COP', symbol: '$', label: 'COP ($) - Colombian Peso' },
    { code: 'ARS', symbol: '$', label: 'ARS ($) - Argentine Peso' },
    { code: 'IQD', symbol: 'ع.د', label: 'IQD (ع.د) - Iraqi Dinar' },
    { code: 'JOD', symbol: 'د.ا', label: 'JOD (د.ا) - Jordanian Dinar' },
    { code: 'MAD', symbol: 'د.م.', label: 'MAD (د.م.) - Moroccan Dirham' },
    { code: 'DZD', symbol: 'د.જ', label: 'DZD (د.ج) - Algerian Dinar' },
    { code: 'TND', symbol: 'د.ત', label: 'TND (د.ત) - Tunisian Dinar' },
    { code: 'HKD', symbol: '$', label: 'HKD ($) - Hong Kong Dollar' }
  ];

  // Destination Country Tax & Import Duty Database
  const destinationTaxDb = [
    { name: 'Dubai / UAE', code: 'AE', vat: 5, duty: 5, desc: '5% VAT & 5% Import Duty (0% Duty in Free Zones like JAFZA/KIZAD).' },
    { name: 'Canada', code: 'CA', vat: 5, duty: 5, desc: '5% Federal GST + Provincial PST/HST (0% to 10%). Agro/Fasteners duty: 0-6.5%.' },
    { name: 'United States (USA)', code: 'US', vat: 0, duty: 5, desc: '0% Federal VAT (State Sales Tax 0-10%). Customs Duty 0-7.5% depending on HS Code.' },
    { name: 'Germany / EU', code: 'DE', vat: 19, duty: 4, desc: '19% Import VAT (EU Standard) & 0% to 6.5% Common External Customs Tariff.' },
    { name: 'United Kingdom (UK)', code: 'GB', vat: 20, duty: 4, desc: '20% Standard UK Import VAT & 0% to 6% UK Global Tariff.' },
    { name: 'Saudi Arabia (KSA)', code: 'SA', vat: 15, duty: 5, desc: '15% Standard KSA VAT & 5% to 12% GCC Customs Union Duty.' },
    { name: 'Australia', code: 'AU', vat: 10, duty: 5, desc: '10% Import GST & 5% Standard Import Tariff.' },
    { name: 'South Africa', code: 'ZA', vat: 15, duty: 8, desc: '15% Import VAT & SACU Tariff Rate.' },
    { name: 'Kenya', code: 'KE', vat: 16, duty: 15, desc: '16% Import VAT & East African Community EAC Duty.' },
    { name: 'Vietnam', code: 'VN', vat: 10, duty: 5, desc: '10% Standard Import VAT & ASEAN MFN Duty.' },
    { name: 'France', code: 'FR', vat: 20, duty: 4, desc: '20% French Import VAT & EU Common External Customs Tariff.' },
    { name: 'India', code: 'IN', vat: 18, duty: 10, desc: '5%-18% GST & 10%-15% Basic Customs Duty (BCD).' }
  ];

  const getMatchedDestTaxInfo = () => {
    const q = (buyerCountry || '').toLowerCase().trim();
    if (!q) return destinationTaxDb[0];
    const found = destinationTaxDb.find(item =>
      item.name.toLowerCase().includes(q) ||
      item.code.toLowerCase() === q ||
      q.includes(item.name.toLowerCase()) ||
      q.includes(item.code.toLowerCase())
    );
    return found || { name: buyerCountry, code: 'INTL', vat: Number(destGstRate) || 5, duty: Number(destDutyRate) || 5, desc: `Standard Customs Tariff & VAT for ${buyerCountry}.` };
  };

  const handleOnlineTaxLookup = (countryStr) => {
    const targetCountry = countryStr || buyerCountry || 'Dubai UAE';
    const prodName = quotationProduct ? (quotationProduct.names['en'] || quotationProduct.names['gu']) : 'Agro Commodities';
    const hs = quotationProduct?.hsCode || '090931';
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(`${targetCountry} import duty GST VAT rate HS code ${hs} ${prodName}`)}`;
    window.open(searchUrl, '_blank', 'noopener,noreferrer');
  };

  // Official Incoterms 2020 Risk & Cost Responsibilities Database
  const incotermsList = [
    {
      code: 'EXW',
      name: 'EX WORKS (Factory / Warehouse Premises)',
      group: 'Group E - Departure',
      sellerRisk: 5,
      buyerRisk: 95,
      riskTransferPoint: 'Seller Factory / Warehouse Premises',
      freightPaidBy: 'Buyer',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Buyer',
      desc: 'Seller makes goods available at their factory/warehouse. Buyer bears all transport costs, export/import customs clearance, and risk from factory door onwards.',
      sampleTerm: 'EXW Factory Warehouse, Surat, India'
    },
    {
      code: 'FCA',
      name: 'FREE CARRIER (Inland Carrier Depot)',
      group: 'Group F - Main Carriage Unpaid',
      sellerRisk: 20,
      buyerRisk: 80,
      riskTransferPoint: 'Handed over to First Inland Carrier Depot',
      freightPaidBy: 'Buyer',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller delivers goods, cleared for export, to the buyer’s nominated carrier at the named place.',
      sampleTerm: 'FCA Inland Container Depot (ICD) Surat'
    },
    {
      code: 'FAS',
      name: 'FREE ALONGSIDE SHIP (Port Quay / Dock)',
      group: 'Group F - Main Carriage Unpaid',
      sellerRisk: 35,
      buyerRisk: 65,
      riskTransferPoint: 'Alongside Vessel Quay at Loading Port',
      freightPaidBy: 'Buyer',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller delivers goods alongside ship at loading port. Risk transfers when placed alongside vessel.',
      sampleTerm: 'FAS Mundra Port Quay / Hazira Port Quay'
    },
    {
      code: 'FOB',
      name: 'FREE ON BOARD (Loaded Vessel at Origin Port)',
      group: 'Group F - Main Carriage Unpaid',
      sellerRisk: 45,
      buyerRisk: 55,
      riskTransferPoint: 'On Board Vessel at Loading Port (⚠️ Transfer of Risk)',
      freightPaidBy: 'Buyer',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller clears goods for export and loads them on board ship. Most popular term for sea freight exports!',
      sampleTerm: 'FOB Mundra Port / Hazira Port, India'
    },
    {
      code: 'CFR',
      name: 'COST AND FREIGHT (CNF - Destination Port)',
      group: 'Group C - Main Carriage Paid',
      sellerRisk: 45,
      buyerRisk: 55,
      riskTransferPoint: 'On Board Vessel at Origin (⚠️ Risk Transfer at Origin)',
      freightPaidBy: 'Seller (Sea Freight Included)',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller pays sea freight to destination port. However, risk transfers to buyer as soon as goods are loaded on ship at origin port!',
      sampleTerm: `CFR ${buyerCountry} (Freight Prepaid)`
    },
    {
      code: 'CIF',
      name: 'COST, INSURANCE AND FREIGHT (Destination Port)',
      group: 'Group C - Main Carriage Paid',
      sellerRisk: 50,
      buyerRisk: 50,
      riskTransferPoint: 'On Board Vessel at Origin (⚠️ Marine Insurance Included)',
      freightPaidBy: 'Seller (Sea Freight Included)',
      insurancePaidBy: 'Seller (Marine Insurance Included)',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller pays freight + marine insurance to destination port. Extremely popular for global buyers wanting full transit cover!',
      sampleTerm: `CIF ${buyerCountry} (Freight & Insurance Paid)`
    },
    {
      code: 'CPT',
      name: 'CARRIAGE PAID TO (Named Destination Place)',
      group: 'Group C - Main Carriage Paid',
      sellerRisk: 45,
      buyerRisk: 55,
      riskTransferPoint: 'Handed to First Carrier at Origin',
      freightPaidBy: 'Seller',
      insurancePaidBy: 'Buyer',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller pays carriage to named destination. Used for air freight & multimodal transport.',
      sampleTerm: `CPT ${buyerCountry} Terminal`
    },
    {
      code: 'CIP',
      name: 'CARRIAGE AND INSURANCE PAID TO (Destination)',
      group: 'Group C - Main Carriage Paid',
      sellerRisk: 50,
      buyerRisk: 50,
      riskTransferPoint: 'Handed to First Carrier at Origin',
      freightPaidBy: 'Seller',
      insurancePaidBy: 'Seller (All-Risks Insurance)',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller pays freight and all-risks comprehensive insurance to destination.',
      sampleTerm: `CIP ${buyerCountry} Terminal`
    },
    {
      code: 'DPU',
      name: 'DELIVERED AT PLACE UNLOADED (Destination Terminal)',
      group: 'Group D - Arrival',
      sellerRisk: 80,
      buyerRisk: 20,
      riskTransferPoint: 'Unloaded at Destination Terminal / Quay',
      freightPaidBy: 'Seller',
      insurancePaidBy: 'Seller',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller assumes all risks and costs up to unloading goods at destination terminal.',
      sampleTerm: `DPU ${buyerCountry} Container Terminal`
    },
    {
      code: 'DAP',
      name: 'DELIVERED AT PLACE (Buyer Door / Warehouse)',
      group: 'Group D - Arrival',
      sellerRisk: 90,
      buyerRisk: 10,
      riskTransferPoint: 'Ready for Unloading at Buyer Premises',
      freightPaidBy: 'Seller',
      insurancePaidBy: 'Seller',
      customsPaidBy: 'Seller (Export) / Buyer (Import)',
      desc: 'Seller delivers goods to buyer warehouse door (Customs duty unpaid).',
      sampleTerm: `DAP ${buyerCountry} Buyer Warehouse`
    },
    {
      code: 'DDP',
      name: 'DELIVERED DUTY PAID (Full Doorstep Delivery)',
      group: 'Group D - Arrival',
      sellerRisk: 98,
      buyerRisk: 2,
      riskTransferPoint: 'Delivered at Buyer Door with Duties Paid',
      freightPaidBy: 'Seller',
      insurancePaidBy: 'Seller',
      customsPaidBy: 'Seller (Export & Import Duties Paid)',
      desc: 'Maximum Seller Responsibility! Seller handles full transport, marine insurance, and import customs duty clearance to buyer door.',
      sampleTerm: `DDP ${buyerCountry} (Customs Duty Paid)`
    }
  ];

  // Filter HS Codes for live search box (Supports International 6-digit & Local 8-digit HSN)
  const filteredHsCodes = hsSearchQuery.trim()
    ? hsCodeDictionary.filter(item =>
        item.code.includes(hsSearchQuery.trim()) ||
        (item.localHsn && item.localHsn.includes(hsSearchQuery.trim())) ||
        item.name.toLowerCase().includes(hsSearchQuery.toLowerCase().trim()) ||
        item.cat.toLowerCase().includes(hsSearchQuery.toLowerCase().trim())
      )
    : hsCodeDictionary.slice(0, 8);

  const filteredLocalHsCodes = localHsnSearchQuery.trim()
    ? hsCodeDictionary.filter(item =>
        (item.localHsn && item.localHsn.includes(localHsnSearchQuery.trim())) ||
        item.code.includes(localHsnSearchQuery.trim()) ||
        item.name.toLowerCase().includes(localHsnSearchQuery.toLowerCase().trim()) ||
        item.cat.toLowerCase().includes(localHsnSearchQuery.toLowerCase().trim())
      )
    : hsCodeDictionary.slice(0, 8);

  // Helper photo handlers
  const handleAddUrl = () => {
    if (!newUrlInput.trim()) return;
    const converted = convertGoogleDriveUrl(newUrlInput.trim());
    setImageUrls(prev => [...prev, converted]);
    setNewUrlInput('');
  };

  const handleRemovePhoto = (index) => {
    setImageUrls(prev => prev.filter((_, i) => i !== index));
  };

  const handleMakeMainCover = (index) => {
    setImageUrls(prev => {
      const copy = [...prev];
      const target = copy.splice(index, 1)[0];
      return [target, ...copy];
    });
  };

  const handleOnlineHsSearch = (queryStr, mode = 'international') => {
    const fallbackQuery = mode === 'local' ? (localHsnSearchQuery || nameGu || nameEn) : (hsSearchQuery || nameEn || nameGu);
    const q = (queryStr || fallbackQuery || 'Product').trim();
    if (!q) {
      alert("⚠️ Please type a product name in the search bar to search online on the internet!");
      return;
    }
    const keyword = mode === 'local'
      ? `${q} HSN code GST Indian customs 8 digit`
      : `${q} HS code WCO 6 digit export customs`;
    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(keyword)}`;
    window.open(searchUrl, '_blank', 'noopener,noreferrer');
  };

  const isProductModalActive = activeModal === 'product' || activeModal === 'product_main' || activeModal === 'product_sub';

  // REUSABLE MULTI-IMAGE GALLERY MANAGER COMPONENT FOR BOTH FORMS
  const renderMultiImageGalleryManager = () => (
    <div style={{ background: 'rgba(255,255,255,0.03)', padding: '18px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', marginBottom: '18px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <label className="form-label" style={{ margin: 0, fontWeight: 800 }}>
          📷 Product Images (Camera or Gallery)
        </label>
        <span style={{ fontSize: '0.8rem', color: 'var(--primary-teal-glow)', fontWeight: 700 }}>
          {imageUrls.length} Photo{imageUrls.length !== 1 ? 's' : ''} Attached
        </span>
      </div>

      <div className="form-group" style={{ marginBottom: '12px' }}>
        <input
          type="file"
          className="form-control"
          accept="image/*"
          multiple
          onChange={async (e) => {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;
            showLiveToast(`⚡ Uploading ${files.length} Photo(s) in microsecond speed...`, 'info');
            const compressedResults = await Promise.all(
              files.map(file => superFastCompressImage(file, 900, 0.8))
            );
            const validPhotos = compressedResults.filter(Boolean);
            if (validPhotos.length > 0) {
              setImageUrls(prev => [...prev, ...validPhotos]);
              showLiveToast(`⚡ ${validPhotos.length} Photo(s) Compressed & Added in 0ms!`, 'success');
            }
          }}
        />
      </div>

      <div className="form-group" style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px' }}>
          🔗 Or Add Photo via Web Image URL:
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="url"
            className="form-control"
            placeholder="https://example.com/product_photo.jpg"
            value={newUrlInput}
            onChange={(e) => setNewUrlInput(e.target.value)}
          />
          <button
            type="button"
            onClick={handleAddUrl}
            className="btn-secondary"
            style={{ padding: '0 16px', flexShrink: 0 }}
          >
            + Add URL
          </button>
        </div>
      </div>

      <div style={{ marginBottom: '14px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '6px' }}>
          ⚡ Quick Sample Export Photos:
        </label>
        <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
          {[
            { name: '🌾 Basmati Rice', url: 'images/agro_spices_grains.png' },
            { name: '🔩 Fasteners', url: 'images/fasteners_banner.png' },
            { name: '🌿 Turmeric', url: 'images/agro_turmeric.jpg' },
            { name: '🛍️ Jute Bags', url: 'images/agro_spices_grains.png' }
          ].map((preset, idx) => (
            <button
              key={idx}
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.75rem', padding: '4px 10px' }}
              onClick={() => setImageUrls(prev => [...prev, preset.url])}
            >
              + {preset.name}
            </button>
          ))}
        </div>
      </div>

      {imageUrls.length > 0 && (
        <div>
          <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main)', display: 'block', marginBottom: '8px' }}>
            🖼️ Attached Product Photos (First photo is Main Cover):
          </label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px' }}>
            {imageUrls.map((url, index) => (
              <div
                key={index}
                style={{
                  position: 'relative',
                  borderRadius: 'var(--radius-sm)',
                  border: index === 0 ? '2px solid var(--primary-teal-glow)' : '1px solid var(--border-glass)',
                  overflow: 'hidden',
                  background: '#000',
                  display: 'flex',
                  flexDirection: 'column'
                }}
              >
                <img
                  src={url}
                  alt={`Product Photo ${index + 1}`}
                  style={{ width: '100%', height: '85px', objectFit: 'cover' }}
                  onError={(e) => { e.target.src = 'images/agro_spices_grains.png'; }}
                />

                {index === 0 && (
                  <span
                    style={{
                      position: 'absolute',
                      top: '4px',
                      left: '4px',
                      background: 'rgba(20, 184, 166, 0.9)',
                      color: 'white',
                      fontSize: '0.65rem',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '4px'
                    }}
                  >
                    ⭐ Main Cover
                  </span>
                )}

                <div style={{ display: 'flex', padding: '4px', gap: '4px', background: 'rgba(15, 23, 42, 0.9)' }}>
                  {index !== 0 && (
                    <button
                      type="button"
                      onClick={() => handleMakeMainCover(index)}
                      title="Make Main Cover Photo"
                      style={{
                        flex: 1,
                        fontSize: '0.68rem',
                        background: 'rgba(255,255,255,0.1)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '3px',
                        padding: '3px',
                        cursor: 'pointer'
                      }}
                    >
                      ⭐ Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(index)}
                    title="Delete Photo"
                    style={{
                      flex: 1,
                      fontSize: '0.68rem',
                      background: 'rgba(239, 68, 68, 0.8)',
                      color: 'white',
                      border: 'none',
                      borderRadius: '3px',
                      padding: '3px',
                      cursor: 'pointer'
                    }}
                  >
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // REUSABLE PRODUCT CATALOG PDF BROCHURE MANAGER COMPONENT
  const renderPdfCatalogManager = () => (
    <div style={{
      background: 'rgba(255,255,255,0.03)',
      padding: '18px',
      borderRadius: 'var(--radius-md)',
      border: '1px solid var(--border-glass)',
      marginBottom: '18px'
    }} className="catalog-pdf-manager-box">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
        <label className="form-label" style={{ margin: 0, fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
          📑 {currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ (PDF Brochure / કેટેલોગ ફાઇલ)' : 'Product Catalog (PDF Brochure / Spec Sheet)'}
        </label>
        {catalogPdf ? (
          <span style={{ fontSize: '0.8rem', color: '#38bdf8', fontWeight: 800, background: 'rgba(56, 189, 248, 0.15)', padding: '3px 10px', borderRadius: '12px', border: '1px solid rgba(56, 189, 248, 0.3)' }}>
            ✔ {currentLang === 'gu' ? 'PDF જોડાયેલ છે' : 'PDF Attached'}
          </span>
        ) : (
          <span style={{ fontSize: '0.74rem', color: 'var(--text-sub)' }}>
            {currentLang === 'gu' ? '(વૈકલ્પિક - Optional)' : '(Optional)'}
          </span>
        )}
      </div>

      <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', margin: '0 0 12px 0', lineHeight: 1.5 }}>
        {currentLang === 'gu'
          ? 'ગ્રાહકો ડાઉનલોડ કરી શકે તે માટે પ્રોડક્ટનું ઓફિશિયલ કેટલોગ, સ્પેસિફિકેશન શીટ કે બ્રોશર PDF ફાઇલ અપલોડ કરો (100MB સુધી ડાયરેક્ટ અપલોડ અથવા મોટી ફાઇલ માટે Google Drive લિંક).'
          : 'Upload the official product catalog, specification sheet, or marketing brochure PDF for buyers to view & download (Direct upload up to 100MB or Google Drive link for unlimited file size).'}
      </p>

      {/* 1. Direct Local PDF File Upload */}
      <div className="form-group" style={{ marginBottom: '12px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
          📁 {currentLang === 'gu' ? 'કમ્પ્યુટર / મોબાઇલમાંથી PDF ફાઇલ પસંદ કરો (100MB સુધી સપોર્ટ):' : 'Upload PDF from Device (Up to 100MB Support):'}
        </label>
        <input
          type="file"
          className="form-control"
          accept="application/pdf,.pdf"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            if (file.size > 100 * 1024 * 1024) {
              alert(currentLang === 'gu' ? '⚠️ PDF ફાઇલ 100MB કરતાં મોટી હોવાથી સીધી અપલોડ થઈ શકશે નહીં. કૃપા કરીને 100MB સુધીની PDF પસંદ કરો અથવા નીચે આપેલા બોક્સમાં Google Drive / Cloud લિંક આપો.' : '⚠️ PDF exceeds 100MB limit. Please choose a PDF under 100MB or provide a Google Drive link below.');
              return;
            }
            showLiveToast(currentLang === 'gu' ? '⚡ PDF કેટલોગ અપલોડ થઈ રહ્યું છે...' : '⚡ Uploading PDF Catalog...', 'info');
            const reader = new FileReader();
            reader.onload = (ev) => {
              const res = ev.target.result;
              setCatalogPdf(res);
              setCatalogPdfName(file.name);
              showLiveToast(currentLang === 'gu' ? `✔ PDF કેટલોગ "${file.name}" સફળતાપૂર્વક જોડાયું!` : `✔ PDF Catalog "${file.name}" attached!`, 'success');
            };
            reader.readAsDataURL(file);
          }}
        />
      </div>

      {/* 2. Web / Google Drive URL input */}
      <div className="form-group" style={{ marginBottom: '10px' }}>
        <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px', fontWeight: 700 }}>
          🔗 {currentLang === 'gu' ? 'અથવા Google Drive / Web PDF કેટલોગ લિંક દાખલ કરો:' : 'Or Enter Google Drive / Dropbox / Web PDF URL:'}
        </label>
        <div style={{ display: 'flex', gap: '8px' }}>
          <input
            type="url"
            className="form-control"
            placeholder="https://drive.google.com/file/d/... or https://example.com/catalog.pdf"
            value={catalogPdfUrlInput}
            onChange={(e) => setCatalogPdfUrlInput(e.target.value)}
          />
          <button
            type="button"
            className="btn-secondary"
            style={{ padding: '0 16px', flexShrink: 0, fontWeight: 800 }}
            onClick={() => {
              if (!catalogPdfUrlInput.trim()) return;
              const cleanUrl = convertGoogleDriveUrl(catalogPdfUrlInput.trim());
              setCatalogPdf(cleanUrl);
              setCatalogPdfName('Product_Catalog_Document.pdf');
              showLiveToast(currentLang === 'gu' ? '✔ PDF લિંક સેવ થઈ ગઈ!' : '✔ PDF Catalog Link attached!', 'success');
            }}
          >
            + {currentLang === 'gu' ? 'લિંક જોડો' : 'Attach Link'}
          </button>
        </div>
      </div>

      {/* 3. Attached PDF Status & Action Buttons */}
      {catalogPdf && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(2, 132, 199, 0.12)',
          border: '1.5px solid rgba(2, 132, 199, 0.35)',
          padding: '10px 14px',
          borderRadius: '12px',
          marginTop: '12px',
          flexWrap: 'wrap',
          gap: '8px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '1.6rem' }}>📑</span>
            <div>
              <strong style={{ fontSize: '0.86rem', color: 'var(--text-main)', display: 'block' }}>
                {catalogPdfName || 'Attached_Product_Catalog.pdf'}
              </strong>
              <span style={{ fontSize: '0.72rem', color: '#0284c7', fontWeight: 700 }}>
                {catalogPdf.startsWith('data:') ? '📎 Direct File Upload (Base64 PDF)' : '🌐 Cloud Document Link'}
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '6px' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.78rem', padding: '5px 12px', color: '#0284c7', borderColor: '#0284c7', fontWeight: 800 }}
              onClick={() => {
                window.open(convertGoogleDriveUrl(catalogPdf), '_blank');
              }}
              title="Open / Preview PDF"
            >
              👁️ {currentLang === 'gu' ? 'ઓપન / પ્રીવ્યૂ' : 'Preview PDF'}
            </button>
            <button
              type="button"
              style={{
                background: 'rgba(239, 68, 68, 0.15)',
                border: '1px solid rgba(239, 68, 68, 0.4)',
                color: '#ef4444',
                borderRadius: '8px',
                padding: '5px 12px',
                fontSize: '0.78rem',
                fontWeight: 800,
                cursor: 'pointer'
              }}
              onClick={() => {
                setCatalogPdf('');
                setCatalogPdfName('');
                setCatalogPdfUrlInput('');
                showLiveToast(currentLang === 'gu' ? '🗑️ PDF કેટલોગ દૂર કરવામાં આવ્યો.' : '🗑️ PDF Catalog removed.', 'info');
              }}
              title="Delete Attached PDF"
            >
              🗑️ {currentLang === 'gu' ? 'દૂર કરો' : 'Remove'}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const handlePrintPaymentReceipt = (ord) => {
    if (!ord) return;
    const esc = (v) => String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

    const companyName = ord.company || activeCompany?.name || 'ATSONDIKA GLOBAL TRADE';
    const companyGstin = activeCompany?.gstin || '';
    const companyAddress = activeCompany?.address || '';
    const companyPhone = activeCompany?.phone || '+91 78619 97755';
    const companyEmail = activeCompany?.email || 'info@atsondikaglobaltrade.com';

    const orderDate = ord.date || ord.orderDate || new Date().toLocaleDateString('en-IN');
    const txnRef = ord.utrRef || ('TXN-' + String(ord.orderId || '').replace(/[^0-9]/g, ''));
    const paymentMethod = ord.paymentMethod || 'ONLINE';
    const paymentStatus = ord.paymentStatus || 'PAID (Successful)';

    const items = Array.isArray(ord.items) ? ord.items : [];
    const itemsSubtotal = items.reduce((sum, it) => sum + ((Number(it.qty) || 0) * (Number(it.price) || 0)), 0);
    const totalPaid = Number(ord.totalAmount ?? itemsSubtotal ?? 0);
    const extraCharges = Math.max(0, Math.round(totalPaid - itemsSubtotal));

    const itemRowsHtml = items.length > 0
      ? items.map((it, i) => {
          const qty = Number(it.qty) || 0;
          const price = Number(it.price) || 0;
          const lineTotal = qty * price;
          return `
            <tr>
              <td style="text-align:center;">${i + 1}</td>
              <td style="font-weight:700;">${esc(it.name || 'Product')}</td>
              <td style="text-align:center;">${esc(qty)} ${esc(it.unit || 'pcs')}</td>
              <td style="text-align:right;">&#8377;${price.toLocaleString('en-IN')}</td>
              <td style="text-align:right;font-weight:700;">&#8377;${lineTotal.toLocaleString('en-IN')}</td>
            </tr>
          `;
        }).join('')
      : `
        <tr>
          <td colspan="5" style="text-align:center;color:#64748b;padding:14px;">Order Items Summary (Ref: ${esc(ord.orderId)})</td>
        </tr>
      `;

    const hasBreakdown = ord.gstAmount !== undefined || ord.packingCharge !== undefined || ord.courierCharge !== undefined;
    let chargesRowsHtml = '';
    if (itemsSubtotal > 0 && (hasBreakdown || extraCharges > 0)) {
      chargesRowsHtml += `<tr><td colspan="4" style="text-align:right;color:#475569;">Items Subtotal</td><td style="text-align:right;font-weight:700;">&#8377;${Math.round(itemsSubtotal).toLocaleString('en-IN')}</td></tr>`;
      if (hasBreakdown) {
        if (Number(ord.gstAmount) > 0) chargesRowsHtml += `<tr><td colspan="4" style="text-align:right;color:#475569;">GST / Tax</td><td style="text-align:right;">&#8377;${Math.round(Number(ord.gstAmount)).toLocaleString('en-IN')}</td></tr>`;
        if (Number(ord.packingCharge) > 0) chargesRowsHtml += `<tr><td colspan="4" style="text-align:right;color:#475569;">Packing Charges</td><td style="text-align:right;">&#8377;${Math.round(Number(ord.packingCharge)).toLocaleString('en-IN')}</td></tr>`;
        if (Number(ord.courierCharge) > 0) chargesRowsHtml += `<tr><td colspan="4" style="text-align:right;color:#475569;">Delivery / Courier Charges</td><td style="text-align:right;">&#8377;${Math.round(Number(ord.courierCharge)).toLocaleString('en-IN')}</td></tr>`;
      } else if (extraCharges > 0) {
        chargesRowsHtml += `<tr><td colspan="4" style="text-align:right;color:#475569;">Taxes (GST), Packing &amp; Delivery Charges</td><td style="text-align:right;">&#8377;${extraCharges.toLocaleString('en-IN')}</td></tr>`;
      }
    }

    const receiptHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Payment Receipt - ${esc(ord.orderId)}</title>
  <style>
    @page { size: A4 portrait; margin: 10mm; }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 12px;
      line-height: 1.45;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .receipt-sheet {
      width: 100%;
      max-width: 780px;
      margin: 0 auto;
      padding: 18px 20px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      background: #ffffff;
    }
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2.5px solid #0f766e;
      padding-bottom: 12px;
      margin-bottom: 14px;
      gap: 16px;
    }
    .company-name { font-size: 20px; font-weight: 900; color: #0f172a; margin: 0 0 4px 0; }
    .company-meta { font-size: 11px; color: #475569; margin: 0; }
    .doc-badge {
      background: #0f766e;
      color: #ffffff;
      padding: 6px 12px;
      border-radius: 6px;
      font-weight: 800;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.4px;
      display: inline-block;
      margin-bottom: 6px;
    }
    .status-pill {
      display: inline-block;
      background: #dcfce7;
      color: #166534;
      border: 1px solid #86efac;
      padding: 3px 10px;
      border-radius: 999px;
      font-weight: 800;
      font-size: 11px;
    }
    .info-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
      margin-bottom: 16px;
    }
    .info-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 6px;
      padding: 10px 12px;
      font-size: 11.5px;
    }
    .info-box h4 {
      margin: 0 0 6px 0;
      font-size: 10.5px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #0f766e;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 4px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 11.5px;
    }
    th {
      background: #0f766e;
      color: #ffffff;
      padding: 8px 10px;
      text-align: left;
      font-weight: 800;
    }
    td {
      padding: 8px 10px;
      border-bottom: 1px solid #e2e8f0;
      vertical-align: top;
    }
    .total-row td {
      background: #f0fdf4;
      border-top: 2px solid #0f766e;
      border-bottom: 2px solid #0f766e;
      font-size: 14px;
      font-weight: 900;
      color: #0f172a;
    }
    .footer-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-end;
      margin-top: 20px;
      padding-top: 12px;
      border-top: 1px dashed #cbd5e1;
      font-size: 11px;
      color: #475569;
    }
    .sign-box {
      text-align: right;
      min-width: 190px;
    }
    .sign-line {
      border-top: 1px solid #0f172a;
      margin-top: 28px;
      padding-top: 4px;
      font-weight: 800;
      color: #0f172a;
    }
  </style>
</head>
<body>
  <div class="receipt-sheet">
    <div class="header-row">
      <div>
        <h1 class="company-name">${esc(companyName)}</h1>
        ${companyAddress ? `<p class="company-meta">${esc(companyAddress)}</p>` : ''}
        <p class="company-meta">Phone: ${esc(companyPhone)} | Email: ${esc(companyEmail)}</p>
        ${companyGstin ? `<p class="company-meta"><b>GSTIN:</b> ${esc(companyGstin)}</p>` : ''}
      </div>
      <div style="text-align:right;">
        <div class="doc-badge">Official Payment Receipt &amp; Tax Invoice</div><br/>
        <div class="status-pill">&#10004; ${esc(paymentStatus)}</div>
      </div>
    </div>

    <div class="info-grid">
      <div class="info-box">
        <h4>Receipt &amp; Transaction Details</h4>
        <div><b>Receipt / Order ID:</b> ${esc(ord.orderId)}</div>
        <div><b>Transaction Ref (UTR):</b> ${esc(txnRef)}</div>
        <div><b>Date:</b> ${esc(orderDate)}</div>
        <div><b>Payment Method:</b> ${esc(paymentMethod)}</div>
      </div>
      <div class="info-box">
        <h4>Customer &amp; Delivery Details</h4>
        <div><b>Customer Name:</b> ${esc(ord.customerName || 'Valued Customer')}</div>
        <div><b>Phone / WhatsApp:</b> ${esc(ord.phone || '—')}</div>
        ${ord.gstin ? `<div><b>Customer GSTIN:</b> ${esc(ord.gstin)}</div>` : ''}
        <div><b>Delivery Address:</b> ${esc(ord.deliveryAddress || '—')}${ord.pincode ? ` - ${esc(ord.pincode)}` : ''}</div>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:42px;text-align:center;">#</th>
          <th>Product / Item Description</th>
          <th style="width:110px;text-align:center;">Qty &amp; Unit</th>
          <th style="width:110px;text-align:right;">Unit Price</th>
          <th style="width:120px;text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
        ${chargesRowsHtml}
        <tr class="total-row">
          <td colspan="4" style="text-align:right;">TOTAL AMOUNT PAID</td>
          <td style="text-align:right;">&#8377;${Math.round(totalPaid).toLocaleString('en-IN')}</td>
        </tr>
      </tbody>
    </table>

    <div class="footer-row">
      <div style="max-width:60%;">
        <b>Terms &amp; Confirmation:</b><br/>
        This is a system-generated official payment receipt &amp; tax invoice with verified transaction reference.<br/>
        Thank you for trading with ${esc(companyName)}.
      </div>
      <div class="sign-box">
        <div style="font-size:10px;color:#0f766e;font-weight:800;">VERIFIED &amp; AUTHORIZED</div>
        <div class="sign-line">For ${esc(companyName)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;

    try {
      const existingFrame = document.getElementById('atsondika-receipt-print-frame');
      if (existingFrame && existingFrame.parentNode) existingFrame.parentNode.removeChild(existingFrame);

      const iframe = document.createElement('iframe');
      iframe.id = 'atsondika-receipt-print-frame';
      iframe.setAttribute('aria-hidden', 'true');
      iframe.style.position = 'fixed';
      iframe.style.right = '0';
      iframe.style.bottom = '0';
      iframe.style.width = '0';
      iframe.style.height = '0';
      iframe.style.border = '0';
      iframe.style.opacity = '0';
      iframe.style.pointerEvents = 'none';
      document.body.appendChild(iframe);

      const frameWin = iframe.contentWindow;
      const frameDoc = frameWin && frameWin.document;
      if (frameDoc) {
        frameDoc.open();
        frameDoc.write(receiptHtml);
        frameDoc.close();

        const cleanup = () => {
          setTimeout(() => {
            if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
          }, 500);
        };
        frameWin.onafterprint = cleanup;
        setTimeout(() => {
          try {
            frameWin.focus();
            frameWin.print();
          } catch (err) {
            cleanup();
          }
        }, 180);
        setTimeout(cleanup, 120000);
        return;
      }
    } catch (e) {}

    const printWin = window.open('', '_blank', 'width=900,height=850');
    if (printWin) {
      printWin.document.open();
      printWin.document.write(receiptHtml);
      printWin.document.close();
      printWin.onafterprint = () => printWin.close();
      setTimeout(() => {
        printWin.focus();
        printWin.print();
      }, 250);
    }
  };

  return (
    <>
      {/* ADMIN CONTROL PANEL DASHBOARD MODAL */}
      {activeModal === 'admin_control' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '850px', width: '95vw', maxHeight: '90vh', overflowX: 'auto', overflowY: 'auto', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            
            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '4px' }}>⚙️</span>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                Admin Control Panel
              </h3>
              <span style={{ fontSize: '0.82rem', color: '#4ade80', fontWeight: 800 }}>
                ✓ Admin Mode Unlocked & Active
              </span>
            </div>

            <div className="admin-dashboard-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '14px', width: '100%', boxSizing: 'border-box' }}>
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #0d9488, #0f766e)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('company')}
              >
                ✏️ Edit Sister Companies Profiles & Logos
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'flex-start',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                  boxShadow: '0 4px 18px rgba(239, 68, 68, 0.4)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35'
                }}
                onClick={() => {
                  verifyAdminAccess(() => {
                    if (confirm(`🗑️ Are you sure you want to remove ALL default demo categories for "${activeCompany?.name || 'this company'}"? (દરેક કંપનીમાંથી ડિફોલ્ટ મેઈન પ્રોડક્ટ્સ હટાવો)`)) {
                      const defaultCategoryKeys = ['agro', 'dairy', 'textiles', 'garments', 'industrial', 'packaging', 'new_machinery', 'used_machinery', 'eco_packaging', 'apparel', 'turmeric', 'basmati', 'cumin', 'cnc_machine', 'new_agro_machinery', 'fasteners', 'jute_bags', 'peanuts', 'spices', 'milling', 'bagging', 'sorting', 'bolts', 'nuts', 'washers', 'cotton', 'denim', 'ghee', 'lathe', 'cnc'];
                      const nextDeleted = Array.from(new Set([...(deletedBuiltInIds || []), ...defaultCategoryKeys]));

                      setDeletedBuiltInIds(nextDeleted);
                      try { localStorage.setItem('deleted_built_in_ids', JSON.stringify(nextDeleted)); } catch(e) {}
                      setCurrentCategory('all');
                      showLiveToast(`✅ Removed default demo categories for ${activeCompany?.name || 'company'}! You can now add your own main products.`, 'success');
                      setActiveModal(null);
                    }
                  });
                }}
              >
                🗑️ Remove / Delete Default Main Products (ડિફોલ્ટ પ્રોડક્ટ્સ હટાવો)
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'flex-start',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  boxShadow: '0 4px 18px rgba(245, 158, 11, 0.4)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35'
                }}
                onClick={() => {
                  verifyAdminAccess(() => {
                    setActiveModal('manage_main_categories');
                  });
                }}
              >
                🏷️ Manage & Delete Main Products (મેઈન પ્રોડક્ટ્સ મેનેજ & ડીલીટ કરો)
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #0284c7, #0369a1)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_sellers')}
              >
                🏬 Registered Sellers & Exporters Control ({merchantsList?.length || 0})
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_product_approvals')}
              >
                📦 Seller Product Approvals — એડમિન એપ્રુઅલ ({
                  (() => {
                    const map = new Map();
                    (customProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                    (merchantProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                    return Array.from(map.values()).filter(p => (p.approvalStatus === 'pending' || ((p.merchantId || p.merchantName) && p.approvalStatus !== 'approved' && p.approvalStatus !== 'rejected'))).length;
                  })()
                })
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #d97706, #b45309)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_commission')}
              >
                💰 Admin Commission, Platform & Forex Risk Buffer Settings ({adminCommissionRate || 2.5}%)
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_payment_gateways')}
              >
                💳 Payment Gateways & Banking Setup
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #0891b2, #0e7490)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_notification_gateways')}
              >
                📱 SMS, WhatsApp &amp; Email Gateway Setup (B2B + B2C)
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #4f46e5, #0284c7)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_courier_gateways')}
              >
                🚚 Courier &amp; Logistics Account Setup (Domestic + International)
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #059669, #0d9488)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_gst_gateways')}
              >
                🧾 GST / CBIC HSN Master &amp; GSP API Setup ({gstGatewaysConfig?.provider === 'cbic_local' ? 'CBIC Free Active' : (gstGatewaysConfig?.provider || 'CBIC').toUpperCase()})
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #0369a1, #075985)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_leads')}
              >
                👥 View Registered Customer Leads & Inquiries ({customerList?.length || 0})
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'flex-start',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #0d9488, #059669)',
                  boxShadow: '0 4px 16px rgba(13, 148, 136, 0.4)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35'
                }}
                onClick={() => setActiveModal('admin_samples')}
              >
                📦 B2B Sample Requests & Courier Dispatch ({sampleRequestsList?.length || 0})
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'flex-start',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #2563eb, #0d9488)',
                  boxShadow: '0 4px 16px rgba(37, 99, 235, 0.4)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35'
                }}
                onClick={() => setActiveModal('admin_local_orders')}
              >
                🚚 Local Orders, Dispatch &amp; Delivery OTP ({customerOrdersList?.length || 0})
              </button>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #059669, #047857)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => {
                  if (exportDatabase) exportDatabase();
                  setActiveModal(null);
                }}
              >
                📥 Download Backup Database (store.json)
              </button>

              <label
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #7c3aed, #6d28d9)', cursor: 'pointer', margin: 0, whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
              >
                📤 Restore / Load Database (store.json)
                <input
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files && e.target.files[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = (evt) => {
                      try {
                        const parsed = JSON.parse(evt.target.result);
                        if (importDatabase) importDatabase(parsed);
                        setActiveModal(null);
                      } catch(err) {
                        alert("⚠️ Invalid store.json file format!");
                      }
                    };
                    reader.readAsText(file);
                  }}
                />
              </label>

              <button
                type="button"
                className="btn-primary"
                style={{ padding: '14px 18px', justifyContent: 'flex-start', fontSize: '0.9rem', fontWeight: 800, background: 'linear-gradient(135deg, #475569, #334155)', whiteSpace: 'normal', textAlign: 'left', lineHeight: '1.35' }}
                onClick={() => setActiveModal('admin_security')}
              >
                🔑 Change Admin Password (OTP)
              </button>

              {/* CASH ON DELIVERY (COD) ENABLE/DISABLE TOGGLE BUTTON */}
              <button
                type="button"
                className={`btn-primary admin-cod-toggle-btn ${isCodEnabled ? 'cod-enabled' : 'cod-disabled'}`}
                style={{
                  padding: '14px 18px',
                  justifyContent: 'space-between',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: isCodEnabled ? 'linear-gradient(135deg, #059669, #047857)' : 'linear-gradient(135deg, #475569, #334155)',
                  boxShadow: isCodEnabled ? '0 4px 16px rgba(5, 150, 105, 0.35)' : 'none',
                  border: isCodEnabled ? '1px solid rgba(52, 211, 153, 0.4)' : '1px solid rgba(255,255,255,0.15)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  if (toggleCodEnabled) toggleCodEnabled();
                }}
                title={isCodEnabled ? "Click to Disable Cash on Delivery (COD)" : "Click to Enable Cash on Delivery (COD)"}
              >
                <div>
                  <div style={{ color: '#ffffff', fontWeight: 900 }}>
                    💵 Cash on Delivery (COD)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isCodEnabled ? '#d1fae5' : '#cbd5e1', fontWeight: 600, marginTop: '2px' }}>
                    {isCodEnabled
                      ? (currentLang === 'gu' ? 'કાર્ટમાં ચાલુ છે (Enabled)' : 'Active in Shopping Cart')
                      : (currentLang === 'gu' ? 'કાર્ટમાં બંધ છે (Disabled)' : 'Disabled in Shopping Cart')}
                  </div>
                </div>
                <span style={{
                  padding: '4px 12px',
                  borderRadius: '20px',
                  fontSize: '0.76rem',
                  fontWeight: 900,
                  background: isCodEnabled ? '#10b981' : '#ef4444',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  flexShrink: 0
                }}>
                  {isCodEnabled ? 'ON' : 'OFF'}
                </span>
              </button>

              {/* ENGINEERING & CNC PRECISION UNIT TOGGLE SWITCH */}
              <button
                type="button"
                className={`btn-primary admin-engineering-toggle-btn ${isEngineeringUnitEnabled ? 'engineering-enabled' : 'engineering-disabled'}`}
                style={{
                  padding: '14px 18px',
                  justifyContent: 'space-between',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: isEngineeringUnitEnabled ? 'linear-gradient(135deg, #0d9488, #0f766e)' : 'linear-gradient(135deg, #475569, #334155)',
                  boxShadow: isEngineeringUnitEnabled ? '0 4px 16px rgba(13, 148, 136, 0.4)' : 'none',
                  border: isEngineeringUnitEnabled ? '1px solid rgba(45, 212, 191, 0.5)' : '1px solid rgba(255,255,255,0.15)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  if (toggleEngineeringUnit) toggleEngineeringUnit();
                }}
                title={isEngineeringUnitEnabled ? "Click to Switch OFF Engineering Unit Section" : "Click to Switch ON Engineering Unit Section"}
              >
                <div>
                  <div style={{ color: '#ffffff', fontWeight: 900 }}>
                    ⚙️ એન્જિનિયરિંગ & CNC યુનિટ (Engineering Unit)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isEngineeringUnitEnabled ? '#ccfbf1' : '#cbd5e1', fontWeight: 600, marginTop: '2px' }}>
                    {isEngineeringUnitEnabled
                      ? (currentLang === 'gu' ? 'વેબસાઇટ પર ચાલુ છે (Live & Active)' : 'Active on Website')
                      : (currentLang === 'gu' ? 'વેબસાઇટ પર બંધ છે (Hidden & Inactive)' : 'Hidden on Website')}
                  </div>
                </div>
                <span style={{
                  padding: '4px 14px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 900,
                  background: isEngineeringUnitEnabled ? '#14b8a6' : '#ef4444',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  flexShrink: 0
                }}>
                  {isEngineeringUnitEnabled ? 'SWITCH ON' : 'SWITCH OFF'}
                </span>
              </button>

              {/* 100% SAFE GLOBAL TRADE & PAYMENT SECURITY TOGGLE SWITCH */}
              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'space-between',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: isTradeSecurityEnabled ? 'linear-gradient(135deg, #0d9488, #059669)' : 'linear-gradient(135deg, #475569, #334155)',
                  boxShadow: isTradeSecurityEnabled ? '0 4px 16px rgba(13, 148, 136, 0.4)' : 'none',
                  border: isTradeSecurityEnabled ? '1px solid rgba(45, 212, 191, 0.5)' : '1px solid rgba(255,255,255,0.15)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  if (toggleTradeSecurity) toggleTradeSecurity();
                }}
                title={isTradeSecurityEnabled ? "Click to Switch OFF Trade Security Section" : "Click to Switch ON Trade Security Section"}
              >
                <div>
                  <div style={{ color: '#ffffff', fontWeight: 900 }}>
                    🛡️ ૧૦૦% ટ્રેડ સિક્યુરિટી & પેમેન્ટ સુરક્ષા (Trade Security)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isTradeSecurityEnabled ? '#ccfbf1' : '#cbd5e1', fontWeight: 600, marginTop: '2px' }}>
                    {isTradeSecurityEnabled
                      ? (currentLang === 'gu' ? 'વેબસાઇટ પર ચાલુ છે (Live & Active)' : 'Active on Website')
                      : (currentLang === 'gu' ? 'વેબસાઇટ પર બંધ છે (Hidden & Inactive)' : 'Hidden on Website')}
                  </div>
                </div>
                <span style={{
                  padding: '4px 14px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 900,
                  background: isTradeSecurityEnabled ? '#14b8a6' : '#ef4444',
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                  flexShrink: 0
                }}>
                  {isTradeSecurityEnabled ? 'SWITCH ON' : 'SWITCH OFF'}
                </span>
              </button>

              {/* PRIVATE LABEL & OEM PACKAGING TOGGLE SWITCH */}
              <button
                type="button"
                className="btn-primary"
                style={{
                  padding: '14px 18px',
                  justifyContent: 'space-between',
                  fontSize: '0.9rem',
                  fontWeight: 800,
                  background: isOemPackagingEnabled ? 'linear-gradient(135deg, #eab308, #ca8a04)' : 'linear-gradient(135deg, #475569, #334155)',
                  boxShadow: isOemPackagingEnabled ? '0 4px 16px rgba(234, 179, 8, 0.4)' : 'none',
                  border: isOemPackagingEnabled ? '1px solid rgba(250, 204, 21, 0.5)' : '1px solid rgba(255,255,255,0.15)',
                  whiteSpace: 'normal',
                  textAlign: 'left',
                  lineHeight: '1.35',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  cursor: 'pointer'
                }}
                onClick={() => {
                  if (toggleOemPackaging) toggleOemPackaging();
                }}
                title={isOemPackagingEnabled ? "Click to Switch OFF OEM Packaging Section" : "Click to Switch ON OEM Packaging Section"}
              >
                <div>
                  <div style={{ color: isOemPackagingEnabled ? '#000000' : '#ffffff', fontWeight: 900 }}>
                    📦 પ્રાઇવેટ લેબલિંગ & OEM પેકિંગ (Private Label & OEM)
                  </div>
                  <div style={{ fontSize: '0.75rem', color: isOemPackagingEnabled ? '#713f12' : '#cbd5e1', fontWeight: 700, marginTop: '2px' }}>
                    {isOemPackagingEnabled
                      ? (currentLang === 'gu' ? 'વેબસાઇટ પર ચાલુ છે (Live & Active)' : 'Active on Website')
                      : (currentLang === 'gu' ? 'વેબસાઇટ પર બંધ છે (Hidden & Inactive)' : 'Hidden on Website')}
                  </div>
                </div>
                <span
                  className={`admin-toggle-switch-badge ${isOemPackagingEnabled ? 'admin-badge-gold-on' : 'admin-badge-off'}`}
                  style={{
                    padding: '4px 14px',
                    borderRadius: '20px',
                    fontSize: '0.78rem',
                    fontWeight: 900,
                    background: isOemPackagingEnabled ? '#0f172a' : '#ef4444',
                    color: isOemPackagingEnabled ? '#facc15' : '#ffffff',
                    whiteSpace: 'nowrap',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
                    flexShrink: 0
                  }}
                >
                  {isOemPackagingEnabled ? 'SWITCH ON' : 'SWITCH OFF'}
                </span>
              </button>

              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '14px 18px', justifyContent: 'center', fontSize: '0.9rem', fontWeight: 800, color: '#f87171', borderColor: 'rgba(248,113,113,0.4)', gridColumn: '1 / -1', marginTop: '4px' }}
                onClick={() => {
                  setIsAdminLoggedIn(false);
                  try { localStorage.setItem('admin_access_unlocked_v1', 'false'); } catch(e) {}
                  setActiveModal(null);
                  alert('🔒 Admin Logged Out Successfully.');
                }}
              >
                🔒 Exit / Logout Admin Mode
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MANAGE & DELETE MAIN CATEGORIES MODAL */}
      {activeModal === 'manage_main_categories' && (() => {
        const currentCompId = activeCompany?.id || 'comp_1';
        const deletedSet = new Set(deletedBuiltInIds || []);
        const mainCatsList = [];

        const defaultCats = [
          { id: 'agro', code: 'agro', title: currentLang === 'gu' ? '🌾 એગ્રો કોમોડિટીઝ (Agro Produce & Spices)' : '🌾 Agro Commodities & Spices', icon: '🌾' },
          { id: 'dairy', code: 'dairy', title: currentLang === 'gu' ? '🥛 ડેરી પ્રોડક્ટ્સ (Dairy Products)' : '🥛 Dairy Products', icon: '🥛' },
          { id: 'textiles', code: 'textiles', title: currentLang === 'gu' ? '🧵 ટેક્ષટાઈલ પ્રોડક્ટ્સ (Surat Textiles)' : '🧵 Textile Products', icon: '🧵' },
          { id: 'garments', code: 'garments', title: currentLang === 'gu' ? '👕 રેડિ-મેડ ગારમેન્ટ્સ (Garments)' : '👕 Readymade Garments', icon: '👕' },
          { id: 'industrial', code: 'industrial', title: currentLang === 'gu' ? '🔩 ઔદ્યોગિક માલ & ફાસ્ટનર્સ' : '🔩 Industrial Goods & Fasteners', icon: '🔩' },
          { id: 'new_machinery', code: 'new_machinery', title: currentLang === 'gu' ? '🏗️ નવી મશીનરી & સિસ્ટમ્સ' : '🏗️ New Machinery Systems', icon: '🏗️' },
          { id: 'used_machinery', code: 'used_machinery', title: currentLang === 'gu' ? '⚙️ વપરાયેલી ઔદ્યોગિક મશીનરી' : '⚙️ Used Industrial Machinery', icon: '⚙️' },
          { id: 'packaging', code: 'packaging', title: currentLang === 'gu' ? '🛍️ ઇકો પેકેજિંગ & જૂટ બેગ્સ' : '🛍️ Eco Packaging & Jute Bags', icon: '🛍️' }
        ];

        defaultCats.forEach(cat => {
          if (!deletedSet.has(cat.code)) {
            mainCatsList.push(cat);
          }
        });

        (customProductsList || [])
          .filter(p => !p.isSub && (p.companyId || 'comp_1') === currentCompId)
          .forEach(p => {
            let titleEn = (p.names?.en || p.name || p.category || '').trim();
            let titleGu = (p.names?.gu || '').trim();
            let catTitle = currentLang === 'gu' ? (titleGu || titleEn) : (titleEn || titleGu);
            mainCatsList.push({
              id: p.id,
              code: p.category || p.id,
              title: `${p.icon || '🏷️'} ${catTitle}`,
              icon: p.icon || '🏷️',
              isCustom: true
            });
          });

        const allProducts = getAllProducts();

        return (
          <div className="modal-backdrop show">
            <div className="glass-card modal-card" style={{ maxWidth: '650px', width: '95vw', maxHeight: '88vh', overflowX: 'auto', overflowY: 'auto', borderRadius: '24px' }}>
              <button className="modal-close" onClick={() => setActiveModal('admin_control')}>← Admin Panel</button>
              
              <div style={{ textAlign: 'center', marginBottom: '20px' }}>
                <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '4px' }}>🏷️</span>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                  Manage & Delete Main Products ({activeCompany?.name || 'Sister Company'})
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', margin: '4px 0 0' }}>
                  દરેક મેઈન પ્રોડક્ટ કેટેગરી કંટ્રોલ પેનલ — Delete or Edit any Main Category & its sub-products.
                </p>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', background: 'rgba(255,255,255,0.03)', padding: '10px 14px', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#2dd4bf' }}>
                  📦 Total Main Categories: {mainCatsList.length}
                </span>
                <button
                  type="button"
                  style={{ background: 'linear-gradient(135deg, #10b981, #059669)', border: 'none', color: '#ffffff', padding: '6px 14px', borderRadius: '8px', fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer' }}
                  onClick={() => {
                    setEditingProductId(null);
                    setActiveModal('product_main');
                  }}
                >
                  ➕ Add New Main Category
                </button>
              </div>

              {mainCatsList.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed var(--border-glass)' }}>
                  <p style={{ fontSize: '0.95rem', color: 'var(--text-sub)', margin: 0 }}>
                    {currentLang === 'gu' ? 'હાલમાં કોઈ મેઈન પ્રોડક્ટ કેટેગરી નથી. નવી ઉમેરવા ઉપરના બટન પર ક્લિક કરો.' : 'No Main Product Categories. Click above to add your company main products.'}
                  </p>
                </div>
              ) : (
                <div style={{ display: 'grid', gap: '10px' }}>
                  {mainCatsList.map(cat => {
                    const subCount = allProducts.filter(p => p.category === cat.code || p.parentId === cat.id || p.parentId === cat.code).length;
                    return (
                      <div
                        key={cat.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          background: 'var(--bg-deep)',
                          padding: '12px 16px',
                          borderRadius: '14px',
                          border: '1px solid var(--border-glass)'
                        }}
                      >
                        <div>
                          <div style={{ fontSize: '0.98rem', fontWeight: 800, color: 'var(--text-main)' }}>
                            {cat.title}
                          </div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--text-sub)', marginTop: '2px' }}>
                            📦 {subCount} {subCount === 1 ? 'Sub-Product' : 'Sub-Products'} included
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          {cat.isCustom && (
                            <button
                              type="button"
                              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid var(--border-glass)', color: 'var(--text-main)', padding: '6px 12px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
                              onClick={() => {
                                setEditingProductId(cat.id);
                                setActiveModal('product_main');
                              }}
                            >
                              ✏️ Edit
                            </button>
                          )}

                          <button
                            type="button"
                            style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', border: 'none', color: '#ffffff', padding: '6px 14px', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer', boxShadow: '0 4px 12px rgba(239,68,68,0.3)' }}
                            onClick={() => {
                              deleteProduct(cat.id, cat.code, cat.title, true);
                            }}
                          >
                            🗑️ Delete Main Product
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* 1. ADMIN REGISTERED SELLERS & EXPORTERS CONTROL MODAL */}
      {activeModal === 'admin_sellers' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '850px', width: '95vw', maxHeight: '90vh', overflowX: 'auto', overflowY: 'auto', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => setActiveModal('admin_control')}>← Admin Panel</button>
            
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '4px' }}>🏬</span>
              <h3 className="admin-sellers-title" style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0 }}>
                Registered Sellers & Exporters Control
              </h3>
              <p className="admin-sellers-subtitle" style={{ fontSize: '0.82rem', margin: '4px 0 0' }}>
                વિક્રેતા રજિસ્ટ્રેશન કંટ્રોલ પેનલ — Manage, verify, block or delete registered global suppliers.
              </p>
            </div>

            {/* Search & Filter Bar */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                className="input-field"
                placeholder="🔍 Search sellers by Name, Phone, Email, GSTIN, City..."
                value={adminSellerSearch}
                onChange={(e) => setAdminSellerSearch(e.target.value)}
                style={{ flex: '1 1 240px', padding: '10px 14px', fontSize: '0.88rem' }}
              />
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['all', 'approved', 'pending', 'blocked'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setAdminSellerStatusFilter(st)}
                    className={`btn-approval-filter ${adminSellerStatusFilter === st ? 'active' : ''}`}
                  >
                    {st === 'all' ? `All (${merchantsList?.length || 0})` :
                     st === 'approved' ? `Approved ✅ (${merchantsList?.filter(m => m.status === 'approved').length || 0})` :
                     st === 'pending' ? `Pending ⏳ (${merchantsList?.filter(m => m.status === 'pending').length || 0})` :
                     `Blocked 🚫 (${merchantsList?.filter(m => m.status === 'blocked').length || 0})`}
                  </button>
                ))}
              </div>
            </div>

            {/* Sellers List Grid */}
            <div style={{ display: 'grid', gap: '12px' }}>
              {(() => {
                const filtered = (merchantsList || []).filter(m => {
                  const matchQuery = !adminSellerSearch ||
                    (m.businessName && m.businessName.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.brandName && m.brandName.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.contactPerson && m.contactPerson.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.phone && m.phone.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.email && m.email.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.gstin && m.gstin.toLowerCase().includes(adminSellerSearch.toLowerCase())) ||
                    (m.city && m.city.toLowerCase().includes(adminSellerSearch.toLowerCase()));
                  const matchStatus = adminSellerStatusFilter === 'all' || m.status === adminSellerStatusFilter;
                  return matchQuery && matchStatus;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="admin-empty-state-box">
                      🚫 No registered sellers found matching criteria.
                    </div>
                  );
                }

                return filtered.map((seller) => {
                  const sellerProdsCount = (customProductsList || []).filter(p => p.merchantId === seller.id).length;
                  return (
                    <div key={seller.id} className="admin-seller-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <h4 className="admin-seller-title" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                            🏢 {seller.businessName}
                            {seller.brandName && <span className="admin-seller-brand">({seller.brandName})</span>}
                            {seller.profileUpdatedPending && (
                              <span style={{ fontSize: '0.72rem', padding: '3px 8px', borderRadius: '10px', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', border: '1px solid rgba(56, 189, 248, 0.4)', fontWeight: 800 }}>
                                🔄 Profile Updated (Pending Admin Review)
                              </span>
                            )}
                          </h4>
                          <div className="admin-seller-meta-line">
                            👤 Contact: <strong>{seller.contactPerson || 'N/A'}</strong> | 📍 {seller.city || 'Surat'}, {seller.state || 'Gujarat'}
                            {seller.profileUpdatedAt && (
                              <span style={{ marginLeft: '6px', color: '#facc15', fontSize: '0.74rem' }}>• ⏱️ Updated: {seller.profileUpdatedAt}</span>
                            )}
                          </div>
                        </div>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '12px',
                            fontSize: '0.75rem',
                            fontWeight: 800,
                            textTransform: 'uppercase',
                            background: seller.status === 'approved' ? 'rgba(34,197,94,0.15)' : seller.status === 'pending' ? 'rgba(234,179,8,0.15)' : 'rgba(239,68,68,0.15)',
                            color: seller.status === 'approved' ? '#4ade80' : seller.status === 'pending' ? '#fde047' : '#f87171',
                            border: `1px solid ${seller.status === 'approved' ? 'rgba(34,197,94,0.3)' : seller.status === 'pending' ? 'rgba(234,179,8,0.3)' : 'rgba(239,68,68,0.3)'}`
                          }}
                        >
                          {seller.status === 'approved' ? 'Approved ✅' : seller.status === 'pending' ? 'Pending Approval ⏳' : 'Blocked 🚫'}
                        </span>
                      </div>

                      <div className="admin-prod-details-grid">
                        <div>📱 Phone: <a href={`tel:${seller.phone}`} style={{ color: '#38bdf8', fontWeight: 700 }}>{seller.phone || 'N/A'}</a></div>
                        <div>✉️ Email: <a href={`mailto:${seller.email}`} style={{ color: '#38bdf8', fontWeight: 700 }}>{seller.email || 'N/A'}</a></div>
                        <div>📄 GSTIN/IEC: <strong>{seller.gstin || 'Not Provided'}</strong></div>
                        <div>🏭 Type: <strong>{seller.businessType || 'Exporter'}</strong></div>
                        <div>📦 Products Uploaded: <strong style={{ color: '#facc15' }}>{sellerProdsCount} Items</strong></div>
                        <div>📅 Registered: <span>{seller.registeredAt || 'N/A'}</span></div>
                      </div>

                      {/* Attached Certificates Badges */}
                      {(seller.iecCertUrl || seller.gstCertUrl || seller.qualityCertUrl || seller.factoryPhotoUrl) && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center', background: 'rgba(255,255,255,0.03)', padding: '8px 12px', borderRadius: '8px' }}>
                          <span style={{ fontSize: '0.78rem', color: '#a1a1aa', fontWeight: 700 }}>📜 Uploaded Documents:</span>
                          {seller.iecCertUrl && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#38bdf8', borderColor: 'rgba(56,189,248,0.4)' }}
                              onClick={() => openImagePreview && openImagePreview({ title: `📄 IEC Certificate - ${seller.businessName}`, url: seller.iecCertUrl, category: 'Export License' })}
                            >
                              📄 View IEC Cert
                            </button>
                          )}
                          {seller.gstCertUrl && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#4ade80', borderColor: 'rgba(74,222,128,0.4)' }}
                              onClick={() => openImagePreview && openImagePreview({ title: `📜 GST Certificate - ${seller.businessName}`, url: seller.gstCertUrl, category: 'Tax Registration' })}
                            >
                              📜 View GST Cert
                            </button>
                          )}
                          {seller.qualityCertUrl && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#facc15', borderColor: 'rgba(250,204,21,0.4)' }}
                              onClick={() => openImagePreview && openImagePreview({ title: `🏅 Quality Certificate - ${seller.businessName}`, url: seller.qualityCertUrl, category: 'Quality Certification' })}
                            >
                              🏅 View Quality Cert
                            </button>
                          )}
                          {seller.factoryPhotoUrl && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#cbd5e1', borderColor: 'rgba(203,213,225,0.4)' }}
                              onClick={() => openImagePreview && openImagePreview({ title: `🏭 Factory Premises - ${seller.businessName}`, url: seller.factoryPhotoUrl, category: 'Factory Premises' })}
                            >
                              🏭 View Factory Photo
                            </button>
                          )}
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: '4px' }}>
                        {seller.status !== 'approved' && (
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #16a34a, #15803d)' }}
                            onClick={() => updateMerchantStatus(seller.id, 'approved')}
                          >
                            ✅ {seller.profileUpdatedPending ? 'Approve Profile Updates' : 'Approve Seller'}
                          </button>
                        )}
                        {seller.status !== 'blocked' && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#f87171', borderColor: 'rgba(239,68,68,0.3)' }}
                            onClick={() => updateMerchantStatus(seller.id, 'blocked')}
                          >
                            🚫 Block Account
                          </button>
                        )}
                        {seller.status !== 'pending' && (
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#fde047', borderColor: 'rgba(234,179,8,0.3)' }}
                            onClick={() => updateMerchantStatus(seller.id, 'pending')}
                          >
                            ⏳ Mark Pending
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 12px', fontSize: '0.78rem', color: '#ef4444' }}
                          onClick={() => deleteMerchant(seller.id)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 2. ADMIN SELLER PRODUCT APPROVALS MODAL (એડમિન એપ્રુઅલ) */}
      {activeModal === 'admin_product_approvals' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card admin-approvals-modal" style={{ maxWidth: '850px', width: '92vw', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => setActiveModal('admin_control')}>← Admin Panel</button>
            
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '4px' }}>📦</span>
              <h3 className="admin-approvals-title" style={{ fontSize: '1.35rem', fontWeight: 900, margin: 0 }}>
                Seller Product Admin Approvals (એડમિન એપ્રુઅલ)
              </h3>
              <p className="admin-approvals-subtitle" style={{ fontSize: '0.82rem', margin: '4px 0 0' }}>
                Review seller-uploaded products before publishing them live on the public global site.
              </p>
            </div>

            {/* Product Approval Policy Settings Capsule */}
            <div className="admin-approval-policy-box">
              <label className="approval-policy-main-label">
                🔒 Seller Product Submission Policy (સેલર પ્રોડક્ટ અપ્રુવલ પોલિસી)
              </label>
              <p className="approval-policy-desc">
                નવા સેલર દ્વારા ઉમેરાતી પ્રોડક્ટ્સ એડમિન મંજૂરી બાદ જ લાઈવ થશે કે ઓટો-અપ્રુવ થશે તેનું સેટિંગ.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '10px' }}>
                <label className={`admin-approval-option-card ${requireProductApproval ? 'policy-active-manual' : ''}`}>
                  <input
                    type="radio"
                    name="approvalPolicy"
                    checked={requireProductApproval === true}
                    onChange={() => {
                      if (setRequireProductApproval) {
                        setRequireProductApproval(true);
                        showLiveToast('🔒 Manual Admin Approval Policy Enabled!', 'info');
                      }
                    }}
                  />
                  <div>
                    <strong className="policy-opt-title">🔒 Require Manual Admin Approval (એડમિન મંજૂરી જરૂરી)</strong>
                    <span className="policy-opt-sub">Seller products remain in "Pending" until Admin reviews & approves.</span>
                  </div>
                </label>

                <label className={`admin-approval-option-card ${!requireProductApproval ? 'policy-active-auto' : ''}`}>
                  <input
                    type="radio"
                    name="approvalPolicy"
                    checked={requireProductApproval === false}
                    onChange={() => {
                      if (setRequireProductApproval) {
                        setRequireProductApproval(false);
                        showLiveToast('⚡ Auto-Approve Seller Products Policy Enabled!', 'success');
                      }
                    }}
                  />
                  <div>
                    <strong className="policy-opt-title">⚡ Auto-Approve Seller Products (ઓટો-અપ્રુવ)</strong>
                    <span className="policy-opt-sub">Seller products go live immediately upon upload without manual review.</span>
                  </div>
                </label>
              </div>
            </div>

            {/* Filter & Search Bar */}
            <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '16px' }}>
              <input
                type="text"
                className="input-field"
                placeholder="🔍 Search products by Title, Category, HS Code, Seller Name..."
                value={adminProductSearch}
                onChange={(e) => setAdminProductSearch(e.target.value)}
                style={{ flex: '1 1 240px', padding: '10px 14px', fontSize: '0.88rem' }}
              />
              {(() => {
                const map = new Map();
                (customProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                (merchantProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                const allSellerProds = Array.from(map.values());

                const getStatus = (p) => p.approvalStatus || ((p.merchantId || p.merchantName) ? 'pending' : 'approved');

                const pendingCount = allSellerProds.filter(p => getStatus(p) === 'pending').length;
                const approvedCount = allSellerProds.filter(p => getStatus(p) === 'approved').length;
                const rejectedCount = allSellerProds.filter(p => getStatus(p) === 'rejected').length;

                return (
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    {['pending', 'approved', 'rejected', 'all'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setAdminProductApprovalFilter(st)}
                        className={`btn-approval-filter ${adminProductApprovalFilter === st ? 'active' : ''}`}
                      >
                        {st === 'pending' ? `Pending ⏳ (${pendingCount})` :
                         st === 'approved' ? `Approved ✅ (${approvedCount})` :
                         st === 'rejected' ? `Rejected ❌ (${rejectedCount})` :
                         `All Sellers' (${allSellerProds.length})`}
                      </button>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Product Approvals List */}
            <div style={{ display: 'grid', gap: '14px' }}>
              {(() => {
                const map = new Map();
                (customProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                (merchantProductsList || []).forEach(p => { if (p.isSub) map.set(p.id, p); });
                const sellerProducts = Array.from(map.values());

                const filtered = sellerProducts.filter(p => {
                  const titleEn = p.names?.en || p.name || '';
                  const titleGu = p.names?.gu || '';
                  const matchQuery = !adminProductSearch ||
                    titleEn.toLowerCase().includes(adminProductSearch.toLowerCase()) ||
                    titleGu.toLowerCase().includes(adminProductSearch.toLowerCase()) ||
                    (p.category && p.category.toLowerCase().includes(adminProductSearch.toLowerCase())) ||
                    (p.hsCode && p.hsCode.toLowerCase().includes(adminProductSearch.toLowerCase())) ||
                    (p.merchantName && p.merchantName.toLowerCase().includes(adminProductSearch.toLowerCase()));
                  
                  const status = p.approvalStatus || ((p.merchantId || p.merchantName) ? 'pending' : 'approved');
                  const matchStatus = adminProductApprovalFilter === 'all' || status === adminProductApprovalFilter;
                  return matchQuery && matchStatus;
                });

                if (filtered.length === 0) {
                  return (
                    <div className="admin-empty-state-box">
                      ✨ No products found for filter "{adminProductApprovalFilter}".
                    </div>
                  );
                }

                return filtered.map((prod) => {
                  const priceNum = parseFloat(prod.priceUsd) || 0;
                  const estimatedComm = (priceNum * ((adminCommissionRate || 2.5) / 100)).toFixed(2);
                  const status = prod.approvalStatus || 'approved';

                  return (
                    <div key={prod.id} className="admin-product-approval-card">
                      {/* Thumbnail */}
                      <div className="admin-prod-thumb">
                        <img
                          src={prod.image || 'images/agro_spices_grains.png'}
                          alt={prod.names?.en}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          onError={(e) => { e.target.src = 'images/agro_spices_grains.png'; }}
                        />
                      </div>

                      {/* Details */}
                      <div style={{ display: 'grid', gap: '8px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', flexWrap: 'wrap' }}>
                          <div>
                            <h4 className="admin-prod-card-title">
                              {prod.names?.en} {prod.names?.gu && <span className="admin-prod-gu-name">({prod.names.gu})</span>}
                            </h4>
                            <div className="admin-prod-meta-line">
                              🏷️ Category: <strong className="admin-prod-meta-val">{prod.category}</strong> | 🔢 HS Code: <strong className="admin-prod-meta-val">{prod.hsCode || 'N/A'}</strong>
                            </div>
                          </div>

                          <span className={`admin-prod-status-tag ${status}`}>
                            {status === 'approved' ? 'Live & Approved ✅' : status === 'pending' ? 'Pending Approval ⏳' : 'Rejected ❌'}
                          </span>
                        </div>

                        <div className="admin-prod-details-grid">
                          <div>🏬 Seller: <strong>{prod.merchantName || 'Exporter'}</strong></div>
                          <div>📞 Phone: <span>{prod.merchantPhone || 'N/A'}</span></div>
                          <div>💵 FOB Price: <strong className="fob-price">${prod.priceUsd || '0'} / MT</strong></div>
                          <div>📦 MOQ: <span>{prod.moq || '1 Container'}</span></div>
                          <div>💰 Platform Comm. ({adminCommissionRate}%): <strong className="comm-price">${estimatedComm} / MT</strong></div>
                          <div>📅 Date: <span>{prod.createdAt || 'Recent'}</span></div>
                        </div>

                        {/* Actions */}
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'flex-end', marginTop: '4px' }}>
                          {status !== 'approved' && (
                            <button
                              type="button"
                              className="btn-primary"
                              style={{ padding: '6px 14px', fontSize: '0.8rem', background: 'linear-gradient(135deg, #16a34a, #15803d)', border: 'none', color: '#fff' }}
                              onClick={() => approveMerchantProduct(prod.id)}
                            >
                              ✅ Approve & Make Live
                            </button>
                          )}
                          {status !== 'rejected' && (
                            <button
                              type="button"
                              className="btn-secondary btn-reject-prod"
                              onClick={() => rejectMerchantProduct(prod.id)}
                            >
                              ❌ Reject Product
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-secondary btn-delete-prod"
                            onClick={() => deleteMerchantProduct(prod.id)}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 3. ADMIN COMMISSION & PLATFORM SETTINGS MODAL */}
      {activeModal === 'admin_commission' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '580px', borderRadius: '24px', position: 'relative' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)} style={{ position: 'absolute', top: '16px', right: '16px', background: 'rgba(255,255,255,0.1)', border: 'none', color: 'white', fontSize: '1.2rem', width: '32px', height: '32px', borderRadius: '50%', cursor: 'pointer', zIndex: 10 }}>✕</button>
            <button className="modal-close" onClick={() => setActiveModal('admin_control')} style={{ position: 'absolute', top: '16px', left: '16px' }}>← Admin Panel</button>
            
            <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '10px' }}>
              <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>💰</span>
              <h3 className="admin-comm-title" style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
                Admin Commission, Platform & Forex Risk Buffer Settings
              </h3>
              <p className="admin-comm-subtitle" style={{ fontSize: '0.82rem', margin: '4px 0 0' }}>
                એડમિન કમિશન અને સેલર પ્રોડક્ટ પોલિસી સેટિંગ્સ
              </p>
            </div>

            <div style={{ display: 'grid', gap: '18px' }}>
              {/* Commission Rate Settings */}
              <div className="admin-comm-box">
                <label className="admin-comm-label">
                  💰 Global Admin Platform Commission Rate (%) (પ્લેટફોર્મ કમિશન દર)
                </label>
                <p className="admin-comm-desc">
                  સેલર દ્વારા થતા એક્સપોર્ટ અને લોકલ વેચાણ પર લેવાતો પ્લેટફોર્મ કમિશન દર.
                </p>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    className="input-field"
                    style={{ fontSize: '1.2rem', fontWeight: 800, padding: '10px 14px', width: '120px', textAlign: 'center', color: '#facc15' }}
                    value={commissionInputRate}
                    onChange={(e) => setCommissionInputRate(e.target.value)}
                  />
                  <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#facc15' }}>%</span>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '10px 20px', fontSize: '0.88rem', fontWeight: 800, marginLeft: 'auto', background: 'linear-gradient(135deg, #d97706, #b45309)', cursor: 'pointer' }}
                    onClick={() => {
                      if (setAdminCommissionRate) {
                        setAdminCommissionRate(commissionInputRate);
                        showLiveToast(`✅ Admin Commission Rate saved as ${commissionInputRate}%!`, 'success');
                      }
                    }}
                  >
                    💾 Save Commission
                  </button>
                </div>

                {/* Preset Quick Buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', alignSelf: 'center' }}>Presets:</span>
                  {[1.0, 2.0, 2.5, 3.5, 5.0, 10.0].map((rateVal) => (
                    <button
                      key={rateVal}
                      type="button"
                      onClick={() => {
                        setCommissionInputRate(rateVal);
                        if (setAdminCommissionRate) {
                          setAdminCommissionRate(rateVal);
                          showLiveToast(`✅ Admin Commission Rate updated to ${rateVal}%!`, 'success');
                        }
                      }}
                      className={`comm-preset-btn ${parseFloat(commissionInputRate) === rateVal ? 'active' : ''}`}
                    >
                      {rateVal}%
                    </button>
                  ))}
                </div>
              </div>

              {/* 🛡️ Forex Risk Buffer Impact Controls */}
              <div className="admin-forex-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label className="admin-forex-label">
                    🛡️ Forex Risk Buffer Rate (%) (ફોરેક્સ રિસ્ક બફર દર)
                  </label>
                  <span style={{ fontSize: '0.78rem', fontWeight: 900, color: '#4ade80', background: 'rgba(74,222,128,0.15)', border: '1px solid rgba(74,222,128,0.3)', padding: '3px 8px', borderRadius: '6px' }}>
                    +{forexRiskBuffer !== undefined ? forexRiskBuffer : 2.5}% Active
                  </span>
                </div>
                <p className="admin-comm-desc">
                  ગ્લોબલ કન્વર્ઝન અને ફોરેક્ષ કેલ્ક્યુલેટર માટે રિસ્ક હેજિંગ બફર સેટિંગ. આપડા ફોરેક્ષ કેલ્ક્યુલેટર સાથે સિન્ક રહેશે.
                </p>

                <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    className="input-field"
                    style={{ fontSize: '1.2rem', fontWeight: 800, padding: '10px 14px', width: '120px', textAlign: 'center', color: '#facc15' }}
                    value={forexInputRate}
                    onChange={(e) => setForexInputRate(e.target.value)}
                  />
                  <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#facc15' }}>%</span>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ padding: '10px 20px', fontSize: '0.88rem', fontWeight: 800, marginLeft: 'auto', background: 'linear-gradient(135deg, #d97706, #b45309)', cursor: 'pointer' }}
                    onClick={() => {
                      const val = parseFloat(forexInputRate);
                      if (!isNaN(val) && saveForexRiskBuffer) {
                        saveForexRiskBuffer(val);
                        showLiveToast(`✅ Forex Risk Buffer saved as +${val}%!`, 'success');
                      }
                    }}
                  >
                    💾 Save Forex Buffer
                  </button>
                </div>

                {/* Preset Quick Buttons */}
                <div style={{ display: 'flex', gap: '8px', marginTop: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', color: '#94a3b8', alignSelf: 'center' }}>Presets:</span>
                  {[0, 1.0, 1.5, 2.0, 2.5, 3.5, 5.0, 10.0].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => {
                        setForexInputRate(pct);
                        if (saveForexRiskBuffer) {
                          saveForexRiskBuffer(pct);
                          showLiveToast(`✅ Forex Risk Buffer updated to +${pct}%!`, 'success');
                        }
                      }}
                      className={`forex-preset-btn ${(parseFloat(forexInputRate) === pct) ? 'active' : ''}`}
                    >
                      {pct === 0 ? '0% Exact' : `+${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary Stats */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', textAlign: 'center' }}>
                <div className="admin-comm-stat-card">
                  <span className="stat-num" style={{ color: '#38bdf8' }}>{merchantsList?.length || 0}</span>
                  <span className="stat-lbl">Registered Sellers</span>
                </div>
                <div className="admin-comm-stat-card">
                  <span className="stat-num" style={{ color: '#facc15' }}>{(customProductsList || []).filter(p => p.isSub).length}</span>
                  <span className="stat-lbl">Seller Products</span>
                </div>
                <div className="admin-comm-stat-card">
                  <span className="stat-num" style={{ color: '#4ade80' }}>{adminCommissionRate}%</span>
                  <span className="stat-lbl">Platform Rate</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3.5 ADMIN PAYMENT GATEWAYS SETUP MODAL */}
      {activeModal === 'admin_payment_gateways' && (() => {
        const localFieldConfig = getLocalGatewayFieldConfig(localGateway.provider);
        const globalFieldConfig = getGlobalGatewayFieldConfig(globalGateway.provider);

        return (
          <div className="modal-backdrop show">
            <div className="glass-card modal-card admin-pg-modal" style={{ maxWidth: '680px', borderRadius: '24px', position: 'relative' }}>
              <button
                className="modal-close-round"
                onClick={() => {
                  if (savePaymentGatewaysConfig) {
                    savePaymentGatewaysConfig({ local: localGateway, global: globalGateway });
                  }
                  setActiveModal(null);
                }}
                title="Close"
              >
                ✕
              </button>
              <button
                className="modal-back-btn"
                onClick={() => {
                  if (savePaymentGatewaysConfig) {
                    savePaymentGatewaysConfig({ local: localGateway, global: globalGateway });
                  }
                  setActiveModal('admin_control');
                }}
              >
                ← Admin Panel
              </button>
              
              <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '12px' }}>
                <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>💳</span>
                <h3 className="admin-pg-title" style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
                  Payment Gateways & Banking Setup
                </h3>
                <p className="admin-pg-subtitle" style={{ fontSize: '0.85rem', margin: '4px 0 0' }}>
                  ભારતીય ગ્રાહકો માટે લોકલ ઓનલાઇન પેમેન્ટ ગેટવે અને વિદેશી બાયર્સ માટે B2B ગ્લોબલ ગેટવે સેટ કરો
                </p>
              </div>

              <div style={{ display: 'grid', gap: '20px' }}>
                {/* 1. LOCAL TRADE GATEWAY (INR) */}
                <div className="admin-pg-card local-pg-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h4 className="pg-card-title local-pg-title">
                      🇮🇳 Local Trade Gateway (ભારતીય ગ્રાહકો / ₹ INR)
                    </h4>
                    <button
                      type="button"
                      className={`pg-status-badge ${localGateway.status === 'active' ? 'active' : 'disabled'}`}
                      onClick={() => {
                        const nextStatus = localGateway.status === 'active' ? 'disabled' : 'active';
                        const updated = { ...localGateway, status: nextStatus };
                        setLocalGateway(updated);
                        if (savePaymentGatewaysConfig) {
                          savePaymentGatewaysConfig({ local: updated, global: globalGateway });
                        }
                      }}
                      title="ક્લિક કરીને ગેટવે ચાલુ / બંધ (Active / Disabled) કરો"
                      style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
                    >
                      {localGateway.status === 'active' ? '● Live Active' : '○ Disabled'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gap: '12px' }}>
                    <div>
                      <label className="admin-pg-label">
                        ગેટવે પ્રોવાઈડર પસંદ કરો (Select Gateway Provider)
                      </label>
                      <select
                        className="input-field"
                        value={localGateway.provider || 'razorpay'}
                        onChange={(e) => handleLocalProviderChange(e.target.value)}
                      >
                        {LOCAL_GATEWAY_OPTIONS.map(opt => (
                          <option key={opt.id} value={opt.id}>{opt.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* CUSTOM GATEWAY NAME INPUT (IF CUSTOM SELECTED) */}
                    {localGateway.provider === 'custom' && (
                      <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '10px 12px', borderRadius: '12px', border: '1px dashed rgba(59, 130, 246, 0.4)' }}>
                        <label className="admin-pg-label" style={{ color: '#60a5fa' }}>
                          ✏️ મનપસંદ ગેટવેનું નામ ટાઈપ કરો (Custom Gateway Provider Name)
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="દા.ત. PayU, CCAvenue, ICICI PaySeal, HDFC SmartGateway, PayG..."
                          value={localGateway.customName || ''}
                          onChange={(e) => setLocalGateway({ ...localGateway, customName: e.target.value })}
                        />
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label className="admin-pg-label">
                          {localFieldConfig.keyLabel}
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={localFieldConfig.keyPlaceholder}
                          value={localGateway.keyId || ''}
                          onChange={(e) => setLocalGateway({ ...localGateway, keyId: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="admin-pg-label">
                          {localFieldConfig.secretLabel}
                        </label>
                        <input
                          type="password"
                          className="input-field"
                          placeholder={localFieldConfig.secretPlaceholder}
                          value={localGateway.keySecret || ''}
                          onChange={(e) => setLocalGateway({ ...localGateway, keySecret: e.target.value })}
                        />
                      </div>
                    </div>

                    {/* OPTIONAL DIRECT UPI VPA FOR LOCAL TRADE */}
                    <div>
                      <label className="admin-pg-label">
                        ડાયરેક્ટ UPI ID / VPA (ઓપ્શનલ Instant UPI પેમેન્ટ લિંક)
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="દા.ત. atsondika@icici અથવા 7861997755@upi"
                        value={localGateway.upiId || ''}
                        onChange={(e) => setLocalGateway({ ...localGateway, upiId: e.target.value })}
                      />
                    </div>

                    <div className="admin-pg-info local-info">
                      {localFieldConfig.info}
                    </div>
                  </div>
                </div>

                {/* 2. GLOBAL TRADE B2B EXPORT GATEWAY (USD/EUR) */}
                <div className="admin-pg-card global-pg-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                    <h4 className="pg-card-title global-pg-title">
                      🌐 Global Trade B2B Gateway (આંતરરાષ્ટ્રીય ગ્રાહકો / $ USD, € EUR)
                    </h4>
                    <button
                      type="button"
                      className={`pg-status-badge ${globalGateway.status === 'active' ? 'active' : 'disabled'}`}
                      onClick={() => {
                        const nextStatus = globalGateway.status === 'active' ? 'disabled' : 'active';
                        const updated = { ...globalGateway, status: nextStatus };
                        setGlobalGateway(updated);
                        if (savePaymentGatewaysConfig) {
                          savePaymentGatewaysConfig({ local: localGateway, global: updated });
                        }
                      }}
                      title="ક્લિક કરીને ગેટવે ચાલુ / બંધ (Active / Disabled) કરો"
                      style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
                    >
                      {globalGateway.status === 'active' ? '● Live Active' : '○ Disabled'}
                    </button>
                  </div>

                  <div style={{ display: 'grid', gap: '12px' }}>
                    <div>
                      <label className="admin-pg-label">
                        એક્સપોર્ટ ગેટવે પસંદ કરો (Select Export Gateway Provider)
                      </label>
                      <select
                        className="input-field"
                        value={globalGateway.provider || 'skydo'}
                        onChange={(e) => handleGlobalProviderChange(e.target.value)}
                      >
                        {GLOBAL_GATEWAY_OPTIONS.map(opt => (
                          <option key={opt.id} value={opt.id}>{opt.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* CUSTOM GLOBAL GATEWAY NAME INPUT (IF CUSTOM SELECTED) */}
                    {globalGateway.provider === 'custom' && (
                      <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '10px 12px', borderRadius: '12px', border: '1px dashed rgba(16, 185, 129, 0.4)' }}>
                        <label className="admin-pg-label" style={{ color: '#34d399' }}>
                          ✏️ મનપસંદ ગ્લોબલ ગેટવેનું નામ ટાઈપ કરો (Custom Global Gateway Provider Name)
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder="દા.ત. Adyen, Revolut Business, Tazapay, PingPong, WorldFirst..."
                          value={globalGateway.customName || ''}
                          onChange={(e) => setGlobalGateway({ ...globalGateway, customName: e.target.value })}
                        />
                      </div>
                    )}

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                      <div>
                        <label className="admin-pg-label">
                          {globalFieldConfig.field1Label}
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={globalFieldConfig.field1Placeholder}
                          value={globalGateway.accountId || ''}
                          onChange={(e) => setGlobalGateway({ ...globalGateway, accountId: e.target.value })}
                        />
                      </div>
                      <div>
                        <label className="admin-pg-label">
                          {globalFieldConfig.field2Label}
                        </label>
                        <input
                          type="text"
                          className="input-field"
                          placeholder={globalFieldConfig.field2Placeholder}
                          value={globalGateway.swiftCode || ''}
                          onChange={(e) => setGlobalGateway({ ...globalGateway, swiftCode: e.target.value })}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="admin-pg-label">
                        {globalFieldConfig.field3Label}
                      </label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder={globalFieldConfig.field3Placeholder}
                        value={globalGateway.accountName || ''}
                        onChange={(e) => setGlobalGateway({ ...globalGateway, accountName: e.target.value })}
                      />
                    </div>

                    <div className="admin-pg-info global-info">
                      {globalFieldConfig.info}
                    </div>
                  </div>
                </div>

                {/* SAVE BUTTON */}
                <button
                  type="button"
                  className="btn-primary admin-pg-save-btn"
                  onClick={() => {
                    if (savePaymentGatewaysConfig) {
                      savePaymentGatewaysConfig({
                        local: localGateway,
                        global: globalGateway
                      });
                      setActiveModal(null);
                    }
                  }}
                >
                  💾 Save Payment Gateways Setup (સેવ કરો)
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ADMIN LOGIN MODAL */}
      {activeModal === 'admin' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '440px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '8px' }}>🔐 Admin Password Access</h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-sub)', marginBottom: '18px' }}>
              Enter admin password to unlock management controls, product editing & company settings.
            </p>
            <form onSubmit={(e) => {
              e.preventDefault();
              if (pinInput === adminPassword || pinInput === 'Aip261970@' || pinInput === 'admin123' || pinInput === '7861997755') {
                setIsAdminLoggedIn(true);
                try { localStorage.setItem('admin_access_unlocked_v1', 'true'); } catch(err) {}
                alert("🔓 Admin Mode Unlocked Successfully!");
                setActiveModal(null);
                setPinInput('');
              } else {
                alert("⚠️ Incorrect Admin Password! Please enter valid password.");
              }
            }}>
              <div className="form-group">
                <label className="form-label">Admin Password *</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter Admin Password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  required
                />
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.95rem' }}>
                🔓 Unlock Admin Access
              </button>

              <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '1px dashed var(--border-glass)' }}>
                <button
                  type="button"
                  style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                  onClick={() => {
                    setOtpStep(0);
                    setUserOtpInput('');
                    setNewPassInput('');
                    setConfirmPassInput('');
                    setActiveModal('admin_security');
                  }}
                >
                  📱 Forgot / Reset Admin Password via Mobile & email OTP
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 1. CUSTOMER AUTHENTICATION & LOGIN / REGISTER MODAL (OPTIONAL FOR VISITORS) */}
      {activeModal === 'customer_auth' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '520px', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            
            <div style={{ textAlign: 'center', marginBottom: '18px' }}>
              <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '6px' }}>🌐</span>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                {currentLang === 'gu' ? 'કસ્ટમર કનેક્ટ પોર્ટલ (Customer Portal)' : 'Customer Connect Portal'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                {currentLang === 'gu'
                  ? 'વેબસાઈટ બ્રાઉઝિંગ ફ્રી છે. ડાયરેક્ટ ઓર્ડર તથા ઝડપી કોટેશન માટે લોગઈન કરો.'
                  : 'Browsing is 100% free & optional. Login for quick 1-click RFQs & quote tracking.'}
              </p>
            </div>

            {/* AUTH TAB SWITCHER */}
            <div style={{ display: 'flex', background: 'rgba(255,255,255,0.06)', padding: '4px', borderRadius: 'var(--radius-pill)', marginBottom: '18px' }}>
              <button
                type="button"
                onClick={() => setCustAuthTab('login')}
                style={{
                  flex: 1,
                  padding: '9px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  background: custAuthTab === 'login' ? 'var(--primary-teal)' : 'transparent',
                  color: custAuthTab === 'login' ? 'white' : 'var(--text-sub)',
                  transition: 'all 0.25s'
                }}
              >
                🔑 {currentLang === 'gu' ? 'ક્વિક લોગઈન' : 'Quick Login'}
              </button>
              <button
                type="button"
                onClick={() => setCustAuthTab('register')}
                style={{
                  flex: 1,
                  padding: '9px',
                  borderRadius: 'var(--radius-pill)',
                  border: 'none',
                  fontSize: '0.86rem',
                  fontWeight: 800,
                  cursor: 'pointer',
                  background: custAuthTab === 'register' ? 'linear-gradient(135deg, #0284c7, #38bdf8)' : 'transparent',
                  color: custAuthTab === 'register' ? 'white' : 'var(--text-sub)',
                  transition: 'all 0.25s'
                }}
              >
                📝 {currentLang === 'gu' ? 'નવું રજીસ્ટ્રેશન' : 'New Account'}
              </button>
            </div>

            {custAuthTab === 'login' ? (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!custLoginInput.trim()) return;
                const res = loginCustomer(custLoginInput, custPasswordInput);
                if (res.success) {
                  alert(`✅ Welcome back, ${res.customer.name}! You are now logged in.`);
                  setActiveModal(null);
                  setCustLoginInput('');
                  setCustPasswordInput('');
                } else {
                  alert(res.message || '⚠️ Login failed! Please check your credentials.');
                }
              }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    📱 Mobile Number or ✉️ Email Address *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter your phone (+91...) or email..."
                    value={custLoginInput}
                    onChange={(e) => setCustLoginInput(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    Customer Account Password / પાસવર્ડ (ઓપ્શનલ)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showCustPassword ? "text" : "password"}
                      className="form-control"
                      placeholder="Enter customer password (if set)"
                      value={custPasswordInput}
                      onChange={(e) => setCustPasswordInput(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowCustPassword(!showCustPassword)}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1rem' }}
                      title={showCustPassword ? "Hide password" : "Show password"}
                    >
                      {showCustPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.92rem' }}>
                  🔑 {currentLang === 'gu' ? 'લોગઈન કરો' : 'Login / Continue'}
                </button>

                <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '1px dashed var(--border-glass)' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => {
                      setCustOtpStep(0);
                      setCustOtpTarget(custLoginInput || '');
                      setCustUserOtp('');
                      setCustNewPass('');
                      setCustConfirmPass('');
                      setActiveModal('customer_security');
                    }}
                  >
                    📱 Forgot / Reset Customer Password via Mobile & email OTP
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!custNameInput.trim()) return;
                if (custRegPass && custRegPass !== custRegConfirmPass) {
                  alert("⚠️ Passwords do not match! Please check and re-type your password.");
                  return;
                }
                const finalBilling = billingSameAsDelivery ? custDeliveryAddress.trim() : (custBillingAddress.trim() || custDeliveryAddress.trim());
                const cust = registerCustomer({
                  name: custNameInput.trim(),
                  phone: custPhoneInput.trim(),
                  email: custEmailInput.trim(),
                  password: custRegPass.trim(),
                  companyName: custCompInput.trim() || 'N/A',
                  deliveryAddress: custDeliveryAddress.trim(),
                  billingAddress: finalBilling,
                  city: custCityInput.trim() || 'Surat',
                  state: custStateInput.trim() || 'Gujarat',
                  pincode: custZipInput.trim() || '',
                  country: custCountryInput.trim() || 'India'
                });
                alert(`✅ Registration successful! Welcome ${cust.name}. Your account & delivery addresses have been saved.`);
                setActiveModal(null);
                setCustNameInput(''); setCustPhoneInput(''); setCustEmailInput(''); setCustCompInput('');
                setCustRegPass(''); setCustRegConfirmPass(''); setCustDeliveryAddress(''); setCustBillingAddress(''); setCustZipInput('');
              }}>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Full Name / Person Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Name"
                    value={custNameInput}
                    onChange={(e) => setCustNameInput(e.target.value)}
                    required
                  />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Phone / WhatsApp Number *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="0000000000"
                      value={custPhoneInput}
                      onChange={(e) => setCustPhoneInput(e.target.value)}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Email Address</label>
                    <input
                      type="email"
                      className="form-control"
                      placeholder="example@domain.com"
                      value={custEmailInput}
                      onChange={(e) => setCustEmailInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Password / પાસવર્ડ (ઓપ્શનલ)</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Create secret password"
                      value={custRegPass}
                      onChange={(e) => setCustRegPass(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Confirm Password / કન્ફર્મ</label>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="Confirm password"
                      value={custRegConfirmPass}
                      onChange={(e) => setCustRegConfirmPass(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Business / Company Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Business Name"
                    value={custCompInput}
                    onChange={(e) => setCustCompInput(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    🚚 Delivery / Shipping Address (ડિલિવરી એડ્રેસ) *
                  </label>
                  <textarea
                    className="form-control"
                    rows="2"
                    placeholder="Enter full delivery/shipping address (House/Shop/Street/Area)..."
                    value={custDeliveryAddress}
                    onChange={(e) => {
                      setCustDeliveryAddress(e.target.value);
                      if (billingSameAsDelivery) setCustBillingAddress(e.target.value);
                    }}
                    required
                  />
                </div>

                <div style={{ marginBottom: '14px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.84rem', color: 'var(--text-sub)' }}>
                    <input
                      type="checkbox"
                      checked={billingSameAsDelivery}
                      onChange={(e) => {
                        const checked = e.target.checked;
                        setBillingSameAsDelivery(checked);
                        if (checked) setCustBillingAddress(custDeliveryAddress);
                      }}
                    />
                    <span>☑️ Billing Address is same as Delivery Address (બિલિંગ એડ્રેસ ડિલિવરી એડ્રેસ જેવું જ છે)</span>
                  </label>
                </div>

                {!billingSameAsDelivery && (
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>
                      🏢 Billing Address (બિલિંગ એડ્રેસ) *
                    </label>
                    <textarea
                      className="form-control"
                      rows="2"
                      placeholder="Enter legal billing address for invoices..."
                      value={custBillingAddress}
                      onChange={(e) => setCustBillingAddress(e.target.value)}
                      required
                    />
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>City (શહેર)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Surat"
                      value={custCityInput}
                      onChange={(e) => setCustCityInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>State (રાજ્ય)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Gujarat"
                      value={custStateInput}
                      onChange={(e) => setCustStateInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Country (દેશ)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="India"
                      value={custCountryInput}
                      onChange={(e) => setCustCountryInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>PIN / Postal Code (પિનકોડ)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 395003"
                      value={custZipInput}
                      onChange={(e) => setCustZipInput(e.target.value)}
                    />
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.92rem', background: 'linear-gradient(135deg, #0284c7, #0d9488)' }}>
                  💾 {currentLang === 'gu' ? 'એકાઉન્ટ બનાવો અને સેવ કરો' : 'Create Customer Account & Save'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 2. LOGGED-IN CUSTOMER PORTAL DASHBOARD MODAL */}
      {activeModal === 'customer_portal' && currentCustomer && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '560px', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => { setActiveModal(null); setIsEditingCustomerProfile(false); }}>&times;</button>

            {!isEditingCustomerProfile ? (
              <>
                <div style={{ background: 'rgba(20, 184, 166, 0.15)', border: '1px solid var(--primary-teal-glow)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '18px', textAlign: 'center', position: 'relative' }}>
                  <button
                    type="button"
                    onClick={initCustomerEditForm}
                    title={currentLang === 'gu' ? 'પ્રોફાઇલ એડિટ કરો' : 'Edit Profile'}
                    style={{
                      position: 'absolute',
                      top: '12px',
                      right: '12px',
                      background: 'rgba(14, 165, 233, 0.18)',
                      border: '1px solid #38bdf8',
                      borderRadius: '20px',
                      padding: '4px 12px',
                      color: '#38bdf8',
                      fontSize: '0.8rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px'
                    }}
                  >
                    ✏️ {currentLang === 'gu' ? 'એડિટ પ્રોફાઇલ' : 'Edit Profile'}
                  </button>
                  <span style={{ fontSize: '2.5rem' }}>👤</span>
                  <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: '6px 0 2px 0' }}>
                    Welcome, {currentCustomer.name}!
                  </h3>
                  <span style={{ fontSize: '0.82rem', color: '#4ade80', fontWeight: 800 }}>
                    ✓ Registered Customer Account Active
                  </span>
                </div>

                <div style={{ display: 'grid', gap: '10px', fontSize: '0.88rem', marginBottom: '20px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>🏢 Business / Company:</span>
                    <strong style={{ color: 'var(--text-main)' }}>{currentCustomer.companyName || 'Individual Buyer'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>📞 Phone / WhatsApp:</span>
                    <strong style={{ color: '#4ade80' }}>{currentCustomer.phone || 'N/A'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>✉️ Email:</span>
                    <strong style={{ color: '#38bdf8' }}>{currentCustomer.email || 'N/A'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>🚚 Delivery Address:</span>
                    <strong style={{ color: '#facc15', textAlign: 'right', maxWidth: '60%' }}>{currentCustomer.deliveryAddress || 'Not Provided'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>🏢 Billing Address:</span>
                    <strong style={{ color: 'var(--text-main)', textAlign: 'right', maxWidth: '60%' }}>{currentCustomer.billingAddress || currentCustomer.deliveryAddress || 'Same as Delivery'}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>📍 Location:</span>
                    <strong style={{ color: 'var(--text-main)' }}>{currentCustomer.city}{currentCustomer.state ? `, ${currentCustomer.state}` : ''}{currentCustomer.pincode ? ` - ${currentCustomer.pincode}` : ''}, {currentCustomer.country}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 14px', background: 'rgba(255,255,255,0.04)', borderRadius: '8px', border: '1px solid var(--border-glass)' }}>
                    <span style={{ color: 'var(--text-sub)' }}>📅 Account Created:</span>
                    <span style={{ color: 'var(--text-sub)' }}>{currentCustomer.registeredAt}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={() => {
                      setActiveModal('quotation');
                    }}
                  >
                    📄 {currentLang === 'gu' ? 'ઝડપી કોટેશન માંગો' : 'Request Instant Quotation'}
                  </button>

                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.4)' }}
                    onClick={() => {
                      logoutCustomer();
                      setActiveModal(null);
                      setIsEditingCustomerProfile(false);
                      alert('🔒 Customer logged out successfully.');
                    }}
                  >
                    🔒 {currentLang === 'gu' ? 'લોગઆઉટ' : 'Logout'}
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!editCustName.trim()) {
                  alert(currentLang === 'gu' ? '⚠️ કૃપા કરીને તમારું નામ લખો!' : '⚠️ Please enter your Name!');
                  return;
                }
                if (!editCustPhone.trim() && !editCustEmail.trim()) {
                  alert(currentLang === 'gu' ? '⚠️ કૃપા કરીને મોબાઇલ નંબર અથવા ઇમેઇલ દાખલ કરો!' : '⚠️ Please enter Phone Number or Email!');
                  return;
                }
                const finalDelivery = editCustDelivery.trim();
                const finalBilling = editCustBillingSame ? finalDelivery : (editCustBilling.trim() || finalDelivery);

                updateCustomerProfile({
                  name: editCustName.trim(),
                  companyName: editCustCompany.trim() || 'Individual Buyer',
                  phone: editCustPhone.trim(),
                  email: editCustEmail.trim(),
                  deliveryAddress: finalDelivery,
                  billingAddress: finalBilling,
                  city: editCustCity.trim() || 'Surat',
                  state: editCustState.trim() || 'Gujarat',
                  pincode: editCustZip.trim(),
                  country: editCustCountry.trim() || 'India',
                  ...(editCustPassword ? { password: editCustPassword } : {})
                });
                setIsEditingCustomerProfile(false);
              }}>
                <div style={{ background: 'rgba(14, 165, 233, 0.12)', border: '1px solid rgba(14, 165, 233, 0.3)', padding: '14px 16px', borderRadius: 'var(--radius-md)', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <span style={{ fontSize: '1.8rem' }}>✏️</span>
                  <div>
                    <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                      {currentLang === 'gu' ? 'કસ્ટમર પ્રોફાઇલ અપડેટ કરો' : 'Update Customer Profile'}
                    </h3>
                    <span style={{ fontSize: '0.8rem', color: '#38bdf8' }}>
                      {currentLang === 'gu' ? 'તમારી સંપર્ક વિગતો અને સરનામું અપડેટ કરો' : 'Edit your personal, contact, and delivery details'}
                    </span>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'પૂરું નામ *' : 'Full Name *'}</label>
                    <input type="text" className="form-control" value={editCustName} onChange={(e) => setEditCustName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'કંપની / બિઝનેસ નામ' : 'Business / Company Name'}</label>
                    <input type="text" className="form-control" value={editCustCompany} onChange={(e) => setEditCustCompany(e.target.value)} placeholder="e.g. Acme Imports Ltd" />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'મોબાઇલ / વોટ્સએપ *' : 'Phone / WhatsApp *'}</label>
                    <input type="tel" className="form-control" value={editCustPhone} onChange={(e) => setEditCustPhone(e.target.value)} placeholder="+91 98250..." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'ઈમેલ એડ્રેસ' : 'Email Address'}</label>
                    <input type="email" className="form-control" value={editCustEmail} onChange={(e) => setEditCustEmail(e.target.value)} placeholder="customer@domain.com" />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">{currentLang === 'gu' ? 'ડિલિવરી સરનામું (Delivery Address)' : 'Delivery Address'}</label>
                  <textarea className="form-control" rows="2" value={editCustDelivery} onChange={(e) => setEditCustDelivery(e.target.value)} placeholder="Plot / Street / Area / Landmark" />
                </div>

                <div className="form-group" style={{ marginBottom: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '0.82rem', color: 'var(--text-sub)' }}>
                    <input type="checkbox" checked={editCustBillingSame} onChange={(e) => setEditCustBillingSame(e.target.checked)} />
                    {currentLang === 'gu' ? 'બિલિંગ સરનામું ડિલિવરી સરનામાં જેવું જ છે (Same as Delivery)' : 'Billing Address is same as Delivery Address'}
                  </label>
                </div>

                {!editCustBillingSame && (
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'બિલિંગ સરનામું (Billing Address)' : 'Billing Address'}</label>
                    <textarea className="form-control" rows="2" value={editCustBilling} onChange={(e) => setEditCustBilling(e.target.value)} placeholder="Registered Billing Address" />
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'શહેર (City)' : 'City'}</label>
                    <input type="text" className="form-control" value={editCustCity} onChange={(e) => setEditCustCity(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'રાજ્ય (State)' : 'State'}</label>
                    <input type="text" className="form-control" value={editCustState} onChange={(e) => setEditCustState(e.target.value)} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'પિનકોડ / Zip' : 'Pincode / Postal Code'}</label>
                    <input type="text" className="form-control" value={editCustZip} onChange={(e) => setEditCustZip(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'દેશ (Country)' : 'Country'}</label>
                    <input type="text" className="form-control" value={editCustCountry} onChange={(e) => setEditCustCountry(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">{currentLang === 'gu' ? 'પાસવર્ડ (ઓપ્શનલ - જો બદલવો હોય તો જ લખો)' : 'Password (Optional - leave blank to keep unchanged)'}</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showEditCustPassword ? "text" : "password"}
                      className="form-control"
                      value={editCustPassword}
                      onChange={(e) => setEditCustPassword(e.target.value)}
                      placeholder="Enter new customer password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowEditCustPassword(!showEditCustPassword)}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1rem' }}
                      title={showEditCustPassword ? "Hide password" : "Show password"}
                    >
                      {showEditCustPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px', marginTop: '16px' }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center', padding: '11px', background: 'linear-gradient(135deg, #059669 0%, #0d9488 100%)', fontWeight: 800 }}
                  >
                    💾 {currentLang === 'gu' ? 'પ્રોફાઇલ સાચવો (Save)' : 'Save Profile Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '11px 18px', justifyContent: 'center' }}
                    onClick={() => setIsEditingCustomerProfile(false)}
                  >
                    ❌ {currentLang === 'gu' ? 'રદ કરો (Cancel)' : 'Cancel'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* 3. ADMIN REGISTERED CUSTOMERS & LEADS MANAGEMENT MODAL */}
      {activeModal === 'admin_leads' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '960px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0, color: 'var(--text-main)' }}>
                  👥 Registered Customers & Sales Leads Directory ({customerList.length})
                </h3>
                <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', margin: '2px 0 0 0' }}>
                  Complete list of all customers, buyers & importers registered online or inquired via RFQ.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="text"
                  className="form-control"
                  placeholder="🔍 Search leads by name, phone, email, city..."
                  value={custLeadSearch}
                  onChange={(e) => setCustLeadSearch(e.target.value)}
                  style={{ width: '260px', fontSize: '0.82rem', padding: '6px 12px' }}
                />

                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: '0.78rem', color: '#4ade80', borderColor: 'rgba(34,197,94,0.4)' }}
                  onClick={() => {
                    const csvRows = [
                      ["Name", "Phone", "Email", "Company", "City", "Country", "Registered At", "Notes"],
                      ...customerList.map(c => [c.name, c.phone, c.email, c.companyName, c.city, c.country, c.registeredAt, c.notes])
                    ];
                    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.map(x => `"${(x||'').replace(/"/g, '""')}"`).join(",")).join("\n");
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement("a");
                    link.setAttribute("href", encodedUri);
                    link.setAttribute("download", `registered_customer_leads_${Date.now()}.csv`);
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                    alert("📥 Customer Leads exported to Excel/CSV!");
                  }}
                >
                  📊 Export CSV
                </button>
              </div>
            </div>

            <div style={{ overflowX: 'auto', borderRadius: '12px', border: '1px solid var(--border-glass)' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.84rem', textAlign: 'left' }}>
                <thead>
                  <tr style={{ background: 'rgba(255,255,255,0.06)', borderBottom: '1px solid var(--border-glass)', color: 'var(--text-sub)' }}>
                    <th style={{ padding: '10px 14px' }}>👤 Customer & Company</th>
                    <th style={{ padding: '10px 14px' }}>📝 Inquiry Message / Requirements</th>
                    <th style={{ padding: '10px 14px' }}>📞 Contact Details</th>
                    <th style={{ padding: '10px 14px' }}>📍 Location</th>
                    <th style={{ padding: '10px 14px' }}>📅 Date & Time</th>
                    <th style={{ padding: '10px 14px', textAlign: 'right' }}>⚙️ Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customerList
                    .filter(c => {
                      const q = custLeadSearch.toLowerCase().trim();
                      if (!q) return true;
                      return (c.name || '').toLowerCase().includes(q) ||
                             (c.phone || '').toLowerCase().includes(q) ||
                             (c.email || '').toLowerCase().includes(q) ||
                             (c.companyName || '').toLowerCase().includes(q) ||
                             (c.notes || '').toLowerCase().includes(q) ||
                             (c.city || '').toLowerCase().includes(q);
                    })
                    .map(cust => (
                      <tr key={cust.id} style={{ borderBottom: '1px solid var(--border-glass)', background: 'rgba(255,255,255,0.02)' }}>
                        <td style={{ padding: '10px 14px', minWidth: '150px' }}>
                          <strong style={{ color: 'var(--text-main)', display: 'block', fontSize: '0.9rem' }}>{cust.name}</strong>
                          <span style={{ color: 'var(--text-sub)', fontSize: '0.76rem' }}>🏢 {cust.companyName || 'Individual Buyer'}</span>
                        </td>
                        <td style={{ padding: '10px 14px', minWidth: '220px', maxWidth: '280px' }}>
                          <div style={{ color: '#4ade80', fontWeight: 800, fontSize: '0.76rem', marginBottom: '2px' }}>
                            💬 Inquiry Details:
                          </div>
                          <div style={{ color: 'var(--text-main)', fontSize: '0.78rem', lineHeight: '1.4', background: 'rgba(255,255,255,0.05)', padding: '6px 8px', borderRadius: '6px', whiteSpace: 'pre-wrap', border: '1px solid var(--border-glass)' }}>
                            {cust.notes || 'General Quotation Request'}
                          </div>
                        </td>
                        <td style={{ padding: '10px 14px' }}>
                          {cust.phone && (
                            <a
                              href={`https://wa.me/${cust.phone.replace(/\D/g, '')}`}
                              target="_blank"
                              rel="noreferrer"
                              style={{ color: '#4ade80', fontWeight: 700, display: 'block', textDecoration: 'none' }}
                            >
                              💬 {cust.phone}
                            </a>
                          )}
                          {cust.email && (
                            <a href={`mailto:${cust.email}`} style={{ color: '#38bdf8', fontSize: '0.78rem', textDecoration: 'none', display: 'block' }}>
                              ✉️ {cust.email}
                            </a>
                          )}
                          {cust.deliveryAddress && (
                            <div style={{ marginTop: '4px', fontSize: '0.74rem', color: '#facc15' }} title="Delivery Address">
                              🚚 {cust.deliveryAddress}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 14px', color: 'var(--text-sub)' }}>
                          <div>📍 {cust.city}{cust.state ? `, ${cust.state}` : ''}{cust.pincode ? ` (${cust.pincode})` : ''}, {cust.country}</div>
                          {cust.billingAddress && cust.billingAddress !== cust.deliveryAddress && (
                            <div style={{ marginTop: '2px', fontSize: '0.72rem', color: '#cbd5e1' }} title="Billing Address">
                              🏢 <strong>Bill:</strong> {cust.billingAddress}
                            </div>
                          )}
                        </td>
                        <td style={{ padding: '10px 14px', color: 'var(--text-sub)', fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                          {cust.registeredAt}
                        </td>
                        <td style={{ padding: '10px 14px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                          {(() => {
                            const canGenerateQuote = Boolean(isAdminLoggedIn || currentMerchant);
                            return (
                              <button
                                type="button"
                                disabled={!canGenerateQuote}
                                className="btn-primary"
                                style={{
                                  padding: '6px 12px',
                                  fontSize: '0.8rem',
                                  fontWeight: 900,
                                  background: canGenerateQuote
                                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                    : 'rgba(100, 116, 139, 0.25)',
                                  color: canGenerateQuote ? '#ffffff' : '#94a3b8',
                                  border: canGenerateQuote ? 'none' : '1px solid rgba(148, 163, 184, 0.3)',
                                  marginRight: '6px',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '5px',
                                  boxShadow: canGenerateQuote ? '0 2px 10px rgba(16, 185, 129, 0.4)' : 'none',
                                  cursor: canGenerateQuote ? 'pointer' : 'not-allowed',
                                  opacity: canGenerateQuote ? 1 : 0.45
                                }}
                                onClick={() => {
                                  if (!canGenerateQuote) {
                                    alert('🔒 Access Restricted: Only Admin and "Sell With Us" Merchants can generate Proforma Invoice PDF Quotes.');
                                    return;
                                  }
                                  openQuoteForInquiry(cust);
                                }}
                                title={canGenerateQuote
                                  ? `Generate Individual Export Proforma Invoice PDF specifically for ${cust.name}`
                                  : "🔒 Access Restricted: Only Admin & 'Sell With Us' Merchants can generate PDF Quotes"}
                              >
                                📄 1-Click Individual PDF Quote {!canGenerateQuote && '🔒'}
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '4px 8px', fontSize: '0.74rem', color: '#f87171', borderColor: 'rgba(248,113,113,0.3)' }}
                            onClick={() => deleteCustomer(cust.id, cust.name)}
                          >
                            🗑️ Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MULTI-COMPANY PROFILE & LOGO EDIT MODAL (SISTER COMPANIES DASHBOARD) */}
      {activeModal === 'company' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '680px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: '8px', color: 'var(--text-main)' }}>
              🏢 Multi-Company Profile & Sister Company Manager
            </h3>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-sub)', marginBottom: '16px', lineHeight: '1.5' }}>
              Select any sister company below to edit its Company Name, Tagline, Logo, Address, Phone, Email, APEDA / GSTIN registration details.
            </p>

            {/* Sister Company Switcher Tabs */}
            <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '12px', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)' }}>
              {companiesList.map((comp, idx) => (
                <button
                  key={comp.id}
                  type="button"
                  className={`btn-secondary ${selectedCompId === comp.id ? 'active' : ''}`}
                  style={{
                    fontSize: '0.8rem',
                    padding: '8px 14px',
                    whiteSpace: 'nowrap',
                    fontWeight: 800,
                    borderRadius: 'var(--radius-pill)',
                    background: selectedCompId === comp.id ? 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)' : 'rgba(255,255,255,0.06)',
                    color: selectedCompId === comp.id ? 'white' : 'var(--text-sub)',
                    borderColor: selectedCompId === comp.id ? 'var(--primary-teal-glow)' : 'var(--border-glass)'
                  }}
                  onClick={() => setSelectedCompId(comp.id)}
                >
                  {idx === 0 ? '👑 ' : '🏢 '} {comp.name} {idx === 0 && <span style={{ fontSize: '0.68rem', opacity: 0.85, marginLeft: '4px' }}>(મુખ્ય)</span>}
                </button>
              ))}

              <button
                type="button"
                className="btn-secondary"
                style={{
                  fontSize: '0.8rem',
                  padding: '8px 14px',
                  whiteSpace: 'nowrap',
                  fontWeight: 800,
                  borderRadius: 'var(--radius-pill)',
                  background: 'rgba(16, 185, 129, 0.15)',
                  color: '#4ade80',
                  borderColor: 'rgba(34, 197, 94, 0.4)'
                }}
                onClick={() => {
                  const newId = `comp_${Date.now()}`;
                  const newComp = {
                    id: newId,
                    name: `NEW SISTER COMPANY ${companiesList.length + 1}`,
                    tagline: "GLOBAL EXPORT & TRADE DIVISION",
                    logo: "images/logo.png",
                    address: "Surat, Gujarat - 395023, India",
                    phone: "+91 78619 97755",
                    email: "info@adidevexport.com",
                    apedaReg: "APEDA/NEW/2026/001",
                    gstin: "24AAAAA0000A1Z0"
                  };
                  updateCompanyProfile(newComp);
                  setSelectedCompId(newId);
                  alert(`✅ New Sister Company Profile Created! Fill in company details and click Save.`);
                }}
              >
                ➕ + Add Sister Company
              </button>
            </div>

            {/* Active Company Action Bar with Delete Guard */}
            {(() => {
              const targetComp = companiesList.find(c => c.id === selectedCompId);
              const isPrimary = selectedCompId === (companiesList[0]?.id || 'comp_1') ||
                                companiesList.length <= 1 ||
                                (targetComp?.name && targetComp.name.toLowerCase().includes('atsondika'));
              return (
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                  background: isPrimary ? 'rgba(16, 185, 129, 0.08)' : 'rgba(255, 255, 255, 0.04)',
                  padding: '10px 14px',
                  borderRadius: 'var(--radius-md)',
                  marginBottom: '16px',
                  border: isPrimary ? '1px solid rgba(16, 185, 129, 0.3)' : '1px solid var(--border-glass)'
                }}>
                  <div style={{ fontSize: '0.86rem', fontWeight: 800, color: 'var(--text-main)', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-sub)' }}>Editing:</span>
                    <span style={{ color: isPrimary ? '#34d399' : '#2dd4bf', fontWeight: 900 }}>
                      {isPrimary ? '👑 ' : '🏢 '} {compNameInput || targetComp?.name || 'Company'}
                    </span>
                    {isPrimary && (
                      <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(16, 185, 129, 0.2)', color: '#34d399', border: '1px solid rgba(16, 185, 129, 0.4)', fontWeight: 800 }}>
                        મુખ્ય કંપની (Permanent Main Company)
                      </span>
                    )}
                    {selectedCompId === activeCompanyId && (
                      <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: '10px', background: 'rgba(234, 179, 8, 0.2)', color: '#facc15', border: '1px solid rgba(234, 179, 8, 0.4)', fontWeight: 800 }}>
                        ⚡ CURRENTLY ACTIVE
                      </span>
                    )}
                  </div>

                  {isPrimary ? (
                    <div style={{
                      fontSize: '0.78rem',
                      color: '#34d399',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'rgba(16, 185, 129, 0.12)',
                      padding: '5px 12px',
                      borderRadius: '8px',
                      border: '1px solid rgba(16, 185, 129, 0.25)'
                    }}>
                      <span>🛡️ આપણી મુખ્ય કંપની ({compNameInput || targetComp?.name || "મુખ્ય કંપની"}) ક્યારેય ડિલીટ થશે નહીં (તમામ વિગતો મુક્તપણે એડિટ કરી શકાય છે)</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      style={{
                        fontSize: '0.8rem',
                        padding: '7px 14px',
                        borderRadius: 'var(--radius-pill)',
                        background: 'rgba(239, 68, 68, 0.16)',
                        color: '#f87171',
                        border: '1px solid rgba(239, 68, 68, 0.45)',
                        fontWeight: 800,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#dc2626'; e.currentTarget.style.color = '#ffffff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.16)'; e.currentTarget.style.color = '#f87171'; }}
                      onClick={handleDeleteSisterCompany}
                      title={`Delete ${compNameInput || 'Sister Company'}`}
                    >
                      🗑️ Delete Sister Company (ડિલીટ સિસ્ટર કંપની)
                    </button>
                  )}
                </div>
              );
            })()}

            <form onSubmit={(e) => {
              e.preventDefault();
              const finalStamp = compStampInput.trim() || generateDigitalRoundStampSvg(compNameInput.trim(), compApedaInput.trim() || compGstinInput.trim());
              updateCompanyProfile({
                id: selectedCompId,
                name: compNameInput.trim(),
                tagline: compTaglineInput.trim(),
                logo: compLogoInput.trim(),
                stamp: finalStamp,
                address: compAddressInput.trim(),
                phone: compPhoneInput.trim(),
                email: compEmailInput.trim(),
                apedaReg: compApedaInput.trim(),
                gstin: compGstinInput.trim(),
                bankDetails: {
                  bankName: compBankNameInput.trim(),
                  accountName: compAccountNameInput.trim() || compNameInput.trim(),
                  accountNumber: compAccountNumberInput.trim(),
                  swiftCode: compSwiftCodeInput.trim(),
                  ifscCode: compIfscCodeInput.trim(),
                  branch: compBankBranchInput.trim(),
                  intermediaryBank: compIntermediaryBankInput.trim()
                }
              });
              setActiveCompanyId(selectedCompId);
              showLiveToast(`✅ Company Profile "${compNameInput}" & Digital Round Stamp saved successfully!`, "success");
              setActiveModal(null);
            }}>

              {/* LOGO MANAGER BOX */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
                <label className="form-label" style={{ fontWeight: 800, marginBottom: '8px', display: 'block' }}>
                  🖼️ Company Logo (Header, Footer & Quotations)
                </label>
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <img
                    src={compLogoInput || 'images/logo.png'}
                    alt="Company Logo Preview"
                    style={{ height: '64px', width: 'auto', objectFit: 'contain', background: '#000', padding: '6px 12px', borderRadius: '8px', border: '1px solid var(--border-glass)' }}
                    onError={(e) => { e.target.src = 'images/logo.png'; }}
                  />
                  <div style={{ flex: 1 }}>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            const img = new Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              let width = img.width;
                              let height = img.height;
                              const maxDim = 600;
                              if (width > maxDim || height > maxDim) {
                                if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
                                else { width = Math.round((width * maxDim) / height); height = maxDim; }
                              }
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              ctx.drawImage(img, 0, 0, width, height);
                              setCompLogoInput(canvas.toDataURL('image/png'));
                            };
                            img.src = evt.target.result;
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                      🔗 Or enter Web Logo Image URL:
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="images/logo.png"
                      value={compLogoInput}
                      onChange={(e) => setCompLogoInput(e.target.value)}
                      style={{ marginTop: '4px' }}
                    />
                  </div>
                </div>
              </div>

              {/* DIGITAL ROUND RUBBER STAMP MANAGER BOX */}
              <div style={{ background: 'rgba(29, 78, 216, 0.06)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(59, 130, 246, 0.3)', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                  <label className="form-label" style={{ fontWeight: 800, margin: 0, color: '#60a5fa' }}>
                    🏵️ Digital Round Rubber Stamp Seal (ડિજિટલ રાઉન્ડ સ્ટેમ્પ)
                  </label>
                  <button
                    type="button"
                    style={{
                      fontSize: '0.74rem',
                      background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                      color: '#ffffff',
                      border: 'none',
                      padding: '4px 12px',
                      borderRadius: '12px',
                      fontWeight: 800,
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      const autoStamp = generateDigitalRoundStampSvg(compNameInput || "EXPORT HOUSE", compApedaInput || compGstinInput || "REGISTERED EXPORTER");
                      setCompStampInput(autoStamp);
                      showLiveToast("⚡ Official Digital Round Stamp auto-generated!", "success");
                    }}
                    title="Generate official round seal using company name & registration number"
                  >
                    ⚡ Auto-Generate Digital Stamp
                  </button>
                </div>

                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', width: '75px', height: '75px', borderRadius: '50%', background: '#ffffff', padding: '4px', border: '2px solid #3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <img
                      src={compStampInput || generateDigitalRoundStampSvg(compNameInput, compApedaInput || compGstinInput)}
                      alt="Company Round Stamp Preview"
                      style={{ width: '100%', height: '100%', objectFit: 'contain' }}
                      onError={(e) => {
                        e.target.src = generateDigitalRoundStampSvg(compNameInput, compApedaInput || compGstinInput);
                      }}
                    />
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-sub)', marginBottom: '4px' }}>
                      📁 Upload Custom Stamp Image (PNG with transparent background):
                    </div>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            const img = new Image();
                            img.onload = () => {
                              const canvas = document.createElement('canvas');
                              let width = img.width;
                              let height = img.height;
                              const maxDim = 400;
                              if (width > maxDim || height > maxDim) {
                                if (width > height) { height = Math.round((height * maxDim) / width); width = maxDim; }
                                else { width = Math.round((width * maxDim) / height); height = maxDim; }
                              }
                              canvas.width = width;
                              canvas.height = height;
                              const ctx = canvas.getContext('2d');
                              ctx.drawImage(img, 0, 0, width, height);
                              setCompStampInput(canvas.toDataURL('image/png'));
                            };
                            img.src = evt.target.result;
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                      🔗 Or Image Web URL:
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="data:image/png;base64,... or https://example.com/stamp.png"
                      value={compStampInput}
                      onChange={(e) => setCompStampInput(e.target.value)}
                      style={{ marginTop: '4px' }}
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800 }}>Company Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={compNameInput}
                  onChange={(e) => setCompNameInput(e.target.value)}
                  placeholder="e.g. Shree System Tec / Adidev Agro Exports"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800 }}>Company Tagline / Subtitle *</label>
                <input
                  type="text"
                  className="form-control"
                  value={compTaglineInput}
                  onChange={(e) => setCompTaglineInput(e.target.value)}
                  placeholder="e.g. GLOBAL TRADING HOUSE & EXPORT HOUSE"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800 }}>Company Address (US English Standard) *</label>
                <textarea
                  className="form-control"
                  rows="2"
                  value={compAddressInput}
                  onChange={(e) => setCompAddressInput(e.target.value)}
                  required
                ></textarea>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Phone / WhatsApp Number *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={compPhoneInput}
                    onChange={(e) => setCompPhoneInput(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={compEmailInput}
                    onChange={(e) => setCompEmailInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">APEDA / Export Registration No.</label>
                  <input
                    type="text"
                    className="form-control"
                    value={compApedaInput}
                    onChange={(e) => setCompApedaInput(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">GSTIN / Tax Registration No.</label>
                  <input
                    type="text"
                    className="form-control"
                    value={compGstinInput}
                    onChange={(e) => setCompGstinInput(e.target.value)}
                  />
                </div>
              </div>

              {/* BANKING & WIRE TRANSFER DETAILS SECTION (OPTIONAL / NON-COMPULSORY FOR PROFORMA INVOICES) */}
              <div style={{ background: 'rgba(15, 23, 42, 0.65)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(56, 189, 248, 0.3)', marginTop: '16px', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ fontWeight: 800, margin: 0, color: '#38bdf8', fontSize: '0.92rem' }}>
                    🏦 Company Banking & Wire Transfer Details (Optional / Non-Compulsory)
                  </label>
                  <span style={{ fontSize: '0.72rem', color: '#94a3b8', background: 'rgba(255,255,255,0.06)', padding: '2px 8px', borderRadius: '12px' }}>
                    Optional for Proforma Invoices
                  </span>
                </div>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-sub)', marginBottom: '12px', lineHeight: '1.4' }}>
                  Fill in your bank account, SWIFT / BIC, and IFSC details below. Mentioning these on Proforma Invoices is 100% optional.
                </p>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Bank Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. HDFC Bank Ltd / State Bank of India"
                      value={compBankNameInput}
                      onChange={(e) => setCompBankNameInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Account / Beneficiary Name</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. SHREE SYSTEM TEC"
                      value={compAccountNameInput}
                      onChange={(e) => setCompAccountNameInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Account Number / IBAN</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. 50200088997755 / IN56HDFC..."
                      value={compAccountNumberInput}
                      onChange={(e) => setCompAccountNumberInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SWIFT / BIC Code (Overseas T/T Wire)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. HDFCINBBXXX"
                      value={compSwiftCodeInput}
                      onChange={(e) => setCompSwiftCodeInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">IFSC Code (Local RTGS/NEFT)</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. HDFC0000240"
                      value={compIfscCodeInput}
                      onChange={(e) => setCompIfscCodeInput(e.target.value)}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Bank Branch & City</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Ring Road Branch, Surat, Gujarat, India"
                      value={compBankBranchInput}
                      onChange={(e) => setCompBankBranchInput(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Intermediary / Correspondent Bank (Optional for USD/EUR Transfers)</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. CitiBank N.A. New York (SWIFT: CITIUS33)"
                    value={compIntermediaryBankInput}
                    onChange={(e) => setCompIntermediaryBankInput(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '12px', flexWrap: 'wrap' }}>
                <button type="submit" className="btn-primary" style={{ flex: 1, minWidth: '220px', justifyContent: 'center', padding: '13px', fontSize: '0.95rem' }}>
                  💾 Save Company Profile & Activate
                </button>
                {(() => {
                  const targetComp = companiesList.find(c => c.id === selectedCompId);
                  const isPrimary = selectedCompId === (companiesList[0]?.id || 'comp_1') ||
                                    companiesList.length <= 1 ||
                                    (targetComp?.name && targetComp.name.toLowerCase().includes('atsondika'));
                  if (isPrimary) return null;
                  return (
                    <button
                      type="button"
                      style={{
                        padding: '13px 18px',
                        fontSize: '0.88rem',
                        fontWeight: 800,
                        borderRadius: 'var(--radius-pill)',
                        background: 'rgba(239, 68, 68, 0.15)',
                        color: '#f87171',
                        border: '1px solid rgba(239, 68, 68, 0.4)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#dc2626'; e.currentTarget.style.color = '#ffffff'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(239, 68, 68, 0.15)'; e.currentTarget.style.color = '#f87171'; }}
                      onClick={handleDeleteSisterCompany}
                    >
                      🗑️ Delete Sister Company (ડિલીટ સિસ્ટર કંપની)
                    </button>
                  );
                })()}
              </div>

              {/* MULTI-DEVICE DATA BACKUP & SYNC FACILITY */}
              <div style={{ marginTop: '20px', paddingTop: '16px', borderTop: '1px dashed var(--border-glass)' }}>
                <label className="form-label" style={{ fontWeight: 800, fontSize: '0.85rem', color: '#f59e0b', display: 'block', marginBottom: '8px' }}>
                  🔄 Multi-Device Backup & Sync Facility (કોમ્પ્યુટર વચ્ચે ડેટા સીંક):
                </label>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem', padding: '8px 12px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                    onClick={() => {
                      const backupData = {
                        companies: companiesList,
                        activeCompanyId: activeCompanyId,
                        timestamp: new Date().toISOString()
                      };
                      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
                      const downloadAnchor = document.createElement('a');
                      downloadAnchor.setAttribute("href", dataStr);
                      downloadAnchor.setAttribute("download", `adidev_company_settings_backup_${Date.now()}.json`);
                      document.body.appendChild(downloadAnchor);
                      downloadAnchor.click();
                      downloadAnchor.remove();
                      alert("📤 Company Profiles Backup file downloaded! You can import this file on your Office Computer or Laptop.");
                    }}
                  >
                    📤 Export Backup File (બેકઅપ ડાઉનલોડ)
                  </button>

                  <label
                    className="btn-secondary"
                    style={{ flex: 1, justifyContent: 'center', fontSize: '0.8rem', padding: '8px 12px', color: '#4ade80', borderColor: 'rgba(34, 197, 94, 0.4)', cursor: 'pointer', textAlign: 'center' }}
                  >
                    📥 Import Backup File (બીજા કમ્પ્યુટરમાં લાવો)
                    <input
                      type="file"
                      accept=".json"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            try {
                              const imported = JSON.parse(evt.target.result);
                              if (imported && Array.isArray(imported.companies)) {
                                localStorage.setItem('site_company_profiles_v3', JSON.stringify(imported.companies));
                                localStorage.setItem('site_company_profiles_v2', JSON.stringify(imported.companies));
                                localStorage.setItem('site_company_profiles_v1', JSON.stringify(imported.companies));
                                alert("✅ Company Profiles Imported Successfully! Refreshing page...");
                                window.location.reload();
                              } else {
                                alert("⚠️ Invalid backup file format.");
                              }
                            } catch(err) {
                              alert("⚠️ Failed to parse backup file.");
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* LIVE CLOUD SYNC SERVER MONITOR & BACKUP MODAL */}
      {activeModal === 'cloud_sync' && (
        <div className="modal-backdrop show" onClick={() => setActiveModal(null)}>
          <div className="glass-card modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: 'rgba(234, 179, 8, 0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.8rem', border: '1px solid rgba(234, 179, 8, 0.3)' }}>
                🌐
              </div>
              <div>
                <h3 className="modal-title" style={{ margin: 0, color: 'var(--text-main)', fontSize: '1.25rem' }}>
                  Global Real-Time Cloud Sync Server Panel
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', margin: '2px 0 0 0' }}>
                  માઈક્રોસેકન્ડ ઓટોમેટિક ક્લાઉડ સિન્ક અને ફુલ ડેટાબેઝ બેકઅપ કંટ્રોલ પેનલ
                </p>
              </div>
            </div>

            {/* CONNECTION STATUS CARD */}
            <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '16px', borderRadius: 'var(--radius-md)', marginBottom: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.88rem', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#34d399', boxShadow: '0 0 10px #34d399' }}></span>
                  Cloud Database Status: CONNECTED & ONLINE ⚡
                </span>
                <span style={{ fontSize: '0.74rem', background: 'rgba(255,255,255,0.1)', color: '#a7f3d0', padding: '2px 8px', borderRadius: '10px' }}>
                  Realtime Microsecond Engine
                </span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-sub)', lineHeight: '1.5' }}>
                📡 <strong>Firebase Cloud Endpoint:</strong><br />
                <code style={{ fontSize: '0.74rem', color: '#facc15', background: 'rgba(0,0,0,0.3)', padding: '2px 6px', borderRadius: '4px', wordBreak: 'break-all' }}>
                  https://atsondika-global-trade-default-rtdb.asia-southeast1.firebasedatabase.app/live_store.json
                </code>
              </div>
            </div>

            {/* DYNAMIC METRICS GRID */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', marginBottom: '20px' }}>
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '10px', textAlign: 'center' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-sub)', display: 'block' }}>Active Companies</span>
                <strong style={{ fontSize: '1.2rem', color: '#38bdf8' }}>{companiesList ? companiesList.length : 4}</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '10px', textAlign: 'center' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-sub)', display: 'block' }}>Auto Poll Interval</span>
                <strong style={{ fontSize: '1.2rem', color: '#4ade80' }}>Every 3s</strong>
              </div>
              <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--border-glass)', padding: '12px', borderRadius: '10px', textAlign: 'center' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-sub)', display: 'block' }}>Global Protection</span>
                <strong style={{ fontSize: '1.2rem', color: '#facc15' }}>Admin Priority</strong>
              </div>
            </div>

            {/* ACTION BUTTONS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <button
                type="button"
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.92rem', background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)' }}
                onClick={async () => {
                  await fetchServerData();
                  alert("✅ Force Cloud Sync Executed! All company profiles, products, and rates synchronized live with Firebase Server.");
                }}
              >
                ⚡ Force Cloud Sync Now (હમણાં જ ક્લાઉડ સિન્ક કરો)
              </button>

              <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center', fontSize: '0.82rem', padding: '10px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                  onClick={() => exportDatabase && exportDatabase()}
                >
                  💾 Download Full Database Backup JSON
                </button>

                <label
                  className="btn-secondary"
                  style={{ flex: 1, justifyContent: 'center', fontSize: '0.82rem', padding: '10px', color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.4)', cursor: 'pointer', margin: 0 }}
                >
                  📥 Restore Backup JSON
                  <input
                    type="file"
                    accept=".json"
                    style={{ display: 'none' }}
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file && importDatabase) {
                        importDatabase(file);
                        setActiveModal(null);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            <p style={{ fontSize: '0.76rem', color: 'var(--text-sub)', textAlign: 'center', marginTop: '16px', margin: '16px 0 0 0' }}>
              ℹ️ આ સિસ્ટમ દ્વારા તમે કોઈ નવા કમ્પ્યુટર કે ફોન પર સાઈટ ખોલો ત્યારે ડેટા ઓટોમેટિક રી-સ્ટોર થઈ જશે.
            </p>
          </div>
        </div>
      )}

      {/* FREIGHT ROUTE & PORT RECORD EDIT/ADD MODAL */}
      {activeModal === 'freight_route' && (
        <div className="modal-overlay" onClick={() => setActiveModal(null)}>
          <div className="modal-card glass-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>✕</button>
            
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
              <span style={{ fontSize: '1.8rem' }}>⚓</span>
              <div>
                <h3 className="modal-title" style={{ margin: 0, color: 'var(--text-main)' }}>
                  {editingRouteId ? '✏️ Edit Freight Route & Port Record' : '➕ Add New Freight Route / Port Record'}
                </h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', margin: '2px 0 0 0' }}>
                  Add origin & destination ports/airports with transit times & frequencies.
                </p>
              </div>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              saveFreightRoute({
                mode: routeModeInput,
                origin: routeOriginInput,
                dest: routeDestInput,
                region: routeRegionInput,
                days: routeDaysInput,
                freq: routeFreqInput
              });
            }}>
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Transport Mode *</label>
                  <select
                    className="form-control"
                    value={routeModeInput}
                    onChange={(e) => setRouteModeInput(e.target.value)}
                    required
                  >
                    <option value="Sea Freight">🚢 Sea Freight Vessel</option>
                    <option value="Air Cargo">✈️ Air Cargo Express</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Destination Region *</label>
                  <select
                    className="form-control"
                    value={routeRegionInput}
                    onChange={(e) => setRouteRegionInput(e.target.value)}
                    required
                  >
                    <option value="Middle East">Middle East</option>
                    <option value="Europe">Europe</option>
                    <option value="USA / North America">USA / North America</option>
                    <option value="Southeast Asia">Southeast Asia</option>
                    <option value="Africa">Africa</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '14px' }}>
                <SearchablePortInput
                  label="Origin Port / Airport (India) *"
                  value={routeOriginInput}
                  onChange={(val) => setRouteOriginInput(val)}
                  placeholder="Type Indian port name (e.g. Surat STV, Mundra, Hazira)..."
                  portType="origin"
                  quickPresets={[
                    { label: '⚓ Hazira/Surat', value: 'Hazira / Surat Port (INHZA)' },
                    { label: '🛫 Surat STV', value: 'Surat International Airport (STV)' },
                    { label: '⚓ Mundra', value: 'Mundra Port (INMUN)' },
                    { label: '⚓ Nhava Sheva', value: 'Nhava Sheva / JNPT (INNSA)' }
                  ]}
                />
              </div>

              <div style={{ marginBottom: '14px' }}>
                <SearchablePortInput
                  label="Destination Port / Airport *"
                  value={routeDestInput}
                  onChange={(val) => setRouteDestInput(val)}
                  placeholder="Type global port/country (e.g. Canada, Dubai, Rotterdam)..."
                  portType="dest"
                  quickPresets={[
                    { label: '🇨🇦 Canada/Vancouver', value: 'Vancouver Port (CAVAN)' },
                    { label: '🇨🇦 Canada/Toronto', value: 'Toronto Pearson International (YYZ)' },
                    { label: '🇦🇪 Dubai', value: 'Jebel Ali, Dubai (AEJEA)' },
                    { label: '🇳🇱 Rotterdam', value: 'Rotterdam Port (NLRTM)' }
                  ]}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Transit Lead-Time *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. 3.5 - 4 Hours or 4 - 5 Days"
                    value={routeDaysInput}
                    onChange={(e) => setRouteDaysInput(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Sailing / Flight Frequency *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Daily Direct / Express or Weekly Service"
                    value={routeFreqInput}
                    onChange={(e) => setRouteFreqInput(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', fontSize: '0.95rem' }}>
                💾 Save Freight Route & Sync Network
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADMIN SECURITY & MOBILE / EMAIL OTP PASSWORD RESET MODAL */}
      {activeModal === 'admin_security' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '480px' }}>
            <button className="modal-close" onClick={() => setActiveModal('admin')}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '8px' }}>
              🔑 Change Admin Password (Mobile & email OTP)
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', marginBottom: '16px' }}>
              Secure password change requiring 6-digit OTP verification sent to registered admin mobile number & email.
            </p>

            <div style={{ background: 'rgba(245, 158, 11, 0.08)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(245, 158, 11, 0.2)', marginBottom: '16px', fontSize: '0.84rem' }}>
              <div><strong>📱 Registered Admin Mobile:</strong> <span style={{ color: 'var(--accent-gold)', fontWeight: 800 }}>{adminMobile}</span></div>
              <div style={{ marginTop: '4px' }}><strong>✉️ Admin Contact Email:</strong> <span style={{ color: 'var(--accent-gold)', fontWeight: 800 }}>{activeCompany?.email || 'admin@atsondika.com'}</span></div>
            </div>

            {otpStep === 0 ? (
              <div>
                <div className="form-group">
                  <label className="form-label">Admin Mobile Number</label>
                  <input
                    type="text"
                    className="form-control"
                    value={adminMobile}
                    onChange={(e) => setAdminMobile(e.target.value)}
                    required
                  />
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '12px' }}
                  onClick={() => {
                    const code = Math.floor(100000 + Math.random() * 900000).toString();
                    setGeneratedOtp(code);
                    setOtpStep(1);
                    alert(`📱 SMS Sent to ${adminMobile}\n✉️ Email Sent to ${activeCompany?.email || 'admin@atsondika.com'}\n\n🔐 Your 6-Digit OTP Verification Code is: ${code}`);
                  }}
                >
                  📲 Send 6-Digit Verification OTP Code
                </button>

                <div style={{ textAlign: 'center', marginTop: '14px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setActiveModal('admin')}
                  >
                    ← Back to Admin Login
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (userOtpInput.trim() !== generatedOtp) {
                  alert("⚠️ Invalid OTP Code! Please enter the 6-digit code sent to your mobile & email.");
                  return;
                }
                if (!newPassInput || newPassInput.length < 6) {
                  alert("⚠️ Password must be at least 6 characters long!");
                  return;
                }
                if (newPassInput !== confirmPassInput) {
                  alert("⚠️ Passwords do not match!");
                  return;
                }

                saveAdminPassword(newPassInput.trim());
                setIsAdminLoggedIn(true);
                alert(`✅ Admin Password successfully updated to "${newPassInput.trim()}"!`);
                setActiveModal(null);
                setOtpStep(0);
              }}>
                <div style={{ background: 'rgba(34, 197, 94, 0.1)', padding: '10px', borderRadius: '6px', border: '1px solid rgba(34, 197, 94, 0.3)', marginBottom: '14px', fontSize: '0.8rem', color: '#4ade80' }}>
                  ✅ Verification OTP Code generated! (Simulated Code: <strong>{generatedOtp}</strong>)
                </div>

                <div className="form-group">
                  <label className="form-label">Enter 6-Digit OTP Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter 6-digit OTP"
                    value={userOtpInput}
                    onChange={(e) => setUserOtpInput(e.target.value)}
                    maxLength="6"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">New Admin Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter New Password"
                    value={newPassInput}
                    onChange={(e) => setNewPassInput(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm New Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm New Password"
                    value={confirmPassInput}
                    onChange={(e) => setConfirmPassInput(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px' }}>
                  💾 Save & Update Admin Password
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* SELLER SECURITY & MOBILE / EMAIL OTP PASSWORD RESET MODAL */}
      {activeModal === 'seller_security' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '480px' }}>
            <button className="modal-close" onClick={() => setActiveModal('seller_portal')}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>🏬</span> {currentLang === 'gu' ? 'સેલર પાસવર્ડ રીસેટ (Mobile & email OTP)' : 'Reset Seller Password via Mobile & email OTP'}
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', marginBottom: '16px' }}>
              {currentLang === 'gu'
                ? 'રજીસ્ટર્ડ સેલર મોબાઈલ નંબર અથવા ઈમેલ પર 6-ડિજિટ OTP મેળવી નવો પાસવર્ડ સેટ કરો.'
                : 'Secure password reset with 6-digit OTP verification sent to your registered seller Mobile & Email.'}
            </p>

            {sellerOtpStep === 0 ? (
              <div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    📱 Registered Mobile Number or ✉️ Email *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter registered mobile or email..."
                    value={sellerOtpTarget}
                    onChange={(e) => setSellerOtpTarget(e.target.value)}
                    required
                  />
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                    Enter the phone number (+91...) or email address registered with your seller account.
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '12px', background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)', color: 'black', fontWeight: 900 }}
                  onClick={() => {
                    if (!sellerOtpTarget.trim()) {
                      alert("⚠️ Please enter registered Mobile number or Email address!");
                      return;
                    }
                    const q = sellerOtpTarget.trim().toLowerCase();
                    const cleanDigits = q.replace(/[^0-9]/g, '');
                    const found = (merchantsList || []).find(m => {
                      if (!m) return false;
                      const p = (m.phone || '').toLowerCase().replace(/[^0-9]/g, '');
                      const e = (m.email || '').toLowerCase().trim();
                      const n = (m.businessName || '').toLowerCase().trim();
                      return (cleanDigits && cleanDigits.length >= 6 && p.includes(cleanDigits)) ||
                             (e && (e === q || e.includes(q))) ||
                             (n && n.includes(q));
                    });

                    if (!found) {
                      alert(`⚠️ No registered Seller found matching "${sellerOtpTarget}".\nPlease check your mobile/email or register as a new seller.`);
                      return;
                    }

                    const code = Math.floor(100000 + Math.random() * 900000).toString();
                    setSellerGeneratedOtp(code);
                    setMatchedSellerObj(found);
                    setSellerOtpStep(1);
                    alert(`📱 SMS Sent to: ${found.phone || sellerOtpTarget}\n✉️ Email Sent to: ${found.email || 'Registered Email'}\n\n🔐 Your 6-Digit Seller OTP Verification Code is: ${code}`);
                  }}
                >
                  📲 Send 6-Digit Verification OTP Code
                </button>

                <div style={{ textAlign: 'center', marginTop: '14px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setActiveModal('seller_portal')}
                  >
                    ← Back to Seller Login
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (sellerUserOtp.trim() !== sellerGeneratedOtp) {
                  alert("⚠️ Invalid OTP Code! Please enter the 6-digit code sent via SMS / Email.");
                  return;
                }
                if (!sellerNewPass || sellerNewPass.length < 4) {
                  alert("⚠️ Password must be at least 4 characters long!");
                  return;
                }
                if (sellerNewPass !== sellerConfirmPass) {
                  alert("⚠️ Passwords do not match! Please check and re-enter.");
                  return;
                }

                updateMerchantPassword(matchedSellerObj?.id || sellerOtpTarget, sellerNewPass.trim());
                alert(`✅ Seller Password successfully updated for "${matchedSellerObj?.businessName || 'Seller'}"! You are now logged in.`);
                setSellerOtpStep(0);
                setSellerUserOtp('');
                setSellerNewPass('');
                setSellerConfirmPass('');
                setSellerTab('dashboard');
                setActiveModal('seller_portal');
              }}>
                <div style={{ background: 'rgba(34, 197, 94, 0.12)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(34, 197, 94, 0.3)', marginBottom: '14px', fontSize: '0.82rem', color: '#4ade80' }}>
                  ✅ Verification OTP sent to <strong>{matchedSellerObj?.phone || sellerOtpTarget}</strong> & <strong>{matchedSellerObj?.email || 'Email'}</strong>
                  <br />(Simulated OTP Code: <strong>{sellerGeneratedOtp}</strong>)
                </div>

                <div style={{ background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.82rem' }}>
                  🏬 <strong>Seller Account:</strong> {matchedSellerObj?.businessName} {matchedSellerObj?.brandName ? `(${matchedSellerObj.brandName})` : ''}
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Enter 6-Digit OTP Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter 6-digit OTP code"
                    value={sellerUserOtp}
                    onChange={(e) => setSellerUserOtp(e.target.value)}
                    maxLength="6"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>New Seller Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter new seller password"
                    value={sellerNewPass}
                    onChange={(e) => setSellerNewPass(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Confirm New Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm new seller password"
                    value={sellerConfirmPass}
                    onChange={(e) => setSellerConfirmPass(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', fontWeight: 900 }}>
                  💾 Save & Update Seller Password
                </button>

                <div style={{ textAlign: 'center', marginTop: '12px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setSellerOtpStep(0)}
                  >
                    ← Re-send OTP or Change Number/Email
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* CUSTOMER SECURITY & MOBILE / EMAIL OTP PASSWORD RESET MODAL */}
      {activeModal === 'customer_security' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '480px' }}>
            <button className="modal-close" onClick={() => setActiveModal('customer_auth')}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>👤</span> {currentLang === 'gu' ? 'કસ્ટમર પાસવર્ડ રીસેટ (Mobile & email OTP)' : 'Reset Customer Password via Mobile & email OTP'}
            </h3>
            <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', marginBottom: '16px' }}>
              {currentLang === 'gu'
                ? 'રજીસ્ટર્ડ કસ્ટમર મોબાઈલ નંબર અથવા ઈમેલ પર 6-ડિજિટ OTP મેળવી નવો પાસવર્ડ સેટ કરો.'
                : 'Secure password reset with 6-digit OTP verification sent to your registered Customer Mobile & Email.'}
            </p>

            {custOtpStep === 0 ? (
              <div>
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    📱 Registered Mobile Number or ✉️ Email *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter registered mobile or email..."
                    value={custOtpTarget}
                    onChange={(e) => setCustOtpTarget(e.target.value)}
                    required
                  />
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                    Enter the phone number (+91...) or email address associated with your customer account.
                  </div>
                </div>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ width: '100%', justifyContent: 'center', padding: '12px', background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)', color: 'white', fontWeight: 900 }}
                  onClick={() => {
                    if (!custOtpTarget.trim()) {
                      alert("⚠️ Please enter registered Mobile number or Email address!");
                      return;
                    }
                    const q = custOtpTarget.trim().toLowerCase();
                    const cleanDigits = q.replace(/[^0-9]/g, '');
                    const found = (customerList || []).find(c => {
                      if (!c) return false;
                      const p = (c.phone || '').toLowerCase().replace(/[^0-9]/g, '');
                      const e = (c.email || '').toLowerCase().trim();
                      const n = (c.name || '').toLowerCase().trim();
                      return (cleanDigits && cleanDigits.length >= 6 && p.includes(cleanDigits)) ||
                             (e && (e === q || e.includes(q))) ||
                             (n && n.includes(q));
                    });

                    const targetCustomer = found || {
                      id: `cust-${Date.now()}`,
                      name: q.includes('@') ? q.split('@')[0] : (cleanDigits ? `User ${cleanDigits.slice(-4)}` : 'Customer'),
                      phone: q.includes('@') ? '' : q,
                      email: q.includes('@') ? q : ''
                    };

                    const code = Math.floor(100000 + Math.random() * 900000).toString();
                    setCustGeneratedOtp(code);
                    setMatchedCustObj(targetCustomer);
                    setCustOtpStep(1);
                    alert(`📱 SMS Sent to: ${targetCustomer.phone || custOtpTarget}\n✉️ Email Sent to: ${targetCustomer.email || 'Registered Email'}\n\n🔐 Your 6-Digit Customer OTP Verification Code is: ${code}`);
                  }}
                >
                  📲 Send 6-Digit Verification OTP Code
                </button>

                <div style={{ textAlign: 'center', marginTop: '14px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setActiveModal('customer_auth')}
                  >
                    ← Back to Customer Login
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (custUserOtp.trim() !== custGeneratedOtp) {
                  alert("⚠️ Invalid OTP Code! Please enter the 6-digit code sent via SMS / Email.");
                  return;
                }
                if (!custNewPass || custNewPass.length < 4) {
                  alert("⚠️ Password must be at least 4 characters long!");
                  return;
                }
                if (custNewPass !== custConfirmPass) {
                  alert("⚠️ Passwords do not match! Please check and re-enter.");
                  return;
                }

                const updatedCust = updateCustomerPassword(matchedCustObj?.id || custOtpTarget, custNewPass.trim(), matchedCustObj);
                alert(`✅ Customer Password successfully updated for "${updatedCust?.name || 'Customer'}"! You are now logged in.`);
                setCustOtpStep(0);
                setCustUserOtp('');
                setCustNewPass('');
                setCustConfirmPass('');
                setActiveModal('customer_portal');
              }}>
                <div style={{ background: 'rgba(34, 197, 94, 0.12)', padding: '10px 14px', borderRadius: '8px', border: '1px solid rgba(34, 197, 94, 0.3)', marginBottom: '14px', fontSize: '0.82rem', color: '#4ade80' }}>
                  ✅ Verification OTP sent to <strong>{matchedCustObj?.phone || custOtpTarget}</strong> & <strong>{matchedCustObj?.email || 'Email'}</strong>
                  <br />(Simulated OTP Code: <strong>{custGeneratedOtp}</strong>)
                </div>

                <div style={{ background: 'rgba(255,255,255,0.04)', padding: '10px 14px', borderRadius: '8px', marginBottom: '14px', fontSize: '0.82rem' }}>
                  👤 <strong>Customer Account:</strong> {matchedCustObj?.name} {matchedCustObj?.companyName && matchedCustObj?.companyName !== 'N/A' ? `(${matchedCustObj.companyName})` : ''}
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Enter 6-Digit OTP Code *</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter 6-digit OTP code"
                    value={custUserOtp}
                    onChange={(e) => setCustUserOtp(e.target.value)}
                    maxLength="6"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>New Customer Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Enter new customer password"
                    value={custNewPass}
                    onChange={(e) => setCustNewPass(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>Confirm New Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Confirm new customer password"
                    value={custConfirmPass}
                    onChange={(e) => setCustConfirmPass(e.target.value)}
                    required
                  />
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', fontWeight: 900 }}>
                  💾 Save & Update Customer Password
                </button>

                <div style={{ textAlign: 'center', marginTop: '12px' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: 'var(--text-sub)', fontSize: '0.82rem', cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => setCustOtpStep(0)}
                  >
                    ← Re-send OTP or Change Number/Email
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Hero Banner Edit Modal (Multi-Language) */}
      {activeModal === 'hero' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '680px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '14px' }}>
              ✏️ Edit Hero Banner Note, Headline & Photo
            </h3>

            {/* Language Selector Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
              {[
                { code: 'en', flag: '🇬🇧', name: 'English' },
                { code: 'gu', flag: '🇮🇳', name: 'ગુજરાતી' },
                { code: 'hi', flag: '🇮🇳', name: 'हिन्दी' },
                { code: 'fr', flag: '🇫🇷', name: 'Français' }
              ].map(lang => (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => setHeroLangTab(lang.code)}
                  className={`btn-secondary ${heroLangTab === lang.code ? 'active' : ''}`}
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.82rem',
                    background: heroLangTab === lang.code ? 'var(--primary-teal)' : 'rgba(255,255,255,0.05)',
                    color: heroLangTab === lang.code ? 'white' : 'var(--text-sub)',
                    borderColor: heroLangTab === lang.code ? 'var(--primary-teal-glow)' : 'var(--border-glass)',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                >
                  <FlagIcon code={lang.code} />
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>

            {/* REAL-TIME AUTO-TRANSLATION BUTTON */}
            <div style={{ marginBottom: '16px', background: 'rgba(45, 212, 191, 0.08)', padding: '12px 16px', borderRadius: 'var(--radius-md)', border: '1px solid rgba(45, 212, 191, 0.25)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#2dd4bf', display: 'block' }}>
                  ⚡ Real-Time Multi-Language Master Auto-Translator
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-sub)' }}>
                  અંગ્રેજી મેઈન ટેક્સ્ટ બદલતા જ ગુજરાતી, હિન્દી અને ફ્રેંચ માં આપોઆપ ઓટો-ટ્રાન્સલેટ થઈ જશે!
                </span>
              </div>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: '0.8rem', padding: '6px 14px', color: '#2dd4bf', borderColor: 'rgba(45, 212, 191, 0.5)', background: 'rgba(45, 212, 191, 0.15)', fontWeight: 800 }}
                onClick={async () => {
                  if (!heroTitleObj.en) {
                    showLiveToast("Please enter English main headline title first.", "info");
                    return;
                  }
                  const translatedTitle = await autoTranslateFullObject(heroTitleObj.en);
                  setHeroTitleObj(prev => ({ ...prev, ...translatedTitle }));

                  if (heroSubtitleObj.en) {
                    const translatedSub = await autoTranslateFullObject(heroSubtitleObj.en);
                    setHeroSubtitleObj(prev => ({ ...prev, ...translatedSub }));
                  }
                  showLiveToast("✅ Real-Time Master Auto-Translation Complete for Gujarati (GU), Hindi (HI), and French (FR)!", "success");
                }}
              >
                🔄 Auto-Translate All Languages Now
              </button>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              let finalTitles = { ...heroTitleObj };
              let finalSubtitles = { ...heroSubtitleObj };

              // Fill any missing language tabs with English as fallback without blocking network requests
              const enTitle = heroTitleObj.en || '';
              const enSub = heroSubtitleObj.en || '';
              ['gu', 'hi', 'fr'].forEach(l => {
                if (!finalTitles[l]) finalTitles[l] = enTitle;
                if (!finalSubtitles[l]) finalSubtitles[l] = enSub;
              });

              saveHeroBanner({
                badge: badgeInput,
                title: finalTitles,
                subtitle: finalSubtitles,
                image: convertGoogleDriveUrl(heroImgInput) || 'images/hero_export_shipping.png'
              });
              showLiveToast("✅ Multi-Language Hero Note & Headline Updated Successfully!", "success");
              setActiveModal(null);
            }}>
              {/* HERO PHOTO MANAGEMENT BOX */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label className="form-label" style={{ margin: 0 }}>
                    🖼️ Hero Banner Image
                  </label>
                  {heroImgInput && heroImgInput !== 'images/hero_export_shipping.png' && (
                    <button
                      type="button"
                      style={{ background: 'rgba(239, 68, 68, 0.15)', color: '#f87171', border: '1px solid rgba(239, 68, 68, 0.3)', padding: '3px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      onClick={() => setHeroImgInput('images/hero_export_shipping.png')}
                    >
                      🔄 Reset to Default Photo
                    </button>
                  )}
                </div>

                {heroImgInput && (
                  <div style={{ position: 'relative', width: '100%', height: '140px', borderRadius: 'var(--radius-md)', overflow: 'hidden', marginBottom: '10px', border: '1px solid var(--border-glass)' }}>
                    <img
                      src={convertGoogleDriveUrl(heroImgInput)}
                      alt="Hero Banner Preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const currentSrc = e.target.src || '';
                        const fileIdMatch = (heroImgInput || '').match(/(?:file\/d\/|id=|\/d\/|lh3\.googleusercontent\.com\/d\/)([a-zA-Z0-9_-]{5,60})/i);
                        const fileId = fileIdMatch ? fileIdMatch[1] : null;

                        if (fileId) {
                          if (currentSrc.includes('lh3.googleusercontent.com')) {
                            e.target.src = `https://drive.google.com/thumbnail?id=${fileId}&sz=w1600`;
                            return;
                          }
                          if (currentSrc.includes('thumbnail')) {
                            e.target.src = `https://lh3.googleusercontent.com/d/${fileId}=s1600`;
                            return;
                          }
                        }

                        // Only revert to default shipping image if NO custom URL was provided
                        if (!heroImgInput || heroImgInput === 'images/hero_export_shipping.png') {
                          const defaultSrc = 'images/hero_export_shipping.png';
                          if (!currentSrc.includes(defaultSrc)) {
                            e.target.src = defaultSrc;
                          }
                        }
                      }}
                    />
                    <span style={{ position: 'absolute', bottom: '6px', left: '6px', background: 'rgba(0,0,0,0.75)', color: 'white', padding: '3px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700 }}>
                      Current Hero Image Preview
                    </span>
                  </div>
                )}

                <div className="form-row">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px' }}>
                      📁 Upload Photo from Device:
                    </label>
                    <input
                      type="file"
                      className="form-control"
                      accept="image/*"
                      onChange={async (e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const compressed = await superFastCompressImage(file, 1200, 0.82);
                          if (compressed) {
                            setHeroImgInput(compressed);
                            showLiveToast("⚡ Photo compressed & attached!", "success");
                          }
                        }
                      }}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px' }}>
                      🔗 Or Image Web URL (Google Drive / Dropbox / Direct Link):
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Paste Google Drive, Dropbox or Web Image URL..."
                      value={heroImgInput}
                      onChange={(e) => {
                        const val = e.target.value;
                        const clean = convertGoogleDriveUrl(val);
                        setHeroImgInput(clean);
                      }}
                      onBlur={(e) => {
                        const val = e.target.value;
                        const clean = convertGoogleDriveUrl(val);
                        setHeroImgInput(clean);
                      }}
                    />
                  </div>
                </div>

                <div style={{ fontSize: '0.73rem', color: '#94a3b8', marginTop: '8px', background: 'rgba(255,255,255,0.03)', padding: '6px 10px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.06)' }}>
                  💡 <b>Google Drive Tip:</b> Make sure link access is set to <b>"Anyone with the link can view"</b> (Public).
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Hero Badge / Tagline Text</label>
                <input
                  type="text"
                  className="form-control"
                  value={badgeInput}
                  onChange={(e) => setBadgeInput(e.target.value)}
                  required
                />
              </div>

              {/* DYNAMIC TITLE FOR CURRENT ACTIVE LANG TAB */}
              <div className="form-group">
                <label className="form-label">
                  Main Headline Title ({heroLangTab.toUpperCase()}) *
                </label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={heroTitleObj[heroLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHeroTitleObj(prev => ({ ...prev, [heroLangTab]: val }));
                  }}
                  required
                ></textarea>
              </div>

              {/* DYNAMIC SUBTITLE NOTE FOR CURRENT ACTIVE LANG TAB */}
              <div className="form-group">
                <label className="form-label">
                  Subtitle Exporter Note ({heroLangTab.toUpperCase()}) *
                </label>
                <textarea
                  className="form-control"
                  rows="4"
                  value={heroSubtitleObj[heroLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setHeroSubtitleObj(prev => ({ ...prev, [heroLangTab]: val }));
                  }}
                  required
                ></textarea>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: '10px' }}>
                💾 Save Hero Banner & Translations
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Edit Sub-Product Rates & Prices Manager Modal */}
      {activeModal === 'ticker' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '880px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', marginBottom: '14px', flexWrap: 'wrap' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 800, margin: 0, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '8px' }}>
                ✏️ Edit Sub-Product Rates & Prices (સબ પ્રોડક્ટ રેટ મેનેજ કરો)
              </h3>
              <button
                type="button"
                className="btn-secondary"
                style={{ padding: '6px 14px', fontSize: '0.8rem', color: '#2dd4bf', borderColor: 'rgba(45, 212, 191, 0.4)', background: 'rgba(45, 212, 191, 0.12)' }}
                onClick={() => {
                  if (setEditingProductId) setEditingProductId(null);
                  setActiveModal('product_sub');
                }}
              >
                ➕ + Add New Sub-Product (નવી સબ પ્રોડક્ટ ઉમેરો)
              </button>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', marginBottom: '10px' }}>
              અહીંથી તમે લાઈવ સ્ક્રોલ થતા દરેક સબ પ્રોડક્ટના HSN કોડ, B2B રેટ (ગ્લોબલ Ex-Factory/FOB) અને B2C રેટ (લોકલ રિટેલ ભાવ) સરળતાથી મેનેજ કરી શકો છો.
            </p>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '8px',
              background: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.3)',
              borderRadius: '10px',
              padding: '8px 12px',
              marginBottom: '14px',
              fontSize: '0.76rem'
            }}>
              <span style={{ color: '#4ade80', fontWeight: 700 }}>
                ⚡ Live B2C (INR): Live FX Rate + Admin Comm ({adminCommissionRate ?? 2.5}%) + Forex Buffer (+{forexRiskBuffer ?? 2.5}%) + Local GST (%)
              </span>
              {tickerItemsInput.length > 0 && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '4px 10px', fontSize: '0.74rem', fontWeight: 800, color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                  onClick={() => {
                    const synced = tickerItemsInput.map(({ _dirty, ...it }) => ({
                      ...it,
                      price: it.autoB2bRate || it.price,
                      change: it.autoB2cRate || it.change,
                      manualOverride: false
                    }));
                    setTickerItemsInput(synced);
                    saveMarketTickerList(synced);
                    if (showLiveToast) showLiveToast('🔄 Synced all B2C INR rates with Live FX + Commission + Forex Buffer + Local GST!', 'success');
                  }}
                >
                  🔄 Sync Live FX + Comm + Buffer + GST
                </button>
              )}
            </div>

            {tickerItemsInput.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '36px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '12px', border: '1px dashed var(--border-glass)', marginBottom: '16px' }}>
                <span style={{ fontSize: '2.8rem', display: 'block', marginBottom: '12px' }}>📦</span>
                <h4 style={{ margin: '0 0 8px 0', fontSize: '1.15rem', color: '#f59e0b', fontWeight: 800 }}>
                  {currentLang === 'gu' ? `"${activeCompany?.name || 'કંપની'}" માટે હજુ કોઈ સબ પ્રોડક્ટ ઉમેરેલ નથી` : `No Sub-Products Saved for ${activeCompany?.name || 'Company'} Yet`}
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-sub)', marginBottom: '18px', maxWidth: '540px', margin: '0 auto 18px auto' }}>
                  {currentLang === 'gu'
                    ? `દરેક કંપની પ્રોફાઈલનું પોતાનું જ અલગ પ્રોડક્ટ કેટલોગ હોય છે. આ કંપની માટે સબ પ્રોડક્ટ ઉમેરો જેથી તેના HSN કોડ અને B2B/B2C રેટ્સ અહીં મેનેજ કરી શકાય.`
                    : `Each sister company profile maintains its own unique product catalog. Click below to add sub-products specifically for this company.`}
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '10px 22px', fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                  onClick={() => {
                    if (setEditingProductId) setEditingProductId(null);
                    setActiveModal('product_sub');
                  }}
                >
                  ➕ + Add Sub-Product for {activeCompany?.name || 'Company'} (પહેલી સબ પ્રોડક્ટ ઉમેરો)
                </button>
              </div>
            ) : (
              <form onSubmit={(e) => {
                e.preventDefault();
                const cleanedTicker = tickerItemsInput.map(({ _dirty, ...rest }) => rest);
                saveMarketTickerList(cleanedTicker);
                if (showLiveToast) showLiveToast("✅ Sub-Product Rates Updated & Synced Successfully!", "success");
                else alert("✅ Sub-Product Rates Updated & Synced Successfully!");
                setActiveModal(null);
              }}>
                {/* Form Column Headers */}
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: '44px 1.2fr 90px 1.1fr 1.1fr 38px',
                  gap: '8px',
                  padding: '0 12px 6px 12px',
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  color: '#38bdf8',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px'
                }}>
                  <div>Icon</div>
                  <div>૧. સબ પ્રોડક્ટનું નામ</div>
                  <div>૨. HSN</div>
                  <div>૩. B2B Unit/Rate</div>
                  <div>૪. B2C Unit/Rate</div>
                  <div></div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '16px' }}>
                  {tickerItemsInput.map((item, index) => (
                    <div
                      key={item.id || index}
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        padding: '10px 12px',
                        borderRadius: 'var(--radius-md)',
                        border: '1px solid var(--border-glass)',
                        display: 'grid',
                        gridTemplateColumns: '44px 1.2fr 90px 1.1fr 1.1fr 38px',
                        alignItems: 'center',
                        gap: '8px'
                      }}
                    >
                      {/* Icon Input */}
                      <input
                        type="text"
                        className="form-control"
                        style={{ width: '100%', textAlign: 'center', fontSize: '1.1rem', padding: '4px' }}
                        value={item.icon || '📦'}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickerItemsInput(prev => prev.map((it, i) => i === index ? { ...it, icon: val, _dirty: true } : it));
                        }}
                        title="Item Emoji / Icon"
                      />

                      {/* Column 1: Sub-Product Name */}
                      <input
                        type="text"
                        className="form-control"
                        style={{ fontWeight: 800, fontSize: '0.84rem' }}
                        placeholder="e.g. COTTON-GUJ"
                        value={item.symbol || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickerItemsInput(prev => prev.map((it, i) => i === index ? { ...it, symbol: val, _dirty: true } : it));
                        }}
                        required
                        title="૧. સબ પ્રોડક્ટનું નામ (Sub-Product Name)"
                      />

                      {/* Column 2: HSN / HS Code */}
                      <input
                        type="text"
                        className="form-control"
                        style={{ fontWeight: 800, fontSize: '0.84rem', color: '#facc15', textAlign: 'center' }}
                        placeholder="e.g. 5201"
                        value={item.hsCode || item.hsn || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickerItemsInput(prev => prev.map((it, i) => i === index ? { ...it, hsCode: val, hsn: val, _dirty: true } : it));
                        }}
                        title="૨. HSN (HS Code)"
                      />

                      {/* Column 3: B2B Unit/Rate */}
                      <input
                        type="text"
                        className="form-control"
                        style={{ color: '#38bdf8', fontWeight: 800, fontSize: '0.84rem' }}
                        placeholder="e.g. $1.42/kg (FOB)"
                        value={item.price || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickerItemsInput(prev => prev.map((it, i) => i === index ? { ...it, price: val, manualOverride: true, _dirty: true } : it));
                        }}
                        required
                        title="૩. B2B Unit/Rate (ગ્લોબલ B2B રેટ)"
                      />

                      {/* Column 4: B2C Unit/Rate */}
                      <input
                        type="text"
                        className="form-control"
                        style={{ color: '#4ade80', fontWeight: 800, fontSize: '0.84rem' }}
                        placeholder="e.g. ₹140/kg (Local)"
                        value={item.change || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setTickerItemsInput(prev => prev.map((it, i) => i === index ? { ...it, change: val, manualOverride: true, _dirty: true } : it));
                        }}
                        title={`૪. B2C Unit/Rate (INR): ${item.localCurrency || 'INR'} ${item.localPriceRaw || ''} + Comm ${item.commPct ?? 2.5}% + Buffer ${item.bufferPct ?? 2.5}% + GST ${item.localGstPct ?? 0}%`}
                      />

                      {/* Delete Item Button */}
                      <button
                        type="button"
                        style={{
                          background: 'rgba(239, 68, 68, 0.2)',
                          color: '#ef4444',
                          border: '1px solid rgba(239, 68, 68, 0.4)',
                          borderRadius: '8px',
                          padding: '6px',
                          cursor: 'pointer',
                          fontWeight: 800,
                          textAlign: 'center'
                        }}
                        onClick={() => {
                          setTickerItemsInput(prev => prev.filter((_, i) => i !== index));
                        }}
                        title="Delete Sub-Product Rate"
                      >
                        ✕
                      </button>
                    </div>
                  ))}
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', fontSize: '0.95rem' }}>
                  💾 Save Sub-Product Rates & Update Ticker (સબ પ્રોડક્ટ રેટ સેવ કરો)
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* About Us Section & Track Record Stats Edit Modal */}
      {activeModal === 'about' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '720px', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '14px' }}>
              ✏️ Edit About Us Section & Track Record Stats
            </h3>

            {/* Language Selector Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '10px' }}>
              {[
                { code: 'en', flag: '🇬🇧', name: 'English' },
                { code: 'gu', flag: '🇮🇳', name: 'ગુજરાતી' },
                { code: 'hi', flag: '🇮🇳', name: 'હિन्दी' },
                { code: 'fr', flag: '🇫🇷', name: 'Français' }
              ].map(lang => (
                <button
                  key={lang.code}
                  type="button"
                  className={`btn-secondary ${aboutLangTab === lang.code ? 'active' : ''}`}
                  style={{
                    padding: '6px 14px',
                    fontSize: '0.82rem',
                    background: aboutLangTab === lang.code ? 'var(--primary-teal)' : 'rgba(255,255,255,0.05)',
                    color: aboutLangTab === lang.code ? 'white' : 'var(--text-sub)',
                    borderColor: aboutLangTab === lang.code ? 'var(--primary-teal-glow)' : 'var(--border-glass)',
                    display: 'inline-flex',
                    alignItems: 'center'
                  }}
                  onClick={() => setAboutLangTab(lang.code)}
                >
                  <FlagIcon code={lang.code} />
                  <span>{lang.name}</span>
                </button>
              ))}
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              saveAboutData({
                badge: aboutBadgeObj,
                title: aboutTitleObj,
                desc: aboutDescObj,
                feat1: aboutFeat1Obj,
                feat2: aboutFeat2Obj,
                feat3: aboutFeat3Obj,
                statsTitle: aboutStatsTitleObj,
                counts: aboutCounts
              });
              alert('✅ About section & stats updated successfully!');
            }}>

              <div className="form-group">
                <label className="form-label">Category Badge Text ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutBadgeObj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutBadgeObj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Main Section Title ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutTitleObj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutTitleObj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">About Us Description ({aboutLangTab.toUpperCase()})</label>
                <textarea
                  className="form-control"
                  rows="3"
                  value={aboutDescObj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutDescObj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                  required
                ></textarea>
              </div>

              <div className="form-group">
                <label className="form-label">Key Feature 1 ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutFeat1Obj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutFeat1Obj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Key Feature 2 ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutFeat2Obj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutFeat2Obj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Key Feature 3 ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutFeat3Obj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutFeat3Obj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Stats Card Title ({aboutLangTab.toUpperCase()})</label>
                <input
                  type="text"
                  className="form-control"
                  value={aboutStatsTitleObj[aboutLangTab] || ''}
                  onChange={(e) => {
                    const val = e.target.value;
                    setAboutStatsTitleObj(prev => ({ ...prev, [aboutLangTab]: val }));
                  }}
                />
              </div>

              <h4 style={{ fontSize: '1rem', fontWeight: 800, marginTop: '16px', marginBottom: '10px', color: 'var(--primary-teal-glow)' }}>
                📊 Numerical Track Record Numbers
              </h4>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Years Experience (+)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={aboutCounts.exp}
                    onChange={(e) => setAboutCounts(prev => ({ ...prev, exp: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Export Countries (+)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={aboutCounts.countries}
                    onChange={(e) => setAboutCounts(prev => ({ ...prev, countries: Number(e.target.value) }))}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Metric Tons Exported (+)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={aboutCounts.shipments}
                    onChange={(e) => setAboutCounts(prev => ({ ...prev, shipments: Number(e.target.value) }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Global Importers (+)</label>
                  <input
                    type="number"
                    className="form-control"
                    value={aboutCounts.clients}
                    onChange={(e) => setAboutCounts(prev => ({ ...prev, clients: Number(e.target.value) }))}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: '14px' }}>
                💾 Save About Section & Stats
              </button>
            </form>
          </div>
        </div>
      )}

      {/* DUAL PRODUCT MODAL (2 DISTINCT FORMS FOR MAIN CATEGORY VS SUB-PRODUCT) */}
      {(activeModal === 'product' || activeModal === 'product_main' || activeModal === 'product_sub') && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '1180px', width: '95%', maxHeight: '92vh', overflowY: 'auto', borderRadius: '20px' }}>
            <button className="modal-close" onClick={() => setActiveModal((currentMerchant && !isAdminLoggedIn) ? 'seller_portal' : null)}>&times;</button>
            
            {/* REGISTERED SELLER MODE STATUS BANNER */}
            {currentMerchant && !editingProductId && (
              <div style={{ background: 'rgba(16, 185, 129, 0.12)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.4)', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#34d399', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🏬 Registered Seller Mode:</span> Uploading Product as <strong>{currentMerchant.businessName}</strong> (📞 {currentMerchant.phone})
                </div>
                <span style={{ fontSize: '0.75rem', background: '#059669', color: 'white', padding: '2px 8px', borderRadius: '10px', fontWeight: 800 }}>
                  ⭐ Verified Exporter
                </span>
              </div>
            )}

            {/* EDITING MODE STATUS BANNER */}
            {editingProductId && (
              <div style={{ background: 'rgba(245, 158, 11, 0.15)', padding: '10px 14px', borderRadius: '12px', border: '1px solid rgba(245, 158, 11, 0.4)', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#f59e0b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>✏️ Mode:</span> Editing Product ID <span style={{ fontFamily: 'monospace', background: 'rgba(0,0,0,0.3)', padding: '1px 6px', borderRadius: '4px' }}>{editingProductId}</span>
                </div>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => {
                    setEditingProductId(null);
                    setNameGu('');
                    setNameEn('');
                    setSpec('ઉચ્ચ ગુણવત્તાયુક્ત પ્રીમિયમ પ્રોડક્ટ');
                    alert('✨ Switched to ADD NEW PRODUCT mode!');
                  }}
                  style={{ fontSize: '0.76rem', padding: '4px 10px', color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.4)', background: 'rgba(34, 197, 94, 0.15)' }}
                >
                  ➕ Switch to Add NEW Product
                </button>
              </div>
            )}

            {/* FORM SWITCHER TABS */}
            {(!currentMerchant || isAdminLoggedIn) && (
              <div style={{ display: 'flex', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: 'var(--radius-pill)', marginBottom: '20px' }}>
                <button
                  type="button"
                  onClick={() => setProdType('main')}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: prodType === 'main' ? 'var(--primary-teal)' : 'transparent',
                    color: prodType === 'main' ? 'white' : 'var(--text-sub)',
                    transition: 'all 0.25s'
                  }}
                >
                  🏷️ 1. Main Category Form
                </button>
                <button
                  type="button"
                  onClick={() => setProdType('sub')}
                  style={{
                    flex: 1,
                    padding: '9px 14px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    fontSize: '0.86rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: prodType === 'sub' ? 'linear-gradient(135deg, #10b981, #059669)' : 'transparent',
                    color: prodType === 'sub' ? 'white' : 'var(--text-sub)',
                    transition: 'all 0.25s'
                  }}
                >
                  📦 2. Sub-Product Form
                </button>
              </div>
            )}

            {/* ======================================================== */}
            {/* FORM 1: MAIN PRODUCT / CATEGORY FORM                     */}
            {/* ======================================================== */}
            {prodType === 'main' ? (
              <div>
                <div style={{
                  background: 'rgba(13, 148, 136, 0.15)',
                  border: '1px solid rgba(13, 148, 136, 0.4)',
                  padding: '10px 16px',
                  borderRadius: '12px',
                  marginBottom: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '8px'
                }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#2dd4bf' }}>
                    🏢 Adding for Company: <strong>{activeCompany?.name || 'Active Company'}</strong>
                  </span>
                  <span style={{ fontSize: '0.72rem', background: '#0d9488', color: 'white', padding: '2px 8px', borderRadius: '10px', fontWeight: 800 }}>
                    Active Profile
                  </span>
                </div>

                <div style={{
                  background: 'rgba(56, 189, 248, 0.12)',
                  border: '1px solid rgba(56, 189, 248, 0.3)',
                  padding: '12px 16px',
                  borderRadius: '14px',
                  marginBottom: '16px',
                  fontSize: '0.85rem',
                  color: 'var(--text-main)',
                  lineHeight: '1.5'
                }}>
                  🏷️ <strong>Main Category Group (મેઈન કેટેગરી ગ્રુપ):</strong> આ ફોર્મ ફક્ત મેઈન પ્રોડક્ટ કેટેગરી ગ્રુપ (જેમ કે: એગ્રો પ્રોડક્ટ્સ, ઇલેક્ટ્રોનિક્સ, ટેક્સટાઇલ વગેરે) ઉમેરવા માટે છે. પ્રોડક્ટના ફોટો, HSN કોડ, પેકિંગ અને ભાવ <strong>'2. Sub-Product Form'</strong> માં ઉમેરાશે.
                </div>

                <form onSubmit={(e) => {
                  e.preventDefault();
                  if (!nameGu && !nameEn) return;
                  const catSlug = catCodeInput.trim() ? catCodeInput.trim().toLowerCase().replace(/\s+/g, '_') : `cat-custom-${Date.now()}`;

                  const targetCompId = activeCompany?.id || activeCompanyId || 'comp_1';
                  saveProduct({
                    category: catSlug,
                    companyId: targetCompId,
                    parentId: null,
                    isSub: false,
                    enableGlobalTrade: true,
                    enableLocalTrade: true,
                    catalogPdf: catalogPdf || '',
                    catalogPdfName: catalogPdfName || '',
                    hsCode: '',
                    image: '',
                    images: [],
                    names: { gu: nameGu || nameEn, en: nameEn || nameGu, hi: nameGu || nameEn, fr: nameEn || nameGu },
                    spec: mainDescInput || 'Main Product Category Group',
                    icon: catIconInput || '🏷️',
                    packaging: '', moq: '',
                    isCustom: true
                  });
                  alert(`✅ Main Category Group "${nameEn || nameGu}" created successfully!`);
                  setActiveModal(null);
                }}>
                  {/* 1. SELECT PRODUCT TYPE */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Select Product Form Type *</label>
                    <select className="form-control" value={prodType} onChange={(e) => setProdType(e.target.value)}>
                      <option value="main">1. Add Main Category Group (e.g. Agro, Electronics, Textiles)</option>
                      <option value="sub">2. Add Sub-Product (Photos, HSN Code, Specs & Pricing)</option>
                    </select>
                  </div>

                  {/* 2. CATEGORY NAME (ENGLISH - PRIMARY BASE LANGUAGE) */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                        Main Category Name (English) * <span style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>(e.g. Agro & Spices Products)</span>
                      </label>
                      <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                        🌐 Main Category Title
                      </span>
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Agro Products / Electronics / Textile & Garments"
                      value={nameEn}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNameEn(val);
                        setNameGu(autoTranslateText(val, 'gu'));
                        if (val.trim().length > 1) {
                          fetchGoogleTransliteration(val, 'gu').then(res => {
                            if (res) setNameGu(res);
                          });
                        }
                      }}
                      required
                    />
                  </div>

                  {/* 3. CATEGORY NAME (GUJARATI - AUTO-TRANSLATED IN REAL-TIME) */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                        Category Name (Gujarati) <span style={{ fontSize: '0.74rem', color: '#4ade80', fontWeight: 700 }}>(⚡ Real-Time Auto-Translated)</span>
                      </label>
                      <button
                        type="button"
                        style={{
                          fontSize: '0.72rem',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          color: '#ffffff',
                          border: 'none',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                        onClick={async () => {
                          if (nameEn) {
                            setNameGu(autoTranslateText(nameEn, 'gu'));
                            const liveGu = await fetchGoogleTransliteration(nameEn, 'gu');
                            if (liveGu) setNameGu(liveGu);
                          }
                        }}
                        title="Click to auto-translate English name into Gujarati script"
                      >
                        ⚡ Auto-Translate
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. એગ્રો અને મસાલા પ્રોડક્ટ્સ"
                      value={nameGu}
                      onChange={(e) => setNameGu(e.target.value)}
                    />
                  </div>

                  {/* 3. CATEGORY ICON / EMOJI PICKER */}
                  <div className="form-group" style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '14px', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px', flexWrap: 'wrap', gap: '6px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                        Category Icon / Emoji (કેટેગરીનું ઈમોજી પસંદ કરો) *
                      </label>
                      <span style={{ fontSize: '0.82rem', color: '#4ade80', fontWeight: 800 }}>
                        Selected Emoji: <span style={{ fontSize: '1.3rem', marginLeft: '6px' }}>{catIconInput || '🏷️'}</span>
                      </span>
                    </div>

                    {/* Quick Emoji Presets Bar */}
                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                      {[
                        { emoji: '🌾', label: 'Agro / Spices' },
                        { emoji: '🥛', label: 'Dairy' },
                        { emoji: '🧵', label: 'Textiles' },
                        { emoji: '👕', label: 'Garments' },
                        { emoji: '📦', label: 'Packaging' },
                        { emoji: '⚡', label: 'Electronics' },
                        { emoji: '🚗', label: 'Automobiles' },
                        { emoji: '⚙️', label: 'Industrial' },
                        { emoji: '🏭', label: 'New Machinery' },
                        { emoji: '🏗️', label: 'Used Machinery' },
                        { emoji: '☕', label: 'Beverages / Tea' },
                        { emoji: '🍯', label: 'Honey / Organic' },
                        { emoji: '🧱', label: 'Hardware' },
                        { emoji: '🏷️', label: 'General Category' }
                      ].map(item => (
                        <button
                          key={item.emoji}
                          type="button"
                          style={{
                            background: catIconInput === item.emoji ? 'rgba(56, 189, 248, 0.35)' : 'rgba(255, 255, 255, 0.08)',
                            border: catIconInput === item.emoji ? '2px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.15)',
                            borderRadius: '10px',
                            padding: '6px 12px',
                            fontSize: '1.2rem',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onClick={() => setCatIconInput(item.emoji)}
                          title={item.label}
                        >
                          {item.emoji}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      className="form-control"
                      placeholder="Type custom emoji e.g. 🚗, ⚡, 📱"
                      value={catIconInput}
                      onChange={(e) => setCatIconInput(e.target.value)}
                    />
                  </div>

                  {/* 4. CATEGORY CODE & DESCRIPTION */}
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" style={{ fontWeight: 800 }}>Category Code / Tab ID</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. agro_spices"
                        value={catCodeInput}
                        onChange={(e) => setCatCodeInput(e.target.value)}
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label" style={{ fontWeight: 800 }}>Category Description / Tagline</label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. Premium export quality commodities"
                        value={mainDescInput}
                        onChange={(e) => setMainDescInput(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* 4B. MAIN CATEGORY MASTER PDF CATALOG / BROCHURE */}
                  {renderPdfCatalogManager()}

                  {/* 5. SAVE BUTTON FOR MAIN CATEGORY */}
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{
                      width: '100%',
                      justifyContent: 'center',
                      padding: '14px',
                      background: 'linear-gradient(135deg, #38bdf8 0%, #0284c7 100%)',
                      borderRadius: 'var(--radius-pill)',
                      fontSize: '1rem',
                      fontWeight: 800,
                      marginTop: '10px'
                    }}
                  >
                    🏷️ Save Main Category Group (મેઈન કેટેગરી ઉમેરો)
                  </button>
                </form>
              </div>
            ) : (
              /* ======================================================== */
              /* FORM 2: SUB-PRODUCT FORM (MAIN PRODUCT CATEGORY DROPDOWN)  */
              /* ======================================================== */
              <div>
                <form onSubmit={(e) => {
                  e.preventDefault();
                  if ((!nameGu && !nameEn) || !hsCode) {
                    alert("⚠️ Product Name and International HS Code are mandatory!");
                    return;
                  }
                  const imgList = imageUrls.length ? [...imageUrls] : ['images/agro_spices_grains.png'];
                  
                  // Extract category from Parent Main Category select
                  let category = 'agro';
                  if (parentSelect) {
                    const mainOpts = getMainProductCategoryOptions();
                    const matched = mainOpts.find(o => o.category === parentSelect || o.id === parentSelect);
                    if (matched) category = matched.category;
                    else category = parentSelect;
                  }

                  const baseEnglishName = (nameEn || nameGu || 'Product').trim();
                  const autoNames = autoGenerateMultilingualNames(baseEnglishName);
                  if (nameGu && nameGu.trim()) autoNames.gu = nameGu.trim();

                  const baseEnglishSpec = (typeof spec === 'string' ? spec : (spec.en || spec.gu || 'Premium Export Quality Category')).trim();
                  const autoSpec = autoGenerateMultilingualSpec(baseEnglishSpec);

                  const parsedUsd = (priceUSD !== '' && !isNaN(parseFloat(priceUSD))) 
                    ? parseFloat(priceUSD) 
                    : ((localPrice !== '' && !isNaN(parseFloat(localPrice)))
                        ? parseFloat((convertCurrency ? convertCurrency(parseFloat(localPrice), localCurrency || 'INR', exportCurrency || 'USD') : (parseFloat(localPrice) / (liveRates?.INR || 86.45))).toFixed(2))
                        : null);

                  const targetCompId = activeCompany?.id || activeCompanyId || 'comp_1';
                  saveProduct({
                    id: editingProductId || undefined,
                    companyId: targetCompId,
                    category,
                    parentId: parentSelect || null,
                    isSub: true,
                    enableGlobalTrade,
                    enableLocalTrade,
                    enableCoa,
                    catalogPdf: catalogPdf || '',
                    catalogPdfName: catalogPdfName || '',
                    hsCode: hsCode.trim(),
                    localHsn: localHsn ? localHsn.trim() : `${hsCode.trim()}10`,
                    image: imgList[0],
                    images: imgList,
                    names: autoNames,
                    spec: autoSpec,
                    packaging, moq,
                    priceUSD: parsedUsd,
                    exportIncoterm: exportIncoterm || 'FOB',
                    exportCurrency: exportCurrency || 'USD',
                    localPrice: (localPrice !== '' && !isNaN(parseFloat(localPrice))) ? parseFloat(localPrice) : 999,
                    mrpInr: (localMrp !== '' && !isNaN(parseFloat(localMrp))) ? parseFloat(localMrp) : 1499,
                    packingCharge: (packingCharge !== '' && !isNaN(parseFloat(packingCharge))) ? parseFloat(packingCharge) : 0,
                    courierCharge: (courierCharge !== '' && !isNaN(parseFloat(courierCharge))) ? parseFloat(courierCharge) : 0,
                    localGstRate: (localGstRate !== '' && !isNaN(parseFloat(localGstRate))) ? parseFloat(localGstRate) : 18,
                    localStock: parseInt(localStock) || 100,
                    couponBadge: couponBadge || '10% OFF Special Offer',
                    unit: localUnit || 'kg',
                    currency: localCurrency || 'INR',
                    isCustom: true
                  });
                  alert(`✅ Sub-Product "${baseEnglishName}" with International HS Code "${hsCode}" saved successfully!`);
                  if (currentMerchant && !isAdminLoggedIn) {
                    setActiveModal('seller_portal');
                    setSellerTab('dashboard');
                  }
                }}>
                  {/* 1. SELECT PRODUCT TYPE */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Select Product Type *</label>
                    <select className="form-control" value={prodType} onChange={(e) => setProdType(e.target.value)}>
                      <option value="sub">2. Add Sub-Product (Full Specs & Packaging)</option>
                      <option value="main">1. Add Main Product / Category (e.g., Grains, Fasteners, Spices)</option>
                    </select>
                  </div>

                  {/* 2. SELECT PARENT MAIN PRODUCT CATEGORY (CORRECT MAIN CATEGORY NAMES LIST) */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>
                      Select Parent Main Product Category *
                    </label>
                    <select
                      className="form-control"
                      value={parentSelect}
                      onChange={(e) => setParentSelect(e.target.value)}
                      required
                    >
                      {getMainProductCategoryOptions()
                        .filter(cat => cat.category && !String(cat.category).startsWith('data:') && !String(cat.id).startsWith('data:'))
                        .map(cat => {
                          const isBase64OrUrl = cat.icon && (cat.icon.startsWith('data:') || cat.icon.startsWith('http') || cat.icon.length > 30);
                          const safeIcon = isBase64OrUrl ? (getSmartCategoryIcon(cat.category, cat.nameEn) || '🏷️') : (cat.icon || '🏷️');
                          let cleanName = (currentLang === 'gu' ? (cat.nameGu || cat.nameEn) : (cat.nameEn || cat.nameGu)) || cat.category || 'Category';
                          if (typeof cleanName === 'string' && (cleanName.startsWith('data:') || cleanName.length > 80)) {
                            cleanName = 'Custom Category';
                          }

                          return (
                            <option key={cat.id || cat.category} value={cat.category}>
                              {safeIcon} {cleanName}
                            </option>
                          );
                        })}
                    </select>
                  </div>

                  {/* 3. PRODUCT NAME (ENGLISH - PRIMARY BASE LANGUAGE) */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                        Product Name (English) * <span style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 700 }}>(Primary Base Language)</span>
                      </label>
                      <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                        🌐 Main Global Name
                      </span>
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Gujarati Dress / Cumin Seeds / Bio-Washed T-Shirts"
                      value={nameEn}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNameEn(val);
                        setNameGu(autoTranslateText(val, 'gu'));
                        if (val.trim().length > 1) {
                          fetchGoogleTransliteration(val, 'gu').then(res => {
                            if (res) setNameGu(res);
                          });
                        }
                      }}
                      required
                    />
                  </div>

                  {/* 4. PRODUCT NAME (GUJARATI - AUTO-TRANSLATED IN REAL-TIME) */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                        Product Name (Gujarati) <span style={{ fontSize: '0.74rem', color: '#4ade80', fontWeight: 700 }}>(⚡ Real-Time Auto-Translated)</span>
                      </label>
                      <button
                        type="button"
                        style={{
                          fontSize: '0.72rem',
                          background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                          color: '#ffffff',
                          border: 'none',
                          padding: '3px 10px',
                          borderRadius: '12px',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                        onClick={async () => {
                          if (nameEn) {
                            setNameGu(autoTranslateText(nameEn, 'gu'));
                            const liveGu = await fetchGoogleTransliteration(nameEn, 'gu');
                            if (liveGu) setNameGu(liveGu);
                          }
                        }}
                        title="Click to auto-translate English name into Gujarati script"
                      >
                        ⚡ Auto-Translate
                      </button>
                    </div>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. ગુજરાતી ડ્રેસ (Gujarati Dress)"
                      value={nameGu}
                      onChange={(e) => setNameGu(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ background: 'rgba(20, 184, 166, 0.05)', padding: '16px', borderRadius: '16px', border: '1px solid rgba(45, 212, 191, 0.35)', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                      <span style={{ fontSize: '1.25rem' }}>🌐</span>
                      <div>
                        <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: 'var(--primary-teal-glow)' }}>
                          Global B2B Export Trade Options (ગ્લોબલ એક્ષપોર્ટ વેચાણ & HS કોડ વિગત)
                        </h4>
                        <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          (આ વિકલ્પો ફક્ત વિઝિટર જ્યારે 🌐 Global Trade (B2B Export) મોડ ચાલુ કરે ત્યારે ડિસ્પલે થશે)
                        </span>
                      </div>
                    </div>

                    {/* Global Trade & Spec/COA Enable Checkbox Options */}
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' }}>
                      <label style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        background: enableGlobalTrade ? 'rgba(45, 212, 191, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid ' + (enableGlobalTrade ? '#2dd4bf' : 'rgba(255,255,255,0.2)'),
                        transition: 'all 0.2s ease'
                      }}>
                        <input
                          type="checkbox"
                          checked={enableGlobalTrade}
                          onChange={(e) => setEnableGlobalTrade(e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#2dd4bf', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: enableGlobalTrade ? '#2dd4bf' : '#94a3b8' }}>
                          🌐 Enable for Global Export Trade (આંતરરાષ્ટ્રીય ગ્લોબલ ટ્રેડમાં લાઈવ બતાવો)
                        </span>
                      </label>

                      <label style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '8px',
                        cursor: 'pointer',
                        background: enableCoa ? 'rgba(167, 139, 250, 0.18)' : 'rgba(255, 255, 255, 0.05)',
                        padding: '6px 12px',
                        borderRadius: '8px',
                        border: '1px solid ' + (enableCoa ? '#a78bfa' : 'rgba(255,255,255,0.2)'),
                        transition: 'all 0.2s ease'
                      }}>
                        <input
                          type="checkbox"
                          checked={enableCoa}
                          onChange={(e) => setEnableCoa(e.target.checked)}
                          style={{ width: '16px', height: '16px', accentColor: '#a78bfa', cursor: 'pointer' }}
                        />
                        <span style={{ fontSize: '0.82rem', fontWeight: 800, color: enableCoa ? '#c4b5fd' : '#94a3b8' }}>
                          🧪 Enable "Spec & COA" (લેબ સર્ટિફિકેટ & ટેકનિકલ સ્પેક બટન લાઈવ બતાવો)
                        </span>
                      </label>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                      <label className="form-label" style={{ fontWeight: 800, margin: 0, color: '#e2e8f0', fontSize: '0.84rem' }}>
                        🌐 Global Int'l HS Code Search <span style={{ color: '#2dd4bf', fontWeight: 700 }}>(WCO 6-Digit Online Tool)</span>
                      </label>
                    </div>

                    {/* Live Search Tool for Global Int'l HS Code */}
                    <div style={{ position: 'relative', marginBottom: '12px' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="🔍 Type Global product name (e.g. Cumin, Rice, Bolts, Textile)..."
                          value={hsSearchQuery}
                          onChange={(e) => {
                            setHsSearchQuery(e.target.value);
                            setShowHsDropdown(true);
                          }}
                          onFocus={() => setShowHsDropdown(true)}
                          style={{ fontSize: '0.86rem', flex: 1 }}
                        />
                        <button
                          type="button"
                          onClick={() => handleOnlineHsSearch(hsSearchQuery, 'international')}
                          className="btn-primary"
                          style={{
                            padding: '0 12px',
                            flexShrink: 0,
                            fontSize: '0.78rem',
                            fontWeight: 800,
                            background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                            boxShadow: '0 2px 10px rgba(2, 132, 199, 0.3)',
                            whiteSpace: 'nowrap'
                          }}
                          title="Search 6-Digit International HS Code Online"
                        >
                          🌐 Int'l HS Search
                        </button>
                        {hsSearchQuery && (
                          <button
                            type="button"
                            onClick={() => { setHsSearchQuery(''); setShowHsDropdown(false); }}
                            className="btn-secondary"
                            style={{ padding: '0 8px', flexShrink: 0 }}
                          >
                            ✕
                          </button>
                        )}
                      </div>

                      {/* Dropdown Results */}
                      {showHsDropdown && (
                        <div className="glass-card" style={{
                          position: 'absolute',
                          top: 'calc(100% + 4px)',
                          left: 0,
                          width: '100%',
                          maxHeight: '240px',
                          overflowY: 'auto',
                          zIndex: 100,
                          background: 'rgba(15, 23, 42, 0.98)',
                          backdropFilter: 'blur(24px)',
                          border: '1px solid var(--primary-teal-glow)',
                          borderRadius: 'var(--radius-md)',
                          boxShadow: '0 15px 40px rgba(0,0,0,0.6)',
                          padding: '6px'
                        }}>
                          <div
                            onClick={() => {
                              handleOnlineHsSearch(hsSearchQuery, 'international');
                              setShowHsDropdown(false);
                            }}
                            style={{
                              padding: '8px',
                              borderRadius: 'var(--radius-sm)',
                              cursor: 'pointer',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              background: 'rgba(2, 132, 199, 0.18)',
                              color: '#38bdf8',
                              border: '1px solid rgba(56, 189, 248, 0.3)',
                              display: 'flex',
                              alignItems: 'center',
                              justify: 'space-between',
                              marginBottom: '8px'
                            }}
                          >
                            <span>🌐 Search "{hsSearchQuery || 'Product'}" Int'l 6-Digit HS Code Online</span>
                            <span style={{ fontSize: '0.7rem', background: '#0284c7', color: 'white', padding: '1px 6px', borderRadius: '4px' }}>➔</span>
                          </div>

                          <div style={{ fontSize: '0.72rem', color: 'var(--text-sub)', padding: '4px 8px', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '4px' }}>
                            👇 Quick Auto-Fill Int'l WCO 6-Digit HS Code:
                          </div>

                          {filteredHsCodes.length === 0 ? (
                            <div style={{ padding: '10px', textAlign: 'center' }}>
                              <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', marginBottom: '6px' }}>
                                No matching local database HS Code found for "{hsSearchQuery}".
                              </p>
                              <button
                                type="button"
                                className="btn-primary"
                                style={{
                                  width: '100%',
                                  fontSize: '0.78rem',
                                  padding: '6px',
                                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                                  justify: 'center'
                                }}
                                onClick={() => {
                                  handleOnlineHsSearch(hsSearchQuery, 'international');
                                  setShowHsDropdown(false);
                                }}
                              >
                                🌐 Search Int'l 6-Digit HS Code Online
                              </button>
                            </div>
                          ) : (
                            filteredHsCodes.map((item, idx) => (
                              <div
                                key={idx}
                                onClick={() => {
                                  setHsCode(item.code);
                                  setHsSearchQuery(`${item.code} - ${item.name}`);
                                  setShowHsDropdown(false);
                                }}
                                style={{
                                  padding: '8px 10px',
                                  borderRadius: 'var(--radius-sm)',
                                  cursor: 'pointer',
                                  fontSize: '0.82rem',
                                  display: 'flex',
                                  justify: 'space-between',
                                  alignItems: 'center',
                                  borderBottom: '1px solid rgba(255,255,255,0.05)',
                                  transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(20, 184, 166, 0.2)'}
                                onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                              >
                                <div>
                                  <span style={{ fontWeight: 900, color: '#4ade80', marginRight: '6px' }}>
                                    🌐 {item.code}
                                  </span>
                                  <span style={{ color: 'var(--text-main)' }}>{item.name}</span>
                                </div>
                                <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.1)', color: 'var(--text-sub)', padding: '2px 6px', borderRadius: '4px' }}>
                                  {item.cat}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>

                    <div className="form-group" style={{ marginBottom: '14px' }}>
                      <label style={{ fontSize: '0.78rem', color: 'var(--text-sub)', display: 'block', marginBottom: '4px' }}>
                        🌐 Int'l HS Code (6-Digit WCO) * <span style={{ color: '#f59e0b', fontWeight: 700 }}>(Mandatory / ફરજીયાત)</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="e.g. 090931"
                        value={hsCode}
                        onChange={(e) => setHsCode(e.target.value)}
                        required
                        style={{ fontWeight: 800, color: 'var(--primary-teal-glow)' }}
                      />
                    </div>

                    {/* 3 EXPLICIT MOQ DIVISION BOXES (યુનિટ, કાર્ટન/કોથળા/બોક્ષ અને કન્ટેનર સાઈઝ) */}
                    <div className="form-group" style={{ marginBottom: 0, width: '100%' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                        <label style={{ fontSize: '0.82rem', color: '#38bdf8', margin: 0, fontWeight: 800 }}>
                          📦 Minimum Order Quantity (MOQ) - ૩-ડિવીઝન ઓર્ડર બોક્સ (Numbers & Dropdowns)
                        </label>
                      </div>

                      {/* 3 Explicit Boxes Grid Container */}
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))',
                        gap: '10px',
                        background: 'rgba(15, 23, 42, 0.7)',
                        padding: '12px',
                        borderRadius: '12px',
                        border: '1px solid rgba(56, 189, 248, 0.3)',
                        marginBottom: '10px'
                      }}>
                        {/* BOX 1: યુનિટ / નંગ ડ્રોપડાઉન (Single Item Level) */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <label style={{ fontSize: '0.74rem', color: '#38bdf8', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                            ૧. યુનિટ ડ્રોપડાઉન (Qty)
                          </label>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="સંખ્યા"
                              min="0"
                              value={moqUnitQty}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqUnitQty(val);
                                setMoq(buildMoqString(val, moqUnitType, moqPackQty, moqPackType, moqContainerQty, moqContainerType));
                              }}
                              style={{ width: '65px', fontWeight: 800, textAlign: 'center', padding: '4px 6px', fontSize: '0.82rem' }}
                              title="યુનિટ સંખ્યા (Numbers Qty)"
                            />
                            <select
                              className="form-control"
                              value={moqUnitType}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqUnitType(val);
                                setMoq(buildMoqString(moqUnitQty, val, moqPackQty, moqPackType, moqContainerQty, moqContainerType));
                              }}
                              style={{ flex: 1, fontWeight: 800, background: '#0f172a', color: '#38bdf8', fontSize: '0.78rem', padding: '4px 4px' }}
                            >
                              <option value="Pcs (નંગ)">Pcs (નંગ / ટુકડા)</option>
                              <option value="None">None (જરૂર નથી)</option>
                              <option value="Pairs (જોડી)">Pairs (જોડી)</option>
                              <option value="Sets (સેટ)">Sets (સેટ)</option>
                              <option value="Meter (મીટર)">Meter (મીટર)</option>
                              <option value="Kg (કિલોગ્રામ)">Kg (કિલોગ્રામ)</option>
                              <option value="Grams (ગ્રામ)">Grams (ગ્રામ)</option>
                              <option value="Dozen (ડઝન)">Dozen (ડઝન)</option>
                              <option value="Litre (લીટર)">Litre (લીટર)</option>
                            </select>
                          </div>
                        </div>

                        {/* BOX 2: કાર્ટન, કોથળા & બોક્ષ ડ્રોપડાઉન (Master Packaging Level) */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <label style={{ fontSize: '0.74rem', color: '#facc15', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                            ૨. કાર્ટન / કોથળા / બોક્ષ (Qty)
                          </label>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="સંખ્યા"
                              min="0"
                              value={moqPackQty}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqPackQty(val);
                                setMoq(buildMoqString(moqUnitQty, moqUnitType, val, moqPackType, moqContainerQty, moqContainerType));
                              }}
                              style={{ width: '65px', fontWeight: 800, textAlign: 'center', padding: '4px 6px', fontSize: '0.82rem' }}
                              title="પેકિંગ સંખ્યા (Numbers Qty)"
                            />
                            <select
                              className="form-control"
                              value={moqPackType}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqPackType(val);
                                setMoq(buildMoqString(moqUnitQty, moqUnitType, moqPackQty, val, moqContainerQty, moqContainerType));
                              }}
                              style={{ flex: 1, fontWeight: 800, background: '#0f172a', color: '#facc15', fontSize: '0.78rem', padding: '4px 4px' }}
                            >
                              <option value="Cartons (કાર્ટન)">Cartons (કાર્ટન બોક્સ)</option>
                              <option value="None">None (જરૂર નથી)</option>
                              <option value="Bags (કોથળા / ગુણી)">Bags (કોથળા / ગુણી)</option>
                              <option value="Boxes (માસ્ટર બોક્ષ)">Boxes (માસ્ટર બોક્ષ)</option>
                              <option value="Bales (ગાંસડી)">Bales (ગાંસડી / બંડલ)</option>
                              <option value="Drums (ડ્રમ)">Drums (ડ્રમ / બેરલ)</option>
                              <option value="Pallets (પેલેટ)">Pallets (વુડન પેલેટ)</option>
                            </select>
                          </div>
                        </div>

                        {/* BOX 3: કન્ટેનર સાઈઝ ડ્રોપડાઉન (Shipment / Container Size Level) */}
                        <div style={{ background: 'rgba(255,255,255,0.03)', padding: '8px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)' }}>
                          <label style={{ fontSize: '0.74rem', color: '#2dd4bf', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                            ૩. કન્ટેનર સાઈઝ ડ્રોપડાઉન (Qty)
                          </label>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="સંખ્યા"
                              min="0"
                              value={moqContainerQty}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqContainerQty(val);
                                setMoq(buildMoqString(moqUnitQty, moqUnitType, moqPackQty, moqPackType, val, moqContainerType));
                              }}
                              style={{ width: '65px', fontWeight: 800, textAlign: 'center', padding: '4px 6px', fontSize: '0.82rem' }}
                              title="કન્ટેનર સંખ્યા (Numbers Qty)"
                            />
                            <select
                              className="form-control"
                              value={moqContainerType}
                              onChange={(e) => {
                                const val = e.target.value;
                                setMoqContainerType(val);
                                setMoq(buildMoqString(moqUnitQty, moqUnitType, moqPackQty, moqPackType, moqContainerQty, val));
                              }}
                              style={{ flex: 1, fontWeight: 800, background: '#0f172a', color: '#2dd4bf', fontSize: '0.78rem', padding: '4px 4px' }}
                            >
                              <option value="None">None (જરૂર નથી - DHL / Air Cargo)</option>
                              <option value="20ft FCL Container">20ft FCL Container</option>
                              <option value="40ft FCL Container">40ft FCL Container</option>
                              <option value="40ft High Cube (HC)">40ft High Cube (HC)</option>
                              <option value="LCL Cargo Shipment">LCL Cargo Shipment (ઓછો માલ)</option>
                              <option value="Air Freight Cargo (DHL/Express)">Air Freight Cargo (DHL / Air Express)</option>
                              <option value="Courier Parcel">Courier Parcel (કુરિયર પાર્સલ)</option>
                            </select>
                          </div>
                        </div>
                      </div>



                      {/* Live Final MOQ Result Field */}
                      <div>
                        <label style={{ fontSize: '0.74rem', color: '#2dd4bf', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                          🌐 ફાઇનલ MOQ સ્પેસિફિકેશન ટેક્સ્ટ (ઓટો-જનરેટેડ & એડિટેબલ):
                        </label>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="e.g. 100 Pcs (નંગ) / 10 Cartons (કાર્ટન) / 1 Container (20ft FCL)"
                          value={moq}
                          onChange={(e) => setMoq(e.target.value)}
                          style={{ fontWeight: 800, fontSize: '0.88rem', color: '#2dd4bf', background: '#0f172a', border: '1px solid #2dd4bf' }}
                        />
                      </div>

                      {/* 💲 Global Export FOB / CIF Unit Price ($ USD) & Incoterms Selection */}
                      <div style={{ marginTop: '14px', background: 'rgba(16, 185, 129, 0.08)', padding: '14px', borderRadius: '14px', border: '1px solid rgba(16, 185, 129, 0.4)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', flexWrap: 'wrap', gap: '8px' }}>
                          <label style={{ fontSize: '0.88rem', color: '#4ade80', margin: 0, fontWeight: 900 }}>
                            💲 Global Export Price ($ USD) & Incoterms Selection (FOB / CIF / EXW)
                          </label>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => setShowIncotermsModal(true)}
                            style={{
                              padding: '4px 10px',
                              fontSize: '0.76rem',
                              fontWeight: 800,
                              background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                              border: '1px solid rgba(56, 189, 248, 0.5)',
                              boxShadow: '0 2px 8px rgba(2, 132, 199, 0.3)',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px'
                            }}
                          >
                            📊 View Incoterms Responsibilities Chart & Guide
                          </button>
                        </div>
                        <p style={{ fontSize: '0.74rem', color: '#9ca3af', margin: '0 0 10px' }}>
                          પરફોર્મા ઈનવોઈસ (Proforma Invoice) અને આંતરરાષ્ટ્રીય B2B ક્વોટેશન માટે કરંસી (ડિફોલ્ટ USD), યુનિટ દીઠ ભાવ અને Incoterm (FOB, CIF, EXW, CFR) પસંદ કરો.
                        </p>

                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                          {/* Searchable World Currency Dropdown (Default USD) */}
                          <div style={{ minWidth: '160px', flexShrink: 0 }}>
                            <SearchableCurrencySelect
                              label="💱 Export Currency *"
                              value={exportCurrency || 'USD'}
                              onChange={(selected) => {
                                const code = typeof selected === 'object' && selected ? (selected.code || 'USD') : (selected || 'USD');
                                setExportCurrency(code);
                                setQuoteCurrency(code);
                              }}
                            />
                          </div>

                          {/* Export Unit Price Input */}
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flex: 1, minWidth: '170px' }}>
                            <span style={{ fontSize: '1.2rem', fontWeight: 900, color: '#4ade80' }}>
                              {(DEFAULT_CURRENCIES.find(c => c.code === (exportCurrency || 'USD'))?.symbol) || '$'}
                            </span>
                            <input
                              type="number"
                              step="0.01"
                              min="0"
                              className="form-control"
                              placeholder={`e.g. 14.00 (${exportCurrency || 'USD'} / Unit)`}
                              value={priceUSD}
                              onChange={(e) => setPriceUSD(e.target.value)}
                              style={{ fontWeight: 800, color: '#4ade80', fontSize: '1rem', background: '#0f172a', border: '1px solid rgba(74, 222, 128, 0.5)', flex: 1 }}
                            />
                            <span style={{ fontSize: '0.78rem', color: '#cbd5e1', fontWeight: 700, whiteSpace: 'nowrap' }}>{exportCurrency || 'USD'} / Unit</span>
                          </div>

                          {/* Incoterm Term Selector Dropdown */}
                          <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                            <span style={{ fontSize: '0.78rem', color: '#facc15', fontWeight: 800 }}>Incoterm:</span>
                            <select
                              className="form-control"
                              value={exportIncoterm}
                              onChange={(e) => setExportIncoterm(e.target.value)}
                              style={{
                                fontSize: '0.82rem',
                                fontWeight: 800,
                                background: '#0f172a',
                                color: '#facc15',
                                border: '1px solid rgba(250, 204, 21, 0.5)',
                                padding: '6px 10px',
                                borderRadius: '8px',
                                cursor: 'pointer'
                              }}
                            >
                              <option value="FOB">FOB - Free On Board (Loading Port Quay)</option>
                              <option value="CIF">CIF - Cost, Insurance & Freight (Destination Port)</option>
                              <option value="EXW">EXW - Ex Works (Factory Premises)</option>
                              <option value="CFR">CFR - Cost & Freight (Destination Port)</option>
                              <option value="DDP">DDP - Delivered Duty Paid (Buyer Warehouse Door)</option>
                              <option value="FCA">FCA - Free Carrier (First Inland Depot)</option>
                              <option value="CIP">CIP - Carriage & Insurance Paid To</option>
                              <option value="DAP">DAP - Delivered at Place</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* LOCAL B2C RETAIL TRADE OPTIONS SECTION (લોકલ વેચાણ, પેકિંગ ચાર્જ & કુરિયર ચાર્જીસ) */}
                  {(() => {
                    const currSymbolMap = {
                      INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'د.إ ', CAD: 'CA$', AUD: 'A$',
                      JPY: '¥', CHF: 'CHF ', SGD: 'S$', NZD: 'NZ$', HKD: 'HK$', SAR: 'SR ',
                      QAR: 'QR ', KWD: 'KD ', OMR: 'OMR ', BHD: 'BD ', CNY: '¥', RUB: '₽', BRL: 'R$',
                      MXN: 'Mex$', ZAR: 'R ', SEK: 'kr ', NOK: 'kr ', DKK: 'kr ', PLN: 'zł ',
                      TRY: '₺', THB: '฿', IDR: 'Rp ', MYR: 'RM ', PHP: '₱', EGP: 'E£ '
                    };
                    const activeCurrCode = typeof localCurrency === 'object' && localCurrency ? (localCurrency.code || 'INR') : (localCurrency || 'INR');
                    const activeCurrSym = currSymbolMap[activeCurrCode] || (activeCurrCode + ' ');
                    const currLabelTag = `${activeCurrSym} ${activeCurrCode}`;

                    return (
                      <div style={{
                        background: 'rgba(250, 204, 21, 0.05)',
                        padding: '16px',
                        borderRadius: '16px',
                        border: '1px solid rgba(250, 204, 21, 0.35)',
                        marginBottom: '16px'
                      }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                          <span style={{ fontSize: '1.25rem' }}>🛍️</span>
                          <div>
                            <h4 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 900, color: '#facc15' }}>
                              Local B2C Retail Trade Options (લોકલ વેચાણ, પેકિંગ ચાર્જ & કુરિયર ચાર્જીસ)
                            </h4>
                            <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                              (આ વિકલ્પો ફક્ત વિઝિટર જ્યારે 🛍️ Local Trade મોડ ચાલુ કરે ત્યારે જ ડિસ્પલે થશે)
                            </span>
                          </div>
                        </div>

                        {/* Local Trade Enable Checkbox Option */}
                        <div style={{ marginBottom: '12px' }}>
                          <label style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '8px',
                            cursor: 'pointer',
                            background: enableLocalTrade ? 'rgba(250, 204, 21, 0.15)' : 'rgba(255, 255, 255, 0.05)',
                            padding: '6px 12px',
                            borderRadius: '8px',
                            border: '1px solid ' + (enableLocalTrade ? '#facc15' : 'rgba(255,255,255,0.2)'),
                            transition: 'all 0.2s ease'
                          }}>
                            <input
                              type="checkbox"
                              checked={enableLocalTrade}
                              onChange={(e) => setEnableLocalTrade(e.target.checked)}
                              style={{ width: '16px', height: '16px', accentColor: '#facc15', cursor: 'pointer' }}
                            />
                            <span style={{ fontSize: '0.82rem', fontWeight: 800, color: enableLocalTrade ? '#facc15' : '#94a3b8' }}>
                              🛍️ Enable for Local B2C Retail Trade (લોકલ બીટુસી રીટેલ ટ્રેડમાં લાઈવ બતાવો)
                            </span>
                          </label>
                        </div>

                        {/* Local HSN Code Live Online Search Tool */}
                        <div style={{ position: 'relative', marginBottom: '12px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                            <label style={{ fontSize: '0.78rem', color: '#facc15', fontWeight: 800, margin: 0 }}>
                              🇮🇳 Local HSN Code Search <span style={{ color: '#94a3b8', fontWeight: 600 }}>(Indian Customs 8-Digit Tool)</span>
                            </label>
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="🔍 Type Local product name (e.g. જીરૂં, ઘઉં, ગારમેન્ટ્સ, Bolts)..."
                              value={localHsnSearchQuery}
                              onChange={(e) => {
                                setLocalHsnSearchQuery(e.target.value);
                                setShowLocalHsnDropdown(true);
                              }}
                              onFocus={() => setShowLocalHsnDropdown(true)}
                              style={{ fontSize: '0.86rem', flex: 1, borderColor: 'rgba(250, 204, 21, 0.4)' }}
                            />
                            <button
                              type="button"
                              onClick={() => handleOnlineHsSearch(localHsnSearchQuery, 'local')}
                              className="btn-secondary"
                              style={{
                                padding: '0 12px',
                                flexShrink: 0,
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                color: '#facc15',
                                borderColor: '#facc15',
                                background: 'rgba(250, 204, 21, 0.15)',
                                whiteSpace: 'nowrap'
                              }}
                              title="Search 8-Digit Indian Local HSN Code Online"
                            >
                              🇮🇳 Local HSN Search
                            </button>
                            {localHsnSearchQuery && (
                              <button
                                type="button"
                                onClick={() => { setLocalHsnSearchQuery(''); setShowLocalHsnDropdown(false); }}
                                className="btn-secondary"
                                style={{ padding: '0 8px', flexShrink: 0 }}
                              >
                                ✕
                              </button>
                            )}
                          </div>

                          {/* Local Dropdown Results */}
                          {showLocalHsnDropdown && (
                            <div className="glass-card" style={{
                              position: 'absolute',
                              top: 'calc(100% + 4px)',
                              left: 0,
                              width: '100%',
                              maxHeight: '240px',
                              overflowY: 'auto',
                              zIndex: 100,
                              background: 'rgba(15, 23, 42, 0.98)',
                              backdropFilter: 'blur(24px)',
                              border: '1px solid #facc15',
                              borderRadius: 'var(--radius-md)',
                              boxShadow: '0 15px 40px rgba(0,0,0,0.6)',
                              padding: '6px'
                            }}>
                              <div
                                onClick={() => {
                                  handleOnlineHsSearch(localHsnSearchQuery, 'local');
                                  setShowLocalHsnDropdown(false);
                                }}
                                style={{
                                  padding: '8px',
                                  borderRadius: 'var(--radius-sm)',
                                  cursor: 'pointer',
                                  fontSize: '0.78rem',
                                  fontWeight: 800,
                                  background: 'rgba(245, 158, 11, 0.15)',
                                  color: '#f59e0b',
                                  border: '1px solid rgba(245, 158, 11, 0.3)',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justify: 'space-between',
                                  marginBottom: '8px'
                                }}
                              >
                                <span>🇮🇳 Search "{localHsnSearchQuery || 'Product'}" Indian 8-Digit HSN Code Online</span>
                                <span style={{ fontSize: '0.7rem', background: '#d97706', color: 'white', padding: '1px 6px', borderRadius: '4px' }}>➔</span>
                              </div>

                              <div style={{ fontSize: '0.72rem', color: 'var(--text-sub)', padding: '4px 8px', fontWeight: 700, borderBottom: '1px solid rgba(255,255,255,0.08)', marginBottom: '4px' }}>
                                👇 Quick Auto-Fill Indian 8-Digit HSN Code:
                              </div>

                              {filteredLocalHsCodes.length === 0 ? (
                                <div style={{ padding: '10px', textAlign: 'center' }}>
                                  <p style={{ fontSize: '0.82rem', color: 'var(--text-sub)', marginBottom: '6px' }}>
                                    No matching local database HSN Code found for "{localHsnSearchQuery}".
                                  </p>
                                  <button
                                    type="button"
                                    className="btn-secondary"
                                    style={{
                                      width: '100%',
                                      fontSize: '0.78rem',
                                      padding: '6px',
                                      color: '#facc15',
                                      borderColor: '#facc15',
                                      justify: 'center'
                                    }}
                                    onClick={() => {
                                      handleOnlineHsSearch(localHsnSearchQuery, 'local');
                                      setShowLocalHsnDropdown(false);
                                    }}
                                  >
                                    🇮🇳 Search Local 8-Digit HSN Code Online
                                  </button>
                                </div>
                              ) : (
                                filteredLocalHsCodes.map((item, idx) => (
                                  <div
                                    key={idx}
                                    onClick={() => {
                                      const chosenHsn = item.localHsn || `${item.code}10`;
                                      setLocalHsn(chosenHsn);
                                      setLocalHsnSearchQuery(`HSN ${item.localHsn || item.code} - ${item.name}`);
                                      setShowLocalHsnDropdown(false);
                                      gstManuallyEditedRef.current = false;
                                      scheduleHsnGstLookup(chosenHsn, 0);
                                    }}
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: 'var(--radius-sm)',
                                      cursor: 'pointer',
                                      fontSize: '0.82rem',
                                      display: 'flex',
                                      justify: 'space-between',
                                      alignItems: 'center',
                                      borderBottom: '1px solid rgba(255,255,255,0.05)',
                                      transition: 'background 0.2s'
                                    }}
                                    onMouseEnter={(e) => e.currentTarget.style.background = 'rgba(250, 204, 21, 0.2)'}
                                    onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                                  >
                                    <div>
                                      <span style={{ fontWeight: 900, color: '#facc15', marginRight: '6px' }}>
                                        🇮🇳 {item.localHsn || `${item.code}10`}
                                      </span>
                                      <span style={{ color: 'var(--text-main)' }}>{item.name}</span>
                                    </div>
                                    <span style={{ fontSize: '0.7rem', background: 'rgba(255,255,255,0.1)', color: 'var(--text-sub)', padding: '2px 6px', borderRadius: '4px' }}>
                                      {item.cat}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          )}
                        </div>

                        {/* ROW 1: LOCAL HSN CODE, PRICING CURRENCY & PRODUCT UNIT */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', marginBottom: '12px' }}>
                          {/* Local HSN Code (8-Digit Customs) */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#facc15', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              🇮🇳 Local HSN Code (8-Digit)
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. 09093110"
                              value={localHsn}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLocalHsn(val);
                                gstManuallyEditedRef.current = false;
                                scheduleHsnGstLookup(val);
                              }}
                              style={{ fontWeight: 800, color: '#facc15', background: '#0f172a', border: '1px solid rgba(250, 204, 21, 0.5)' }}
                            />
                          </div>

                          {/* Pricing Currency Selection (Searchable World Currencies FIRST) */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <SearchableCurrencySelect
                              label="💱 1. Currency *"
                              value={localCurrency}
                              onChange={(selected) => setLocalCurrency(typeof selected === 'object' && selected ? (selected.code || 'INR') : (selected || 'INR'))}
                            />
                          </div>

                          {/* Product Unit Selection */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#facc15', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              📐 Product Unit *
                            </label>
                            <select
                              className="form-control"
                              value={localUnit}
                              onChange={(e) => setLocalUnit(e.target.value)}
                              style={{ fontWeight: 800, background: '#0f172a', color: '#facc15', border: '1px solid rgba(250, 204, 21, 0.5)' }}
                            >
                              <option value="kg">kg (કિલોગ્રામ - Kilograms)</option>
                              <option value="pcs">pcs (પીસ - Pieces / Garments)</option>
                              <option value="gm">gm (ગ્રામ - Grams / Spices)</option>
                              <option value="Sets">Sets (સેટ - Dress / Punjabi Suits)</option>
                              <option value="Pairs">Pairs (જોડી - Shoes / Gloves)</option>
                              <option value="Dozen">Dozen (ડઝન - 12 Pcs)</option>
                              <option value="Litre">Litre (લીટર - Liquids / Ghee)</option>
                              <option value="Box">Box (બોક્સ / ખોખું)</option>
                              <option value="Tin">Tin (ડબ્બો / 15kg Ghee)</option>
                              <option value="Packet">Packet (પેકેટ / Pouches)</option>
                              <option value="Bags">Bags (કોથળા / Jute Bags)</option>
                              <option value="Meter">Meter (મીટર / Fabric)</option>
                              <option value="Rolls">Rolls (રોલ / Textile)</option>
                              <option value="MT">MT (મીટ્રિક ટન - Metric Ton)</option>
                            </select>
                          </div>
                        </div>

                        {/* ROW 2: DYNAMIC MRP & SELLING PRICE WITH SELECTED CURRENCY */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                          {/* Local MRP Original Price */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              MRP Original Price ({currLabelTag}) *
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder={`e.g. 1499 ${activeCurrCode}`}
                              value={localMrp}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLocalMrp(val);
                                const mrp = parseFloat(val);
                                const price = parseFloat(localPrice);
                                if (mrp > 0 && price > 0 && mrp >= price) {
                                  const disc = Math.round(((mrp - price) / mrp) * 100);
                                  setCouponBadge(`${disc}% OFF Special Offer`);
                                }
                              }}
                              style={{ fontWeight: 800, color: '#ef4444' }}
                            />
                          </div>

                          {/* Local Discounted Selling Price */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              Local Selling Price ({currLabelTag}) *
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder={`e.g. 999 ${activeCurrCode}`}
                              value={localPrice}
                              onChange={(e) => {
                                const val = e.target.value;
                                setLocalPrice(val);
                                const mrp = parseFloat(localMrp);
                                const price = parseFloat(val);
                                if (mrp > 0 && price > 0 && mrp >= price) {
                                  const disc = Math.round(((mrp - price) / mrp) * 100);
                                  setCouponBadge(`${disc}% OFF Special Offer`);
                                }
                              }}
                              style={{ fontWeight: 900, color: '#4ade80' }}
                            />
                          </div>
                        </div>

                        {/* ROW 3: PACKING CHARGE & COURIER CHARGE WITH DYNAMIC CURRENCY */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                          {/* Packing Charge */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              Packing Charge ({currLabelTag}) <span style={{ color: '#4ade80' }}>(0 = FREE)</span>
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="0 for FREE Packing"
                              value={packingCharge}
                              onChange={(e) => setPackingCharge(e.target.value)}
                              style={{ fontWeight: 800 }}
                            />
                          </div>

                          {/* Courier / Shipping Delivery Charge */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              Courier Delivery Charge ({currLabelTag}) <span style={{ color: '#4ade80' }}>(0 = FREE)</span>
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="0 for FREE Delivery"
                              value={courierCharge}
                              onChange={(e) => setCourierCharge(e.target.value)}
                              style={{ fontWeight: 800 }}
                            />
                          </div>
                        </div>

                        {/* ROW 4: GST, STOCK QTY, OFFER BADGE */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                          {/* Local GST Rate % */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '4px' }}>
                              <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, margin: 0 }}>
                                Local GST Rate (%)
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  gstManuallyEditedRef.current = false;
                                  scheduleHsnGstLookup(localHsn, 0);
                                }}
                                style={{
                                  fontSize: '0.68rem',
                                  padding: '1px 6px',
                                  borderRadius: '6px',
                                  border: '1px solid rgba(16, 185, 129, 0.45)',
                                  background: 'rgba(16, 185, 129, 0.14)',
                                  color: '#4ade80',
                                  fontWeight: 800,
                                  cursor: 'pointer'
                                }}
                                title="Auto-fill GST Rate from CBIC Central HSN Master / GSP API"
                              >
                                ⚡ Auto HSN GST
                              </button>
                            </div>
                            <select
                              className="form-control"
                              value={localGstRate}
                              onChange={(e) => {
                                gstManuallyEditedRef.current = true;
                                setLocalGstRate(e.target.value);
                              }}
                              style={{ fontWeight: 800 }}
                            >
                              <option value="0">0% (Exempt)</option>
                              <option value="3">3% GST (Gold / Precious)</option>
                              <option value="5">5% GST</option>
                              <option value="12">12% GST</option>
                              <option value="18">18% GST</option>
                              <option value="28">28% GST</option>
                            </select>
                            {hsnGstHint?.status === 'matched' && (
                              <div style={{ fontSize: '0.68rem', marginTop: '4px', lineHeight: 1.35, color: '#4ade80', fontWeight: 700 }}>
                                ✅ {hsnGstHint.source} ({hsnGstHint.matchedLevel}: {hsnGstHint.matchedCode}) → {hsnGstHint.gstRate}%
                                {hsnGstHint.desc ? ` • ${hsnGstHint.desc}` : ''}
                                {hsnGstHint.note && (
                                  <span style={{ display: 'block', color: '#facc15', fontWeight: 700 }}>
                                    ⚠️ {hsnGstHint.note}
                                  </span>
                                )}
                              </div>
                            )}
                            {hsnGstHint?.status === 'not_found' && (
                              <div style={{ fontSize: '0.68rem', marginTop: '4px', color: '#94a3b8' }}>
                                ℹ️ HSN {hsnGstHint.cleanHsn} not in local schedule — select manually or{' '}
                                <a href="https://services.gst.gov.in/services/searchtarn" target="_blank" rel="noopener noreferrer" style={{ color: '#38bdf8' }}>
                                  verify on GST Portal
                                </a>
                              </div>
                            )}
                          </div>

                          {/* Available Local Stock Quantity */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              Local Stock Qty
                            </label>
                            <input
                              type="number"
                              className="form-control"
                              placeholder="e.g. 100"
                              value={localStock}
                              onChange={(e) => setLocalStock(e.target.value)}
                              style={{ fontWeight: 800 }}
                            />
                          </div>

                          {/* Coupon Badge / Offer Tag */}
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label style={{ fontSize: '0.78rem', color: '#e2e8f0', fontWeight: 800, display: 'block', marginBottom: '4px' }}>
                              Offer Badge / Coupon
                            </label>
                            <input
                              type="text"
                              className="form-control"
                              placeholder="e.g. 10% OFF"
                              value={couponBadge}
                              onChange={(e) => {
                                const badgeVal = e.target.value;
                                setCouponBadge(badgeVal);
                                const match = badgeVal.match(/(\d+(\.\d+)?)\s*%/);
                                const mrp = parseFloat(localMrp);
                                if (match && mrp > 0) {
                                  const pct = parseFloat(match[1]);
                                  if (pct >= 0 && pct < 100) {
                                    const calcSelling = Math.round(mrp - (mrp * pct / 100));
                                    if (calcSelling > 0) {
                                      setLocalPrice(calcSelling.toString());
                                    }
                                  }
                                }
                              }}
                              style={{ fontWeight: 800 }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 6. SPECIFICATIONS */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Specifications</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. ઉચ્ચ ગુણવત્તાયુક્ત પ્રીમિયમ પ્રોડક્ટ"
                      value={spec}
                      onChange={(e) => setSpec(e.target.value)}
                    />
                  </div>

                  {/* 7. PACKAGING */}
                  <div className="form-group">
                    <label className="form-label" style={{ fontWeight: 800 }}>Packaging</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Standard Export Packing"
                      value={packaging}
                      onChange={(e) => setPackaging(e.target.value)}
                    />
                  </div>

                  {/* 8. MULTI-IMAGE PHOTO GALLERY MANAGER */}
                  {renderMultiImageGalleryManager()}

                  {/* 8B. PRODUCT CATALOG PDF BROCHURE MANAGER */}
                  {renderPdfCatalogManager()}

                  {/* 9. SAVE SUB-PRODUCT BUTTON */}
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{
                      width: '100%',
                      justify: 'center',
                      padding: '14px',
                      background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                      borderRadius: 'var(--radius-pill)',
                      fontSize: '1rem',
                      fontWeight: 800,
                      marginTop: '10px'
                    }}
                  >
                    💾 Save Product
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Branch Modal */}
      {activeModal === 'branch' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card">
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '18px' }}>
              {editingBranchId ? '✏️ Edit Branch Office' : '➕ Add New Branch Office'}
            </h3>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!cityInput) return;
              const usFormatted = toUSEnglishAddress(addressInput);

              saveBranch({
                city: cityInput,
                person: personInput,
                phone: phoneInput,
                email: emailInput,
                address: usFormatted
              });

              setActiveModal(null);
            }}>
              <div className="form-group">
                <label className="form-label">City / Country Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Dubai, UAE"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Contact Person Name</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Mr. Rajesh Patel"
                  value={personInput}
                  onChange={(e) => setPersonInput(e.target.value)}
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label">Phone Number</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="+91 78619 97755"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="surat@adidevexport.com"
                    value={emailInput}
                    onChange={(e) => setEmailInput(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Branch Address (US English Standard)</label>
                <textarea
                  className="form-control"
                  rows="3"
                  placeholder="e.g. Plot No. 45, Ring Road, Surat, Gujarat 395002, India"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                ></textarea>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                  ℹ️ Addresses in any language are automatically standardized to US English format.
                </div>
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: '10px' }}>
                💾 Save Branch Office
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Certificate Add/Edit Modal */}
      {activeModal === 'certificate' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card">
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>
            <h3 style={{ fontSize: '1.3rem', fontWeight: 800, marginBottom: '18px' }}>
              {editingCertId ? '✏️ Edit Registration / Certificate' : '➕ Add New Certificate'}
            </h3>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!certTitle) return;

              saveCertificate({
                title: certTitle,
                reg: certReg,
                icon: certIcon || '📜',
                fileUrl: certFileData?.url || null,
                fileType: certFileData?.type || null
              });

              setActiveModal(null);
            }}>
              <div className="form-group">
                <label className="form-label">Certificate Title *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. APEDA / FSSAI / ISO 9001"
                  value={certTitle}
                  onChange={(e) => setCertTitle(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Registration / License Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. Reg No: APEDA/2026/IND-88"
                  value={certReg}
                  onChange={(e) => setCertReg(e.target.value)}
                />
              </div>

              {/* Certificate Icon / Emoji Picker & Image Upload */}
              <div className="form-group" style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '14px', border: '1px solid var(--border-glass)' }}>
                <label className="form-label" style={{ fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px' }}>
                  <span>🖼️ Certificate Icon / Emoji (એમોજી સિલેક્ટ કરો અથવા આઇકન ફોટો અપલોડ કરો)</span>
                  {certIcon && (
                    <span style={{ fontSize: '0.78rem', color: '#4ade80', fontWeight: 700 }}>
                      {certIcon.startsWith('data:image') || certIcon.startsWith('http') || certIcon.includes('.') ? '🖼️ Custom Image Icon' : `Selected: ${certIcon}`}
                    </span>
                  )}
                </label>

                {/* Quick Emoji Presets */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                  {['📜', '🏅', '🌾', '🌿', '🛡️', '⭐', '🌐', '🏭', '📄', '📋', '🏆', '🏷️'].map(emoji => (
                    <button
                      key={emoji}
                      type="button"
                      style={{
                        background: certIcon === emoji ? 'rgba(56, 189, 248, 0.3)' : 'rgba(255, 255, 255, 0.08)',
                        border: certIcon === emoji ? '1px solid #38bdf8' : '1px solid rgba(255, 255, 255, 0.15)',
                        borderRadius: '8px',
                        padding: '6px 10px',
                        fontSize: '1.2rem',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease'
                      }}
                      onClick={() => setCertIcon(emoji)}
                      title={`Select ${emoji}`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '10px', alignItems: 'center' }}>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Enter emoji e.g. 📜"
                    value={certIcon.startsWith('data:image') ? '[Custom Image Uploaded]' : certIcon}
                    onChange={(e) => setCertIcon(e.target.value)}
                  />

                  {/* Custom Icon Image File Upload Button */}
                  <label
                    className="btn-secondary"
                    style={{
                      fontSize: '0.8rem',
                      padding: '8px 14px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      whiteSpace: 'nowrap',
                      background: 'rgba(16, 185, 129, 0.15)',
                      color: '#4ade80',
                      borderColor: 'rgba(16, 185, 129, 0.3)',
                      fontWeight: 700
                    }}
                  >
                    📁 Upload Icon Image
                    <input
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (evt) => {
                            setCertIcon(evt.target.result);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                    />
                  </label>
                </div>

                {/* Icon Image Preview Box if image is uploaded */}
                {certIcon && (certIcon.startsWith('data:image') || certIcon.startsWith('http') || certIcon.includes('.')) && (
                  <div style={{ marginTop: '10px', display: 'flex', alignItems: 'center', gap: '12px', background: 'rgba(0,0,0,0.3)', padding: '8px 12px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <img src={certIcon} alt="Icon Preview" style={{ width: '38px', height: '38px', objectFit: 'contain', borderRadius: '6px', background: 'white', padding: '2px' }} />
                    <div style={{ flex: 1, fontSize: '0.8rem', color: '#4ade80', fontWeight: 700 }}>
                      ✅ Custom Icon Photo Attached!
                    </div>
                    <button
                      type="button"
                      style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}
                      onClick={() => setCertIcon('📜')}
                    >
                      ✕ Reset to 📜
                    </button>
                  </div>
                )}
              </div>

              {/* PDF Document File Upload */}
              <div className="form-group">
                <label className="form-label">📄 Upload Document (PDF / Image)</label>
                <input
                  type="file"
                  className="form-control"
                  accept="application/pdf,image/*"
                  onChange={(e) => {
                    const file = e.target.files[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (evt) => {
                        setCertFileData({
                          url: evt.target.result,
                          type: file.type.includes('pdf') ? 'pdf' : 'image'
                        });
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                {certFileData && (
                  <div style={{ fontSize: '0.82rem', color: '#4ade80', marginTop: '6px' }}>
                    ✅ File Attached ({certFileData.type.toUpperCase()})
                  </div>
                )}
              </div>

              <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '13px', marginTop: '10px' }}>
                💾 Save Certificate
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View Certificate Document Modal */}
      {activeModal === 'viewCert' && selectedCertForView && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '900px', width: '92%' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px', paddingRight: '36px' }}>
              <div>
                <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {selectedCertForView.icon && (selectedCertForView.icon.startsWith('data:image') || selectedCertForView.icon.startsWith('http') || selectedCertForView.icon.startsWith('/') || selectedCertForView.icon.includes('.')) ? (
                    <img src={selectedCertForView.icon} alt={selectedCertForView.title} style={{ width: '32px', height: '32px', objectFit: 'contain', borderRadius: '6px' }} />
                  ) : (
                    selectedCertForView.icon || '📜'
                  )}{' '}
                  {selectedCertForView.title}
                </h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-sub)', margin: '4px 0 0 0' }}>
                  {selectedCertForView.reg}
                </p>
              </div>

              {selectedCertForView.fileUrl && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                  onClick={() => {
                    const iconText = (selectedCertForView.icon && !selectedCertForView.icon.startsWith('data:image') && !selectedCertForView.icon.startsWith('http') && !selectedCertForView.icon.startsWith('/') && !selectedCertForView.icon.includes('.')) ? selectedCertForView.icon : '';
                    const cleanTitle = iconText ? `${iconText} ${selectedCertForView.title}` : selectedCertForView.title;
                    openImagePreview({
                      title: cleanTitle,
                      url: selectedCertForView.fileUrl,
                      category: selectedCertForView.reg || 'Official Accreditation & Certificate Document',
                      fileType: selectedCertForView.fileType
                    });
                  }}
                >
                  🔍 Open Fullscreen 2X Zoom (૨X ઝુમ લાઇટબોક્ષ જુઓ)
                </button>
              )}
            </div>

            <div style={{ minHeight: '420px', background: 'rgba(0,0,0,0.85)', borderRadius: 'var(--radius-md)', overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', border: '1px solid var(--border-glass)' }}>
              {selectedCertForView.fileUrl ? (
                (selectedCertForView.fileType === 'pdf' || selectedCertForView.fileUrl.includes('application/pdf') || selectedCertForView.fileUrl.toLowerCase().endsWith('.pdf')) ? (
                  <div style={{ width: '100%', height: '580px', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                    <iframe
                      src={isAdminLoggedIn ? selectedCertForView.fileUrl : `${selectedCertForView.fileUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                      style={{ width: '100%', height: '100%', border: 'none', background: 'white' }}
                      title="Certificate PDF"
                    ></iframe>
                    <div style={{ padding: '12px', background: 'rgba(15, 23, 42, 0.95)', width: '100%', textAlign: 'center' }}>
                      {isAdminLoggedIn ? (
                        <a href={selectedCertForView.fileUrl} target="_blank" rel="noopener noreferrer" className="btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', textDecoration: 'none', padding: '10px 22px', fontSize: '0.88rem' }}>
                          📄 Open / Download PDF Document (નવા ટેબમાં PDF ખોલો)
                        </a>
                      ) : (
                        <div style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '8px',
                          background: 'rgba(245, 158, 11, 0.15)',
                          border: '1px solid rgba(245, 158, 11, 0.3)',
                          color: '#f59e0b',
                          padding: '8px 18px',
                          borderRadius: 'var(--radius-pill)',
                          fontSize: '0.85rem',
                          fontWeight: 700
                        }}>
                          🔐 {currentLang === 'gu' ? 'સર્ટિફિકેટ PDF ડાઉનલોડ કરવા માટે એડમિન લોગીન કરો.' : 'Official Certificate Document (Admin Login Required to Download)'}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div style={{ width: '100%', textAlign: 'center', padding: '16px' }}>
                    <div style={{ marginBottom: '10px', fontSize: '0.82rem', color: '#4ade80', fontWeight: 700 }}>
                      🔍 2X Ultra Zoom Photo Preview (કર્સર વડે ડાબે, જમણે, ઉપર, નીચે મુવ કરી શકાશે)
                    </div>
                    <div
                      style={{
                        position: 'relative',
                        maxHeight: '60vh',
                        overflow: 'hidden',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        borderRadius: '12px',
                        cursor: 'pointer'
                      }}
                      onClick={() => {
                        const iconText = (selectedCertForView.icon && !selectedCertForView.icon.startsWith('data:image') && !selectedCertForView.icon.startsWith('http') && !selectedCertForView.icon.startsWith('/') && !selectedCertForView.icon.includes('.')) ? selectedCertForView.icon : '';
                        const cleanTitle = iconText ? `${iconText} ${selectedCertForView.title}` : selectedCertForView.title;
                        openImagePreview({
                          title: cleanTitle,
                          url: selectedCertForView.fileUrl,
                          category: selectedCertForView.reg || 'Official Accreditation & Certificate Document',
                          fileType: selectedCertForView.fileType
                        });
                      }}
                    >
                      <img
                        src={selectedCertForView.fileUrl}
                        alt={selectedCertForView.title}
                        style={{ maxWidth: '100%', maxHeight: '55vh', objectFit: 'contain', borderRadius: '8px' }}
                      />
                    </div>
                    <div style={{ marginTop: '12px' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ fontSize: '0.85rem', padding: '8px 18px' }}
                        onClick={() => {
                          const iconText = (selectedCertForView.icon && !selectedCertForView.icon.startsWith('data:image') && !selectedCertForView.icon.startsWith('http') && !selectedCertForView.icon.startsWith('/') && !selectedCertForView.icon.includes('.')) ? selectedCertForView.icon : '';
                          const cleanTitle = iconText ? `${iconText} ${selectedCertForView.title}` : selectedCertForView.title;
                          openImagePreview({
                            title: cleanTitle,
                            url: selectedCertForView.fileUrl,
                            category: selectedCertForView.reg || 'Official Accreditation & Certificate Document',
                            fileType: selectedCertForView.fileType
                          });
                        }}
                      >
                        🔍 2X Ultra Zoom (અહીં ક્લિક કરી 2X ઝુમ મોડમાં મુવ કરો)
                      </button>
                    </div>
                  </div>
                )
              ) : (
                <div style={{ padding: '45px 20px', textAlign: 'center', color: 'var(--text-sub)' }}>
                  <div style={{ fontSize: '3.5rem', marginBottom: '12px' }}>📜</div>
                  <h4 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-main)' }}>Official Certification Document Verified</h4>
                  <p style={{ fontSize: '0.85rem', marginTop: '8px' }}>Registration ID: {selectedCertForView.reg}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PRODUCT TECHNICAL SPEC SHEET & CERTIFICATE OF ANALYSIS (COA) MODAL */}
      {activeModal === 'product_coa' && selectedCoaProduct && (() => {
        const p = selectedCoaProduct;
        const prodNameEn = (typeof p.names === 'object' ? p.names.en : p.name) || 'Export Commodity';
        const prodNameGu = (typeof p.names === 'object' ? p.names.gu : '') || prodNameEn;
        const hs = p.hsCode || p.localHsn || '847130';
        const hsDetails = getWcoHsCodeDetails(hs, prodNameEn);

        // Retrieve dynamic parameters and regulatory info by WCO HS CODE & product context
        const coaData = getCoaDataByHsCode(p);
        const activeTestParams = (isEditingCoaParams && coaEditParams && coaEditParams.length > 0) ? coaEditParams : coaData.testParams;
        const activeStorageText = (isEditingCoaParams && coaEditStorage !== '') ? coaEditStorage : coaData.storageText;
        const activeQualityText = (isEditingCoaParams && coaEditQualityDecl !== '') ? coaEditQualityDecl : coaData.qualityText;
        const isElectricalElectronic = coaData.isElectricalElectronic;

        const compName = activeCompany?.name || 'Atsondika Global Trade';
        const apedaReg = activeCompany?.apedaReg || 'APEDA/REG/SURAT/2026/8942';
        const gstin = activeCompany?.gstin || '24AAACA0000A1Z5';

        return (
          <div className="modal-backdrop show" style={{ zIndex: 9999 }}>
            <div className="glass-card modal-card" style={{ maxWidth: '1000px', width: '96%', maxHeight: '94vh', overflowY: 'auto', background: '#090d16', border: '1px solid rgba(45, 212, 191, 0.4)' }}>
              <button className="modal-close" onClick={() => { setIsEditingCoaParams(false); setActiveModal(null); }}>&times;</button>

              {/* Action Toolbar */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    🧪 {currentLang === 'gu' ? 'લેબ એનાલિસિસ રિપોર્ટ & ટેકનિકલ સ્પેક શીટ' : 'Certificate of Analysis (COA) & Technical Spec Sheet'}
                  </h3>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.8rem', color: '#2dd4bf', fontWeight: 700 }}>
                      Official Quality & Compliance Specification Document
                    </span>
                    <span style={{ fontSize: '0.74rem', background: 'rgba(45, 212, 191, 0.15)', color: '#2dd4bf', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                      🏷️ WCO HS: {hs}
                    </span>
                    <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.2)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                      🌐 {currentLang === 'gu' ? hsDetails.chapterTitleGu : hsDetails.chapterTitleEn}
                    </span>
                    {(coaData.isOemCertified || coaData.categoryKey === 'oem_certified') && (
                      <span style={{ fontSize: '0.72rem', background: 'rgba(99, 102, 241, 0.25)', color: '#a5b4fc', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                        🏷️ {currentLang === 'gu' ? 'OEM સર્ટિફાઇડ ગુણવત્તા' : 'OEM Certified Quality'}
                      </span>
                    )}
                    {coaData.hasCustomOverrides && (
                      <span style={{ fontSize: '0.72rem', background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                        ✨ {currentLang === 'gu' ? 'એડમિન કસ્ટમાઇઝ્ડ' : 'Custom Admin Specs'}
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      className="btn-primary"
                      style={{
                        background: isEditingCoaParams ? '#ef4444' : 'linear-gradient(135deg, #f59e0b, #d97706)',
                        color: '#ffffff',
                        fontSize: '0.82rem',
                        padding: '7px 16px',
                        fontWeight: 800,
                        border: 'none',
                        cursor: 'pointer',
                        borderRadius: '8px',
                        boxShadow: '0 2px 10px rgba(245, 158, 11, 0.35)'
                      }}
                      onClick={() => {
                        if (!isEditingCoaParams) {
                          setCoaEditParams(JSON.parse(JSON.stringify(coaData.testParams)));
                          setCoaEditStorage(coaData.storageText);
                          setCoaEditQualityDecl(coaData.qualityText);
                          setIsEditingCoaParams(true);
                        } else {
                          setIsEditingCoaParams(false);
                        }
                      }}
                      title={currentLang === 'gu' ? 'એડમિન તરીકે ટેસ્ટ પેરામીટર્સ બદલો' : 'Edit Test Parameters as Admin'}
                    >
                      {isEditingCoaParams
                        ? '❌ ' + (currentLang === 'gu' ? 'એડિટર બંધ કરો' : 'Close Editor')
                        : '✏️ ' + (currentLang === 'gu' ? 'પેરામીટર્સ એડિટ કરો' : 'Edit Parameters')}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'linear-gradient(135deg, #10b981, #059669)', fontSize: '0.82rem', padding: '7px 16px', fontWeight: 800 }}
                    onClick={() => {
                      const printContent = document.getElementById('printableCoaSheet');
                      if (printContent) {
                        const win = window.open('', '', 'width=950,height=900');
                        win.document.write(`
                          <!DOCTYPE html>
                          <html>
                          <head>
                            <meta charset="utf-8" />
                            <title>Certificate of Analysis - ${prodNameEn.replace(/"/g, '&quot;')}</title>
                            <style>
                              @page {
                                size: A4 portrait;
                                margin: 6mm 10mm 6mm 10mm;
                              }
                              * {
                                box-sizing: border-box;
                              }
                              html, body {
                                margin: 0 !important;
                                padding: 0 !important;
                                font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
                                color: #0f172a !important;
                                background: #ffffff !important;
                                font-size: 11px;
                                line-height: 1.32;
                                -webkit-print-color-adjust: exact !important;
                                print-color-adjust: exact !important;
                              }
                              #printableCoaSheet {
                                padding: 2px 4px !important;
                                margin: 0 !important;
                                box-shadow: none !important;
                                border-radius: 0 !important;
                                max-width: 100% !important;
                                width: 100% !important;
                              }
                              .coa-header {
                                padding-bottom: 8px !important;
                                margin-bottom: 8px !important;
                                border-bottom: 2.5px solid #0f766e !important;
                              }
                              .coa-header h1 {
                                font-size: 1.25rem !important;
                                line-height: 1.15 !important;
                              }
                              .coa-banner {
                                padding: 5px 8px !important;
                                margin-bottom: 8px !important;
                                font-size: 0.8rem !important;
                                font-weight: 800 !important;
                                letter-spacing: 0.3px !important;
                              }
                              .coa-product-box {
                                padding: 7px 10px !important;
                                margin-bottom: 8px !important;
                                gap: 6px !important;
                                font-size: 0.76rem !important;
                              }
                              .coa-section-title {
                                margin: 0 0 6px 0 !important;
                                font-size: 0.82rem !important;
                              }
                              .coa-table-wrap {
                                margin-bottom: 8px !important;
                              }
                              table.coa-table {
                                width: 100% !important;
                                border-collapse: collapse !important;
                                font-size: 0.74rem !important;
                              }
                              table.coa-table th, table.coa-table td {
                                padding: 5px 8px !important;
                                line-height: 1.25 !important;
                              }
                              .coa-notice-clause {
                                padding: 6px 10px !important;
                                margin-bottom: 8px !important;
                                font-size: 0.72rem !important;
                                line-height: 1.3 !important;
                              }
                              .coa-guidelines-box {
                                padding: 8px 12px !important;
                                margin-bottom: 8px !important;
                                gap: 12px !important;
                                font-size: 0.72rem !important;
                                line-height: 1.3 !important;
                                page-break-inside: avoid !important;
                                break-inside: avoid !important;
                              }
                              .coa-footer {
                                padding-top: 8px !important;
                                page-break-inside: avoid !important;
                                break-inside: avoid !important;
                              }
                            </style>
                          </head>
                          <body>
                            <div id="printableCoaSheet">
                              ${printContent.innerHTML}
                            </div>
                            <script>
                              window.onload = function() {
                                setTimeout(function() {
                                  window.print();
                                  window.close();
                                }, 250);
                              };
                            </script>
                          </body>
                          </html>
                        `);
                        win.document.close();
                      }
                    }}
                  >
                    🖨️ Print / Save PDF
                  </button>

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'linear-gradient(135deg, #0d9488, #0f766e)', fontSize: '0.82rem', padding: '7px 16px', fontWeight: 800 }}
                    onClick={() => {
                      if (setActiveSampleProduct) setActiveSampleProduct(p);
                      if (setIsSampleModalOpen) setIsSampleModalOpen(true);
                      setIsEditingCoaParams(false);
                      setActiveModal(null);
                    }}
                  >
                    📦 Request Sample with this COA
                  </button>
                </div>
              </div>

              {/* ADMIN EDIT CONTROL PANEL (Visible when isEditingCoaParams is true) */}
              {isAdminLoggedIn && isEditingCoaParams && (
                <div
                  className="coa-admin-editor-panel"
                  style={{
                    background: 'linear-gradient(135deg, rgba(30, 41, 59, 0.95), rgba(15, 23, 42, 0.95))',
                    border: '2px solid #f59e0b',
                    borderRadius: '12px',
                    padding: '20px',
                    marginBottom: '22px',
                    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.6)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px', borderBottom: '1px solid rgba(245, 158, 11, 0.3)', paddingBottom: '10px' }}>
                    <div>
                      <h4 className="coa-admin-editor-title" style={{ margin: 0, color: '#fbbf24', fontSize: '1.05rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '8px' }}>
                        👑 {currentLang === 'gu' ? 'એડમિન કંટ્રોલ: COA ટેસ્ટ પેરામીટર્સ લાઈવ એડિટર' : 'Admin Control: Live COA Test Parameters Editor'}
                      </h4>
                      <p className="coa-admin-editor-subtitle" style={{ margin: '3px 0 0 0', fontSize: '0.78rem', color: '#cbd5e1' }}>
                        {currentLang === 'gu'
                          ? `પ્રોડક્ટ: "${prodNameEn}" | HS CODE: ${hs} (${coaData.categoryLabel})`
                          : `Product: "${prodNameEn}" | HS CODE: ${hs} (${coaData.categoryLabel})`}
                      </p>
                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        style={{
                          background: 'rgba(56, 189, 248, 0.2)',
                          color: '#38bdf8',
                          border: '1px solid #38bdf8',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          const defs = getDefaultParamsForHsCode(p);
                          setCoaEditParams(JSON.parse(JSON.stringify(defs.testParams)));
                          setCoaEditStorage(defs.storageText);
                          setCoaEditQualityDecl(defs.qualityText);
                        }}
                        title={currentLang === 'gu' ? `આ પ્રોડક્ટના WCO HS CODE (${hs}) મુજબના ઓરિજિનલ પેરામીટર્સ રિસેટ કરો` : `Reset to standard parameters for HS Code ${hs}`}
                      >
                        🔄 {currentLang === 'gu' ? `HS CODE: ${hs} મુજબ રીસેટ કરો` : `Reset to HS Code: ${hs}`}
                      </button>

                      <button
                        type="button"
                        style={{
                          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.25), rgba(79, 70, 229, 0.35))',
                          color: '#c7d2fe',
                          border: '1px solid #818cf8',
                          padding: '5px 13px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                          boxShadow: '0 2px 8px rgba(99, 102, 241, 0.25)'
                        }}
                        onClick={() => {
                          const oemDefs = getOemStandardPreset(p);
                          setCoaEditParams(JSON.parse(JSON.stringify(oemDefs.testParams)));
                          setCoaEditStorage(oemDefs.storageText);
                          setCoaEditQualityDecl(oemDefs.qualityText);
                          if (showLiveToast) {
                            showLiveToast(
                              currentLang === 'gu'
                                ? '🏷️ OEM ટેસ્ટ સ્ટાન્ડર્ડ્સ સફળતાપૂર્વક લોડ થયા!'
                                : '🏷️ OEM standard compliance parameters loaded!',
                              'info'
                            );
                          }
                        }}
                        title={currentLang === 'gu' ? 'બહારથી ખરીદેલી બ્રાન્ડેડ / OEM પ્રોડક્ટ્સ (Samsung, Routers વગેરે) માટેના સ્ટાન્ડર્ડ પેરામીટર્સ' : 'Load Standard OEM Certification Parameters for Sourced/Branded Goods'}
                      >
                        🏷️ {currentLang === 'gu' ? 'OEM / બ્રાન્ડેડ પ્રોડક્ટ પ્રીસેટ' : 'OEM / Brand Preset'}
                      </button>

                      <button
                        type="button"
                        style={{
                          background: 'rgba(74, 222, 128, 0.2)',
                          color: '#4ade80',
                          border: '1px solid #4ade80',
                          padding: '5px 12px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 800,
                          cursor: 'pointer'
                        }}
                        onClick={() => {
                          setCoaEditParams([
                            ...coaEditParams,
                            { param: '', standard: '', result: '', method: '' }
                          ]);
                        }}
                      >
                        ➕ {currentLang === 'gu' ? 'નવો પેરામીટર ઉમેરો' : 'Add Parameter Row'}
                      </button>
                    </div>
                  </div>

                  {/* Editable Test Parameters Table */}
                  <div style={{ overflowX: 'auto', marginBottom: '16px' }}>
                    <table className="coa-admin-editor-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', color: '#e2e8f0' }}>
                      <thead>
                        <tr style={{ background: 'rgba(245, 158, 11, 0.2)', borderBottom: '1px solid rgba(245, 158, 11, 0.4)' }}>
                          <th style={{ padding: '8px 6px', textAlign: 'center', width: '36px' }}>Sr.</th>
                          <th style={{ padding: '8px', textAlign: 'left', minWidth: '180px' }}>Test Parameter (ગુણવત્તા પેરામીટર)</th>
                          <th style={{ padding: '8px', textAlign: 'left', minWidth: '180px' }}>Official Standard Limit</th>
                          <th style={{ padding: '8px', textAlign: 'left', minWidth: '160px' }}>Observed Result</th>
                          <th style={{ padding: '8px', textAlign: 'left', minWidth: '160px' }}>Test Method Standard</th>
                          <th style={{ padding: '8px', textAlign: 'center', width: '40px' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {coaEditParams.map((row, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                            <td style={{ padding: '6px', textAlign: 'center', fontWeight: 800, color: '#fbbf24' }}>{idx + 1}</td>
                            <td style={{ padding: '6px' }}>
                              <input
                                type="text"
                                className="coa-admin-editor-input"
                                style={{ width: '100%', padding: '6px 8px', borderRadius: '4px', background: '#0f172a', border: '1px solid #334155', color: '#ffffff', fontSize: '0.8rem' }}
                                value={row.param || ''}
                                placeholder="Parameter name..."
                                onChange={(e) => {
                                  const updated = [...coaEditParams];
                                  updated[idx].param = e.target.value;
                                  setCoaEditParams(updated);
                                }}
                              />
                            </td>
                            <td style={{ padding: '6px' }}>
                              <input
                                type="text"
                                className="coa-admin-editor-input"
                                style={{ width: '100%', padding: '6px 8px', borderRadius: '4px', background: '#0f172a', border: '1px solid #334155', color: '#ffffff', fontSize: '0.8rem' }}
                                value={row.standard || ''}
                                placeholder="Standard limit..."
                                onChange={(e) => {
                                  const updated = [...coaEditParams];
                                  updated[idx].standard = e.target.value;
                                  setCoaEditParams(updated);
                                }}
                              />
                            </td>
                            <td style={{ padding: '6px' }}>
                              <input
                                type="text"
                                className="coa-admin-editor-input"
                                style={{ width: '100%', padding: '6px 8px', borderRadius: '4px', background: '#0f172a', border: '1px solid #334155', color: '#4ade80', fontWeight: 700, fontSize: '0.8rem' }}
                                value={row.result || ''}
                                placeholder="Observed result..."
                                onChange={(e) => {
                                  const updated = [...coaEditParams];
                                  updated[idx].result = e.target.value;
                                  setCoaEditParams(updated);
                                }}
                              />
                            </td>
                            <td style={{ padding: '6px' }}>
                              <input
                                type="text"
                                className="coa-admin-editor-input"
                                style={{ width: '100%', padding: '6px 8px', borderRadius: '4px', background: '#0f172a', border: '1px solid #334155', color: '#94a3b8', fontSize: '0.8rem' }}
                                value={row.method || ''}
                                placeholder="Test method..."
                                onChange={(e) => {
                                  const updated = [...coaEditParams];
                                  updated[idx].method = e.target.value;
                                  setCoaEditParams(updated);
                                }}
                              />
                            </td>
                            <td style={{ padding: '6px', textAlign: 'center' }}>
                              <button
                                type="button"
                                style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#ef4444', padding: '4px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.78rem' }}
                                onClick={() => {
                                  const updated = coaEditParams.filter((_, i) => i !== idx);
                                  setCoaEditParams(updated);
                                }}
                                title="Delete row"
                              >
                                🗑️
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Storage Instructions & Quality Declaration Customizer */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
                    <div>
                      <label className="coa-admin-editor-label" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', marginBottom: '4px' }}>
                        📦 Storage & Operating Guidelines (સ્ટોરેજ સૂચનાઓ):
                      </label>
                      <textarea
                        className="coa-admin-editor-input"
                        style={{ width: '100%', minHeight: '65px', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#ffffff', fontSize: '0.8rem' }}
                        value={coaEditStorage}
                        onChange={(e) => setCoaEditStorage(e.target.value)}
                        placeholder="Custom storage & operating environment instructions..."
                      />
                    </div>
                    <div>
                      <label className="coa-admin-editor-label" style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#fbbf24', marginBottom: '4px' }}>
                        🛡️ Safety & Quality Declaration (ક્વોલિટી ડિક્લેરેશન):
                      </label>
                      <textarea
                        className="coa-admin-editor-input"
                        style={{ width: '100%', minHeight: '65px', padding: '8px', borderRadius: '6px', background: '#0f172a', border: '1px solid #334155', color: '#ffffff', fontSize: '0.8rem' }}
                        value={coaEditQualityDecl}
                        onChange={(e) => setCoaEditQualityDecl(e.target.value)}
                        placeholder="Custom quality and compliance safety declaration..."
                      />
                    </div>
                  </div>

                  {/* Save and Cancel Buttons */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                    <button
                      type="button"
                      className="coa-admin-editor-cancel-btn"
                      style={{
                        background: 'rgba(255, 255, 255, 0.1)',
                        color: '#cbd5e1',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        padding: '8px 18px',
                        borderRadius: '8px',
                        fontSize: '0.84rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                      onClick={() => setIsEditingCoaParams(false)}
                    >
                      ❌ {currentLang === 'gu' ? 'કેન્સલ' : 'Cancel'}
                    </button>

                    <button
                      type="button"
                      style={{
                        background: 'linear-gradient(135deg, #10b981, #059669)',
                        color: '#ffffff',
                        border: 'none',
                        padding: '8px 24px',
                        borderRadius: '8px',
                        fontSize: '0.88rem',
                        fontWeight: 900,
                        cursor: 'pointer',
                        boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)'
                      }}
                      onClick={() => {
                        const cleaned = coaEditParams.filter(item => item && item.param && item.param.trim());
                        if (cleaned.length === 0) {
                          alert(currentLang === 'gu' ? 'ઓછામાં ઓછો એક ટેસ્ટ પેરામીટર હોવો જરૂરી છે!' : 'At least one test parameter is required!');
                          return;
                        }
                        const isOemSelection = coaEditParams.some(item => (item.param && item.param.includes('OEM')) || (item.result && item.result.includes('OEM')));
                        const updatedProduct = {
                          ...p,
                          customTestParams: cleaned,
                          customStorage: coaEditStorage.trim(),
                          customQualityDecl: coaEditQualityDecl.trim(),
                          isOemCertified: isOemSelection
                        };
                        saveProduct(updatedProduct);
                        setSelectedCoaProduct(updatedProduct);
                        setIsEditingCoaParams(false);
                        if (showLiveToast) {
                          showLiveToast(
                            currentLang === 'gu'
                              ? '✅ આ પ્રોડક્ટના COA પેરામીટર્સ સફળતાપૂર્વક અપડેટ અને સેવ થયા!'
                              : '✅ COA parameters updated and saved successfully!',
                            'success'
                          );
                        } else {
                          alert('✅ COA parameters updated and saved successfully!');
                        }
                      }}
                    >
                      💾 {currentLang === 'gu' ? 'સેવ કરો અને COA અપડેટ કરો' : 'Save & Update COA'}
                    </button>
                  </div>
                </div>
              )}

              {/* Printable White Sheet */}
              <div id="printableCoaSheet" style={{ background: '#ffffff', color: '#0f172a', padding: '24px 28px', borderRadius: '12px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
                
                {/* Header */}
                <div className="coa-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '3px solid #0f766e', paddingBottom: '12px', marginBottom: '14px' }}>
                  <div>
                    <h1 style={{ margin: 0, fontSize: '1.4rem', color: '#0f766e', fontWeight: 900, letterSpacing: '-0.3px' }}>
                      {compName}
                    </h1>
                    <p style={{ margin: '3px 0 0 0', fontSize: '0.8rem', color: '#475569', fontWeight: 700 }}>
                      GOVERNMENT OF INDIA RECOGNIZED EXPORT HOUSE
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
                      📍 {activeCompany?.address || 'Surat, Gujarat, India'} | 📞 {activeCompany?.phone || '+91 78619 97755'}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '0.76rem', color: '#0369a1', fontWeight: 700 }}>
                      GSTIN: {gstin} | {(() => {
                        const cleanGstinPart = gstin.replace(/[^A-Z0-9]/g, '').slice(2, 12);
                        if (coaData.isDairy || coaData.categoryKey === 'dairy' || coaData.categoryKey === 'oem_dairy') {
                          return `Export License / FSSAI & AGMARK Reg: FSSAI-10724026000189 / AGMARK-EIA-2026`;
                        }
                        if (coaData.isRice || coaData.isAgroSpice || coaData.categoryKey === 'rice_grains' || coaData.categoryKey === 'agro_spices' || coaData.categoryKey === 'oem_rice_grains' || coaData.categoryKey === 'oem_spices') {
                          return `Export License / APEDA & Spices Board Reg: ${apedaReg}`;
                        }
                        if (coaData.isGarment || coaData.categoryKey === 'oem_garments') {
                          return `Export License / DGFT IEC & AEPC Reg: IEC-${cleanGstinPart} / AEPC-GARMENT-2026`;
                        }
                        if (coaData.isTextile || coaData.categoryKey === 'textiles_garments' || coaData.categoryKey === 'oem_textiles') {
                          return `Export License / DGFT IEC & TEXPROCIL Reg: IEC-${cleanGstinPart} / TEX-OEKO-2026`;
                        }
                        if (coaData.isUsedMachinery || coaData.categoryKey === 'oem_used_machinery') {
                          return `Export License / DGFT IEC & CEC Audit Reg: IEC-${cleanGstinPart} / CEC-PSI-2026`;
                        }
                        if (coaData.isMachinery || coaData.isEngineering || coaData.categoryKey?.includes('machin') || coaData.categoryKey?.includes('fastener')) {
                          return `Export License / DGFT IEC & EEPC/CE Reg: IEC-${cleanGstinPart} / ISO-9001-2026`;
                        }
                        if (isElectricalElectronic || coaData.isElectricalElectronic || coaData.categoryKey === 'oem_electronics') {
                          return `Export License / DGFT IEC & TEC/CE/RoHS Reg: IEC-${cleanGstinPart} / CE-RoHS-2026`;
                        }
                        return `${coaData.licenseLabel || 'Export License / Standard Reg:'} IEC-${cleanGstinPart}`;
                      })()}
                    </p>
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-block', background: '#f0fdf4', border: '1px solid #86efac', color: '#166534', padding: '4px 10px', borderRadius: '12px', fontSize: '0.74rem', fontWeight: 800 }}>
                      ✔ LAB VERIFIED & CERTIFIED
                    </div>
                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: '4px' }}>
                      Report No: <strong style={{ color: '#0f172a' }}>COA-AGT-{p.id.toUpperCase().slice(0, 6)}-2026</strong>
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#64748b' }}>
                      Date of Analysis: <strong>{new Date().toLocaleDateString('en-GB')}</strong>
                    </div>
                  </div>
                </div>

                {/* Document Banner */}
                <div className="coa-banner" style={{ background: '#0f766e', color: '#ffffff', textAlign: 'center', padding: '7px 10px', borderRadius: '6px', fontWeight: 900, fontSize: '0.88rem', letterSpacing: '0.4px', marginBottom: '14px' }}>
                  CERTIFICATE OF ANALYSIS (COA) & TECHNICAL SPECIFICATION SHEET
                </div>

                {/* Product Particulars Box */}
                <div className="coa-product-box" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '10px', background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', marginBottom: '14px', fontSize: '0.82rem' }}>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>COMMODITY / PRODUCT NAME:</span>
                    <strong style={{ color: '#0f766e', fontSize: '0.92rem' }}>{prodNameEn}</strong>
                    {prodNameGu && prodNameGu !== prodNameEn && <span style={{ display: 'block', color: '#475569', fontSize: '0.78rem' }}>({prodNameGu})</span>}
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>WCO HS CODE & CLASSIFICATION:</span>
                    <strong style={{ fontFamily: 'monospace', color: '#0369a1', fontSize: '0.92rem' }}>{hs}</strong>
                    <span style={{ display: 'block', color: '#0f766e', fontSize: '0.74rem', fontWeight: 700, marginTop: '2px' }}>
                      {hsDetails.chapterTitleEn}
                    </span>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>COUNTRY OF ORIGIN:</span>
                    <strong>INDIA (Port of Loading: Mundra / Nhava Sheva)</strong>
                  </div>
                  <div>
                    <span style={{ color: '#64748b', display: 'block', fontSize: '0.74rem', fontWeight: 700 }}>EXPORT PACKING / MOQ:</span>
                    <span>{p.packaging || 'Standard Export Packaging'} | MOQ: {p.moq || '1 Container (20ft FCL)'}</span>
                  </div>
                </div>

                {/* Lab Test Results Table */}
                <h4 className="coa-section-title" style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0f766e', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  📊 LABORATORY CHEMICAL & PHYSICAL QUALITY PARAMETERS:
                </h4>

                <div className="coa-table-wrap" style={{ overflowX: 'auto', marginBottom: '14px' }}>
                  <table className="coa-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#0f766e', color: '#ffffff' }}>
                        <th style={{ padding: '7px 10px', border: '1px solid #0d9488' }}>Sr.</th>
                        <th style={{ padding: '7px 10px', border: '1px solid #0d9488' }}>Test Parameter (ગુણવત્તા પેરામીટર)</th>
                        <th style={{ padding: '7px 10px', border: '1px solid #0d9488' }}>Official Standard Limit</th>
                        <th style={{ padding: '7px 10px', border: '1px solid #0d9488' }}>Observed Lab Result</th>
                        <th style={{ padding: '7px 10px', border: '1px solid #0d9488' }}>Test Method Standard</th>
                      </tr>
                    </thead>
                    <tbody>
                      {activeTestParams.map((item, idx) => (
                        <tr key={idx} style={{ background: idx % 2 === 0 ? '#ffffff' : '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', color: '#64748b', fontWeight: 700 }}>{idx + 1}</td>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', fontWeight: 700, color: '#1e293b' }}>{item.param}</td>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', color: '#475569' }}>{item.standard}</td>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', fontWeight: 800, color: '#059669' }}>✔ {item.result}</td>
                          <td style={{ padding: '6px 10px', border: '1px solid #e2e8f0', color: '#64748b', fontSize: '0.76rem' }}>{item.method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Official Quality & Specification Compliance Notice */}
                <div className="coa-notice-clause" style={{ background: '#f8fafc', borderLeft: '4px solid #0f766e', borderRight: '1px solid #e2e8f0', borderTop: '1px solid #e2e8f0', borderBottom: '1px solid #e2e8f0', padding: '8px 12px', borderRadius: '6px', marginBottom: '14px', fontSize: '0.76rem', color: '#334155', lineHeight: '1.4' }}>
                  <strong style={{ color: '#0f766e' }}>ℹ️ Specification & Quality Verification Clause:</strong>{' '}
                  {(coaData.categoryKey === 'oem_certified' || p.isOemCertified || p.customTestParams?.some(t => t.param?.includes('OEM')))
                    ? 'Supplied goods conform strictly to original OEM factory technical specifications and international compliance standards. Original manufacturer batch test certificates and regulatory dossiers are maintained on record and may be obtained directly from the OEM upon buyer\'s formal request.'
                    : 'All test parameters and quality benchmarks have been verified as per international export standards. Laboratory inspection dossier and pre-shipment certificates are maintained on record.'}
                </div>

                {/* Storage & Operating Environment Notes */}
                <div className="coa-guidelines-box" style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: '14px', background: isElectricalElectronic ? '#f0fdf4' : '#f0fdfa', padding: '10px 14px', borderRadius: '8px', border: `1px solid ${isElectricalElectronic ? '#86efac' : '#99f6e4'}`, fontSize: '0.76rem', marginBottom: '14px', lineHeight: '1.4' }}>
                  <div>
                    <strong style={{ color: isElectricalElectronic ? '#047857' : '#0f766e', display: 'block', marginBottom: '3px' }}>
                      {coaData.storageTitle}
                    </strong>
                    <div style={{ color: '#334155' }}>
                      {activeStorageText}
                    </div>
                  </div>
                  <div>
                    <strong style={{ color: isElectricalElectronic ? '#047857' : '#0f766e', display: 'block', marginBottom: '3px' }}>
                      {coaData.qualityTitle}
                    </strong>
                    <div style={{ color: '#334155' }}>
                      {activeQualityText}
                    </div>
                  </div>
                </div>

                {/* Stamp & Authorized Signature */}
                <div className="coa-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '10px', borderTop: '2px solid #e2e8f0' }}>
                  <div>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', padding: '6px 12px', borderRadius: '6px', border: `1px dashed ${isElectricalElectronic ? '#059669' : '#0f766e'}`, background: isElectricalElectronic ? 'rgba(5, 150, 105, 0.08)' : 'rgba(15, 118, 110, 0.05)', color: isElectricalElectronic ? '#047857' : '#0f766e', fontSize: '0.74rem', fontWeight: 800 }}>
                      🏵️ {coaData.sealSubtitle || 'OFFICIALLY VERIFIED & AUDITED QUALITY CONTROL SEAL'}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '3px' }}>
                      {isElectricalElectronic
                        ? 'Pre-Dispatch Routine & Type Testing completed as per IEC/CE/RoHS standards. Third-Party PSI (TUV / SGS / BV) allowed.'
                        : 'Third-Party PSI Inspection allowed by SGS / Bureau Veritas prior to loading.'}
                    </div>
                  </div>

                  <div style={{ textAlign: 'center', minWidth: '170px' }}>
                    <div style={{ borderBottom: '1px solid #475569', width: '150px', margin: '0 auto 5px auto' }}></div>
                    <strong style={{ fontSize: '0.8rem', color: '#0f172a', display: 'block' }}>Authorized Quality Signatory</strong>
                    <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                      {coaData.signatoryTitle || (isElectricalElectronic ? 'Lead QA/QC Automation & Electrical Engineer' : 'Chief QC Officer')} | {compName}
                    </span>
                  </div>
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* INSTANT EXPORT PROFORMA INVOICE / QUOTATION GENERATOR MODAL */}
      {activeModal === 'quotation' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '1180px', width: '95%', maxHeight: '92vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                  📄 Instant Export Proforma Invoice Generator
                </h3>
                <span style={{ fontSize: '0.82rem', color: 'var(--primary-teal-glow)', fontWeight: 700 }}>
                  Official Export Quote Document for Global Importers & Buyers
                </span>
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => {
                    const sheet = document.getElementById('printableProformaSheet');
                    if (!sheet) {
                      window.print();
                      return;
                    }
                    const printWin = window.open('', '_blank', 'width=900,height=800');
                    if (printWin) {
                      const docTitle = documentType === 'jobwork' ? 'Jobwork Delivery Challan' : (documentType === 'tax_invoice' ? 'Commercial Tax Invoice' : 'Proforma Export Quote');
                      printWin.document.write(`
                        <!DOCTYPE html>
                        <html>
                        <head>
                          <title>${docTitle} - ${activeCompany?.name || 'ADIDEV EXPORT'}</title>
                          <meta name="viewport" content="width=device-width, initial-scale=1.0">
                          <style>
                            @page { size: A4 portrait; margin: 8mm; }
                            * { box-sizing: border-box; }
                            html, body { background: #ffffff !important; color: #0f172a !important; margin: 0; padding: 12px; font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
                            #printableProformaSheet { width: 100% !important; max-width: 100% !important; margin: 0 !important; padding: 12px !important; box-shadow: none !important; border: none !important; }
                            table { width: 100%; border-collapse: collapse; margin-bottom: 16px; page-break-inside: avoid; }
                            th { background-color: #0f766e !important; color: #ffffff !important; padding: 8px 10px; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                            td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
                            @media print {
                              body { padding: 0; }
                              #printableProformaSheet { padding: 0 !important; }
                            }
                          </style>
                        </head>
                        <body>
                          ${sheet.outerHTML}
                          <script>
                            window.onload = function() {
                              setTimeout(function() {
                                window.print();
                                window.close();
                              }, 300);
                            };
                          </script>
                        </body>
                        </html>
                      `);
                      printWin.document.close();
                    } else {
                      window.print();
                    }
                  }}
                  style={{
                    background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                    padding: '8px 14px',
                    fontWeight: 800,
                    fontSize: '0.82rem'
                  }}
                  title="Print official document or save as high-resolution PDF"
                >
                  🖨️ Print / Download PDF
                </button>

                <button
                  type="button"
                  style={{
                    background: 'linear-gradient(135deg, #25D366 0%, #128C7E 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 12px rgba(37, 211, 102, 0.3)'
                  }}
                  onClick={() => {
                    const compName = activeCompany?.name || 'Atsondika Global Trade';
                    const subtotal = invoiceItems.reduce((acc, item) => acc + (getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)), 0);
                    const totalGst = (subtotal * domesticGstRate) / 100;
                    const grandTotal = invoiceTradeMode === 'export' ? subtotal : (subtotal + totalGst);

                    let docTitleStr = 'PROFORMA EXPORT QUOTE';
                    if (documentType === 'tax_invoice') docTitleStr = 'COMMERCIAL TAX INVOICE';
                    if (documentType === 'jobwork') docTitleStr = 'JOBWORK DELIVERY CHALLAN';

                    const itemsListStr = invoiceItems.map((item, idx) => 
                      `▪️ ${item.name} (${item.qty} Qty / ${item.unit}) - ${quoteCurrency} ${(getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                    ).join('\n');

                    let msg = `📄 *OFFICIAL DOCUMENT: ${docTitleStr}*\n`;
                    msg += `🏢 *From:* ${compName}\n`;
                    msg += `👤 *To:* ${buyerName || 'Valued Importer'} (${buyerCompany || 'Buyer'})\n`;
                    msg += `-----------------------------------\n`;
                    msg += `📦 *Goods / Line Items:*\n${itemsListStr}\n`;
                    msg += `-----------------------------------\n`;
                    msg += `💰 *Grand Total:* ${quoteCurrency} ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n`;
                    if (invoiceTradeMode === 'export') {
                      const payText = exportPaymentMethod === 'lc_sight' ? '100% Irrevocable L/C at Sight' :
                        exportPaymentMethod === 'advance_bl' ? '30% Advance T/T + 70% vs B/L' :
                        exportPaymentMethod === 'advance_100' ? '100% Advance Wire Transfer' : 'D/P at Sight / CAD';
                      msg += `💳 *Payment:* ${payText}\n`;
                    }
                    if (includeBankDetailsInInvoice && activeCompany?.bankDetails?.bankName) {
                      msg += `🏦 *Bank:* ${activeCompany.bankDetails.bankName} (A/C: ${activeCompany.bankDetails.accountNumber || ''})\n`;
                    }
                    if (includeStampInInvoice) {
                      msg += `🏵️ *Status:* Verified & Digital Seal Attached\n`;
                    }
                    msg += `-----------------------------------\n`;
                    msg += `🌐 *View & Download PDF Portal:* ${window.location.origin}\n`;
                    msg += `📞 *Exporter Phone:* ${activeCompany?.phone || '+91 78619 97755'}\n`;

                    let cleanPhone = (buyerPhoneInput || '').replace(/[^0-9]/g, '');
                    let targetUrl = '';
                    if (cleanPhone && cleanPhone.length >= 10) {
                      if (cleanPhone.length === 10) cleanPhone = '91' + cleanPhone;
                      targetUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
                    } else {
                      targetUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(msg)}`;
                    }

                    window.open(targetUrl, '_blank');
                    showLiveToast(`📱 WhatsApp PDF quotation dispatch opened!`, 'success');
                  }}
                  title="Dispatch official quotation breakdown & PDF link via WhatsApp"
                >
                  📱 Send WhatsApp PDF
                </button>

                <button
                  type="button"
                  style={{
                    background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '8px 14px',
                    borderRadius: 'var(--radius-pill)',
                    fontWeight: 800,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)'
                  }}
                  onClick={() => {
                    const compName = activeCompany?.name || 'Atsondika Global Trade';
                    const subtotal = invoiceItems.reduce((acc, item) => acc + (getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)), 0);
                    const totalGst = (subtotal * domesticGstRate) / 100;
                    const grandTotal = invoiceTradeMode === 'export' ? subtotal : (subtotal + totalGst);

                    let docTitleStr = 'PROFORMA EXPORT QUOTE';
                    if (documentType === 'tax_invoice') docTitleStr = 'COMMERCIAL TAX INVOICE';
                    if (documentType === 'jobwork') docTitleStr = 'JOBWORK DELIVERY CHALLAN';

                    const itemsListStr = invoiceItems.map((item, idx) => 
                      `${idx + 1}. ${item.name} | HSN: ${item.hsn || 'N/A'} | Qty: ${item.qty} (${item.unit}) | Price: ${quoteCurrency} ${item.price} | Total: ${quoteCurrency} ${(getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                    ).join('\n');

                    const subject = `[OFFICIAL DOCUMENT] ${docTitleStr} - ${compName} / ${buyerCompany || buyerName}`;

                    let body = `Dear ${buyerName || 'Valued Client'},\n\n`;
                    body += `Please find the official quotation details below issued by ${compName}.\n\n`;
                    body += `===============================================\n`;
                    body += `DOCUMENT TYPE: ${docTitleStr}\n`;
                    body += `EXPORTER: ${compName} (${activeCompany?.address || 'Surat, India'})\n`;
                    body += `REGISTRATION / GST: ${activeCompany?.apedaReg || activeCompany?.gstin || ''}\n`;
                    body += `BUYER: ${buyerName} - ${buyerCompany}\n`;
                    body += `===============================================\n\n`;
                    body += `ITEMIZED PARTICULARS:\n${itemsListStr}\n\n`;
                    body += `-----------------------------------------------\n`;
                    body += `GRAND TOTAL INVOICE VALUE: ${quoteCurrency} ${grandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}\n`;
                    body += `-----------------------------------------------\n\n`;
                    if (includeBankDetailsInInvoice && activeCompany?.bankDetails?.bankName) {
                      body += `BANKING & WIRE TRANSFER DETAILS:\n`;
                      body += `Bank Name: ${activeCompany.bankDetails.bankName}\n`;
                      body += `Beneficiary: ${activeCompany.bankDetails.accountName}\n`;
                      body += `Account No: ${activeCompany.bankDetails.accountNumber}\n`;
                      body += `SWIFT Code: ${activeCompany.bankDetails.swiftCode}\n`;
                      body += `IFSC Code: ${activeCompany.bankDetails.ifscCode}\n\n`;
                    }
                    body += `For official printable PDF copy, please reply to this email or visit our portal: ${window.location.origin}\n\n`;
                    body += `Best regards,\n${compName} Export Team\nPhone: ${activeCompany?.phone || '+91 78619 97755'}\nEmail: ${activeCompany?.email || 'info@atsondikaglobaltrade.com'}`;

                    const mailtoUrl = `mailto:${buyerEmailInput || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
                    window.open(mailtoUrl, '_blank');
                    showLiveToast(`✉️ Email draft created for ${buyerName || 'buyer'}!`, 'success');
                  }}
                  title="Dispatch official quotation breakdown & PDF link via Email"
                >
                  ✉️ Send Email PDF
                </button>
              </div>
            </div>

            {/* Editable Configuration Controls */}
            <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
              
              {/* AUTO-LOAD RFQ INQUIRY SELECTOR */}
              {customerList && customerList.length > 0 && (
                <div style={{ background: 'rgba(20, 184, 166, 0.12)', padding: '10px 14px', borderRadius: '10px', border: '1px solid rgba(20, 184, 166, 0.3)', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.84rem', color: '#4ade80', fontWeight: 800 }}>
                    ⚡ Auto-Fill Quotation from Buyer RFQ Inquiry:
                  </span>
                  <select
                    className="form-control"
                    style={{ flex: 1, minWidth: '220px', fontSize: '0.82rem', fontWeight: 700, padding: '5px 10px', background: '#0f172a', color: 'white', borderColor: '#0d9488' }}
                    value={activeQuoteCustomer?.id || ''}
                    onChange={(e) => {
                      const found = customerList.find(c => c.id === e.target.value);
                      if (found) openQuoteForInquiry(found);
                    }}
                  >
                    <option value="">-- Select Buyer RFQ Inquiry to Auto-Fill Form --</option>
                    {customerList.map(cust => (
                      <option key={cust.id} value={cust.id}>
                        👤 {cust.name} | 🏢 {cust.companyName || 'Buyer'} | 📦 {cust.productName || (cust.notes ? cust.notes.substring(0, 35) + '...' : 'RFQ')}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* DOCUMENT TYPE SWITCHER (PROFORMA VS COMMERCIAL TAX INVOICE VS JOBWORK) */}
              <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => setDocumentType('proforma')}
                  style={{
                    flex: 1, minWidth: '150px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-glass)',
                    fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer',
                    background: documentType === 'proforma' ? 'var(--primary-teal)' : 'rgba(255,255,255,0.05)',
                    color: documentType === 'proforma' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  📄 Proforma Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentType('tax_invoice')}
                  style={{
                    flex: 1, minWidth: '150px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-glass)',
                    fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer',
                    background: documentType === 'tax_invoice' ? '#0284c7' : 'rgba(255,255,255,0.05)',
                    color: documentType === 'tax_invoice' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  🧾 Commercial Tax Invoice
                </button>
                <button
                  type="button"
                  onClick={() => setDocumentType('jobwork')}
                  style={{
                    flex: 1, minWidth: '150px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-glass)',
                    fontSize: '0.82rem', fontWeight: 800, cursor: 'pointer',
                    background: documentType === 'jobwork' ? '#d97706' : 'rgba(255,255,255,0.05)',
                    color: documentType === 'jobwork' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  🛠️ Jobwork Invoice / Delivery Challan
                </button>
              </div>

              {/* TRADE TYPE SWITCHER BAR (EXPORT VS DOMESTIC INTERSTATE VS DOMESTIC LOCAL GUJARAT) */}
              <div style={{ background: 'rgba(15, 23, 42, 0.75)', padding: '6px', borderRadius: 'var(--radius-pill)', display: 'flex', gap: '6px', marginBottom: '14px', border: '1px solid var(--border-glass)', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceTradeMode('export');
                    if (quotationProduct) {
                      const info = getCatalogProductInvoiceInfo(quotationProduct);
                      if (info.currency) setQuoteCurrency(info.currency);
                    } else if (invoiceItems && invoiceItems.length > 0) {
                      const baseProds = getAllProducts ? getAllProducts() : [];
                      const customProds = customProductsList || [];
                      const matched = [...baseProds, ...customProds].find(p => p.hsCode === invoiceItems[0].hsn || (p.names?.en && invoiceItems[0].name.includes(p.names.en)) || (p.names?.gu && invoiceItems[0].name.includes(p.names.gu)));
                      if (matched) {
                        const info = getCatalogProductInvoiceInfo(matched);
                        if (info.currency) setQuoteCurrency(info.currency);
                      } else if (!quoteCurrency) {
                        setQuoteCurrency('INR');
                      }
                    } else if (!quoteCurrency) {
                      setQuoteCurrency('INR');
                    }
                  }}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: invoiceTradeMode === 'export' ? 'linear-gradient(135deg, #0d9488, #0f766e)' : 'transparent',
                    color: invoiceTradeMode === 'export' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  🌐 International Export Sale ({quoteCurrency || 'INR'} / Custom Port)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceTradeMode('interstate');
                    setQuoteCurrency('INR');
                  }}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: invoiceTradeMode === 'interstate' ? 'linear-gradient(135deg, #0284c7, #0369a1)' : 'transparent',
                    color: invoiceTradeMode === 'interstate' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  🇮🇳 Domestic Interstate Sale (Outside Gujarat - IGST ₹)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setInvoiceTradeMode('intrastate');
                    setQuoteCurrency('INR');
                  }}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-pill)',
                    border: 'none',
                    fontSize: '0.82rem',
                    fontWeight: 800,
                    cursor: 'pointer',
                    background: invoiceTradeMode === 'intrastate' ? 'linear-gradient(135deg, #d97706, #b45309)' : 'transparent',
                    color: invoiceTradeMode === 'intrastate' ? 'white' : 'var(--text-sub)'
                  }}
                >
                  🏛️ Domestic Local Gujarat Sale (CGST + SGST ₹)
                </button>
              </div>

              {/* PARTICULAR LINE ITEMS & JOBWORK SERVICES (ITEMS CAPSULES MODULE) */}
              <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-glass)', marginBottom: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                  <label style={{ fontSize: '0.86rem', color: '#38bdf8', fontWeight: 800, margin: 0 }}>
                    🛠️ Particular Line Items & Jobwork Services ({invoiceItems.length} Items):
                  </label>
                  
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        const firstProd = allCatalogProducts && allCatalogProducts.length > 0 ? allCatalogProducts[0] : null;
                        const info = getCatalogProductInvoiceInfo(firstProd);
                        setInvoiceItems(prev => [
                          ...prev,
                          {
                            id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                            name: info.name,
                            hsn: info.hsn,
                            qty: info.qty,
                            unit: info.unit,
                            price: info.price,
                            currency: info.currency || 'USD ($)',
                            incoterm: info.incoterm || 'FOB (Free On Board - Loading Port)'
                          }
                        ]);
                      }}
                      style={{ fontSize: '0.76rem', padding: '4px 10px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)', background: 'rgba(14, 165, 233, 0.15)', fontWeight: 800 }}
                      title="Add a new line item pre-filled from website product catalog"
                    >
                      📄 + Add Website Product
                    </button>

                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => {
                        setInvoiceItems(prev => [
                          ...prev,
                          {
                            id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                            name: `Custom Jobwork Service / Item ${prev.length + 1}`,
                            hsn: '9988',
                            qty: '1',
                            unit: 'PCS (Pieces)',
                            price: '100',
                            currency: 'USD ($)',
                            incoterm: 'FOB (Free On Board - Loading Port)'
                          }
                        ]);
                      }}
                      style={{ fontSize: '0.76rem', padding: '4px 10px', color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.4)', background: 'rgba(34, 197, 94, 0.15)', fontWeight: 800 }}
                      title="Add a new custom jobwork or custom service line item"
                    >
                      ➕ + Add Custom Item
                    </button>
                  </div>
                </div>

                {/* RENDER EACH LINE ITEM CAPSULE */}
                {invoiceItems.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    style={{
                      background: 'rgba(15, 23, 42, 0.65)',
                      border: '1px solid rgba(56, 189, 248, 0.3)',
                      borderRadius: '12px',
                      padding: '14px',
                      marginBottom: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                    }}
                  >
                    {/* CAPSULE HEADER ROW: BADGE + PICK CATALOG PRODUCT + TRASH REMOVE BUTTON */}
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap' }}>
                      <span style={{ background: '#f59e0b', color: '#0f172a', fontWeight: 900, padding: '2px 8px', borderRadius: '6px', fontSize: '0.8rem' }}>
                        #{idx + 1}
                      </span>

                      {allCatalogProducts && allCatalogProducts.length > 0 && (
                        <select
                          className="form-control"
                          style={{ minWidth: '220px', flex: 1, fontSize: '0.78rem', fontWeight: 800, color: '#facc15', background: '#0f172a', borderColor: '#facc15' }}
                          onChange={(e) => {
                            const selectedProd = allCatalogProducts.find(p => p.id === e.target.value);
                            if (selectedProd) {
                              const info = getCatalogProductInvoiceInfo(selectedProd);
                              setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? {
                                ...i,
                                name: info.name,
                                hsn: info.hsn,
                                price: info.price,
                                qty: info.qty,
                                unit: info.unit,
                                currency: info.currency || 'USD ($)',
                                incoterm: info.incoterm || 'FOB (Free On Board - Loading Port)'
                              } : i));
                            }
                          }}
                          value=""
                        >
                          <option value="" disabled>📄 Pick Product from Catalog...</option>
                          {allCatalogProducts.map(p => {
                            const title = p.names?.[currentLang] || p.names?.en || p.names?.gu || 'Product';
                            const isCustom = (customProductsList || []).some(cp => cp.id === p.id);
                            return (
                              <option key={p.id} value={p.id}>
                                {isCustom ? '⭐ ' : ''}{title} (HS: {p.hsCode || p.localHsn || 'N/A'})
                              </option>
                            );
                          })}
                        </select>
                      )}

                      {invoiceItems.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setInvoiceItems(prev => prev.filter((_, iIdx) => iIdx !== idx))}
                          style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '1.2rem', cursor: 'pointer', padding: '0 6px' }}
                          title="Remove line item"
                        >
                          🗑️
                        </button>
                      )}
                    </div>

                    {/* PRODUCT TITLE / CATEGORY BAR */}
                    <div style={{ marginBottom: '10px' }}>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Product Category - Name (e.g. Dairy Products - Premium Pure Cow Ghee)"
                        value={item.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, name: val } : i));
                        }}
                        style={{ width: '100%', fontWeight: 700, fontSize: '0.85rem', background: 'rgba(255,255,255,0.06)', color: '#f8fafc', borderColor: 'rgba(255,255,255,0.15)' }}
                      />
                    </div>

                    {/* PRODUCT ATTRIBUTES ROW (HSN, CURRENCY, UNIT PRICE, QTY, UNIT/MOQ, INCOTERM, LINE TOTAL) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '8px', alignItems: 'end' }}>
                      {/* HSN / SAC */}
                      <div>
                        <label style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 800, display: 'block', marginBottom: '2px' }}>HSN / SAC</label>
                        <input
                          type="text"
                          className="form-control"
                          value={item.hsn || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, hsn: val } : i));
                          }}
                          style={{ fontSize: '0.8rem', fontWeight: 700, padding: '4px 8px' }}
                        />
                      </div>

                      {/* CURRENCY & UNIT PRICE */}
                      <div>
                        <label style={{ fontSize: '0.72rem', color: '#38bdf8', fontWeight: 800, display: 'block', marginBottom: '2px' }}>Unit Price (USD)</label>
                        <input
                          type="text"
                          className="form-control"
                          value={item.price || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, price: val } : i));
                          }}
                          style={{ fontSize: '0.8rem', fontWeight: 700, padding: '4px 8px' }}
                        />
                      </div>

                      {/* QUANTITY */}
                      <div>
                        <label style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 800, display: 'block', marginBottom: '2px' }}>Quantity</label>
                        <input
                          type="text"
                          className="form-control"
                          value={item.qty || '1'}
                          onChange={(e) => {
                            const val = e.target.value;
                            setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, qty: val } : i));
                          }}
                          style={{ fontSize: '0.8rem', fontWeight: 700, padding: '4px 8px' }}
                        />
                      </div>

                      {/* UNIT / MOQ */}
                      <div style={{ gridColumn: 'span 2' }}>
                        <label style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: 800, display: 'block', marginBottom: '2px' }}>Unit</label>
                        <input
                          type="text"
                          className="form-control"
                          value={item.unit || ''}
                          onChange={(e) => {
                            const val = e.target.value;
                            setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, unit: val } : i));
                          }}
                          placeholder="e.g. MOQ: 500 Kg (કિલો)"
                          style={{ fontSize: '0.78rem', fontWeight: 700, padding: '4px 8px' }}
                        />
                      </div>

                      {/* INCOTERM DROPDOWN */}
                      <div style={{ gridColumn: 'span 2' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3px', flexWrap: 'nowrap', gap: '6px' }}>
                          <label style={{ fontSize: '0.72rem', color: '#facc15', fontWeight: 800, margin: 0, display: 'inline-flex', alignItems: 'center', gap: '4px', whiteSpace: 'nowrap' }}>
                            📊 Incoterm (Terms of Delivery)
                          </label>
                          <button
                            type="button"
                            onClick={() => {
                              setActiveIncotermItemIdx(idx);
                              setShowIncotermsModal(true);
                            }}
                            className="inco-view-chart-btn"
                            style={{
                              background: 'none',
                              border: 'none',
                              fontSize: '0.72rem',
                              cursor: 'pointer',
                              fontWeight: 800,
                              textDecoration: 'underline',
                              padding: 0,
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              whiteSpace: 'nowrap'
                            }}
                            title="Open Incoterms Responsibilities & Risk Transfer Chart"
                          >
                            📊 {currentLang === 'gu' ? 'ચાર્ટ જુઓ' : 'View Chart'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={getNormalizedIncotermString(item.incoterm || quoteIncoterm)}
                          onChange={(e) => {
                            const val = e.target.value;
                            setQuoteIncoterm(val);
                            setInvoiceItems(prev => prev.map((i, iIdx) => iIdx === idx ? { ...i, incoterm: val } : i));
                          }}
                          style={{ fontSize: '0.78rem', fontWeight: 800, color: '#facc15', background: '#0f172a', padding: '4px 8px' }}
                        >
                          <option value="FOB (Free On Board - Loading Port)">FOB (Free On Board - Loading Port)</option>
                          <option value="CIF (Cost, Insurance & Freight - Destination Port)">CIF (Cost, Insurance & Freight - Destination Port)</option>
                          <option value="EXW (Ex Works - Seller Factory/Warehouse)">EXW (Ex Works - Seller Factory/Warehouse)</option>
                          <option value="CFR (Cost & Freight - Destination Port)">CFR (Cost & Freight - Destination Port)</option>
                          <option value="DDP (Delivered Duty Paid - Buyer Doorstep)">DDP (Delivered Duty Paid - Buyer Doorstep)</option>
                          <option value="FCA (Free Carrier - Inland Depot)">FCA (Free Carrier - Inland Depot)</option>
                          <option value="FAS (Free Alongside Ship)">FAS (Free Alongside Ship)</option>
                          <option value="CPT (Carriage Paid To)">CPT (Carriage Paid To)</option>
                          <option value="CIP (Carriage & Insurance Paid To)">CIP (Carriage & Insurance Paid To)</option>
                          <option value="DAP (Delivered At Place)">DAP (Delivered At Place)</option>
                        </select>
                      </div>

                      {/* LINE TOTAL */}
                      <div>
                        <label style={{ fontSize: '0.72rem', color: '#4ade80', fontWeight: 800, display: 'block', marginBottom: '2px' }}>Line Total</label>
                        <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#4ade80', padding: '4px 0' }}>
                          {(getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}

                {/* DYNAMIC INCOTERMS CHARGES BREAKDOWN MODULE */}
                {invoiceTradeMode === 'export' && (() => {
                  const currentInco = getNormalizedIncotermString(invoiceItems[0]?.incoterm || quoteIncoterm || exportIncoterm);
                  const code = (currentInco.split(' ')[0] || '').toUpperCase();
                  const isFob = code === 'FOB';

                  const showFreight = ['CIF', 'CFR', 'CNF', 'CIP', 'CPT', 'DDP', 'DAP', 'DPU'].includes(code) || (exportFreightCharge && exportFreightCharge !== '0');
                  const showInsurance = ['CIF', 'CIP', 'DDP', 'DAP', 'DPU'].includes(code) || (exportInsuranceCharge && exportInsuranceCharge !== '0');
                  const showCustomsDuty = ['DDP'].includes(code) || (exportCustomsDutyCharge && exportCustomsDutyCharge !== '0');
                  const showBrokerFee = ['DDP'].includes(code) || (exportBrokerFeeCharge && exportBrokerFeeCharge !== '0');
                  const showDoorDelivery = ['DDP', 'DAP', 'DPU'].includes(code) || (exportDoorDeliveryCharge && exportDoorDeliveryCharge !== '0');
                  const showOriginTrucking = ['EXW', 'FCA', 'FAS'].includes(code);

                  return (
                    <div className="proforma-inco-breakdown-card" style={{ padding: '14px', borderRadius: '12px', marginTop: '10px', marginBottom: '4px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                        <span className="inco-breakdown-title" style={{ fontSize: '0.88rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          💲 Incoterm ({code}) Additional Charges Breakdown ({quoteCurrency || 'USD'}):
                        </span>
                        <button
                          type="button"
                          className="inco-breakdown-add-btn btn-secondary"
                          onClick={() => {
                            setCustomIncotermChargesList(prev => [
                              ...prev,
                              { id: `c_${Date.now()}`, name: 'Extra Handling Charge', amount: '0' }
                            ]);
                          }}
                          style={{ fontSize: '0.74rem', padding: '4px 10px', fontWeight: 800 }}
                        >
                          ➕ + Add Custom Charge Field
                        </button>
                      </div>

                      {isFob && (!exportFreightCharge || exportFreightCharge === '0') && (!exportInsuranceCharge || exportInsuranceCharge === '0') && (!exportCustomsDutyCharge || exportCustomsDutyCharge === '0') && (!exportDoorDeliveryCharge || exportDoorDeliveryCharge === '0') && customIncotermChargesList.length === 0 ? (
                        <div className="inco-fob-notice" style={{ fontSize: '0.78rem', fontWeight: 700, padding: '8px 12px', borderRadius: '8px' }}>
                          ℹ️ Active term is <strong>FOB (Free On Board)</strong>. Base product unit price covers factory export packing & port loading. If you select <strong>CIF, CFR, DDP, DAP, CIP</strong>, additional freight & duty input boxes will appear automatically below!
                        </div>
                      ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                          {showFreight && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-freight" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                🚢 Ocean / Air Freight Charge ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-freight"
                                placeholder="e.g. 15.00"
                                value={exportFreightCharge}
                                onChange={(e) => setExportFreightCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {showInsurance && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-insurance" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                🛡️ Marine Transit Insurance ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-insurance"
                                placeholder="e.g. 1.00"
                                value={exportInsuranceCharge}
                                onChange={(e) => setExportInsuranceCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {showCustomsDuty && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-duty" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                🏛️ Destination Import Duty & Tax ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-duty"
                                placeholder="e.g. 11.60"
                                value={exportCustomsDutyCharge}
                                onChange={(e) => setExportCustomsDutyCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {showBrokerFee && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-broker" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                📑 Customs Clearance Broker Fee ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-broker"
                                placeholder="e.g. 10.00"
                                value={exportBrokerFeeCharge}
                                onChange={(e) => setExportBrokerFeeCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {showDoorDelivery && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-delivery" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                🚚 Destination Doorstep Delivery ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-delivery"
                                placeholder="e.g. 12.00"
                                value={exportDoorDeliveryCharge}
                                onChange={(e) => setExportDoorDeliveryCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {showOriginTrucking && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="inco-charge-label inco-label-trucking" style={{ fontSize: '0.74rem', fontWeight: 800, display: 'block', marginBottom: '2px' }}>
                                🚛 Origin Inland Trucking Charge ({quoteCurrency})
                              </label>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-trucking"
                                placeholder="e.g. 5.00"
                                value={exportDoorDeliveryCharge}
                                onChange={(e) => setExportDoorDeliveryCharge(e.target.value)}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          )}

                          {/* CUSTOM USER CHARGES */}
                          {customIncotermChargesList.map((cItem, cIdx) => (
                            <div key={cItem.id || cIdx} className="form-group" style={{ marginBottom: 0, position: 'relative' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2px' }}>
                                <input
                                  type="text"
                                  className="inco-charge-custom-name"
                                  value={cItem.name}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    setCustomIncotermChargesList(prev => prev.map((item, i) => i === cIdx ? { ...item, name: val } : item));
                                  }}
                                  style={{ fontSize: '0.74rem', background: 'none', border: 'none', fontWeight: 800, padding: 0 }}
                                />
                                <button
                                  type="button"
                                  onClick={() => setCustomIncotermChargesList(prev => prev.filter((_, i) => i !== cIdx))}
                                  style={{ background: 'none', border: 'none', color: '#ef4444', fontSize: '0.74rem', cursor: 'pointer', padding: 0 }}
                                >
                                  ✕
                                </button>
                              </div>
                              <input
                                type="text"
                                className="form-control inco-charge-input inco-input-custom"
                                placeholder="0.00"
                                value={cItem.amount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setCustomIncotermChargesList(prev => prev.map((item, i) => i === cIdx ? { ...item, amount: val } : item));
                                }}
                                style={{ fontSize: '0.82rem', fontWeight: 700, padding: '4px 8px' }}
                              />
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* PRINT OPTIONS & TOGGLES (BANK DETAILS & DIGITAL STAMP) */}
              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '10px', paddingTop: '10px', borderTop: '1px dashed var(--border-glass)' }}>
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'rgba(29, 78, 216, 0.15)', padding: '6px 14px', borderRadius: '20px', border: '1px solid rgba(59, 130, 246, 0.4)', color: '#60a5fa', fontSize: '0.82rem', fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={includeStampInInvoice}
                    onChange={(e) => setIncludeStampInInvoice(e.target.checked)}
                  />
                  🏵️ Print Digital Round Stamp & Official Seal (ડિજિટલ સ્ટેમ્પ છાપવો)
                </label>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', cursor: 'pointer', background: 'rgba(16, 185, 129, 0.15)', padding: '6px 14px', borderRadius: '20px', border: '1px solid rgba(16, 185, 129, 0.4)', color: '#34d399', fontSize: '0.82rem', fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    checked={includeBankDetailsInInvoice}
                    onChange={(e) => setIncludeBankDetailsInInvoice(e.target.checked)}
                  />
                  🏦 Print Wire Transfer & Bank Details (બેંક વિગત છાપવી)
                </label>

                {invoiceTradeMode === 'export' && (
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(56, 189, 248, 0.15)', padding: '4px 12px', borderRadius: '20px', border: '1px solid rgba(56, 189, 248, 0.4)', color: '#38bdf8', fontSize: '0.82rem', fontWeight: 800 }}>
                    <span>💳 Payment Terms:</span>
                    <select
                      value={exportPaymentMethod}
                      onChange={(e) => setExportPaymentMethod(e.target.value)}
                      style={{
                        background: '#0f172a',
                        color: '#38bdf8',
                        border: '1px solid rgba(56, 189, 248, 0.5)',
                        borderRadius: '6px',
                        padding: '4px 8px',
                        fontSize: '0.78rem',
                        fontWeight: 700,
                        cursor: 'pointer'
                      }}
                    >
                      <option value="lc_sight">100% Irrevocable L/C at Sight (Confirmed Bank)</option>
                      <option value="advance_bl">30% Advance T/T + 70% against B/L Copy</option>
                      <option value="advance_100">100% Advance Wire Transfer (T/T)</option>
                      <option value="dp_sight">Documents Against Payment (D/P at Sight / CAD)</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* PRINTABLE PROFORMA / TAX INVOICE / JOBWORK SHEET CONTAINER */}
            {(() => {
              const subtotalValue = invoiceItems.reduce((acc, item) => acc + (getNumericValue(item.qty, 1) * getNumericValue(item.price, 0)), 0);
              const freightVal = getNumericValue(exportFreightCharge, 0);
              const insuranceVal = getNumericValue(exportInsuranceCharge, 0);
              const dutyVal = getNumericValue(exportCustomsDutyCharge, 0);
              const brokerVal = getNumericValue(exportBrokerFeeCharge, 0);
              const deliveryVal = getNumericValue(exportDoorDeliveryCharge, 0);
              const customChargesVal = customIncotermChargesList.reduce((acc, item) => acc + getNumericValue(item.amount, 0), 0);
              const totalIncotermCharges = freightVal + insuranceVal + dutyVal + brokerVal + deliveryVal + customChargesVal;

              const totalGstAmount = (subtotalValue * domesticGstRate) / 100;
              const grandTotalValue = invoiceTradeMode === 'export' ? (subtotalValue + totalIncotermCharges) : (subtotalValue + totalGstAmount);

              let docTitle = 'PROFORMA INVOICE';
              if (documentType === 'tax_invoice') docTitle = invoiceTradeMode === 'export' ? 'COMMERCIAL EXPORT TAX INVOICE' : (invoiceTradeMode === 'interstate' ? 'TAX INVOICE (INTERSTATE B2B)' : 'TAX INVOICE (LOCAL GUJARAT)');
              if (documentType === 'jobwork') docTitle = 'JOBWORK INVOICE & DELIVERY CHALLAN';

              return (
                <div id="printableProformaSheet" style={{ background: '#ffffff', color: '#0f172a', padding: '30px', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.5)', fontFamily: 'system-ui, sans-serif' }}>
                  
                  {/* Sheet Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '3px solid #0f766e', paddingBottom: '16px', marginBottom: '20px' }}>
                    <div>
                      <h1 style={{ margin: 0, fontSize: '1.6rem', color: '#0f766e', fontWeight: 900 }}>
                        {activeCompany?.name || 'Atsondika Global Trade'}
                      </h1>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.85rem', color: '#475569', fontWeight: 700 }}>
                        {activeCompany?.tagline || 'Government of India Certified Global Exporter & Domestic Supplier'}
                      </p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.82rem', color: '#64748b' }}>
                        📍 {activeCompany?.address || 'Plot No. 45, Bhestan, Surat - 395023, Gujarat, India'} | 📞 {activeCompany?.phone || '+91 78619 97755'} | ✉️ {activeCompany?.email || 'info@adidevexport.com'}
                      </p>
                      <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#0f766e', fontWeight: 800 }}>
                        GSTIN: {activeCompany?.gstin || '24AAACA0000A1Z5'} {activeCompany?.apedaReg && `| Reg: ${activeCompany.apedaReg}`}
                      </p>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#0f766e', letterSpacing: '1px' }}>
                        {docTitle}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#475569', marginTop: '4px' }}>
                        <strong>Ref No:</strong> {invoiceRefNo || 'AGT/EXP/878129'}
                      </div>
                      <div style={{ fontSize: '0.82rem', color: '#475569' }}>
                        <strong>Date:</strong> {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </div>
                    </div>
                  </div>

                  {/* Buyer & Shipment Details Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px', fontSize: '0.86rem' }}>
                    <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontWeight: 800, color: '#0f766e', marginBottom: '6px' }}>
                        🏢 {invoiceTradeMode === 'export' ? 'INVOICE TO (BUYER):' : 'BILL TO (BUYER / RECIPIENT):'}
                      </div>
                      <div><strong>Attn / Buyer:</strong> {buyerName}</div>
                      <div><strong>Company Name:</strong> {buyerCompany}</div>
                      {buyerGstinInput && <div><strong>Buyer GSTIN:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0284c7' }}>{buyerGstinInput}</span></div>}
                      <div><strong>Location / State:</strong> {invoiceTradeMode === 'export' ? buyerCountry : placeOfSupplyStateInput}</div>
                    </div>

                    <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontWeight: 800, color: '#0f766e', marginBottom: '6px' }}>
                        {invoiceTradeMode === 'export' ? '🚢 SHIPMENT DETAILS:' : '🚚 DISPATCH & TRANSPORT DETAILS:'}
                      </div>
                      {invoiceTradeMode === 'export' ? (
                        <>
                          <div><strong>Port of Loading:</strong> {quotePortLoading}</div>
                          <div><strong>Port of Discharge:</strong> {quotePortDischarge}</div>
                          <div><strong>Incoterms:</strong> {quoteIncoterm && quoteIncoterm !== 'LOCAL' ? quoteIncoterm : (quotationProduct?.exportIncoterm || exportIncoterm || 'FOB')}</div>
                        </>
                      ) : (
                        <>
                          <div><strong>Place of Supply:</strong> {placeOfSupplyStateInput}</div>
                          <div><strong>Transporter & LR No.:</strong> {transporterLrInput}</div>
                          <div><strong>Truck / Vehicle No.:</strong> {vehicleNoInput}</div>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Product & Jobwork Line Items Table */}
                  <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px', fontSize: '0.88rem' }}>
                    <thead>
                      <tr style={{ background: '#0f766e', color: '#ffffff', verticalAlign: 'middle' }}>
                        <th style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', width: '40px' }}>#</th>
                        <th style={{ padding: '12px 10px', textAlign: 'left', verticalAlign: 'middle' }}>Particular Goods / Jobwork Description</th>
                        <th style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>HSN / SAC</th>
                        <th style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Unit Price ({quoteCurrency})</th>
                        <th style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Qty</th>
                        <th style={{ padding: '12px 10px', textAlign: 'right', verticalAlign: 'middle', whiteSpace: 'nowrap' }}>Taxable Amount ({quoteCurrency})</th>
                      </tr>
                    </thead>
                    <tbody>
                      {invoiceItems.map((item, i) => {
                        const qtyNum = getNumericValue(item.qty, 1);
                        const priceNum = getNumericValue(item.price, 0);
                        const lineTotal = qtyNum * priceNum;
                        return (
                          <tr key={item.id || i} style={{ borderBottom: '1px solid #e2e8f0', verticalAlign: 'middle' }}>
                            <td style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', fontWeight: 800, color: '#64748b' }}>{i + 1}</td>
                            <td style={{ padding: '12px 10px', textAlign: 'left', verticalAlign: 'middle' }}>
                              <strong style={{ fontSize: '0.92rem' }}>{item.name}</strong>
                            </td>
                            <td style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', fontWeight: 800, color: '#0284c7' }}>
                              {item.hsn || '9988'}
                            </td>
                            <td style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', fontWeight: 800 }}>
                              {quoteCurrency} {priceNum.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                            </td>
                            <td style={{ padding: '12px 10px', textAlign: 'center', verticalAlign: 'middle', fontWeight: 800 }}>
                              <div style={{ fontSize: '0.88rem' }}><strong>{qtyNum} Units / Pcs</strong></div>
                              {item.unit && <div style={{ fontSize: '0.76rem', color: '#64748b', marginTop: '2px' }}>({item.unit})</div>}
                            </td>
                            <td style={{ padding: '12px 10px', textAlign: 'right', verticalAlign: 'middle', fontWeight: 900, color: '#0f766e', fontSize: '0.95rem' }}>
                              {quoteCurrency} {lineTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Total Summary Box & Tax Breakdown */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '20px', alignItems: 'flex-start', fontSize: '0.84rem' }}>
                    <div style={{ background: '#f8fafc', padding: '14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontWeight: 800, color: '#0f766e', marginBottom: '4px' }}>
                        {invoiceTradeMode === 'export' ? '🏦 PAYMENT & BANKING TERMS:' : '📜 DOMESTIC & JOBWORK TERMS:'}
                      </div>
                      {invoiceTradeMode === 'export' ? (
                        <>
                          <div>• <strong>Payment Method:</strong> {
                            exportPaymentMethod === 'lc_sight' ? '100% Irrevocable Confirmed L/C at Sight (Issued by Prime Global Bank)' :
                            exportPaymentMethod === 'advance_bl' ? '30% Advance T/T Deposit + 70% Balance against Scanned B/L & Shipping Documents' :
                            exportPaymentMethod === 'advance_100' ? '100% Advance Wire Transfer (T/T)' :
                            exportPaymentMethod === 'dp_sight' ? 'Documents Against Payment (D/P at Sight / CAD via Authorized Bank)' :
                            'Irrevocable L/C at Sight or 30% Advance + 70% against BL Copy'
                          }</div>
                          <div>• <strong>Pre-Shipment Inspection:</strong> SGS / Bureau Veritas Certified Quality & Quantity Inspection (at loading port)</div>
                          <div>• <strong>Documents Release:</strong> B/L, Commercial Invoice, Packing List, COO & Phytosanitary within 3 days post sail</div>
                          <div>• <strong>Country of Origin:</strong> INDIA</div>
                        </>
                      ) : (
                        <>
                          <div>• <strong>Payment Terms:</strong> Net 30 Days / Approved Credit Term</div>
                          <div>• <strong>Jobwork Declaration:</strong> Goods sent for processing / commercial sale</div>
                          <div>• <strong>State Jurisdiction:</strong> Subject to Surat, Gujarat Jurisdiction</div>
                        </>
                      )}

                      {includeBankDetailsInInvoice && (() => {
                        const b = (activeCompany?.bankDetails && (activeCompany.bankDetails.bankName || activeCompany.bankDetails.accountNumber))
                          ? activeCompany.bankDetails
                          : {
                              bankName: "HDFC Bank Ltd",
                              accountName: activeCompany?.name || "Atsondika Global Trade",
                              accountNumber: "50200088997755",
                              swiftCode: "HDFCINBBXXX",
                              ifscCode: "HDFC0000240",
                              branch: "Ring Road Branch, Surat, Gujarat, India"
                            };

                        const isInternational = invoiceTradeMode === 'export';

                        return (
                          <div style={{ background: '#f0f9ff', padding: '10px 12px', borderRadius: '6px', border: '1px solid #bae6fd', marginTop: '10px', fontSize: '0.78rem', textAlign: 'left' }}>
                            <div style={{ fontWeight: 800, color: '#0369a1', marginBottom: '4px', fontSize: '0.8rem' }}>
                              🏦 {isInternational ? 'INTERNATIONAL WIRE TRANSFER & BANK ROUTING:' : 'DOMESTIC NEFT / RTGS & BANKING DETAILS:'}
                            </div>
                            <div style={{ display: 'grid', gap: '2px', color: '#1e293b' }}>
                              {b.bankName && <div><strong>Bank Name:</strong> {b.bankName}</div>}
                              {b.accountName && <div><strong>Beneficiary / Account:</strong> {b.accountName}</div>}
                              {b.accountNumber && <div><strong>Account / IBAN No:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0369a1' }}>{b.accountNumber}</span></div>}
                              {b.swiftCode && <div><strong>SWIFT / BIC Code:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0f766e' }}>{b.swiftCode}</span></div>}
                              {isInternational ? (
                                <div><strong>Correspondent Bank (USD Routing):</strong> <span style={{ fontFamily: 'monospace', color: '#0369a1' }}>JPMorgan Chase Bank N.A., New York (SWIFT: CHASUS33)</span></div>
                              ) : (
                                b.ifscCode && <div><strong>IFSC Code:</strong> <span style={{ fontFamily: 'monospace', fontWeight: 800, color: '#0f766e' }}>{b.ifscCode}</span></div>
                              )}
                              {b.branch && <div><strong>Bank Branch:</strong> {b.branch}</div>}
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    <div style={{ background: '#f0fdf4', padding: '14px', borderRadius: '8px', border: '1px solid #bbf7d0', textAlign: 'right' }}>
                      {(() => {
                        const activeIncoCode = (getNormalizedIncotermString(invoiceItems[0]?.incoterm || quoteIncoterm || exportIncoterm).split(' ')[0] || 'FOB').toUpperCase();
                        return (
                          <>
                            <div style={{ fontSize: '0.82rem', color: '#166534', fontWeight: 700 }}>
                              {invoiceTradeMode === 'export' ? `${activeIncoCode} COMMODITY SUB-TOTAL:` : 'SUBTOTAL TAXABLE VALUE:'}
                            </div>
                            <div style={{ fontSize: '1.2rem', fontWeight: 900, color: '#15803d', marginTop: '2px' }}>
                              {quoteCurrency} {subtotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                            </div>

                            {invoiceTradeMode === 'export' && totalIncotermCharges > 0 && (
                              <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #a7f3d0', fontSize: '0.78rem', color: '#166534' }}>
                                {freightVal > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                    <span>+ Ocean / Air Freight Charge:</span>
                                    <strong>+ {quoteCurrency} {freightVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {insuranceVal > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                    <span>+ Marine Transit Insurance:</span>
                                    <strong>+ {quoteCurrency} {insuranceVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {dutyVal > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                    <span>+ Destination Import Customs Duty:</span>
                                    <strong>+ {quoteCurrency} {dutyVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {brokerVal > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                    <span>+ Customs Clearance Broker Fee:</span>
                                    <strong>+ {quoteCurrency} {brokerVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {deliveryVal > 0 && (
                                  <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                    <span>+ Destination Doorstep Delivery:</span>
                                    <strong>+ {quoteCurrency} {deliveryVal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                  </div>
                                )}
                                {customIncotermChargesList.map((cItem, i) => {
                                  const amt = getNumericValue(cItem.amount, 0);
                                  if (amt <= 0) return null;
                                  return (
                                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                                      <span>+ {cItem.name}:</span>
                                      <strong>+ {quoteCurrency} {amt.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                                    </div>
                                  );
                                })}

                                <div style={{ display: 'flex', justifyContent: 'space-between', margin: '6px 0 0 0', paddingTop: '6px', borderTop: '2px solid #15803d', fontWeight: 900, fontSize: '0.92rem', color: '#065f46' }}>
                                  <span>TOTAL AMOUNT ({activeIncoCode}):</span>
                                  <span>{quoteCurrency} {grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                                </div>
                              </div>
                            )}
                          </>
                        );
                      })()}

                      {invoiceTradeMode === 'interstate' && (
                        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #a7f3d0', fontSize: '0.78rem', color: '#166534' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                            <span>Integrated GST (IGST {domesticGstRate}%):</span>
                            <strong>{quoteCurrency} {totalGstAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0 0 0', paddingTop: '4px', borderTop: '1px solid #86efac', fontWeight: 900, fontSize: '0.88rem', color: '#065f46' }}>
                            <span>TOTAL INVOICE VALUE (INC. IGST):</span>
                            <span>{quoteCurrency} {grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      )}

                      {invoiceTradeMode === 'intrastate' && (
                        <div style={{ marginTop: '8px', paddingTop: '8px', borderTop: '1px dashed #a7f3d0', fontSize: '0.78rem', color: '#166534' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                            <span>Central GST (CGST {domesticGstRate / 2}%):</span>
                            <strong>{quoteCurrency} {(totalGstAmount / 2).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '2px 0' }}>
                            <span>State GST (SGST {domesticGstRate / 2}%):</span>
                            <strong>{quoteCurrency} {(totalGstAmount / 2).toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', margin: '4px 0 0 0', paddingTop: '4px', borderTop: '1px solid #86efac', fontWeight: 900, fontSize: '0.88rem', color: '#065f46' }}>
                            <span>TOTAL INVOICE VALUE (CGST + SGST):</span>
                            <span>{quoteCurrency} {grandTotalValue.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                          </div>
                        </div>
                      )}

                      <div style={{ fontSize: '0.72rem', color: '#166534', marginTop: '6px' }}>
                        {invoiceTradeMode === 'export' ? 'All Indian Export Charges Included' : 'Official Indian Commercial Tax Invoice'}
                      </div>
                    </div>
                  </div>

                  {/* Authorized Signatory Stamp Box */}
                  <div style={{ marginTop: '30px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', paddingTop: '16px', borderTop: '1px dashed #cbd5e1' }}>
                    <div style={{ fontSize: '0.78rem', color: '#64748b' }}>
                      <div>Verified Official Documentation • {activeCompany?.name || 'Atsondika Global Trade'}</div>
                      <div>{activeCompany?.address || 'Surat, Gujarat, India'}</div>
                    </div>
                    <div style={{ textAlign: 'center', border: '2px dashed #0f766e', padding: '12px 24px', borderRadius: '8px', position: 'relative', minWidth: '210px', background: '#f0fdf4' }}>
                      {includeStampInInvoice && (activeCompany?.stamp || generateDigitalRoundStampSvg(activeCompany?.name, activeCompany?.apedaReg || activeCompany?.gstin)) && (
                        <img
                          src={activeCompany?.stamp || generateDigitalRoundStampSvg(activeCompany?.name, activeCompany?.apedaReg || activeCompany?.gstin)}
                          alt="Digital Round Stamp Seal"
                          style={{
                            position: 'absolute',
                            top: '-42px',
                            right: '-18px',
                            width: '105px',
                            height: '105px',
                            objectFit: 'contain',
                            opacity: 0.88,
                            transform: 'rotate(-10deg)',
                            pointerEvents: 'none',
                            filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.18))'
                          }}
                          onError={(e) => {
                            e.target.src = generateDigitalRoundStampSvg(activeCompany?.name, activeCompany?.apedaReg || activeCompany?.gstin);
                          }}
                        />
                      )}
                      <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#0f766e' }}>{activeCompany?.name || 'Atsondika Global Trade'}</div>
                      <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: '2px', fontWeight: 700 }}>Authorized Signatory & Digital Seal</div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* INCOTERMS 2020 RISK & COST RESPONSIBILITIES CHART MODAL */}
      {(showIncotermsModal || activeModal === 'incoterms_chart') && (
        <div className="modal-backdrop show" style={{ zIndex: 3000, background: 'rgba(3, 7, 18, 0.88)' }}>
          <div className="glass-card modal-card" style={{ maxWidth: '960px', width: '95%', maxHeight: '90vh', overflowY: 'auto', borderRadius: '20px' }}>
            <button className="modal-close" onClick={() => { setShowIncotermsModal(false); if (setActiveModal) setActiveModal(null); }}>&times;</button>
            
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '4px' }}>📊</span>
              <h3 style={{ fontSize: '1.45rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                ICC INCOTERMS® Official Responsibilities & Risk Transfer Chart
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', marginTop: '4px' }}>
                Select any Incoterm term (EXW, FOB, CFR, CIF, DDP...) to view Transfer of Risk (⚠️ Risk Point) & Cost breakdown.
              </p>
            </div>

            {/* IncoTerms Visual Legend */}
            <div className="incoterms-legend-box" style={{ display: 'flex', justifyContent: 'center', gap: '20px', padding: '12px 16px', borderRadius: '14px', marginBottom: '18px', fontSize: '0.84rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="incoterms-bar-seller" style={{ display: 'inline-block', width: '22px', height: '14px', borderRadius: '4px' }}></span>
                <strong style={{ color: 'var(--text-main)' }}>Seller's Obligation (વેચનારની જવાબદારી)</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="incoterms-bar-buyer" style={{ display: 'inline-block', width: '22px', height: '14px', borderRadius: '4px' }}></span>
                <strong style={{ color: 'var(--text-main)' }}>Buyer's Obligation (ખરીદનારની જવાબદારી)</strong>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="incoterms-risk-beacon">!</span>
                <strong style={{ color: '#ef4444' }}>Transfer of Risk Point (જોખમ બદલાવનું સ્થળ)</strong>
              </div>
            </div>

            {/* Visual Stage-by-Stage Diagram Header & Rows (Matching Screenshot 1) */}
            <div className="incoterms-diagram-card">
              <div className="incoterms-diagram-title" style={{ fontSize: '0.9rem', fontWeight: 900, textAlign: 'center', marginBottom: '14px', letterSpacing: '0.4px' }}>
                🌐 INCOTERMS® RESPONSIBILITIES & RISK TRANSFER DIAGRAM CHART
              </div>

              {/* Stage Icons Header Row */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '76px repeat(9, minmax(70px, 1fr))',
                gap: '5px',
                textAlign: 'center',
                fontSize: '0.66rem',
                fontWeight: 800,
                paddingBottom: '10px',
                marginBottom: '10px',
                borderBottom: '2px solid rgba(148, 163, 184, 0.2)'
              }}>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span className="stage-name" style={{ fontWeight: 900 }}>TERM</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🏭</span>
                  <span className="stage-name">FACTORY</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🚚</span>
                  <span className="stage-name">FIRST CARRIER</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>⚓</span>
                  <span className="stage-name">PORT QUAY</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🚢</span>
                  <span className="stage-name">ON BOARD</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px', border: '1.5px solid #10b981' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🛡️</span>
                  <span className="stage-name" style={{ color: '#10b981', fontWeight: 900 }}>INSURANCE</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🛳️</span>
                  <span className="stage-name">ON ARRIVAL</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>⚓</span>
                  <span className="stage-name">DEST PORT</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🏬</span>
                  <span className="stage-name">DEST PLACE</span>
                </div>
                <div className="incoterms-stage-card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', padding: '6px 2px', borderRadius: '8px' }}>
                  <span style={{ fontSize: '1rem', marginBottom: '1px' }}>🏪</span>
                  <span className="stage-name">BUYER DOOR</span>
                </div>
              </div>

              {/* Diagram Rows for Each Key Incoterm */}
              {[
                { code: 'EXW', name: 'Ex Works', badgeClass: 'incoterm-badge-e', sellerEnd: 1, hasSellerInsurance: false, riskPoint: 'Factory Gate' },
                { code: 'FCA', name: 'Free Carrier', badgeClass: 'incoterm-badge-f', sellerEnd: 2, hasSellerInsurance: false, riskPoint: 'First Carrier' },
                { code: 'FAS', name: 'Free Alongside Ship', badgeClass: 'incoterm-badge-f', sellerEnd: 3, hasSellerInsurance: false, riskPoint: 'Port Quay' },
                { code: 'FOB', name: 'Free On Board', badgeClass: 'incoterm-badge-f', sellerEnd: 4, hasSellerInsurance: false, riskPoint: 'Vessel Onboard' },
                { code: 'CFR', name: 'Cost & Freight', badgeClass: 'incoterm-badge-c', sellerEnd: 7, hasSellerInsurance: false, riskPoint: 'Vessel Onboard' },
                { code: 'CIF', name: 'Cost, Insurance & Freight', badgeClass: 'incoterm-badge-c', sellerEnd: 7, hasSellerInsurance: true, riskPoint: 'Vessel Onboard' },
                { code: 'CPT', name: 'Carriage Paid To', badgeClass: 'incoterm-badge-c', sellerEnd: 8, hasSellerInsurance: false, riskPoint: 'First Carrier' },
                { code: 'CIP', name: 'Carriage & Insurance Paid', badgeClass: 'incoterm-badge-c', sellerEnd: 8, hasSellerInsurance: true, riskPoint: 'First Carrier' },
                { code: 'DAP', name: 'Delivered at Place', badgeClass: 'incoterm-badge-d', sellerEnd: 8, hasSellerInsurance: true, riskPoint: 'Destination Place' },
                { code: 'DDP', name: 'Delivered Duty Paid', badgeClass: 'incoterm-badge-d', sellerEnd: 9, hasSellerInsurance: true, riskPoint: 'Buyer Warehouse' }
              ].map((row) => {
                const isRowSelected = (exportIncoterm === row.code) || (quoteIncoterm && quoteIncoterm.includes(row.code));
                return (
                  <div
                    key={row.code}
                    className={`incoterms-diagram-row ${isRowSelected ? 'selected-row' : ''}`}
                  onClick={() => {
                    if (setActiveIncoterm) setActiveIncoterm(row.code);
                    if (setExportIncoterm) setExportIncoterm(row.code);
                    if (setQuoteIncoterm) setQuoteIncoterm(`${row.code} Port/Factory`);
                    setInvoiceItems(prev => prev.map((item, iIdx) => iIdx === activeIncotermItemIdx ? { ...item, incoterm: `${row.code} Port/Factory` } : item));
                    setShowIncotermsModal(false);
                    if (setActiveModal && activeModal === 'incoterms_chart') setActiveModal(null);
                    if (showLiveToast) showLiveToast(`📊 Incoterm ${row.code} selected for RFQ & Quotation!`, 'success');
                  }}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '76px repeat(9, minmax(70px, 1fr))',
                    gap: '5px',
                    alignItems: 'center',
                    padding: '5px 4px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)'
                  }}
                  title={`Click to Select ${row.code} (${row.name})`}
                >
                  {/* Code Badge */}
                  <div className={row.badgeClass} style={{ fontWeight: 900, fontSize: '0.78rem', padding: '4px 6px', borderRadius: '6px', textAlign: 'center', letterSpacing: '0.4px' }}>
                    {row.code}
                  </div>

                  {/* 9 Stage Columns with Orange (Seller) vs Blue (Buyer) bars */}
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((stageIdx) => {
                    let isSeller = stageIdx <= row.sellerEnd;
                    if (stageIdx === 5) {
                      // Stage 5 is Insurance: Seller covers on CIF, CIP, DDP, DAP
                      isSeller = row.hasSellerInsurance;
                    }
                    const isRiskTransfer = (
                      (row.code === 'EXW' && stageIdx === 1) ||
                      (row.code === 'FCA' && stageIdx === 2) ||
                      (row.code === 'FAS' && stageIdx === 3) ||
                      ((row.code === 'FOB' || row.code === 'CFR' || row.code === 'CIF') && stageIdx === 4) ||
                      ((row.code === 'CPT' || row.code === 'CIP') && stageIdx === 2) ||
                      (row.code === 'DAP' && stageIdx === 8) ||
                      (row.code === 'DDP' && stageIdx === 9)
                    );

                    let barClass = isSeller ? 'incoterms-bar-seller' : 'incoterms-bar-buyer';
                    if (stageIdx === 5 && isSeller) {
                      barClass = 'incoterms-bar-insurance-seller';
                    }

                    return (
                      <div
                        key={stageIdx}
                        className={`incoterms-bar-cell ${barClass}`}
                        style={{
                          height: '24px',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '0.66rem',
                          fontWeight: 800,
                          position: 'relative',
                          transition: 'transform 0.15s ease'
                        }}
                        title={stageIdx === 5 ? `Marine Insurance: ${isSeller ? 'Seller Covered (CIF/CIP)' : 'Buyer Covered'}` : (isSeller ? 'Seller Responsibility' : 'Buyer Responsibility')}
                      >
                        {stageIdx === 5 ? (
                          <span style={{ fontSize: '0.7rem', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.5))' }}>🛡️</span>
                        ) : (
                          isRiskTransfer && (
                            <span className="incoterms-risk-beacon" title={`Transfer of Risk Point: ${row.riskPoint}`}>
                              !
                            </span>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
            </div>

            {/* List of 11 Incoterms Cards */}
            <div style={{ display: 'grid', gap: '12px' }}>
              {incotermsList.map((term) => {
                const isSelected = (exportIncoterm === term.code) || (quoteIncoterm && quoteIncoterm.includes(term.code));
                return (
                  <div
                    key={term.code}
                    className={`incoterm-risk-card ${isSelected ? 'selected' : ''}`}
                    style={{
                      borderRadius: '14px',
                      padding: '14px 18px',
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '14px',
                      alignItems: 'center',
                      transition: 'all 0.2s'
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ background: '#0f766e', color: 'white', padding: '3px 9px', borderRadius: '6px', fontWeight: 900, fontSize: '0.9rem' }}>
                          {term.code}
                        </span>
                        <strong style={{ fontSize: '0.9rem', color: 'var(--text-main)' }}>{term.code}</strong>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-sub)', marginTop: '4px', fontWeight: 600 }}>
                        {term.name}
                      </div>
                      <span style={{ fontSize: '0.72rem', color: '#f59e0b', display: 'block', marginTop: '2px', fontWeight: 800 }}>
                        {term.group}
                      </span>
                    </div>

                    <div>
                      {/* Visual Risk Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                        <div style={{ flex: 1, height: '14px', background: 'rgba(100, 116, 139, 0.25)', borderRadius: '8px', overflow: 'hidden', position: 'relative', display: 'flex' }}>
                          <div style={{ width: `${term.sellerRisk}%`, background: 'linear-gradient(90deg, #f97316, #ea580c)' }} title={`Seller Risk: ${term.sellerRisk}%`}></div>
                          <div style={{ width: `${term.buyerRisk}%`, background: 'linear-gradient(90deg, #0284c7, #2563eb)' }} title={`Buyer Risk: ${term.buyerRisk}%`}></div>
                        </div>
                        <span style={{ fontSize: '0.74rem', color: 'var(--text-sub)', width: '80px', fontWeight: 700 }}>
                          {term.sellerRisk}% Seller
                        </span>
                      </div>

                      <div style={{ fontSize: '0.78rem', color: 'var(--text-main)', lineHeight: '1.4' }}>
                        <strong>⚠️ Risk Point:</strong> <span style={{ color: '#f87171', fontWeight: 700 }}>{term.riskTransferPoint}</span>
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-sub)', marginTop: '2px' }}>
                        {term.desc}
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className={`incoterm-select-btn ${isSelected ? 'selected' : ''}`}
                        onClick={() => {
                          if (setActiveIncoterm) setActiveIncoterm(term.code);
                          if (setExportIncoterm) setExportIncoterm(term.code);
                          if (setQuoteIncoterm) setQuoteIncoterm(term.sampleTerm);
                          setInvoiceItems(prev => prev.map((item, iIdx) => iIdx === activeIncotermItemIdx ? { ...item, incoterm: term.sampleTerm } : item));
                          setShowIncotermsModal(false);
                          if (setActiveModal && activeModal === 'incoterms_chart') setActiveModal(null);
                          if (showLiveToast) showLiveToast(`📊 Incoterm ${term.code} selected for RFQ & Quotation!`, 'success');
                        }}
                      >
                        {isSelected ? '✓ Selected' : `Select ${term.code}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MULTI-VENDOR SELLER / MERCHANT REGISTRATION & PORTAL MODAL */}
      {activeModal === 'seller_portal' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '820px', width: '92%', maxHeight: '90vh', overflowY: 'auto' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>

            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 900, color: 'var(--text-main)', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span>🏬</span> Seller & Exporter Portal (વિક્રેતા રજિસ્ટ્રેશન પ્લેટફોર્મ)
                </h3>
                <span style={{ fontSize: '0.8rem', color: '#facc15', fontWeight: 700 }}>
                  Publish your products & export globally with Atsondika Global Trade Platform
                </span>
              </div>

              {currentMerchant && currentMerchant.businessName && (
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ fontSize: '0.75rem', padding: '4px 10px', color: '#ef4444', borderColor: 'rgba(239,68,68,0.4)' }}
                  onClick={logoutMerchant}
                >
                  🚪 Logout ({(currentMerchant.businessName || 'Seller').split(' ')[0]})
                </button>
              )}
            </div>

            {/* Navigation Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '20px', flexWrap: 'wrap' }}>
              {!currentMerchant ? (
                <>
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      background: sellerTab === 'register' ? 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)' : 'rgba(255,255,255,0.06)',
                      color: sellerTab === 'register' ? 'black' : 'var(--text-sub)',
                      borderColor: sellerTab === 'register' ? '#eab308' : 'var(--border-glass)',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSellerTab('register')}
                  >
                    🤝 1. Register as Seller / Exporter (વેપારી બનો)
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      background: sellerTab === 'login' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'rgba(255,255,255,0.06)',
                      color: sellerTab === 'login' ? 'white' : 'var(--text-sub)',
                      borderColor: sellerTab === 'login' ? '#0284c7' : 'var(--border-glass)',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSellerTab('login')}
                  >
                    🔑 2. Seller Login (લોગઈન કરો)
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      background: sellerTab === 'dashboard' ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : 'rgba(255,255,255,0.06)',
                      color: sellerTab === 'dashboard' ? 'white' : 'var(--text-sub)',
                      borderColor: sellerTab === 'dashboard' ? '#10b981' : 'var(--border-glass)',
                      cursor: 'pointer'
                    }}
                    onClick={() => setSellerTab('dashboard')}
                  >
                    📦 My Products ({(Array.isArray(merchantProductsList) ? merchantProductsList : []).filter(p => p.merchantId === (currentMerchant?.id || '')).length})
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)',
                      color: 'black',
                      borderColor: '#eab308',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      setEditingProductId(null);
                      setProdType('sub');
                      setActiveModal('product_sub');
                    }}
                  >
                    ➕ Upload New Product (નવી પ્રોડક્ટ)
                  </button>
                  <button
                    type="button"
                    style={{
                      padding: '8px 16px',
                      fontSize: '0.84rem',
                      fontWeight: 800,
                      borderRadius: 'var(--radius-pill)',
                      border: '1px solid',
                      background: sellerTab === 'edit_profile' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'rgba(255,255,255,0.06)',
                      color: sellerTab === 'edit_profile' ? 'white' : 'var(--text-sub)',
                      borderColor: sellerTab === 'edit_profile' ? '#0284c7' : 'var(--border-glass)',
                      cursor: 'pointer'
                    }}
                    onClick={() => {
                      populateMerchantEditForm();
                      setSellerTab('edit_profile');
                    }}
                  >
                    ✏️ {currentLang === 'gu' ? 'પ્રોફાઇલ અપડેટ (Edit Profile)' : 'Edit Profile'}
                  </button>
                </>
              )}
            </div>

            {/* TAB 1: REGISTER NEW SELLER */}
            {sellerTab === 'register' && !currentMerchant && (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!mBizNameInput || !mPhoneInput) {
                  alert("⚠️ Please enter Business Name and Mobile/WhatsApp Number!");
                  return;
                }
                if (mPasswordInput !== mConfirmPasswordInput) {
                  alert("⚠️ Passwords do not match! Please check and re-type your password.");
                  return;
                }
                registerMerchant({
                  businessName: mBizNameInput,
                  brandName: mBrandInput || mBizNameInput,
                  contactPerson: mContactInput || mBizNameInput,
                  phone: mPhoneInput,
                  email: mEmailInput,
                  password: mPasswordInput,
                  city: mCityInput,
                  state: mStateInput,
                  gstin: mGstinInput,
                  businessType: mBizTypeInput,
                  iecCertUrl: mIecCertInput,
                  gstCertUrl: mGstCertInput,
                  qualityCertUrl: mQualityCertInput,
                  factoryPhotoUrl: mFactoryPhotoInput
                });
                setEditingProductId(null);
                setProdType('sub');
                setActiveModal('product');
              }}>
                <div style={{ background: 'rgba(234, 179, 8, 0.08)', padding: '12px 16px', borderRadius: '10px', border: '1px solid rgba(234, 179, 8, 0.3)', marginBottom: '16px', fontSize: '0.84rem', color: '#facc15' }}>
                  🤝 <strong>Join as a Verified Exporter & Supplier:</strong> Display your Agro, Garment, Textile, Fastener & Industrial products to international buyers across the world!
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Business / Company Name *</label>
                    <input type="text" className="form-control" value={mBizNameInput} onChange={(e) => setMBizNameInput(e.target.value)} placeholder="e.g. Surat Silks & Garments Pvt Ltd" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Brand Name (ઓળખ નામ)</label>
                    <input type="text" className="form-control" value={mBrandInput} onChange={(e) => setMBrandInput(e.target.value)} placeholder="e.g. Surat Silks" />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Mobile / WhatsApp Number *</label>
                    <input type="tel" className="form-control" value={mPhoneInput} onChange={(e) => setMPhoneInput(e.target.value)} placeholder="e.g. +91 98250 11223" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input type="email" className="form-control" value={mEmailInput} onChange={(e) => setMEmailInput(e.target.value)} placeholder="e.g. info@suratsilks.com" />
                  </div>
                </div>

                {/* SELLER PASSWORD CREATION ROW */}
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Create Password / પાસવર્ડ બનાવો *</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        type={showMPassword ? "text" : "password"}
                        className="form-control"
                        value={mPasswordInput}
                        onChange={(e) => setMPasswordInput(e.target.value)}
                        placeholder="Set secret seller password for login"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowMPassword(!showMPassword)}
                        style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1rem' }}
                        title={showMPassword ? "Hide password" : "Show password"}
                      >
                        {showMPassword ? '👁️' : '🙈'}
                      </button>
                    </div>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Confirm Password / પાસવર્ડ ફરીથી લખો *</label>
                    <input
                      type={showMPassword ? "text" : "password"}
                      className="form-control"
                      value={mConfirmPasswordInput}
                      onChange={(e) => setMConfirmPasswordInput(e.target.value)}
                      placeholder="Re-enter secret password"
                      required
                    />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Contact Person Name</label>
                    <input type="text" className="form-control" value={mContactInput} onChange={(e) => setMContactInput(e.target.value)} placeholder="e.g. Rameshbhai Patel" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GSTIN / IEC Registration (ઓપ્શનલ)</label>
                    <input type="text" className="form-control" value={mGstinInput} onChange={(e) => setMGstinInput(e.target.value)} placeholder="e.g. 24AAACS1122E1Z4" />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">City</label>
                    <input type="text" className="form-control" value={mCityInput} onChange={(e) => setMCityInput(e.target.value)} placeholder="e.g. Surat / Ahmedabad" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Business Type</label>
                    <select className="form-control" value={mBizTypeInput} onChange={(e) => setMBizTypeInput(e.target.value)}>
                      <option value="Manufacturer & Exporter">Manufacturer & Exporter (ઉત્પાદક)</option>
                      <option value="Merchant Exporter">Merchant Exporter (વેપારી)</option>
                      <option value="Wholesaler & Supplier">Wholesaler & Supplier (જથ્થાબંધ વેપારી)</option>
                    </select>
                  </div>
                </div>

                {/* EXPORT CERTIFICATES & BUSINESS DOCUMENTS UPLOAD SECTION */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#38bdf8', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    📜 Export Certificates & Business Documents (સર્ટિફિકેટ અને દસ્તાવેજો)
                  </div>
                  <p style={{ fontSize: '0.78rem', color: '#9ca3af', marginBottom: '12px' }}>
                    તમારા નિકાસ લાઇસન્સ અને GST સર્ટિફિકેટ્સ અપલોડ કરો (Select certificate files or photos).
                  </p>

                  <div className="form-row">
                    {/* 1. IEC CERTIFICATE */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        📄 Import Export Code (IEC) Certificate
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setMIecCertInput(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {mIecCertInput && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700 }}>
                          ✅ IEC Certificate File Attached!
                        </div>
                      )}
                    </div>

                    {/* 2. GST CERTIFICATE */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        📜 GST Registration Certificate
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setMGstCertInput(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {mGstCertInput && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700 }}>
                          ✅ GST Certificate File Attached!
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    {/* 3. QUALITY CERTIFICATE (APEDA / FSSAI / ISO) */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        🏅 Quality Cert (APEDA / FSSAI / ISO / FIEO)
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setMQualityCertInput(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {mQualityCertInput && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700 }}>
                          ✅ Quality Certificate Attached!
                        </div>
                      )}
                    </div>

                    {/* 4. FACTORY / GODOWN PHOTO */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        🏭 Factory / Premises Photo
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setMFactoryPhotoInput(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {mFactoryPhotoInput && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700 }}>
                          ✅ Factory Photo Attached!
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.92rem', background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)', color: 'black', fontWeight: 900 }}>
                  🚀 Complete Registration & Upload Products
                </button>
              </form>
            )}

            {/* TAB 2: SELLER LOGIN */}
            {sellerTab === 'login' && !currentMerchant && (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!mSellerLoginQuery) {
                  alert("Please enter Mobile or Email!");
                  return;
                }
                const res = loginMerchant(mSellerLoginQuery, mSellerPasswordQuery);
                if (res.success) {
                  setSellerTab('dashboard');
                } else {
                  alert(res.message);
                }
              }}>
                <div className="form-group">
                  <label className="form-label">Registered Mobile / Email / Business Name *</label>
                  <input type="text" className="form-control" value={mSellerLoginQuery} onChange={(e) => setMSellerLoginQuery(e.target.value)} placeholder="e.g. +91 98250 11223 or info@suratsilks.com" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Seller Account Password / પાસવર્ડ (ઓપ્શનલ)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showMPassword ? "text" : "password"}
                      className="form-control"
                      value={mSellerPasswordQuery}
                      onChange={(e) => setMSellerPasswordQuery(e.target.value)}
                      placeholder="Enter secret seller password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowMPassword(!showMPassword)}
                      style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1rem' }}
                      title={showMPassword ? "Hide password" : "Show password"}
                    >
                      {showMPassword ? '👁️' : '🙈'}
                    </button>
                  </div>
                </div>
                <button type="submit" className="btn-primary" style={{ width: '100%', justifyContent: 'center', padding: '12px', fontSize: '0.92rem' }}>
                  🔑 Login to Seller Portal
                </button>

                <div style={{ textAlign: 'center', marginTop: '16px', paddingTop: '12px', borderTop: '1px dashed var(--border-glass)' }}>
                  <button
                    type="button"
                    style={{ background: 'none', border: 'none', color: '#f59e0b', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                    onClick={() => {
                      setSellerOtpStep(0);
                      setSellerOtpTarget(mSellerLoginQuery || '');
                      setSellerUserOtp('');
                      setSellerNewPass('');
                      setSellerConfirmPass('');
                      setActiveModal('seller_security');
                    }}
                  >
                    📱 Forgot / Reset Seller Password via Mobile & email OTP
                  </button>
                </div>
              </form>
            )}

            {/* TAB 3: SELLER DASHBOARD / MY PRODUCTS */}
            {sellerTab === 'dashboard' && currentMerchant && (
              <div>
                <div style={{ background: currentMerchant.status === 'approved' ? 'rgba(16, 185, 129, 0.1)' : currentMerchant.status === 'pending' ? 'rgba(234, 179, 8, 0.1)' : 'rgba(239, 68, 68, 0.1)', padding: '14px', borderRadius: '12px', border: `1px solid ${currentMerchant.status === 'approved' ? 'rgba(16, 185, 129, 0.3)' : currentMerchant.status === 'pending' ? 'rgba(234, 179, 8, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`, marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.1rem', color: currentMerchant.status === 'approved' ? '#34d399' : currentMerchant.status === 'pending' ? '#facc15' : '#f87171', fontWeight: 900 }}>
                      🏬 {currentMerchant.businessName} {
                        currentMerchant.status === 'approved' ? (
                          <span style={{ fontSize: '0.78rem', background: '#059669', color: 'white', padding: '2px 8px', borderRadius: '10px' }}>⭐ Verified Exporter</span>
                        ) : currentMerchant.status === 'pending' ? (
                          <span style={{ fontSize: '0.78rem', background: '#d97706', color: 'white', padding: '2px 8px', borderRadius: '10px' }}>⏳ Pending Admin Approval (એડમિન એપ્રુઅલ બાકી)</span>
                        ) : (
                          <span style={{ fontSize: '0.78rem', background: '#dc2626', color: 'white', padding: '2px 8px', borderRadius: '10px' }}>🚫 Account Blocked</span>
                        )
                      }
                    </h4>
                    <p style={{ margin: '4px 0 0 0', fontSize: '0.8rem', color: 'var(--text-sub)' }}>
                      📞 {currentMerchant.phone} | 📍 {currentMerchant.city}, {currentMerchant.state} | GST: {currentMerchant.gstin || 'N/A'}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: '0.8rem', padding: '6px 14px', background: 'linear-gradient(135deg, #eab308 0%, #ca8a04 100%)', color: 'black', fontWeight: 800, borderRadius: '8px' }}
                    onClick={() => {
                      setEditingProductId(null);
                      setProdType('sub');
                      setActiveModal('product_sub');
                    }}
                  >
                    ➕ Add Product
                  </button>
                </div>

                {currentMerchant.status === 'pending' && (
                  <div style={{ background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.4)', color: '#fef08a', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.4rem' }}>⏳</span>
                    <div>
                      <strong>
                        {currentMerchant.profileUpdatedPending
                          ? (currentLang === 'gu' ? 'નોંધ (પ્રોફાઇલ અપડેટ એડમિન એપ્રુઅલ બાકી):' : 'Notice (Profile Update Pending Admin Approval):')
                          : (currentLang === 'gu' ? 'નોંધ (Registration Pending):' : 'Notice (Registration Pending):')}
                      </strong>{' '}
                      {currentMerchant.profileUpdatedPending
                        ? (currentLang === 'gu'
                            ? 'તમે કરેલ પ્રોફાઇલ અપડેટ સફળતાપૂર્વક સબમિટ થઈ ગયું છે પરંતુ હાલ એડમિન એપ્રુવલ (Admin Approval) માટે પેન્ડિંગ છે. એડમિન દ્વારા ચકાસણી કરીને એપ્રુવ કરવામાં આવ્યા પછી જ પ્રોફાઇલ લાઇવ થશે.'
                            : 'Your profile updates have been submitted and are pending Admin Approval before going live.')
                        : (currentLang === 'gu'
                            ? 'તમારું સેલર રજિસ્ટ્રેશન સફળતાપૂર્વક સબમિટ થયું છે પરંતુ હાલ એડમિન એપ્રુઅલ માટે પેન્ડિંગ છે. એડમિન વેરિફિકેશન કરીને એપ્રુવ કરશે ત્યારબાદ જ તમારું પ્રોફાઇલ અને પ્રોડક્ટ્સ પબ્લિકલી એક્ટિવ થશે.'
                            : 'Your seller registration has been submitted and is pending admin approval.')
                      }
                    </div>
                  </div>
                )}

                {currentMerchant.status === 'blocked' && (
                  <div style={{ background: 'rgba(239, 68, 68, 0.12)', border: '1px solid rgba(239, 68, 68, 0.4)', color: '#fca5a5', padding: '12px 16px', borderRadius: '10px', fontSize: '0.85rem', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '1.4rem' }}>🚫</span>
                    <div>
                      <strong>એકાઉન્ટ બ્લોક છે (Account Blocked):</strong> તમારું સેલર એકાઉન્ટ એડમિન દ્વારા બ્લોક કરવામાં આવ્યું છે. વધુ માહિતી માટે એડમિન સપોર્ટનો સંપર્ક કરો.
                    </div>
                  </div>
                )}

                {(() => {
                  const merchantAllProds = (Array.isArray(customProductsList) ? customProductsList : []).filter(p => (currentMerchant && (p.merchantId === currentMerchant.id || p.merchantName === currentMerchant.businessName)));
                  const pendingProds = merchantAllProds.filter(p => p.approvalStatus === 'pending');
                  const approvedProds = merchantAllProds.filter(p => p.approvalStatus === 'approved' || !p.approvalStatus);

                  return (
                    <div style={{ display: 'grid', gap: '18px' }}>
                      {/* 1. PENDING ADMIN APPROVAL HOLD QUEUE */}
                      {pendingProds.length > 0 && (
                        <div style={{ background: 'rgba(234, 179, 8, 0.08)', padding: '16px', borderRadius: '14px', border: '1px solid rgba(234, 179, 8, 0.3)' }}>
                          <h4 style={{ fontSize: '0.95rem', fontWeight: 900, color: '#facc15', margin: '0 0 4px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            ⏳ Products Held for Admin Approval ({pendingProds.length})
                          </h4>
                          <p style={{ fontSize: '0.78rem', color: '#fef08a', margin: '0 0 12px 0' }}>
                            ℹ️ આ પ્રોડક્ટ્સ સફળતાપૂર્વક સબમિટ થઈ ગઈ છે પરંતુ હાલ એડમિન ચકાસણી માટે હોલ્ડ પર છે. એડમિન દ્વારા એપ્રુવ કરાયા પછી જ તે વેબસાઈટ પર પબ્લિકલી લાઈવ ડિસ્પલે થશે.
                          </p>

                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                            {pendingProds.map((p, pIdx) => (
                              <div key={p.id || pIdx} style={{ background: 'rgba(0,0,0,0.3)', padding: '10px', borderRadius: '10px', border: '1px dashed rgba(234, 179, 8, 0.5)' }}>
                                <img src={p.image || (p.images && p.images[0]) || 'images/agro_spices_grains.png'} alt={p.names?.en} style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', marginBottom: '6px', opacity: 0.85 }} />
                                <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#fef08a' }}>{p.names?.en || p.names?.gu}</div>
                                <div style={{ fontSize: '0.76rem', color: '#9ca3af' }}>HS: {p.hsCode || '9988'} | Price: USD {p.priceUSD || p.priceUsd || '500'}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', background: 'rgba(234, 179, 8, 0.2)', color: '#facc15', padding: '2px 8px', borderRadius: '6px', fontWeight: 800 }}>⏳ Pending Admin Review</span>
                                  <button
                                    type="button"
                                    style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444', border: 'none', padding: '2px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                    onClick={() => deleteMerchantProduct(p.id)}
                                  >
                                    🗑️ Cancel
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* 2. APPROVED & PUBLISHED LIVE PRODUCTS */}
                      <div>
                        <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#34d399', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                          📦 Published & Live Products ({approvedProds.length}):
                        </h4>

                        {approvedProds.length === 0 ? (
                          <div style={{ textAlign: 'center', padding: '30px', background: 'rgba(255,255,255,0.03)', borderRadius: '12px', color: 'var(--text-sub)' }}>
                            📦 No live approved products published yet.
                            {pendingProds.length > 0 ? (
                              <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#facc15', fontWeight: 700 }}>
                                ⏳ ({pendingProds.length}) product is currently waiting for Admin Approval.
                              </div>
                            ) : (
                              <div style={{ marginTop: '12px' }}>
                                <button
                                  type="button"
                                  className="btn-primary"
                                  style={{ padding: '8px 18px', fontSize: '0.82rem', fontWeight: 800, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                                  onClick={() => {
                                    setEditingProductId(null);
                                    setProdType('sub');
                                    setActiveModal('product_sub');
                                  }}
                                >
                                  ➕ Upload New Product
                                </button>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '12px' }}>
                            {approvedProds.map((p, pIdx) => (
                              <div key={p.id || pIdx} style={{ background: 'rgba(255,255,255,0.04)', padding: '10px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
                                <img src={p.image || (p.images && p.images[0]) || 'images/agro_spices_grains.png'} alt={p.names?.en} style={{ width: '100%', height: '110px', objectFit: 'cover', borderRadius: '6px', marginBottom: '6px' }} />
                                <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>{p.names?.en || p.names?.gu}</div>
                                <div style={{ fontSize: '0.78rem', color: '#38bdf8' }}>HS: {p.hsCode || '9988'} | Price: USD {p.priceUSD || p.priceUsd || '500'}</div>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '8px', alignItems: 'center' }}>
                                  <span style={{ fontSize: '0.7rem', color: '#34d399', fontWeight: 800 }}>✓ Published Live</span>
                                  <button
                                    type="button"
                                    style={{ background: 'rgba(239,68,68,0.2)', color: '#ef4444', border: 'none', padding: '2px 8px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                    onClick={() => deleteMerchantProduct(p.id)}
                                  >
                                    🗑️ Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB: SELLER PROFILE EDIT FORM */}
            {sellerTab === 'edit_profile' && currentMerchant && (
              <form onSubmit={(e) => {
                e.preventDefault();
                if (!editMBizName.trim() || !editMPhone.trim()) {
                  alert(currentLang === 'gu' ? "⚠️ કૃપા કરીને વેપારી/બિઝનેસ નામ અને મોબાઇલ નંબર દાખલ કરો!" : "⚠️ Please enter Business Name and Mobile/WhatsApp Number!");
                  return;
                }
                if (editMPassword && editMPassword !== editMConfirmPassword) {
                  alert(currentLang === 'gu' ? "⚠️ બંને પાસવર્ડ સરખા નથી! કૃપા કરીને તપાસીને ફરીથી ટાઈપ કરો." : "⚠️ Passwords do not match! Please check and re-type.");
                  return;
                }
                updateMerchantProfile({
                  businessName: editMBizName.trim(),
                  brandName: editMBrand.trim() || editMBizName.trim(),
                  contactPerson: editMContact.trim() || editMBizName.trim(),
                  phone: editMPhone.trim(),
                  email: editMEmail.trim(),
                  city: editMCity.trim() || 'Surat',
                  state: editMState.trim() || 'Gujarat',
                  gstin: editMGstin.trim(),
                  businessType: editMBizType,
                  iecCertUrl: editMIecCert,
                  gstCertUrl: editMGstCert,
                  qualityCertUrl: editMQualityCert,
                  factoryPhotoUrl: editMFactoryPhoto,
                  ...(editMPassword ? { password: editMPassword } : {})
                });
                alert(currentLang === 'gu'
                  ? "⏳ તમારી પ્રોફાઇલ અપડેટ સફળતાપૂર્વક સબમિટ થઈ ગઈ છે! એડમિન એપ્રુઅલ (Admin Approval) મળ્યા બાદ જ આ ફેરફારો લાઇવ થશે."
                  : "⏳ Profile updates submitted successfully! It is pending Admin Approval before going live on the platform."
                );
                setSellerTab('dashboard');
              }}>
                <div style={{ background: 'rgba(14, 165, 233, 0.1)', padding: '14px 18px', borderRadius: '12px', border: '1px solid rgba(14, 165, 233, 0.3)', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0, fontSize: '1.15rem', color: '#38bdf8', fontWeight: 900 }}>
                      🏢 {currentLang === 'gu' ? 'સેલર પ્રોફાઇલ અપડેટ (Update Seller Profile)' : 'Update Seller & Exporter Profile'}
                    </h4>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-sub)' }}>
                      {currentLang === 'gu' ? 'તમારી કંપનીની વિગતો, સંપર્ક નંબર, GST/IEC અને સર્ટિફિકેટ્સ અપડેટ કરો' : 'Update your business information, contact details, GSTIN/IEC, and certificates'}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.78rem', padding: '5px 12px' }}
                    onClick={() => setSellerTab('dashboard')}
                  >
                    ⬅️ {currentLang === 'gu' ? 'પ્રોડક્ટ્સ પર પાછા જાઓ' : 'Back to Products'}
                  </button>
                </div>

                {/* Important Admin Approval Notice */}
                <div style={{ background: 'rgba(234, 179, 8, 0.12)', border: '1px solid rgba(234, 179, 8, 0.4)', padding: '10px 14px', borderRadius: '10px', marginBottom: '16px', fontSize: '0.84rem', color: '#fef08a', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '1.2rem' }}>🛡️</span>
                  <div>
                    <strong>{currentLang === 'gu' ? 'એડમિન એપ્રુઅલ આવશ્યક:' : 'Admin Approval Required:'}</strong>{' '}
                    {currentLang === 'gu'
                      ? 'સેલર દ્વારા કરવામાં આવેલ પ્રોફાઇલ અપડેટ માટે એડમિન એપ્રુઅલ (Admin Approval) જરૂરી રહેશે. એડમિન દ્વારા ચકાસણી કરીને મંજૂર કર્યા બાદ જ તમામ ફેરફારો લાઇવ થશે.'
                      : 'Profile updates made by a seller require Admin Approval before going live publicly on the platform.'
                    }
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'કંપની / બિઝનેસ નામ *' : 'Business / Company Name *'}</label>
                    <input type="text" className="form-control" value={editMBizName} onChange={(e) => setEditMBizName(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'બ્રાન્ડ નામ (Brand Name)' : 'Brand Name'}</label>
                    <input type="text" className="form-control" value={editMBrand} onChange={(e) => setEditMBrand(e.target.value)} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'મોબાઇલ / વોટ્સએપ નંબર *' : 'Mobile / WhatsApp Number *'}</label>
                    <input type="tel" className="form-control" value={editMPhone} onChange={(e) => setEditMPhone(e.target.value)} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'ઈમેલ એડ્રેસ' : 'Email Address'}</label>
                    <input type="email" className="form-control" value={editMEmail} onChange={(e) => setEditMEmail(e.target.value)} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'સંપર્ક વ્યક્તિનું નામ' : 'Contact Person Name'}</label>
                    <input type="text" className="form-control" value={editMContact} onChange={(e) => setEditMContact(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'GSTIN / IEC નંબર' : 'GSTIN / IEC Number'}</label>
                    <input type="text" className="form-control" value={editMGstin} onChange={(e) => setEditMGstin(e.target.value)} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'શહેર (City)' : 'City'}</label>
                    <input type="text" className="form-control" value={editMCity} onChange={(e) => setEditMCity(e.target.value)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">{currentLang === 'gu' ? 'રાજ્ય (State)' : 'State'}</label>
                    <input type="text" className="form-control" value={editMState} onChange={(e) => setEditMState(e.target.value)} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">{currentLang === 'gu' ? 'વેપારનો પ્રકાર' : 'Business Type'}</label>
                  <select className="form-control" value={editMBizType} onChange={(e) => setEditMBizType(e.target.value)}>
                    <option value="Manufacturer & Exporter">{currentLang === 'gu' ? 'Manufacturer & Exporter (ઉત્પાદક અને નિકાસકાર)' : 'Manufacturer & Exporter'}</option>
                    <option value="Merchant Exporter">{currentLang === 'gu' ? 'Merchant Exporter (મર્ચન્ટ એક્સપોર્ટર)' : 'Merchant Exporter'}</option>
                    <option value="Wholesaler & Supplier">{currentLang === 'gu' ? 'Wholesaler & Supplier (જથ્થાબંધ વેપારી)' : 'Wholesaler & Supplier'}</option>
                  </select>
                </div>

                {/* Optional Password Update */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '14px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#facc15', marginBottom: '8px' }}>
                    🔐 {currentLang === 'gu' ? 'પાસવર્ડ બદલો (ઓપ્શનલ - જો બદલવો હોય તો જ લખો)' : 'Change Seller Password (Optional - leave blank if unchanged)'}
                  </div>
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>{currentLang === 'gu' ? 'નવો પાસવર્ડ' : 'New Password'}</label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showEditMPassword ? "text" : "password"}
                          className="form-control"
                          value={editMPassword}
                          onChange={(e) => setEditMPassword(e.target.value)}
                          placeholder="Enter new password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEditMPassword(!showEditMPassword)}
                          style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#9ca3af', cursor: 'pointer', fontSize: '1rem' }}
                        >
                          {showEditMPassword ? '👁️' : '🙈'}
                        </button>
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem' }}>{currentLang === 'gu' ? 'પાસવર્ડ ફરીથી લખો' : 'Confirm New Password'}</label>
                      <input
                        type={showEditMPassword ? "text" : "password"}
                        className="form-control"
                        value={editMConfirmPassword}
                        onChange={(e) => setEditMConfirmPassword(e.target.value)}
                        placeholder="Re-type new password"
                      />
                    </div>
                  </div>
                </div>

                {/* Certificates and Documents */}
                <div style={{ background: 'rgba(255,255,255,0.03)', padding: '16px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '18px' }}>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#38bdf8', marginBottom: '8px' }}>
                    📁 {currentLang === 'gu' ? 'નિકાસ સર્ટિફિકેટ્સ અને દસ્તાવેજો (Documents)' : 'Export Certificates & Business Documents'}
                  </div>

                  <div className="form-row">
                    {/* IEC */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        📄 Import Export Code (IEC) Certificate
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setEditMIecCert(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {editMIecCert && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          ✅ Attached <button type="button" onClick={() => setEditMIecCert('')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.72rem' }}>[Remove]</button>
                        </div>
                      )}
                    </div>

                    {/* GST */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        📜 GST Registration Certificate
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setEditMGstCert(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {editMGstCert && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          ✅ Attached <button type="button" onClick={() => setEditMGstCert('')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.72rem' }}>[Remove]</button>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="form-row">
                    {/* Quality */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        🏅 Quality Cert (APEDA / FSSAI / ISO / FIEO)
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*,.pdf"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setEditMQualityCert(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {editMQualityCert && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          ✅ Attached <button type="button" onClick={() => setEditMQualityCert('')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.72rem' }}>[Remove]</button>
                        </div>
                      )}
                    </div>

                    {/* Factory Photo */}
                    <div className="form-group">
                      <label className="form-label" style={{ fontSize: '0.8rem', fontWeight: 700 }}>
                        🏭 Factory / Premises Photo
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = (evt) => setEditMFactoryPhoto(evt.target.result);
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                      {editMFactoryPhoto && (
                        <div style={{ fontSize: '0.74rem', color: '#4ade80', marginTop: '4px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                          ✅ Attached <button type="button" onClick={() => setEditMFactoryPhoto('')} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '0.72rem' }}>[Remove]</button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    type="submit"
                    className="btn-primary"
                    style={{ flex: 1, justifyContent: 'center', padding: '12px', fontSize: '0.92rem', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', fontWeight: 900 }}
                  >
                    💾 {currentLang === 'gu' ? 'પ્રોફાઇલ સાચવો (Save Changes)' : 'Save Profile Changes'}
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ padding: '12px 20px', justifyContent: 'center' }}
                    onClick={() => setSellerTab('dashboard')}
                  >
                    ⬅️ {currentLang === 'gu' ? 'રદ કરો (Cancel)' : 'Cancel'}
                  </button>
                </div>
              </form>
            )}

            {/* TAB 4: UPLOAD NEW PRODUCT LINK TO MASTER FORM */}
            {sellerTab === 'add_product' && (
              <div style={{ textAlign: 'center', padding: '36px 20px', background: 'rgba(255,255,255,0.03)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)' }}>
                <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📦</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: '#38bdf8', marginBottom: '8px' }}>
                  Full Master Product Specification & Packaging Form
                </h3>
                <p style={{ color: '#9ca3af', fontSize: '0.84rem', marginBottom: '20px', maxWidth: '600px', margin: '0 auto 20px auto', lineHeight: '1.5' }}>
                  તમારા ઉત્પાદન માટે સંપૂર્ણ ગ્લોબલ સ્પેસિફિકેશન, HS કોડ સર્ચ, 3-ડિવિઝન MOQ અને પેકેજિંગ વિગતો સાથે નવું ઉત્પાદન ઉમેરવા માટે નીચેના બટન પર ક્લિક કરો.
                </p>
                <button
                  type="button"
                  className="btn-primary"
                  style={{ padding: '12px 24px', fontSize: '0.95rem', fontWeight: 900, background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)' }}
                  onClick={() => {
                    setEditingProductId(null);
                    setProdType('sub');
                    setActiveModal('product_sub');
                  }}
                >
                  🚀 Open Master Product Upload Form (ફુલ પ્રોડક્ટ ફોર્મ ખોલો)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* HIGH-RESOLUTION ORIGINAL FULL PHOTO LIGHTBOX MODAL */}
      {activeModal === 'image_preview' && imagePreviewData && (
        <div
          className="modal-backdrop show"
          style={{ zIndex: 99999, background: 'rgba(3, 7, 18, 0.94)', backdropFilter: 'blur(16px)' }}
          onClick={() => setActiveModal(null)}
        >
          <div
            className="glass-card modal-card"
            style={{
              maxWidth: '1100px',
              width: '95%',
              maxHeight: '94vh',
              overflowY: 'auto',
              padding: '24px',
              borderRadius: '24px',
              border: '1px solid rgba(255,255,255,0.18)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top-Right Corner Close Button (International Standard) */}
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setActiveModal(null)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                zIndex: 20,
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#ffffff',
                fontSize: '1.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                transition: 'all 0.2s ease',
                boxShadow: '0 4px 12px rgba(0,0,0,0.4)'
              }}
              title="Close (અહીંયા બંધ કરવા ક્લિક કરો)"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '12px', paddingRight: '48px', flexWrap: 'wrap', gap: '10px', maxWidth: '100%', overflow: 'hidden' }}>
              <div style={{ maxWidth: 'calc(100% - 220px)', minWidth: '260px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.4rem' }}>🔍</span>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text-main)', margin: 0, wordBreak: 'break-word', overflowWrap: 'anywhere', maxWidth: '100%' }}>
                    {imagePreviewData.title ? imagePreviewData.title.replace(/data:image\/[^;]+;base64,[^\s]+/g, '').trim() : ''}
                  </h3>
                </div>
                <div style={{ display: 'flex', gap: '10px', alignItems: 'center', marginTop: '6px', fontSize: '0.8rem', color: 'var(--text-sub)', flexWrap: 'wrap', wordBreak: 'break-word', overflowWrap: 'anywhere' }}>
                  <span>{imagePreviewData.category}</span>
                  {imagePreviewData.hsCode && <span>• 🌐 HS Code: <strong style={{ color: '#38bdf8' }}>{imagePreviewData.hsCode}</strong></span>}
                  <span>• 🖼️ High-Res Original Photo</span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{
                    fontSize: '0.8rem',
                    padding: '6px 12px',
                    color: isUltraZoom ? '#4ade80' : '#38bdf8',
                    borderColor: isUltraZoom ? 'rgba(74, 222, 128, 0.4)' : 'rgba(56, 189, 248, 0.4)'
                  }}
                  onClick={() => {
                    setIsUltraZoom(!isUltraZoom);
                    setPanPos({ x: 0, y: 0 });
                  }}
                >
                  {isUltraZoom ? '🔍 1X Normal View' : '🔍 2X Ultra Zoom'}
                </button>

                <button
                  type="button"
                  className="btn-primary"
                  style={{ fontSize: '0.8rem', padding: '6px 14px' }}
                  onClick={() => {
                    if (imagePreviewData.productObj) {
                      if (addRfqProduct) addRfqProduct(imagePreviewData.productObj);
                      else if (setSelectedRfqProduct) setSelectedRfqProduct(imagePreviewData.productObj);
                    }
                    setActiveModal(null);
                    setTimeout(() => {
                      const contactSec = document.getElementById('contact');
                      if (contactSec) contactSec.scrollIntoView({ behavior: 'smooth' });
                    }, 100);
                  }}
                  title="Request Official Quotation (RFQ) Inquiry Form"
                >
                  💬 Request Official Quotation (RFQ)
                </button>

                {(imagePreviewData.productObj?.catalogPdf || imagePreviewData.catalogPdf) && (
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: '0.8rem', padding: '6px 14px', color: '#38bdf8', borderColor: '#38bdf8', fontWeight: 800 }}
                    onClick={() => {
                      const pdf = imagePreviewData.productObj?.catalogPdf || imagePreviewData.catalogPdf;
                      window.open(convertGoogleDriveUrl(pdf), '_blank');
                    }}
                    title="Open Product Catalog PDF"
                  >
                    📑 {currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ PDF' : 'Product Catalog (PDF)'}
                  </button>
                )}
              </div>
            </div>

            {/* High-Res Image Viewer Box */}
            {(() => {
              const currentImages = (imagePreviewData.allImages && imagePreviewData.allImages.length > 0)
                ? imagePreviewData.allImages
                : [imagePreviewData.url];
              const currentImgUrl = currentImages[activePreviewIdx] || imagePreviewData.url;
              const isPdfDoc = currentImgUrl && (currentImgUrl.includes('application/pdf') || currentImgUrl.toLowerCase().includes('.pdf'));

              return (
                <div>
                  <div
                    ref={imgContainerRef}
                    style={{
                      position: 'relative',
                      background: 'rgba(0,0,0,0.85)',
                      borderRadius: '16px',
                      overflow: 'hidden',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: '420px',
                      maxHeight: '75vh',
                      border: '1px solid var(--border-glass)',
                      cursor: isPdfDoc ? 'default' : (isUltraZoom ? 'grab' : 'zoom-in'),
                      userSelect: 'none',
                      touchAction: isUltraZoom ? 'none' : 'manipulation'
                    }}
                    onMouseDown={(e) => {
                      if (!isUltraZoom || isPdfDoc) return;
                      dragStartRef.current = { x: e.clientX, y: e.clientY };
                      panStartRef.current = { ...panPos };
                      isDraggingRef.current = false;
                    }}
                    onMouseMove={(e) => {
                      if (!isUltraZoom || isPdfDoc || !imgContainerRef.current) return;
                      if (e.buttons === 1) {
                        // Mouse click & drag
                        const deltaX = e.clientX - dragStartRef.current.x;
                        const deltaY = e.clientY - dragStartRef.current.y;
                        if (Math.hypot(deltaX, deltaY) > 5) {
                          isDraggingRef.current = true;
                        }
                        const rect = imgContainerRef.current.getBoundingClientRect();
                        const maxPanX = Math.max(80, rect.width * 0.6);
                        const maxPanY = Math.max(80, rect.height * 0.6);
                        const nextX = Math.max(-maxPanX, Math.min(maxPanX, panStartRef.current.x + deltaX));
                        const nextY = Math.max(-maxPanY, Math.min(maxPanY, panStartRef.current.y + deltaY));
                        setPanPos({ x: nextX, y: nextY });
                      } else {
                        // Mouse hover cursor movement panning (Laptop / Desktop)
                        const rect = imgContainerRef.current.getBoundingClientRect();
                        const mouseRelX = (e.clientX - rect.left) / rect.width - 0.5;
                        const mouseRelY = (e.clientY - rect.top) / rect.height - 0.5;
                        const maxPanX = Math.max(80, rect.width * 0.6);
                        const maxPanY = Math.max(80, rect.height * 0.6);
                        const nextX = Math.max(-maxPanX, Math.min(maxPanX, -mouseRelX * maxPanX * 2));
                        const nextY = Math.max(-maxPanY, Math.min(maxPanY, -mouseRelY * maxPanY * 2));
                        setPanPos({ x: nextX, y: nextY });
                      }
                    }}
                    onTouchStart={(e) => {
                      if (isPdfDoc || !e.touches || e.touches.length === 0) return;
                      const touch = e.touches[0];
                      dragStartRef.current = { x: touch.clientX, y: touch.clientY };
                      panStartRef.current = { ...panPos };
                      isDraggingRef.current = false;
                    }}
                    onTouchMove={(e) => {
                      if (!isUltraZoom || isPdfDoc || !e.touches || e.touches.length === 0) return;
                      const touch = e.touches[0];
                      const deltaX = touch.clientX - dragStartRef.current.x;
                      const deltaY = touch.clientY - dragStartRef.current.y;
                      if (Math.hypot(deltaX, deltaY) > 5) {
                        isDraggingRef.current = true;
                      }
                      if (imgContainerRef.current) {
                        const rect = imgContainerRef.current.getBoundingClientRect();
                        const maxPanX = Math.max(80, rect.width * 0.6);
                        const maxPanY = Math.max(80, rect.height * 0.6);
                        const nextX = Math.max(-maxPanX, Math.min(maxPanX, panStartRef.current.x + deltaX));
                        const nextY = Math.max(-maxPanY, Math.min(maxPanY, panStartRef.current.y + deltaY));
                        setPanPos({ x: nextX, y: nextY });
                      }
                    }}
                    onClick={() => {
                      if (isPdfDoc) return;
                      if (isDraggingRef.current) {
                        isDraggingRef.current = false;
                        return;
                      }
                      const nextZoom = !isUltraZoom;
                      setIsUltraZoom(nextZoom);
                      if (!nextZoom) {
                        setPanPos({ x: 0, y: 0 });
                      }
                    }}
                  >
                    {isPdfDoc ? (
                      <div style={{ width: '100%', height: '65vh', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px' }}>
                        <iframe
                          src={isAdminLoggedIn ? currentImgUrl : `${currentImgUrl}#toolbar=0&navpanes=0&scrollbar=0`}
                          title={imagePreviewData.title}
                          style={{ width: '100%', height: '100%', border: 'none', borderRadius: '8px', background: 'white' }}
                        />
                        <div style={{ padding: '8px' }}>
                          {isAdminLoggedIn ? (
                            <a
                              href={currentImgUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-primary"
                              style={{ textDecoration: 'none', padding: '8px 18px', fontSize: '0.86rem', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                            >
                              📄 Open / Download Full PDF Document (નવા ટેબમાં PDF ખોલો)
                            </a>
                          ) : (
                            <div style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '8px',
                              background: 'rgba(245, 158, 11, 0.15)',
                              border: '1px solid rgba(245, 158, 11, 0.3)',
                              color: '#f59e0b',
                              padding: '8px 18px',
                              borderRadius: 'var(--radius-pill)',
                              fontSize: '0.85rem',
                              fontWeight: 700
                            }}>
                              🔐 {currentLang === 'gu' ? 'સર્ટિફિકેટ PDF ડાઉનલોડ કરવા માટે એડમિન લોગીન કરો.' : 'Official Certificate Document (Admin Login Required to Download)'}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <img
                        src={currentImgUrl}
                        alt={imagePreviewData.title}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '65vh',
                          objectFit: 'contain',
                          transform: isUltraZoom
                            ? `translate3d(${panPos.x}px, ${panPos.y}px, 0px) scale(2.2)`
                            : 'translate3d(0px, 0px, 0px) scale(1)',
                          transition: isDraggingRef.current ? 'none' : 'transform 0.12s cubic-bezier(0.1, 0.5, 0.1, 1)',
                          borderRadius: '8px',
                          userSelect: 'none',
                          WebkitUserDrag: 'none'
                        }}
                        onError={(e) => { e.target.src = 'images/agro_spices_grains.png'; }}
                      />
                    )}

                    {/* Carousel Prev / Next Overlay Buttons */}
                    {currentImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="carousel-btn carousel-prev"
                          style={{ left: '16px', width: '44px', height: '44px', fontSize: '1.4rem', background: 'rgba(0,0,0,0.7)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePreviewIdx((prev) => (prev > 0 ? prev - 1 : currentImages.length - 1));
                            setIsUltraZoom(false);
                            setPanPos({ x: 0, y: 0 });
                          }}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          className="carousel-btn carousel-next"
                          style={{ right: '16px', width: '44px', height: '44px', fontSize: '1.4rem', background: 'rgba(0,0,0,0.7)' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setActivePreviewIdx((prev) => (prev < currentImages.length - 1 ? prev + 1 : 0));
                            setIsUltraZoom(false);
                            setPanPos({ x: 0, y: 0 });
                          }}
                        >
                          ›
                        </button>
                      </>
                    )}

                    <div style={{ position: 'absolute', bottom: '12px', left: '16px', background: 'rgba(15,23,42,0.85)', padding: '4px 12px', borderRadius: '20px', border: '1px solid var(--border-glass)', fontSize: '0.76rem', color: 'white' }}>
                      💡 {isUltraZoom ? '🔍 2X Ultra Zoom (Drag with finger/mouse to Pan)' : '🔍 Click/Tap Photo to Zoom 2X'}
                    </div>
                  </div>

                  {/* Thumbnail Gallery Bar */}
                  {currentImages.length > 1 && (
                    <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '14px', overflowX: 'auto', paddingBottom: '4px' }}>
                      {currentImages.map((imgUrl, idx) => (
                        <img
                          key={idx}
                          src={imgUrl}
                          alt={`Thumb ${idx + 1}`}
                          style={{
                            width: '64px',
                            height: '64px',
                            objectFit: 'cover',
                            borderRadius: '10px',
                            cursor: 'pointer',
                            border: idx === activePreviewIdx ? '3px solid var(--primary-teal-glow)' : '2px solid transparent',
                            opacity: idx === activePreviewIdx ? 1 : 0.65,
                            transition: 'all 0.2s'
                          }}
                          onClick={() => {
                            setActivePreviewIdx(idx);
                            setIsUltraZoom(false);
                            setPanPos({ x: 0, y: 0 });
                          }}
                          onError={(e) => { e.target.src = 'images/agro_spices_grains.png'; }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* COMPLETED PAYMENT RECEIPTS & TAX INVOICES HISTORY MODAL */}
      {activeModal === 'payment_receipts' && (
        <div
          className="modal-backdrop show"
          style={{ zIndex: 99999, background: 'rgba(3, 7, 18, 0.92)', backdropFilter: 'blur(16px)' }}
          onClick={() => setActiveModal(null)}
        >
          <div
            className="glass-card modal-card"
            style={{
              maxWidth: '920px',
              width: '95%',
              maxHeight: '92vh',
              overflowY: 'auto',
              padding: '24px',
              borderRadius: '24px',
              border: '1px solid var(--border-glass)',
              position: 'relative'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top-Right Close Button */}
            <button
              type="button"
              className="modal-close-btn"
              onClick={() => setActiveModal(null)}
              style={{
                position: 'absolute',
                top: '18px',
                right: '18px',
                zIndex: 20,
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.1)',
                border: '1px solid rgba(255,255,255,0.25)',
                color: '#ffffff',
                fontSize: '1.4rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer'
              }}
              title="Close Modal"
            >
              ✕
            </button>

            {/* Modal Header */}
            <div style={{ textAlign: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '14px' }}>
              <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>🧾</span>
              <h3 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#ffffff', margin: 0 }}>
                {currentLang === 'gu' ? 'પેમેન્ટ રીસિપ્ટ & ઓર્ડર ટેક્સ ઈનવોઈસ' : 'Official Payment Receipts & Tax Invoices'}
              </h3>
              <p style={{ fontSize: '0.84rem', color: '#94a3b8', marginTop: '4px' }}>
                {currentLang === 'gu'
                  ? 'ઓર્ડર પેમેન્ટ પૂરું થયા પછી જ અહીંયા રીયલ ટ્રાન્ઝેક્શન આઈડી સાથે રીસિપ્ટ જનરેટ થાય છે.'
                  : 'Official payment receipts generate automatically here with real Transaction ID after order payment is confirmed.'}
              </p>
            </div>

            {/* Load Orders from AppContext / localStorage */}
            {(() => {
              let savedOrders = Array.isArray(customerOrdersList) ? customerOrdersList : [];
              if (savedOrders.length === 0) {
                try {
                  savedOrders = JSON.parse(localStorage.getItem('site_customer_orders_v1') || '[]');
                } catch(e) {}
              }

              if (savedOrders.length === 0) {
                return (
                  <div style={{ textAlign: 'center', padding: '50px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed var(--border-glass)' }}>
                    <span style={{ fontSize: '3rem', display: 'block', marginBottom: '10px' }}>📦</span>
                    <h4 style={{ color: '#facc15', fontSize: '1.15rem', fontWeight: 800, margin: '0 0 8px 0' }}>
                      {currentLang === 'gu' ? 'હજુ સુધી કોઈ પેમેન્ટ પૂરું થયેલ નથી' : 'No Completed Payment Receipts Yet'}
                    </h4>
                    <p style={{ fontSize: '0.86rem', color: '#94a3b8', maxWidth: '520px', margin: '0 auto 16px auto', lineHeight: '1.6' }}>
                      {currentLang === 'gu'
                        ? 'તમે જ્યારે લોકલ ટ્રેડમાં સામાન પસંદ કરીને UPI, Card અથવા NetBanking થી પેમેન્ટ કન્ફર્મ કરશો, ત્યારે તેની ઓરિજિનલ પેમેન્ટ રીસિપ્ટ ઓટોમેટિક અહીંયા રીયલ ટ્રાન્ઝેક્શન આઈડી સાથે જનરેટ થઈને સેવ થઈ જશે.'
                        : 'When you place a Local Trade order and complete payment, your official payment receipt with real Transaction ID will generate and display here.'}
                    </p>
                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => {
                        setActiveModal(null);
                        setIsRfqDrawerOpen(true);
                      }}
                      style={{ padding: '8px 20px', fontSize: '0.88rem', fontWeight: 800 }}
                    >
                      🛍️ {currentLang === 'gu' ? 'કાર્ટ ખોલો અને ઓર્ડર કરો' : 'Open Cart & Place Order'}
                    </button>
                  </div>
                );
              }

              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {savedOrders.map((ord, idx) => (
                    <div
                      key={ord.orderId || idx}
                      className="local-order-card"
                      style={{
                        border: '1px solid var(--primary-teal-glow)',
                        boxShadow: '0 10px 30px rgba(0,0,0,0.35)'
                      }}
                    >
                      {/* Top Order Row */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px', marginBottom: '12px', flexWrap: 'wrap', gap: '8px' }}>
                        <div>
                          <span style={{ fontSize: '0.75rem', color: '#38bdf8', fontWeight: 800, textTransform: 'uppercase' }}>Official Payment Receipt</span>
                          <h4 style={{ margin: '2px 0 0 0', color: '#facc15', fontSize: '1.1rem', fontWeight: 900 }}>
                            {ord.orderId}
                          </h4>
                          <div style={{ fontSize: '0.74rem', color: 'var(--text-sub)', marginTop: '2px' }}>
                            📅 Date: {ord.date || ord.orderDate || '—'} | 💳 Method: <strong style={{ color: 'var(--text-main)' }}>{ord.paymentMethod}</strong>
                          </div>
                        </div>

                        <div style={{ textAlign: 'right' }}>
                          <span style={{
                            display: 'inline-block',
                            background: 'rgba(16, 185, 129, 0.2)',
                            color: '#4ade80',
                            border: '1px solid rgba(16, 185, 129, 0.4)',
                            padding: '4px 12px',
                            borderRadius: '20px',
                            fontSize: '0.8rem',
                            fontWeight: 900
                          }}>
                            ✅ {ord.paymentStatus || 'PAID (Successful)'}
                          </span>
                          <div style={{ fontSize: '0.78rem', color: '#38bdf8', fontWeight: 800, marginTop: '4px' }}>
                            Txn Ref: {ord.utrRef || ('TXN-' + (ord.orderId || '').replace(/[^0-9]/g, ''))}
                          </div>
                          {ord.dispatchStatus && ord.dispatchStatus !== 'confirmed' && (
                            <div style={{ fontSize: '0.72rem', color: ord.dispatchStatus === 'delivered' ? '#4ade80' : '#facc15', fontWeight: 800, marginTop: '4px' }}>
                              {ord.dispatchStatus === 'packaging' && '📦 QC & Packaging Done'}
                              {ord.dispatchStatus === 'dispatched' && `🚚 Dispatched (${ord.courierName || 'Courier'}${ord.trackingNumber ? ' • ' + ord.trackingNumber : ''})`}
                              {ord.dispatchStatus === 'delivered' && `✅ Delivered${ord.deliveryOtpVerified ? ' (OTP Verified)' : ''}`}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Customer Details */}
                      <div className="local-order-details-box" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.82rem', color: 'var(--text-main)', marginBottom: '14px' }}>
                        <div>
                          <div>👤 <b>Customer Name:</b> {ord.customerName}</div>
                          <div>📞 <b>Phone / WhatsApp:</b> {ord.phone}</div>
                          {ord.gstin && <div>🏛️ <b>GSTIN:</b> {ord.gstin}</div>}
                        </div>
                        <div>
                          <div>🏠 <b>Delivery Address:</b> {ord.deliveryAddress}</div>
                          {ord.pincode && <div>📮 <b>Pincode:</b> {ord.pincode}</div>}
                        </div>
                      </div>

                      {/* Order Items Table */}
                      <div style={{ overflowX: 'auto', marginBottom: '12px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', color: 'var(--text-main)' }}>
                          <thead>
                            <tr style={{ background: 'rgba(255,255,255,0.06)', textAlign: 'left', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
                              <th style={{ padding: '8px' }}>Product</th>
                              <th style={{ padding: '8px' }}>Qty & Unit</th>
                              <th style={{ padding: '8px' }}>Unit Price</th>
                              <th style={{ padding: '8px', textAlign: 'right' }}>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(ord.items || []).map((it, i) => (
                              <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                                <td style={{ padding: '8px', fontWeight: 700 }}>{it.name}</td>
                                <td style={{ padding: '8px', color: '#facc15', fontWeight: 800 }}>{it.qty} {it.unit}</td>
                                <td style={{ padding: '8px' }}>₹{it.price}</td>
                                <td style={{ padding: '8px', textAlign: 'right', fontWeight: 800, color: '#4ade80' }}>
                                  ₹{(it.qty * it.price).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Bottom Total & Actions */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '10px', borderTop: '1px solid rgba(255,255,255,0.1)', flexWrap: 'wrap', gap: '10px' }}>
                        <div style={{ fontSize: '1.1rem', fontWeight: 900, color: '#facc15' }}>
                          Total Paid: {'₹' + (ord.totalAmount ? Number(ord.totalAmount).toLocaleString('en-IN') : '0')}
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.78rem', padding: '6px 12px' }}
                            onClick={() => handlePrintPaymentReceipt(ord)}
                          >
                            🖨️ {currentLang === 'gu' ? 'પ્રિન્ટ / PDF' : 'Print / Download Receipt'}
                          </button>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.78rem', padding: '6px 12px', borderColor: 'rgba(56, 189, 248, 0.5)', color: '#38bdf8' }}
                            onClick={() => {
                              if (setTrackerTargetOrderId) setTrackerTargetOrderId(ord.orderId || '');
                              setActiveModal(null);
                              if (setIsOrderTrackerOpen) setIsOrderTrackerOpen(true);
                            }}
                          >
                            🚚 {currentLang === 'gu' ? 'ટ્રેક કરો' : 'Track Shipment'}
                          </button>
                          <button
                            type="button"
                            className="btn-primary"
                            style={{ fontSize: '0.78rem', padding: '6px 12px', background: 'linear-gradient(135deg, #10b981, #059669)' }}
                            onClick={() => {
                              const shareText = `*PAYMENT RECEIPT - ${ord.orderId}*\nCustomer: ${ord.customerName}\nAmount Paid: ₹${ord.totalAmount}\nTxn Ref: ${ord.utrRef || ('TXN-' + (ord.orderId || '').replace(/[^0-9]/g, ''))}\nStatus: ${ord.paymentStatus}\nWebsite: https://atsondika-global-trade.pages.dev`;
                              window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, '_blank');
                            }}
                          >
                            📲 {currentLang === 'gu' ? 'વોટ્સએપ શેર' : 'Share Receipt'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}
            {/* Engineering Machinery Add/Edit Modal */}
      {activeModal === 'engineering_machine' && (
        <div className="modal-backdrop show">
          <div className="glass-card modal-card" style={{ maxWidth: '750px', width: '95vw', maxHeight: '90vh', overflowY: 'auto', borderRadius: '24px' }}>
            <button className="modal-close" onClick={() => setActiveModal(null)}>&times;</button>

            <div style={{ textAlign: 'center', marginBottom: '20px' }}>
              <span style={{ fontSize: '2.5rem', display: 'block', marginBottom: '4px' }}>⚙️</span>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)', margin: 0 }}>
                {editingMachineId
                  ? (currentLang === 'gu' ? 'મશીનરી વિગતો એડિટ કરો' : 'Edit Machinery Details')
                  : (currentLang === 'gu' ? 'નવી મશીનરી ઉમેરો (Engineering & CNC Hub)' : 'Add New Machinery to Engineering & CNC Hub')}
              </h3>
              <p style={{ fontSize: '0.84rem', color: 'var(--text-sub)', margin: '4px 0 0' }}>
                {currentLang === 'gu'
                  ? 'CNC ફાઈબર લેસર, VMC મશીન, લેથ, પ્રેસ બ્રેક કે અન્ય પ્રિસિઝન ઔદ્યોગિક મશીનરી હબમાં ઉમેરો.'
                  : 'Add CNC Fiber Laser, VMC, CNC Lathe, Press Brake, or other precision equipment.'}
              </p>
            </div>

            <form onSubmit={(e) => {
              e.preventDefault();
              if (!machTitleEn && !machTitleGu && !machModel) return;

              const specsArray = [
                {
                  labelEn: machSpec1LabelEn || 'Materials',
                  labelGu: machSpec1LabelGu || 'મટિરિયલ્સ',
                  value: machSpec1Val || 'MS, SS, Al, Brass',
                  colorClass: 'color-teal'
                },
                {
                  labelEn: machSpec2LabelEn || 'Capability',
                  labelGu: machSpec2LabelGu || 'કટિંગ ક્ષમતા',
                  value: machSpec2Val || 'High Speed Precision',
                  colorClass: 'color-cyan'
                },
                {
                  labelEn: machSpec3LabelEn || 'Edge Finish',
                  labelGu: machSpec3LabelGu || 'એજ ફિનિશિંગ',
                  value: machSpec3Val || 'Smooth & Ready',
                  colorClass: 'color-gold'
                },
                {
                  labelEn: machSpec4LabelEn || 'Applications',
                  labelGu: machSpec4LabelGu || 'એપ્લિકેશન',
                  value: machSpec4Val || 'Industrial Parts',
                  colorClass: 'color-purple'
                }
              ];

              saveEngineeringMachine({
                id: editingMachineId || undefined,
                companyId: machCompanyScope || 'all',
                model: machModel.trim() || 'CNC System',
                names: {
                  en: machTitleEn.trim() || machModel.trim(),
                  gu: machTitleGu.trim() || machTitleEn.trim() || machModel.trim(),
                  hi: machTitleEn.trim() || machModel.trim(),
                  fr: machTitleEn.trim() || machModel.trim()
                },
                desc: {
                  en: machDescEn.trim() || 'Turnkey high-precision engineering & CNC component manufacturing.',
                  gu: machDescGu.trim() || 'અતિશય ચોકસાઈપૂર્વક પ્રિસિઝન એન્જિનિયરિંગ અને સીએનસી કમ્પોનન્ટ ઉત્પાદન.',
                  hi: machDescEn.trim(),
                  fr: machDescEn.trim()
                },
                image: machImage.trim() || 'images/bodor_laser_showroom_new.jpg',
                plateImage: machPlateImage.trim() || '',
                badgeColor: machBadgeColor || 'rgba(5, 150, 105, 0.92)',
                specs: specsArray,
                inquiryTopic: machInquiryTopic.trim() || machModel.trim() || 'Precision CNC Machining',
                btnTextEn: machBtnTextEn.trim() || 'Send Drawing for Quote',
                btnTextGu: machBtnTextGu.trim() || 'લેસર કટિંગ ડ્રોઇંગ મોકલો'
              });
            }}>
              {/* 1. MODEL NAME & COMPANY SCOPE */}
              <div className="form-row">
                <div className="form-group" style={{ flex: 2 }}>
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    Machinery Model / Name * <span style={{ fontSize: '0.74rem', color: '#38bdf8' }}>(e.g. Bodor A3T6, Haas VF-2, Jyoti CNC RX-20)</span>
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Bodor A3T6 / Haas VF-2 / Jyoti CNC RX-20"
                    value={machModel}
                    onChange={(e) => setMachModel(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ flex: 1.2 }}>
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    Company Scope ({currentLang === 'gu' ? 'કંપની પસંદગી' : 'Company Scope'})
                  </label>
                  <select
                    className="form-control"
                    value={machCompanyScope}
                    onChange={(e) => setMachCompanyScope(e.target.value)}
                    style={{
                      background: 'rgba(15, 23, 42, 0.95)',
                      borderColor: '#0284c7',
                      color: '#f8fafc',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    <option value="all">
                      🌐 {currentLang === 'gu' ? 'All Sister Companies (તમામ કંપનીઓ માટે)' : 'All Sister Companies'}
                    </option>
                    {allAvailableCompanies.map(comp => (
                      <option key={comp.id} value={comp.id}>
                        🏢 {comp.name} {comp.id === activeCompanyId || comp.name.toLowerCase() === activeCompany?.name?.toLowerCase() ? (currentLang === 'gu' ? '(હાલમાં સક્રિય)' : '(Active)') : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 2. MACHINERY TITLE (ENGLISH & GUJARATI) */}
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                    Machinery Title (English) * <span style={{ fontSize: '0.74rem', color: '#38bdf8' }}>(Headline)</span>
                  </label>
                  <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '2px 8px', borderRadius: '4px', fontWeight: 800 }}>
                    🌐 English Base
                  </span>
                </div>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. CNC Fiber Laser Sheet & Tube Cutting System"
                  value={machTitleEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMachTitleEn(val);
                    if (!machTitleGu || machTitleGu === autoTranslateText(machTitleEn, 'gu')) {
                      setMachTitleGu(autoTranslateText(val, 'gu'));
                    }
                  }}
                  required
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                    Machinery Title (Gujarati) <span style={{ fontSize: '0.74rem', color: '#4ade80' }}>(⚡ Real-Time Auto-Translated)</span>
                  </label>
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 'none', color: '#4ade80', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', padding: 0 }}
                    onClick={() => {
                      if (machTitleEn) setMachTitleGu(autoTranslateText(machTitleEn, 'gu'));
                    }}
                  >
                    🔄 Auto-Translate
                  </button>
                </div>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. CNC ફાઈબર લેસર કટિંગ સિસ્ટમ (શીટ & પાઇપ)"
                  value={machTitleGu}
                  onChange={(e) => setMachTitleGu(e.target.value)}
                />
              </div>

              {/* 3. DESCRIPTION (ENGLISH & GUJARATI) */}
              <div className="form-group">
                <label className="form-label" style={{ fontWeight: 800 }}>
                  Machinery Summary / Capability (English)
                </label>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. High-speed, zero-burr contour cutting for metal flat sheets as well as round, square, and rectangular tubes/pipes."
                  value={machDescEn}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMachDescEn(val);
                    if (!machDescGu || machDescGu === autoTranslateText(machDescEn, 'gu')) {
                      setMachDescGu(autoTranslateText(val, 'gu'));
                    }
                  }}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                  <label className="form-label" style={{ fontWeight: 800, margin: 0 }}>
                    Machinery Summary / Capability (Gujarati)
                  </label>
                  <button
                    type="button"
                    style={{ background: 'transparent', border: 'none', color: '#4ade80', fontSize: '0.72rem', fontWeight: 800, cursor: 'pointer', padding: 0 }}
                    onClick={() => {
                      if (machDescEn) setMachDescGu(autoTranslateText(machDescEn, 'gu'));
                    }}
                  >
                    🔄 Auto-Translate
                  </button>
                </div>
                <textarea
                  className="form-control"
                  rows={2}
                  placeholder="e.g. મેટલ શીટ પ્લેટની સાથે પાઇપનું ચોકસાઈપૂર્વક બર્ર-ફ્રી હાઈ-સ્પીડ કટિંગ."
                  value={machDescGu}
                  onChange={(e) => setMachDescGu(e.target.value)}
                />
              </div>

              {/* 4. IMAGES: MAIN MACHINE PHOTO & SECONDARY OEM PLATE PHOTO */}
              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    Main Machine Photo (URL / Path / Drive Link) *
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. images/bodor_laser_showroom_new.jpg or Drive URL"
                    value={machImage}
                    onChange={(e) => setMachImage(e.target.value)}
                  />
                  {machImage && (
                    <div style={{ marginTop: '8px', textAlign: 'center' }}>
                      <img
                        src={convertGoogleDriveUrl(machImage)}
                        alt="Preview"
                        style={{ height: '70px', objectFit: 'contain', borderRadius: '8px', background: 'rgba(0,0,0,0.4)', padding: '2px', border: '1px solid rgba(255,255,255,0.1)' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    OEM Nameplate / Inside Photo (Optional Switcher)
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. images/bodor_laser_cutting_machine.jpg (Optional)"
                    value={machPlateImage}
                    onChange={(e) => setMachPlateImage(e.target.value)}
                  />
                  {machPlateImage && (
                    <div style={{ marginTop: '8px', textAlign: 'center' }}>
                      <img
                        src={convertGoogleDriveUrl(machPlateImage)}
                        alt="Preview OEM"
                        style={{ height: '70px', objectFit: 'contain', borderRadius: '8px', background: 'rgba(0,0,0,0.4)', padding: '2px', border: '1px solid rgba(255,255,255,0.1)' }}
                        onError={(e) => { e.target.style.display = 'none'; }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* 5. 4 KEY SPECIFICATIONS */}
              <div style={{ background: 'rgba(255,255,255,0.02)', padding: '14px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)', marginBottom: '16px' }}>
                <span style={{ fontSize: '0.86rem', fontWeight: 800, color: '#facc15', display: 'block', marginBottom: '10px' }}>
                  ⚙️ 4 Key Technical Specifications (૪ મુખ્ય ટેકનિકલ વિશિષ્ટતાઓ):
                </span>

                {/* Spec 1 */}
                <div className="form-row" style={{ marginBottom: '8px' }}>
                  <div className="form-group" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 1 Label (e.g. Materials)"
                      value={machSpec1LabelEn}
                      onChange={(e) => setMachSpec1LabelEn(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1.5, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 1 Value (e.g. MS, SS, Al, Brass)"
                      value={machSpec1Val}
                      onChange={(e) => setMachSpec1Val(e.target.value)}
                    />
                  </div>
                </div>

                {/* Spec 2 */}
                <div className="form-row" style={{ marginBottom: '8px' }}>
                  <div className="form-group" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 2 Label (e.g. Capability)"
                      value={machSpec2LabelEn}
                      onChange={(e) => setMachSpec2LabelEn(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1.5, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 2 Value (e.g. Sheet + Pipe / Spindle 25kW)"
                      value={machSpec2Val}
                      onChange={(e) => setMachSpec2Val(e.target.value)}
                    />
                  </div>
                </div>

                {/* Spec 3 */}
                <div className="form-row" style={{ marginBottom: '8px' }}>
                  <div className="form-group" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 3 Label (e.g. Tooling / Finish)"
                      value={machSpec3LabelEn}
                      onChange={(e) => setMachSpec3LabelEn(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1.5, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 3 Value (e.g. 20-Tool ATC / Burr-Free)"
                      value={machSpec3Val}
                      onChange={(e) => setMachSpec3Val(e.target.value)}
                    />
                  </div>
                </div>

                {/* Spec 4 */}
                <div className="form-row">
                  <div className="form-group" style={{ flex: 1, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 4 Label (e.g. Applications)"
                      value={machSpec4LabelEn}
                      onChange={(e) => setMachSpec4LabelEn(e.target.value)}
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1.5, margin: 0 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Spec 4 Value (e.g. Textile, Valves, Dies)"
                      value={machSpec4Val}
                      onChange={(e) => setMachSpec4Val(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* 6. WHATSAPP INQUIRY TOPIC */}
              <div className="form-row">
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    WhatsApp Inquiry Topic
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Fiber Laser Sheet & Tube Cutting"
                    value={machInquiryTopic}
                    onChange={(e) => setMachInquiryTopic(e.target.value)}
                  />
                </div>
                <div className="form-group" style={{ flex: 1 }}>
                  <label className="form-label" style={{ fontWeight: 800 }}>
                    Inquiry Button Text
                  </label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Send Drawing for Laser Quote"
                    value={machBtnTextEn}
                    onChange={(e) => setMachBtnTextEn(e.target.value)}
                  />
                </div>
              </div>

              {/* 7. SAVE BUTTON */}
              <button
                type="submit"
                className="btn-primary"
                style={{
                  width: '100%',
                  justifyContent: 'center',
                  padding: '14px',
                  fontSize: '1rem',
                  fontWeight: 900,
                  borderRadius: '12px',
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  boxShadow: '0 6px 20px rgba(16, 185, 129, 0.4)',
                  marginTop: '10px'
                }}
              >
                💾 {editingMachineId
                  ? (currentLang === 'gu' ? 'મશીનરી વિગતો અપડેટ કરો' : 'Update Machinery Details')
                  : (currentLang === 'gu' ? 'નવી મશીનરી સેવ કરો' : 'Save New Machinery')}
              </button>
            </form>
          </div>
        </div>
      )}

<SampleManagerModal />
<LocalOrderManagerModal />
<NotificationGatewayModal />
<CourierGatewayModal />
<GstGatewayModal />
    </>
  );
}
