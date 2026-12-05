import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { convertGoogleDriveUrl, handleProductImageFallback } from '../utils/address';
import { autoTranslateText } from '../utils/translator';

export default function ProductsGrid() {
  const {
    t, currentLang, currentCategory, setCurrentCategory,
    searchFilterQuery, setSearchFilterQuery, tradeMode, setTradeMode,
    getAllProducts, customProductsList, deleteProduct,
    verifyAdminAccess, setActiveModal, setEditingProductId,
    setSelectedRfqProduct, selectedRfqProducts, addRfqProduct, setQuotationProduct, isAdminLoggedIn, activeCompany, openImagePreview,
    productViewMode, setProductViewMode, addToRfqCart, convertPrice, liveRates, currentCurrency, lastUpdatedProductId, setIsRfqDrawerOpen,
    currentMerchant, merchantsList, syncVersion, deletedBuiltInIds, setDeletedBuiltInIds, showLiveToast,
    setIsSampleModalOpen, setActiveSampleProduct,
    setSelectedCoaProduct
  } = useApp();

  const [carouselIndices, setCarouselIndices] = useState({});
  const [hoveredTab, setHoveredTab] = useState(null);

  const activeCompId = activeCompany?.id || 'comp_1';
  let defaultTabs = [];

  if (activeCompId === 'comp_4') {
    defaultTabs = [
      { filter: 'all', title: t.tab_all },
      { filter: 'industrial', title: currentLang === 'gu' ? '🔩 ઔદ્યોગિક ઓટોમેશન & ઈલેક્ટ્રોનિક્સ' : '🔩 Industrial Automation & Electronics' },
      { filter: 'packaging', title: currentLang === 'gu' ? '🛍️ ઇકો પેકેજિંગ & જુટ બેગ્સ' : '🛍️ Eco Packaging & Sustainable Materials' },
      { filter: 'new_machinery', title: currentLang === 'gu' ? '🏗️ નવી મશીનરી & સિસ્ટમ્સ' : '🏗️ New Machinery Systems' },
      { filter: 'used_machinery', title: currentLang === 'gu' ? '⚙️ વપરાયેલી ઔદ્યોગિક મશીનરી' : '⚙️ Used Industrial Machinery' }
    ];
  } else if (activeCompId === 'comp_3') {
    defaultTabs = [
      { filter: 'all', title: t.tab_all },
      { filter: 'industrial', title: t.tab_ind },
      { filter: 'new_machinery', title: t.tab_new },
      { filter: 'used_machinery', title: t.tab_used },
      { filter: 'packaging', title: t.tab_eco }
    ];
  } else if (activeCompId === 'comp_2') {
    defaultTabs = [
      { filter: 'all', title: t.tab_all },
      { filter: 'agro', title: t.tab_agro },
      { filter: 'dairy', title: t.tab_dairy ? ('🥛 ' + t.tab_dairy) : (currentLang === 'gu' ? '🥛 ડેરી પ્રોડક્ટ્સ' : '🥛 Dairy Products') },
      { filter: 'textiles', title: t.tab_textiles ? ('🧵 ' + t.tab_textiles) : (currentLang === 'gu' ? '🧵 ટેક્ષટાઈલ પ્રોડક્ટ્સ' : '🧵 Textile Products') },
      { filter: 'garments', title: t.tab_garments ? ('👕 ' + t.tab_garments) : (currentLang === 'gu' ? '👕 રેડિ-મેડ ગારમેન્ટ્સ' : '👕 Readymade Garments') },
      { filter: 'packaging', title: t.tab_eco }
    ];
  } else {
    defaultTabs = [
      { filter: 'all', title: t.tab_all },
      { filter: 'agro', title: t.tab_agro },
      { filter: 'dairy', title: t.tab_dairy ? ('🥛 ' + t.tab_dairy) : (currentLang === 'gu' ? '🥛 ડેરી પ્રોડક્ટ્સ' : '🥛 Dairy Products') },
      { filter: 'textiles', title: t.tab_textiles ? ('🧵 ' + t.tab_textiles) : (currentLang === 'gu' ? '🧵 ટેક્ષટાઈલ પ્રોડક્ટ્સ' : '🧵 Textile Products') },
      { filter: 'garments', title: t.tab_garments ? ('👕 ' + t.tab_garments) : (currentLang === 'gu' ? '👕 રેડિ-મેડ ગારમેન્ટ્સ' : '👕 Readymade Garments') },
      { filter: 'used_machinery', title: t.tab_used },
      { filter: 'new_machinery', title: t.tab_new },
      { filter: 'industrial', title: t.tab_ind },
      { filter: 'packaging', title: t.tab_eco }
    ];
  }

  const getProductDisplayPrice = (p) => {
    const usdVal = p.priceUSD ? parseFloat(p.priceUSD) : 0;
    const inrVal = p.localPrice ? parseFloat(p.localPrice) : (p.priceInr ? parseFloat(p.priceInr) : 0);
    const b2bCurr = p.exportCurrency || 'USD';
    const localCurr = p.currency || 'INR';

    const usdToInrRate = liveRates?.INR || 86.45;

    if (tradeMode === 'local') {
      if (inrVal > 0) return convertPrice ? convertPrice(inrVal, localCurr) : ('₹' + Math.round(inrVal).toLocaleString('en-IN'));
      if (usdVal > 0) return convertPrice ? convertPrice(usdVal, b2bCurr) : ('₹' + Math.round(usdVal * usdToInrRate).toLocaleString('en-IN'));
      return 'On Request';
    } else {
      if (usdVal > 0) return convertPrice ? convertPrice(usdVal, b2bCurr) : ('$' + usdVal);
      if (inrVal > 0) return convertPrice ? convertPrice(inrVal, localCurr) : ('$' + Math.round(inrVal / usdToInrRate));
      return 'On Request';
    }
  };

  const deletedSet = new Set(deletedBuiltInIds || []);
  defaultTabs = defaultTabs.filter(t => t.filter === 'all' || !deletedSet.has(t.filter));

  // Deduplicate custom main category tabs for the active company
  const customMains = [];
  const seenCatIds = new Set();
  const seenCatTitles = new Set();
  const defaultFilterSet = new Set(defaultTabs.map(t => t.filter));

  customProductsList
    .filter(p => !p.isSub)
    .filter(p => (p.companyId || 'comp_1') === activeCompId)
    .forEach(p => {
      let catSlug = (p.category || p.id || '').trim().toLowerCase();
      if (!catSlug || catSlug.startsWith('data:') || catSlug.startsWith('http')) return;

      let titleEn = (p.names?.en || p.name || '').trim();
      let titleGu = (p.names?.gu || p.name || '').trim();
      if (titleEn.startsWith('data:') || titleGu.startsWith('data:')) return;

      const normTitle = (titleEn || titleGu || catSlug).toLowerCase();

      if (
        activeCompId === 'comp_1' && defaultFilterSet.has('agro') &&
        (catSlug === 'agro' ||
        catSlug.includes('grain') || catSlug.includes('seed') ||
        normTitle.includes('grains and seeds') || normTitle.includes('grains & seeds') || normTitle.includes('અનાજ'))
      ) {
        return;
      }

      // Overlap check with defaultTabs only applies to non-custom categories
      if (defaultFilterSet.has(catSlug) && !p.isCustom) return;

      if (!seenCatIds.has(p.id) && !seenCatTitles.has(normTitle)) {
        seenCatIds.add(p.id);
        seenCatTitles.add(normTitle);
        customMains.push(p);
      }
    });

  const allProds = getAllProducts();

  const getSubProductsForCategory = (catFilter) => {
    if (!catFilter || catFilter === 'all') return [];
    const targetMain = customMains.find(m => m.category === catFilter || m.id === catFilter);
    return allProds.filter(p => {
      if (p.isSub === false) return false;
      const titleEn = (p.names?.en || p.name || '').trim().toLowerCase();
      const catSlug = (p.category || p.id || '').trim().toLowerCase();
      if (titleEn === catSlug && !p.hsCode && !p.isSub) return false;

      if (tradeMode === 'local' && p.enableLocalTrade === false) return false;
      if (tradeMode !== 'local' && p.enableGlobalTrade === false) return false;

      if (targetMain) {
        if (p.parentId === targetMain.id || p.parentId === targetMain.category || (p.category && targetMain.category && p.category === targetMain.category)) return true;
      }
      if (p.category === catFilter || p.parentId === catFilter) return true;
      const normTitle = (((p.names?.en || '') + ' ' + (p.names?.gu || '') + ' ' + (p.name || '')).toLowerCase());
      if (normTitle.includes('chocolate') || normTitle.includes('sweet') || normTitle.includes('confectionery')) {
        if (catFilter === 'dairy' || catFilter === 'agro') return true;
      }
      return false;
    });
  };
  const q = searchFilterQuery.toLowerCase().trim();
  const currentTargetMain = customMains.find(m => m.category === currentCategory || m.id === currentCategory);
  let filtered = currentCategory === 'all'
    ? allProds.filter(p => p.isSub !== false)
    : allProds.filter(p => {
        if (p.isSub === false) return false;
        if (currentTargetMain) {
          if (p.parentId === currentTargetMain.id || p.parentId === currentTargetMain.category || (p.category && currentTargetMain.category && p.category === currentTargetMain.category)) return true;
        }
        return p.category === currentCategory || p.parentId === currentCategory;
      });

  // Filter products by Trade Mode scope (Global Export Trade vs Local B2C Retail Trade)
  filtered = filtered.filter(p => {
    if (tradeMode === 'local') {
      if (p.enableLocalTrade === false) return false;
    } else {
      if (p.enableGlobalTrade === false) return false;
    }
    return true;
  });

  // Filter out pending/rejected seller products and unapproved merchant products from the main page
  filtered = filtered.filter(p => {
    if (p.isSub) {
      // 1. MANDATORY ADMIN APPROVAL CHECK: If product status is NOT approved, hide from main page grid completely
      if (p.approvalStatus && p.approvalStatus !== 'approved') {
        return false;
      }
      // 2. SELLER MERCHANT VERIFICATION CHECK: If seller account is not approved by admin, hide from main page
      if (p.merchantId) {
        const m = (merchantsList || []).find(merchant => merchant.id === p.merchantId);
        if (m && m.status !== 'approved') {
          return false;
        }
      }
    }
    return true;
  });

  if (q) {
    filtered = filtered.filter(p => {
      const titleGu = (p.names.gu || '').toLowerCase();
      const titleEn = (p.names.en || '').toLowerCase();
      const hs = (p.hsCode || '').toLowerCase();
      const specText = (typeof p.spec === 'object' ? Object.values(p.spec).join(' ') : p.spec || '').toLowerCase();
      return titleGu.includes(q) || titleEn.includes(q) || hs.includes(q) || specText.includes(q);
    });
  }

  const handleCarouselMove = (prodId, direction, maxLen) => {
    setCarouselIndices(prev => {
      const current = prev[prodId] || 0;
      let next = direction === 'next' ? current + 1 : current - 1;
      if (next < 0) next = maxLen - 1;
      if (next >= maxLen) next = 0;
      return { ...prev, [prodId]: next };
    });
  };

  const getMainCategoryBadgeTitle = (p) => {
    const catSlug = (p.category || p.parentId || '').toLowerCase();
    const hs = (p.hsCode || '').trim();
    const nameStr = (((p.names && p.names.en) || '') + ' ' + ((p.names && p.names.gu) || '') + ' ' + (p.name || '')).toLowerCase();

    // 1. Check if matching Main Category object exists (where isSub is false)
    const customMain = customProductsList.find(m => !m.isSub && (m.category === p.category || m.id === p.parentId));
    if (customMain) {
      const matchTitle = (customMain.names && typeof customMain.names === 'object')
        ? (customMain.names[currentLang] || customMain.names['en'] || customMain.names['gu'] || '')
        : (customMain.name || '');
      if (matchTitle && matchTitle.trim()) {
        return `🏷️ ${autoTranslateText(matchTitle.trim(), currentLang)}`;
      }
    }

    // 1. Check Agro Commodities & Food / Confectionery Products Group FIRST
    if (catSlug.includes('agro') || nameStr.includes('chocolate') || nameStr.includes('spice') || nameStr.includes('rice') || nameStr.includes('wheat') || nameStr.includes('seed') || nameStr.includes('sugar') || nameStr.includes('food')) {
      if (currentLang === 'gu') return '🏷️ એગ્રો કોમોડિટીઝ & ફૂડ (Agro & Food)';
      if (currentLang === 'hi') return '🏷️ कृषि एवं खाद्य उत्पाद (Agro & Food)';
      if (currentLang === 'fr') return '🏷️ Produits Agricoles & Alimentaires';
      return '🏷️ Agro & Food Products';
    }

    // 2. Garments & Apparel Group
    if (catSlug.includes('garment') || catSlug.includes('apparel') || nameStr.includes('suit') || hs.startsWith('61') || hs.startsWith('62')) {
      if (currentLang === 'gu') return '🏷️ રેડિ-મેડ ગારમેન્ટ્સ (Garments)';
      if (currentLang === 'hi') return '🏷️ रेडीमेड गारमेंट्स';
      if (currentLang === 'fr') return '🏷️ Vêtements Confectionnés';
      return '🏷️ Readymade Garments';
    }

    // 3. Textile & Fabric Products Group
    if (catSlug.includes('textile') || catSlug.includes('fabric') || nameStr.includes('saree') || nameStr.includes('yarn') || nameStr.includes('fabric') || (hs.startsWith('52') && !nameStr.includes('chocolate')) || hs.startsWith('54')) {
      if (currentLang === 'gu') return '🏷️ ટેક્ષટાઈલ પ્રોડક્ટ્સ (Surat Textiles)';
      if (currentLang === 'hi') return '🏷️ कपड़ा उत्पाद (Textiles)';
      if (currentLang === 'fr') return '🏷️ Produits Textiles';
      return '🏷️ Textile Products';
    }

    // 4. Dairy Products Group
    if (catSlug.includes('dairy') || catSlug.includes('ghee') || catSlug.includes('milk') || hs.startsWith('04')) {
      if (currentLang === 'gu') return '🏷️ ડેરી પ્રોડક્ટ્સ (Dairy Products)';
      if (currentLang === 'hi') return '🏷️ डेयरी उत्पाद';
      if (currentLang === 'fr') return '🏷️ Produits Laitiers';
      return '🏷️ Dairy Products';
    }

    // 5. Eco Packaging Group
    if (catSlug.includes('eco') || catSlug.includes('pack') || catSlug.includes('jute') || hs.startsWith('6305')) {
      if (currentLang === 'gu') return '🏷️ ઇકો પેકેજિંગ (Eco Packaging)';
      if (currentLang === 'hi') return '🏷️ इको पैकेजिंग';
      if (currentLang === 'fr') return '🏷️ Emballage Écologique';
      return '🏷️ Eco Packaging';
    }

    // 6. Used Machinery Group
    if (catSlug.includes('used') || catSlug.includes('refurbish')) {
      if (currentLang === 'gu') return '🏷️ જૂની મશીનરી (Used Machinery)';
      if (currentLang === 'hi') return '🏷️ पुरानी मशीनरी';
      if (currentLang === 'fr') return '🏷️ Machines d\'Occasion';
      return '🏷️ Used Machinery';
    }

    // 7. New Machinery Group
    if (catSlug.includes('new') || catSlug.includes('machinery')) {
      if (currentLang === 'gu') return '🏷️ નવી મશીનરી (New Machinery)';
      if (currentLang === 'hi') return '🏷️ नई मशीनरी';
      if (currentLang === 'fr') return '🏷️ Nouvelles Machines';
      return '🏷️ New Machinery';
    }

    // 8. Industrial & Fasteners Group
    if (catSlug.includes('ind') || catSlug.includes('fastener') || catSlug.includes('hardware') || hs.startsWith('73') || hs.startsWith('84')) {
      if (currentLang === 'gu') return '🏷️ ઔદ્યોગિક & ફાસ્ટનર્સ';
      if (currentLang === 'hi') return '🏷️ औद्योगिक और फास्टनरों';
      if (currentLang === 'fr') return '🏷️ Équipements Industriels';
      return '🏷️ Industrial & Fasteners';
    }

    // 9. Agro Commodities Group (Default Fallback)
    if (currentLang === 'gu') return '🏷️ એગ્રો કોમોડિટીઝ (Agro Produce)';
    if (currentLang === 'hi') return '🏷️ कृषि उत्पाद';
    if (currentLang === 'fr') return '🏷️ Produits Agricoles';
    return '🏷️ Agro Commodities';
  };

  return (
    <section className="section" id="products">
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">{t.products_title}</h2>
          <p className="section-subtitle">{t.products_subtitle}</p>

          {/* Global Trade B2B vs Local Trade B2C Selector Pill Switcher */}
          <div style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '8px',
            margin: '20px auto 10px auto',
            background: 'rgba(15, 23, 42, 0.75)',
            padding: '6px',
            borderRadius: '50px',
            border: '1px solid var(--border-glass)',
            maxWidth: '520px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.3)'
          }}>
            <button
              type="button"
              onClick={() => setTradeMode('global')}
              style={{
                flex: 1,
                padding: '10px 18px',
                borderRadius: '50px',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                background: tradeMode === 'global' ? 'linear-gradient(135deg, #00d2ff 0%, #0086ff 100%)' : 'transparent',
                border: 'none',
                color: 'white',
                boxShadow: tradeMode === 'global' ? '0 4px 18px rgba(0, 210, 255, 0.4)' : 'none',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              🌐 {currentLang === 'gu' ? 'ગ્લોબલ ટ્રેડ (B2B Export)' : 'Global Trade (B2B Export)'}
            </button>

            <button
              type="button"
              onClick={() => setTradeMode('local')}
              style={{
                flex: 1,
                padding: '10px 18px',
                borderRadius: '50px',
                fontSize: '0.88rem',
                fontWeight: 800,
                cursor: 'pointer',
                background: tradeMode === 'local' ? 'linear-gradient(135deg, #ff9900 0%, #e67e22 100%)' : 'transparent',
                border: 'none',
                color: 'white',
                boxShadow: tradeMode === 'local' ? '0 4px 18px rgba(255, 153, 0, 0.4)' : 'none',
                transition: 'all 0.3s ease',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px'
              }}
            >
              🛍️ {currentLang === 'gu' ? 'લોકલ ટ્રેડ (B2C E-Commerce)' : 'Local Trade (B2C Retail)'}
            </button>
          </div>

          {/* DEDICATED QUICK ACTION BUTTONS */}
          {(isAdminLoggedIn || currentMerchant) && (
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'center', marginTop: '16px', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn-primary"
                style={{
                  background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                  boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)',
                  padding: '10px 20px',
                  fontSize: '0.92rem',
                  fontWeight: 800
                }}
                onClick={() => {
                  setEditingProductId(null);
                  setActiveModal('product_sub');
                }}
              >
                📦 + Add Sub-Product (પેટા પ્રોડક્ટ ઉમેરો)
              </button>

              {isAdminLoggedIn && (
                <button
                  type="button"
                  className="btn-primary"
                  style={{
                    background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
                    boxShadow: '0 4px 15px rgba(13, 148, 136, 0.4)',
                    border: '1px solid rgba(255, 255, 255, 0.2)',
                    color: '#ffffff',
                    padding: '10px 20px',
                    fontSize: '0.92rem',
                    fontWeight: 800
                  }}
                  onClick={() => {
                    verifyAdminAccess(() => {
                      setEditingProductId(null);
                      setActiveModal('product_main');
                    });
                  }}
                >
                  🏷️ + Add Main Category (મેઈન પ્રોડક્ટ ઉમેરો)
                </button>
              )}


            </div>
          )}
        </div>

        {/* Live Filter Search & Multi-View Toolbar */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '16px' }}>
          <div className="search-filter-box" style={{ flex: 1, margin: 0 }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              className="search-input"
              placeholder="Search product name, HS code, or specification (Press / to search)..."
              value={searchFilterQuery}
              onChange={(e) => setSearchFilterQuery(e.target.value)}
            />
            <span className="search-shortcut">/</span>
          </div>

          {/* Amazon / Flipkart Style Multi-View Mode Selector */}
          <div className="view-mode-toolbar" style={{ display: 'flex', gap: '6px', background: 'rgba(255,255,255,0.05)', padding: '4px', borderRadius: '10px', border: '1px solid var(--border-glass)' }}>
            <button
              type="button"
              className={`view-mode-btn ${productViewMode === 'grid' ? 'active' : ''}`}
              onClick={() => setProductViewMode('grid')}
              title="Grid View (Amazon Style)"
            >
              ⊞ Grid
            </button>
            <button
              type="button"
              className={`view-mode-btn ${productViewMode === 'list' ? 'active' : ''}`}
              onClick={() => setProductViewMode('list')}
              title="List View"
            >
              ☰ List
            </button>
            <button
              type="button"
              className={`view-mode-btn ${productViewMode === 'compare' ? 'active' : ''}`}
              onClick={() => setProductViewMode('compare')}
              title="Comparison Table View (Amazon Specs)"
            >
              📊 Compare
            </button>
          </div>
        </div>

        {/* Tab Bar with Sub-Product Hover Mega Menu Dropdown */}
        <div className="tab-bar" style={{ position: 'relative', zIndex: 50, overflow: 'visible' }}>
          {defaultTabs.map(tab => {
            const subProds = getSubProductsForCategory(tab.filter);
            const isHovered = hoveredTab === tab.filter && tab.filter !== 'all';

            return (
              <div
                key={tab.filter}
                style={{ position: 'relative', display: 'inline-block', zIndex: isHovered ? 500 : 1 }}
                onMouseEnter={() => setHoveredTab(tab.filter)}
                onMouseLeave={() => setHoveredTab(null)}
              >
                <button
                  type="button"
                  className={`tab-btn ${currentCategory === tab.filter ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentCategory(tab.filter);
                    setSearchFilterQuery('');
                  }}
                >
                  {tab.title}
                  <span style={{ fontSize: '0.68rem', marginLeft: '6px', opacity: 0.75 }}>▼</span>
                  {(isAdminLoggedIn && tab.filter !== 'all') && (
                    <span
                      className="delete-cat-tab"
                      style={{
                        marginLeft: '8px',
                        cursor: 'pointer',
                        background: 'rgba(239, 68, 68, 0.25)',
                        color: '#f87171',
                        padding: '2px 6px',
                        borderRadius: '4px',
                        fontSize: '0.75rem',
                        fontWeight: 800,
                        border: '1px solid rgba(239, 68, 68, 0.4)'
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        verifyAdminAccess(() => {
                          deleteProduct(tab.filter, tab.filter, tab.title, true);
                        });
                      }}
                      title={`Delete Main Product / Category "${tab.title}" (મેઈન પ્રોડક્ટ હટાવો)`}
                    >
                      🗑️
                    </span>
                  )}
                </button>

                {/* SUB-PRODUCTS MEGA DROPDOWN POPUP ON HOVER */}
                {isHovered && (
                  <div
                    className="sub-product-hover-dropdown"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      zIndex: 500,
                      minWidth: '290px',
                      maxWidth: '350px',
                      background: '#090d16',
                      border: '2px solid var(--primary-teal-glow)',
                      borderRadius: '14px',
                      padding: '10px',
                      boxShadow: '0 25px 60px rgba(0,0,0,0.95), 0 0 30px rgba(45, 212, 191, 0.4)',
                      maxHeight: '340px',
                      overflowY: 'auto'
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#facc15', fontWeight: 800, padding: '4px 6px 8px 6px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>📦 {subProds.length} {currentLang === 'gu' ? 'પ્રોડક્ટ્સ (ક્લિક કરો)' : 'Products (Click to View)'}</span>
                      <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>⚡ Quick Select</span>
                    </div>

                    {subProds.length > 0 ? (
                      subProds.map(subP => {
                        const enTitle = (subP.names && typeof subP.names === 'object') ? (subP.names['en'] || subP.name || '') : (subP.name || '');
                        const langTitle = (subP.names && typeof subP.names === 'object') ? (subP.names[currentLang] || '') : '';
                        const subTitle = (langTitle && currentLang !== 'en' && !langTitle.includes('વુઅલિચય'))
                          ? langTitle
                          : autoTranslateText(enTitle || langTitle, currentLang);
                        const thumb = convertGoogleDriveUrl((subP.images && subP.images[0]) || subP.image || 'images/agro_spices_grains.png');

                        return (
                          <div
                            key={subP.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentCategory(tab.filter);
                              setSearchFilterQuery(enTitle || subTitle);
                              setHoveredTab(null);
                              setTimeout(() => {
                                const el = document.getElementById(`prod-card-${subP.id}`);
                                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }, 100);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '6px 8px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              marginBottom: '4px',
                              background: searchFilterQuery.toLowerCase() === (enTitle || subTitle).toLowerCase() ? 'rgba(45, 212, 191, 0.25)' : 'transparent',
                              border: '1px solid transparent'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(45, 212, 191, 0.25)';
                              e.currentTarget.style.borderColor = 'rgba(45, 212, 191, 0.4)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent';
                              e.currentTarget.style.borderColor = 'transparent';
                            }}
                          >
                            <img src={thumb} alt={subTitle} style={{ width: '38px', height: '38px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                            <div style={{ overflow: 'hidden' }}>
                              <strong style={{ display: 'block', fontSize: '0.82rem', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {subTitle}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#38bdf8' }}>
                                HS: {subP.hsCode || '090931'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ padding: '14px 8px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', margin: '4px 0' }}>
                        <div style={{ fontSize: '1.6rem', marginBottom: '4px' }}>📦</div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#f87171', marginBottom: '4px' }}>
                          {currentLang === 'gu' ? '0 પ્રોડક્ટ્સ (હજુ કોઈ સબ-પ્રોડક્ટ ઉમેરેલ નથી)' : '0 Products (No Sub-Products Added)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', lineHeight: '1.35' }}>
                          {currentLang === 'gu'
                            ? 'આ મેઈન પ્રોડક્ટમાં હજુ કોઈ સબ-પ્રોડક્ટ ઉમેરેલ નથી.'
                            : 'No sub-products added for this category yet.'}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Cleaned Custom Category Tabs with Edit & Delete options */}
          {customMains.map(p => {
            let rawTitle = p.names?.[currentLang] || p.names?.['en'] || p.names?.['gu'] || p.name || p.category || 'Category';
            if (rawTitle.startsWith('data:')) rawTitle = 'Custom Category';

            const iconEmoji = (p.icon && !p.icon.startsWith('data:')) ? p.icon : '🏷️';
            const isImageIcon = p.icon && (p.icon.startsWith('data:image') || p.icon.startsWith('http') || p.icon.includes('/'));
            const displayTitle = (rawTitle && rawTitle.startsWith(iconEmoji)) ? rawTitle : (isImageIcon ? rawTitle : `${iconEmoji} ${rawTitle}`);
            const title = displayTitle;
            const tabKey = p.category || p.id;
            const isTabActive = currentCategory === tabKey || currentCategory === p.id || (p.category && currentCategory === p.category);
            const subProds = getSubProductsForCategory(tabKey);
            const isHovered = hoveredTab === tabKey || hoveredTab === p.id;

            return (
              <div
                key={p.id}
                style={{ position: 'relative', display: 'inline-block', zIndex: isHovered ? 500 : 1 }}
                onMouseEnter={() => setHoveredTab(tabKey)}
                onMouseLeave={() => setHoveredTab(null)}
              >
                <button
                  type="button"
                  className={`tab-btn ${isTabActive ? 'active' : ''}`}
                  onClick={() => {
                    setCurrentCategory(tabKey);
                    setSearchFilterQuery('');
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    {isImageIcon && (
                      <img src={p.icon} alt="icon" style={{ width: '20px', height: '20px', objectFit: 'contain', borderRadius: '4px', verticalAlign: 'middle' }} />
                    )}
                    {displayTitle}
                  </span>
                  <span style={{ fontSize: '0.68rem', marginLeft: '4px', opacity: 0.75 }}>▼</span>
                  {isAdminLoggedIn && (
                    <>
                      <span
                        style={{ marginLeft: '6px', opacity: 0.8, cursor: 'pointer' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          verifyAdminAccess(() => {
                            setEditingProductId(p.id);
                            setActiveModal('product_main');
                          });
                        }}
                        title={`Edit Main Product / Category "${title}"`}
                      >
                        ✏️
                      </span>
                      <span
                        className="delete-cat-tab"
                        style={{
                          marginLeft: '4px',
                          cursor: 'pointer',
                          background: 'rgba(239, 68, 68, 0.25)',
                          color: '#f87171',
                          padding: '2px 6px',
                          borderRadius: '4px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          border: '1px solid rgba(239, 68, 68, 0.4)'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          verifyAdminAccess(() => {
                            deleteProduct(p.id, p.category, title, true);
                          });
                        }}
                        title={`Delete Main Product / Category "${title}" (મેઈન પ્રોડક્ટ હટાવો)`}
                      >
                        🗑️
                      </span>
                    </>
                  )}
                </button>

                {/* SUB-PRODUCTS HOVER DROPDOWN FOR CUSTOM CATEGORIES */}
                {isHovered && (
                  <div
                    className="sub-product-hover-dropdown"
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 4px)',
                      left: 0,
                      zIndex: 500,
                      minWidth: '290px',
                      maxWidth: '350px',
                      background: '#090d16',
                      border: '2px solid var(--primary-teal-glow)',
                      borderRadius: '14px',
                      padding: '10px',
                      boxShadow: '0 25px 60px rgba(0,0,0,0.95), 0 0 30px rgba(45, 212, 191, 0.4)',
                      maxHeight: '340px',
                      overflowY: 'auto'
                    }}
                  >
                    <div style={{ fontSize: '0.75rem', color: '#facc15', fontWeight: 800, padding: '4px 6px 8px 6px', borderBottom: '1px solid rgba(255,255,255,0.1)', marginBottom: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>📦 {subProds.length} {currentLang === 'gu' ? 'પ્રોડક્ટ્સ (ક્લિક કરો)' : 'Products (Click to View)'}</span>
                      <span style={{ fontSize: '0.68rem', color: '#94a3b8' }}>⚡ Quick Select</span>
                    </div>

                    {subProds.length > 0 ? (
                      subProds.map(subP => {
                        const enTitle = (subP.names && typeof subP.names === 'object') ? (subP.names['en'] || subP.name || '') : (subP.name || '');
                        const langTitle = (subP.names && typeof subP.names === 'object') ? (subP.names[currentLang] || '') : '';
                        const subTitle = (langTitle && currentLang !== 'en' && !langTitle.includes('વુઅલિચય'))
                          ? langTitle
                          : autoTranslateText(enTitle || langTitle, currentLang);
                        const thumb = convertGoogleDriveUrl((subP.images && subP.images[0]) || subP.image || 'images/agro_spices_grains.png');

                        return (
                          <div
                            key={subP.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              setCurrentCategory(tabKey);
                              setSearchFilterQuery(enTitle || subTitle);
                              setHoveredTab(null);
                              setTimeout(() => {
                                const el = document.getElementById(`prod-card-${subP.id}`);
                                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                              }, 100);
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              padding: '6px 8px',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              transition: 'all 0.15s ease',
                              marginBottom: '4px',
                              background: searchFilterQuery.toLowerCase() === (enTitle || subTitle).toLowerCase() ? 'rgba(45, 212, 191, 0.25)' : 'transparent',
                              border: '1px solid transparent'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.background = 'rgba(45, 212, 191, 0.25)';
                              e.currentTarget.style.borderColor = 'rgba(45, 212, 191, 0.4)';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.background = 'transparent';
                              e.currentTarget.style.borderColor = 'transparent';
                            }}
                          >
                            <img src={thumb} alt={subTitle} style={{ width: '38px', height: '38px', objectFit: 'cover', borderRadius: '6px', flexShrink: 0 }} />
                            <div style={{ overflow: 'hidden' }}>
                              <strong style={{ display: 'block', fontSize: '0.82rem', color: '#ffffff', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                {subTitle}
                              </strong>
                              <span style={{ fontSize: '0.72rem', color: '#38bdf8' }}>
                                HS: {subP.hsCode || '090931'}
                              </span>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ padding: '14px 8px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: '10px', margin: '4px 0' }}>
                        <div style={{ fontSize: '1.6rem', marginBottom: '4px' }}>📦</div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#f87171', marginBottom: '4px' }}>
                          {currentLang === 'gu' ? '0 પ્રોડક્ટ્સ (હજુ કોઈ સબ-પ્રોડક્ટ ઉમેરેલ નથી)' : '0 Products (No Sub-Products Added)'}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94a3b8', lineHeight: '1.35' }}>
                          {currentLang === 'gu'
                            ? 'આ મેઈન પ્રોડક્ટમાં હજુ કોઈ સબ-પ્રોડક્ટ ઉમેરેલ નથી.'
                            : 'No sub-products added for this category yet.'}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Add Sub-Product Action Button inside Tab Bar */}
          {(isAdminLoggedIn || currentMerchant) && (
            <button
              type="button"
              className="btn-primary"
              style={{
                marginLeft: '10px',
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                fontWeight: 800
              }}
              onClick={() => {
                setEditingProductId(null);
                setActiveModal('product_sub');
              }}
            >
              📦 + Add Sub-Product
            </button>
          )}
        </div>

        {/* Products Grid / List / Compare Container */}
        {productViewMode === 'compare' && filtered.length > 0 ? (
          <div style={{ overflowX: 'auto', background: 'rgba(15, 23, 42, 0.85)', borderRadius: '16px', border: '1px solid var(--border-glass)', padding: '16px', boxShadow: '0 10px 30px rgba(0,0,0,0.5)', margin: '16px 0' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', color: 'white', fontSize: '0.88rem' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.06)', borderBottom: '2px solid var(--primary-teal)' }}>
                  <th style={{ padding: '12px', textAlign: 'left' }}>{currentLang === 'gu' ? 'પ્રોડક્ટ નામ' : 'Product Image & Title'}</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>{t.col_category || (currentLang === 'gu' ? 'કેટેગરી / વિભાગ' : 'Category')}</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>{t.col_price || (currentLang === 'gu' ? 'કિંમત (Price)' : 'Price / MRP')}</th>
                  <th style={{ padding: '12px', textAlign: 'left' }}>{t.col_specs || (tradeMode === 'local' ? (currentLang === 'gu' ? 'ડિટેઇલ & સ્પેસિફિકેશન' : 'Details & Specs') : (currentLang === 'gu' ? 'HS Code & સ્પેસિફિકેશન' : 'HS Code & Specs'))}</th>
                  <th style={{ padding: '12px', textAlign: 'center' }}>{t.col_action || (currentLang === 'gu' ? 'એક્શન' : 'Action')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p, idx) => {
                  const enTitle = (p.names && typeof p.names === 'object') ? (p.names['en'] || p.name || '') : (p.name || '');
                  const langTitle = (p.names && typeof p.names === 'object') ? (p.names[currentLang] || '') : '';
                  const title = (langTitle && currentLang !== 'en' && !langTitle.includes('વુઅલિચય') && !langTitle.includes('પરેમિયમ'))
                    ? langTitle
                    : autoTranslateText(enTitle || langTitle, currentLang);
                  const formattedPrice = getProductDisplayPrice(p);

                  const basePriceInr = p.localPrice ? parseFloat(p.localPrice) : (p.priceInr ? parseFloat(p.priceInr) : (p.priceUSD ? parseFloat(p.priceUSD) * (liveRates?.INR || 86.45) : 499 + ((idx + 1) * 160)));
                  const mrpInr = p.mrpInr ? parseFloat(p.mrpInr) : Math.round(basePriceInr * 1.32);
                  const rawDisc = mrpInr > basePriceInr ? Math.max(0, ((mrpInr - basePriceInr) / mrpInr) * 100) : 0;

                  return (
                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                      <td style={{ padding: '12px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img src={convertGoogleDriveUrl((p.images && p.images[0]) || p.image || 'images/agro_spices_grains.png')} alt={title} style={{ width: '56px', height: '56px', objectFit: 'cover', borderRadius: '8px' }} />
                        <div>
                          <strong style={{ display: 'block', color: 'white', fontSize: '0.92rem' }}>{title}</strong>
                          <span style={{ fontSize: '0.78rem', color: '#facc15' }}>★★★★☆ (4.8 / 5)</span>
                        </div>
                      </td>
                      <td style={{ padding: '12px' }}>{getMainCategoryBadgeTitle(p)}</td>
                      <td style={{ padding: '12px' }}>
                        <div style={{ fontWeight: 900, color: '#4ade80', fontSize: '1rem' }}>{formattedPrice}</div>
                        {tradeMode === 'local' && (
                          <div style={{ fontSize: '0.72rem', color: '#94a3b8', textDecoration: 'line-through', marginTop: '2px' }}>
                            M.R.P: {convertPrice ? convertPrice(mrpInr, 'INR') : ('₹' + Math.round(mrpInr).toLocaleString('en-IN'))}
                          </div>
                        )}
                        {tradeMode === 'local' && rawDisc > 0 && (
                          <div style={{ fontSize: '0.72rem', color: '#f87171', fontWeight: 800, marginTop: '2px' }}>
                            ({Math.round(rawDisc)}% OFF)
                          </div>
                        )}
                      </td>
                      <td style={{ padding: '12px', fontSize: '0.8rem', color: '#cbd5e1' }}>
                        {tradeMode !== 'local' ? (
                          <div>HS Code: <b style={{ color: '#38bdf8' }}>{p.hsCode || '090931'}</b></div>
                        ) : (
                          <div style={{ color: '#a7f3d0', fontWeight: 600 }}>
                            {p.unit ? `Unit: 1 ${p.unit}` : 'Retail Pack'}
                            {p.localStock ? ` • Stock: ${p.localStock}` : ''}
                          </div>
                        )}
                        <div style={{ opacity: 0.85, fontSize: '0.75rem', marginTop: '2px' }}>
                          {(typeof p.specifications === 'object' && p.specifications?.[currentLang]) ||
                           (typeof p.spec === 'object' && p.spec?.[currentLang]) ||
                           (typeof p.specifications === 'string' && p.specifications) ||
                           (typeof p.spec === 'string' && p.spec) ||
                           (p.specifications?.en || (currentLang === 'gu' ? 'ઉચ્ચ ગુણવત્તા' : 'High Quality'))}
                        </div>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', alignItems: 'center', minWidth: '150px' }}>
                          {tradeMode !== 'local' && (
                            <>
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                width: '100%',
                                justifyContent: 'center',
                                color: '#2dd4bf',
                                borderColor: 'rgba(45, 212, 191, 0.4)',
                                background: 'rgba(20, 184, 166, 0.1)',
                                padding: '5px 10px',
                                fontSize: '0.74rem',
                                fontWeight: 800,
                                borderRadius: '8px',
                                whiteSpace: 'nowrap'
                              }}
                              onClick={() => {
                                if (setActiveSampleProduct) setActiveSampleProduct(p);
                                if (setIsSampleModalOpen) setIsSampleModalOpen(true);
                              }}
                              title="Request a Product Sample"
                            >
                              📦 {t.btn_request_sample || 'Request Sample'}
                            </button>
                            {p.enableCoa !== false && (
                              <button
                                type="button"
                                className="btn-secondary"
                                style={{
                                  width: '100%',
                                  justifyContent: 'center',
                                  color: '#a78bfa',
                                  borderColor: 'rgba(167, 139, 250, 0.45)',
                                  background: 'rgba(139, 92, 246, 0.1)',
                                  padding: '5px 10px',
                                  fontSize: '0.74rem',
                                  fontWeight: 800,
                                  borderRadius: '8px',
                                  whiteSpace: 'nowrap'
                                }}
                                onClick={() => {
                                  if (setSelectedCoaProduct) setSelectedCoaProduct(p);
                                  if (setActiveModal) setActiveModal('product_coa');
                                }}
                                title="View Technical Spec Sheet & Lab COA"
                              >
                                🧪 {t.btn_spec_coa || 'Spec & COA'}
                              </button>
                            )}
                            </>
                          )}
                          {(() => {
                            const isSelected = (selectedRfqProducts || []).some(sp => sp.id === p.id);
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  if (addToRfqCart) addToRfqCart(p, 1, tradeMode === 'local' ? (p.unit || 'pcs') : (p.unit || 'MT'), tradeMode === 'local' ? 'LOCAL' : 'EXPORT');
                                  else if (addRfqProduct) addRfqProduct(p);
                                  if (setIsRfqDrawerOpen) setIsRfqDrawerOpen(true);
                                }}
                                style={{
                                  width: '100%',
                                  background: isSelected
                                    ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)'
                                    : (tradeMode === 'local' ? '#ffd814' : 'linear-gradient(135deg, #14b8a6, #0d9488)'),
                                  color: (isSelected || tradeMode !== 'local') ? '#fff' : '#0F1111',
                                  border: tradeMode === 'local' ? '1px solid #fcd200' : 'none',
                                  padding: '7px 12px',
                                  borderRadius: '8px',
                                  fontWeight: 800,
                                  fontSize: '0.78rem',
                                  cursor: 'pointer',
                                  whiteSpace: 'nowrap'
                                }}
                                title={tradeMode === 'local' ? 'Add to Cart' : 'Export Quote Cart (RFQ)'}
                              >
                                {isSelected
                                  ? (currentLang === 'gu' ? `✔ કાર્ટમાં છે (${selectedRfqProducts.length})` : `✔ In Cart (${selectedRfqProducts.length})`)
                                  : (tradeMode === 'local'
                                      ? (currentLang === 'gu' ? '🛒 કાર્ટમાં ઉમેરો' : '🛒 Add to Cart')
                                      : (currentLang === 'gu' ? '🛒 એક્સપોર્ટ કોટ કાર્ટ (RFQ)' : '🛒 Export Quote Cart (RFQ)'))}
                              </button>
                            );
                          })()}

                          {tradeMode === 'local' ? (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                width: '100%',
                                justifyContent: 'center',
                                color: '#ffd814',
                                borderColor: 'rgba(255, 216, 20, 0.4)',
                                background: 'rgba(255, 216, 20, 0.1)',
                                padding: '6px 10px',
                                fontSize: '0.76rem',
                                fontWeight: 800,
                                borderRadius: '8px',
                                whiteSpace: 'nowrap',
                                cursor: 'pointer'
                              }}
                              onClick={() => {
                                if (addToRfqCart) addToRfqCart(p, 1, (p.unit || 'pcs'), 'LOCAL');
                                if (setIsRfqDrawerOpen) setIsRfqDrawerOpen(true);
                              }}
                              title="Instant Checkout / Buy Now"
                            >
                              ⚡ {currentLang === 'gu' ? 'અત્યારે ખરીદો' : 'Buy Now'}
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                width: '100%',
                                justifyContent: 'center',
                                color: '#38bdf8',
                                borderColor: 'rgba(56, 189, 248, 0.4)',
                                background: 'rgba(15, 23, 42, 0.8)',
                                padding: '6px 10px',
                                fontSize: '0.76rem',
                                fontWeight: 800,
                                borderRadius: '8px',
                                whiteSpace: 'nowrap'
                              }}
                              onClick={() => {
                                if (addRfqProduct) addRfqProduct(p);
                                else if (setSelectedRfqProduct) setSelectedRfqProduct(p);

                                const contactEl = document.querySelector('#contact');
                                if (contactEl) {
                                  contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                  setTimeout(() => {
                                    const inputEl = document.querySelector('#buyer-name-input');
                                    if (inputEl) inputEl.focus();
                                  }, 400);
                                }
                              }}
                              title="Request Official Quotation (RFQ)"
                            >
                              📄 {currentLang === 'gu' ? 'રિક્વેસ્ટ ઓફિશિયલ ક્વોટેશન (RFQ)' : 'Request Official Quotation (RFQ)'}
                            </button>
                          )}

                          {p.catalogPdf && (
                            <button
                              type="button"
                              className="btn-secondary"
                              style={{
                                width: '100%',
                                justifyContent: 'center',
                                color: '#0284c7',
                                borderColor: 'rgba(2, 132, 199, 0.4)',
                                background: 'rgba(2, 132, 199, 0.1)',
                                padding: '5px 8px',
                                fontSize: '0.72rem',
                                fontWeight: 800,
                                borderRadius: '6px',
                                whiteSpace: 'nowrap',
                                marginTop: '4px',
                                cursor: 'pointer'
                              }}
                              onClick={() => {
                                window.open(convertGoogleDriveUrl(p.catalogPdf), '_blank');
                              }}
                              title="View Product Catalog PDF"
                            >
                              📑 {currentLang === 'gu' ? 'કેટલોગ PDF' : 'Catalog PDF'}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className={`products-grid ${productViewMode === 'list' ? 'view-list' : ''}`}>
          {filtered.length === 0 ? (
            <div className="glass-card" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '60px 24px' }}>
              <div style={{ fontSize: '3.5rem', marginBottom: '16px' }}>🏢</div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text-main)' }}>
                {currentLang === 'gu'
                  ? `${activeCompany?.name || 'આ કંપની'} માટે હાલ કોઈ પ્રોડક્ટ ઉમેરાયેલ નથી`
                  : `No Products Added for ${activeCompany?.name || 'this Company'} Yet`}
              </h3>
              <p style={{ fontSize: '0.92rem', color: 'var(--text-sub)', maxWidth: '580px', margin: '10px auto 26px auto', lineHeight: '1.6' }}>
                {currentLang === 'gu'
                  ? `દરેક કંપની નો પોતાનો અલગ પ્રોડક્ટ કેટલોગ છે. ${activeCompany?.name} માટે મેઈન પ્રોડક્ટ્સ અને પેટા પ્રોડક્ટ્સ ઉમેરવા માટે એડમિન લોગીન કરીને નીચેના બટન પર ક્લિક કરો.`
                  : `Each sister company profile maintains its own unique product catalog. Click below to add Main Categories and Sub-Products specifically for ${activeCompany?.name}.`}
              </p>

              {(isAdminLoggedIn || currentMerchant) ? (
                <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', flexWrap: 'wrap' }}>
                  {isAdminLoggedIn && (
                    <button
                      type="button"
                      className="btn-primary"
                      style={{ background: 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)', padding: '10px 22px', fontSize: '0.9rem' }}
                      onClick={() => {
                        verifyAdminAccess(() => {
                          setEditingProductId(null);
                          setActiveModal('product_main');
                        });
                      }}
                    >
                      🏷️ + {currentLang === 'gu' ? 'મેઈન પ્રોડક્ટ (કેટેગરી) ઉમેરો' : 'Add Main Category'}
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn-primary"
                    style={{ background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', padding: '10px 22px', fontSize: '0.9rem' }}
                    onClick={() => {
                      setEditingProductId(null);
                      setActiveModal('product_sub');
                    }}
                  >
                    📦 + {currentLang === 'gu' ? 'પેટા પ્રોડક્ટ (Sub-Product) ઉમેરો' : 'Add Sub-Product'}
                  </button>
                </div>
              ) : (
                <div style={{
                  display: 'inline-block',
                  background: 'rgba(245, 158, 11, 0.15)',
                  border: '1px solid rgba(245, 158, 11, 0.3)',
                  color: '#f59e0b',
                  padding: '8px 16px',
                  borderRadius: 'var(--radius-pill)',
                  fontSize: '0.85rem',
                  fontWeight: 700
                }}>
                  🔐 {currentLang === 'gu' ? 'પ્રોડક્ટ ઉમેરવા માટે એડમિન અથવા સેલર લોગીન કરો.' : 'Log in as Admin or Seller to add products for this company.'}
                </div>
              )}
            </div>
          ) : (
            filtered.map((p, idx) => {
              const enTitle = (p.names && typeof p.names === 'object') ? (p.names['en'] || p.name || '') : (p.name || '');
              const langTitle = (p.names && typeof p.names === 'object') ? (p.names[currentLang] || '') : '';
              const title = (langTitle && currentLang !== 'en' && !langTitle.includes('વુઅલિચય') && !langTitle.includes('પરેમિયમ'))
                ? langTitle
                : autoTranslateText(enTitle || langTitle, currentLang);

              const enSpec = (typeof p.spec === 'object') ? (p.spec['en'] || '') : (typeof p.specifications === 'object' ? p.specifications['en'] : p.spec || '');
              const langSpec = (typeof p.spec === 'object') ? (p.spec[currentLang] || '') : '';
              const specText = (langSpec && currentLang !== 'en' && !langSpec.includes('વુઅલિચય') && !langSpec.includes('પરેમિયમ'))
                ? langSpec
                : autoTranslateText(enSpec || langSpec || 'High Quality Premium Product', currentLang);

              let rawImgs = (p.images && p.images.length > 0) ? [...p.images] : [p.image || 'images/agro_spices_grains.png'];
              rawImgs = rawImgs.filter(Boolean);
              if (rawImgs.length === 0) {
                rawImgs = ['images/agro_spices_grains.png'];
              }
              const imgs = rawImgs.map(convertGoogleDriveUrl);
              const activeIdx = (carouselIndices[p.id] || 0) % imgs.length;

              {/* LOCAL TRADE B2C E-COMMERCE CARD DESIGN (Matching Screenshots 3 & 4) */}
              if (tradeMode === 'local') {
                const basePriceInr = p.localPrice || (p.priceInr ? parseFloat(p.priceInr) : 499 + ((idx + 1) * 160));
                const mrpInr = p.mrpInr || Math.round(basePriceInr * 1.32);
                const rawDisc = Math.max(0, ((mrpInr - basePriceInr) / mrpInr) * 100);
                const badgeMatch = (p.couponBadge && typeof p.couponBadge === 'string') ? p.couponBadge.match(/(\d+)\s*%/) : null;
                const displayDiscountPct = badgeMatch ? parseInt(badgeMatch[1], 10) : (rawDisc > 0 ? Math.round(rawDisc) : 0);
                const couponPay = Math.round(basePriceInr * 0.94);
                const rating = (4.3 + (idx % 6) * 0.1).toFixed(1);
                const reviews = (150 + idx * 132).toLocaleString();

                const currSymbolMap = {
                  INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'د.إ ', CAD: 'C$', AUD: 'A$',
                  JPY: '¥', CHF: 'CHF ', SGD: 'S$', NZD: 'NZ$', HKD: 'HK$', SAR: 'SR ',
                  QAR: 'QR ', KWD: 'KD ', OMR: 'OMR ', BHD: 'BD ', CNY: '¥', RUB: '₽', BRL: 'R$',
                  MXN: 'Mex$', ZAR: 'R ', SEK: 'kr ', NOK: 'kr ', DKK: 'kr ', PLN: 'zł ',
                  TRY: '₺', THB: '฿', IDR: 'Rp ', MYR: 'RM ', PHP: '₱', EGP: 'E£ '
                };
                const itemCurrency = p.currency || 'INR';
                const currSym = currSymbolMap[itemCurrency] || (itemCurrency + ' ');
                const itemUnit = p.unit || 'pcs';

                return (
                  <div key={p.id} id={`prod-card-${p.id}`} className="local-b2c-card" style={{
                    background: '#ffffff',
                    borderRadius: '16px',
                    overflow: 'hidden',
                    boxShadow: '0 8px 24px rgba(0,0,0,0.14)',
                    display: 'flex',
                    flexDirection: 'column',
                    position: 'relative',
                    border: '1px solid rgba(229, 231, 235, 0.8)',
                    transition: 'all 0.25s ease'
                  }}>
                    {/* Top Rank Ribbon Badge (#1, #2, #3...) matching Screenshot 3 & 4 */}
                    <div style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      zIndex: 10,
                      background: 'linear-gradient(135deg, #e67e22, #d35400)',
                      color: '#ffffff',
                      fontSize: '0.74rem',
                      fontWeight: 900,
                      padding: '4px 14px 4px 10px',
                      clipPath: 'polygon(0 0, 100% 0, 85% 100%, 0 100%)',
                      boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                    }}>
                      #{idx + 1}
                    </div>

                    {/* Top Bestseller Badge */}
                    {(idx < 3 || p.isBestseller) && (
                      <div style={{
                        position: 'absolute',
                        top: '8px',
                        right: '8px',
                        zIndex: 10,
                        background: '#c45500',
                        color: '#ffffff',
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        padding: '2px 8px',
                        borderRadius: '4px',
                        textTransform: 'uppercase'
                      }}>
                        Best seller
                      </div>
                    )}

                    {/* Image Container with Watch Badge Overlay & Left/Right Photo Carousel Buttons */}
                    <div
                      style={{
                        background: '#ffffff',
                        padding: '20px 16px 14px 16px',
                        height: '210px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                        cursor: 'pointer',
                        borderBottom: '1px solid #f3f4f6'
                      }}
                      onClick={() => openImagePreview && openImagePreview({
                        url: imgs[activeIdx],
                        title,
                        hsCode: p.hsCode,
                        category: getMainCategoryBadgeTitle(p),
                        allImages: imgs,
                        activeIndex: activeIdx,
                        productObj: p
                      })}
                    >
                      <img
                        src={imgs[activeIdx]}
                        alt={title}
                        referrerPolicy="no-referrer"
                        style={{ maxHeight: '175px', maxWidth: '100%', objectFit: 'contain', transition: 'transform 0.3s ease' }}
                        onError={(e) => handleProductImageFallback(e, p)}
                      />

                      {/* Left & Right Photo Carousel Scroll Buttons for Local B2C Card */}
                      {imgs.length > 1 && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCarouselMove(p.id, 'prev', imgs.length);
                            }}
                            style={{
                              position: 'absolute',
                              left: '8px',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              zIndex: 15,
                              background: 'rgba(15, 23, 42, 0.75)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.4)',
                              borderRadius: '50%',
                              width: '32px',
                              height: '32px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              fontSize: '1.2rem',
                              fontWeight: 900,
                              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                              transition: 'all 0.2s ease'
                            }}
                            title="Previous Photo"
                          >
                            ‹
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCarouselMove(p.id, 'next', imgs.length);
                            }}
                            style={{
                              position: 'absolute',
                              right: '8px',
                              top: '50%',
                              transform: 'translateY(-50%)',
                              zIndex: 15,
                              background: 'rgba(15, 23, 42, 0.75)',
                              color: '#ffffff',
                              border: '1px solid rgba(255, 255, 255, 0.4)',
                              borderRadius: '50%',
                              width: '32px',
                              height: '32px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer',
                              fontSize: '1.2rem',
                              fontWeight: 900,
                              boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                              transition: 'all 0.2s ease'
                            }}
                            title="Next Photo"
                          >
                            ›
                          </button>

                          {/* Dots Indicator */}
                          <div style={{
                            position: 'absolute',
                            bottom: '8px',
                            left: '50%',
                            transform: 'translateX(-50%)',
                            display: 'flex',
                            gap: '4px',
                            zIndex: 15,
                            background: 'rgba(0,0,0,0.45)',
                            padding: '2px 8px',
                            borderRadius: '10px'
                          }}>
                            {imgs.map((_, i) => (
                              <span
                                key={i}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setCarouselIndices(prev => ({ ...prev, [p.id]: i }));
                                }}
                                style={{
                                  width: i === activeIdx ? '10px' : '5px',
                                  height: '5px',
                                  borderRadius: '3px',
                                  background: i === activeIdx ? '#2dd4bf' : 'rgba(255,255,255,0.6)',
                                  cursor: 'pointer',
                                  transition: 'all 0.2s ease'
                                }}
                              />
                            ))}
                          </div>
                        </>
                      )}

                      {/* Watch Badge Overlay matching Screenshot 3 */}
                      <div style={{
                        position: 'absolute',
                        bottom: '8px',
                        right: '8px',
                        background: 'rgba(255,255,255,0.92)',
                        border: '1px solid #d5d9d9',
                        borderRadius: '20px',
                        padding: '2px 8px',
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        color: '#0F1111',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                      }}>
                        <span style={{ fontSize: '0.6rem', color: '#0086ff' }}>▶</span> Watch
                      </div>
                    </div>

                    {/* Product Content Body */}
                    <div style={{ padding: '14px 16px 16px 16px', display: 'flex', flexDirection: 'column', flex: 1, background: '#ffffff', color: '#0F1111' }}>
                      {/* Title */}
                      <h4 style={{
                        fontSize: '0.86rem',
                        fontWeight: 700,
                        color: '#007185',
                        margin: '0 0 6px 0',
                        lineHeight: 1.35,
                        height: '2.7em',
                        overflow: 'hidden',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        cursor: 'pointer'
                      }}>
                        {title}
                      </h4>

                      {/* Ratings & Reviews Stars Bar */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        <div style={{ color: '#de7921', fontSize: '0.78rem', fontWeight: 800 }}>
                          ★★★★☆ <span style={{ color: '#007185', fontWeight: 700, marginLeft: '2px' }}>{rating}</span>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#565959' }}>
                          ({reviews})
                        </span>
                        <span style={{
                          fontSize: '0.65rem',
                          background: '#e7f4e8',
                          color: '#007600',
                          border: '1px solid #c2e2c5',
                          padding: '1px 6px',
                          borderRadius: '4px',
                          fontWeight: 700
                        }}>
                          🟢 100% Natural
                        </span>
                      </div>

                      {/* Price Section with Exact Currency & Selected Unit */}
                      <div style={{ margin: '4px 0 8px 0' }}>
                        <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px', flexWrap: 'wrap' }}>
                          <span style={{ fontSize: '1.25rem', fontWeight: 900, color: '#0F1111' }}>
                            {currSym}{basePriceInr.toLocaleString()}
                          </span>
                          <span style={{ fontSize: '0.76rem', color: '#565959', fontWeight: 800 }}>
                            / 1 {itemUnit}
                          </span>
                          <span style={{ fontSize: '0.74rem', color: '#565959', textDecoration: 'line-through' }}>
                            M.R.P.: {currSym}{mrpInr.toLocaleString()}
                          </span>
                          {displayDiscountPct > 0 && (
                            <span style={{ fontSize: '0.76rem', color: '#CC0C39', fontWeight: 800 }}>
                              ({displayDiscountPct}% off)
                            </span>
                          )}
                        </div>

                        {/* GST & Stock Badges */}
                        <div style={{ display: 'flex', gap: '6px', marginTop: '4px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {/* Offer Badge */}
                          {p.couponBadge ? (
                            <div style={{ fontSize: '0.7rem', color: '#007600', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 6px', borderRadius: '4px', fontWeight: 800, display: 'inline-block' }}>
                              🏷️ {p.couponBadge}
                            </div>
                          ) : (
                            <div style={{ fontSize: '0.7rem', color: '#007600', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '2px 6px', borderRadius: '4px', fontWeight: 700, display: 'inline-block' }}>
                              <span style={{ background: '#007600', color: 'white', padding: '0 4px', borderRadius: '2px', marginRight: '4px', fontSize: '0.62rem' }}>You pay</span>
                              {currSym}{couponPay.toLocaleString()} with coupon
                            </div>
                          )}

                          {/* GST Rate */}
                          {p.localGstRate && (
                            <span style={{ fontSize: '0.68rem', color: '#0284c7', background: '#e0f2fe', border: '1px solid #bae6fd', padding: '1px 6px', borderRadius: '4px', fontWeight: 800 }}>
                              + {p.localGstRate}% GST
                            </span>
                          )}

                          {/* Stock Quantity */}
                          {p.localStock && (
                            <span style={{ fontSize: '0.68rem', color: '#16a34a', background: '#f0fdf4', border: '1px solid #bbf7d0', padding: '1px 6px', borderRadius: '4px', fontWeight: 700 }}>
                              Stock: {p.localStock} {itemUnit}
                            </span>
                          )}
                        </div>

                        {/* Delivery & Packing Charge Tag */}
                        <div style={{ fontSize: '0.72rem', color: '#0F1111', marginTop: '6px', fontWeight: 600, display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                          {parseFloat(p.courierCharge) > 0 ? (
                            <span style={{ color: '#0284c7', fontWeight: 800 }}>🚚 Courier: {currSym}{p.courierCharge}</span>
                          ) : (
                            <span style={{ color: '#007600', fontWeight: 800 }}>🚚 FREE delivery</span>
                          )}

                          {parseFloat(p.packingCharge) > 0 ? (
                            <span style={{ color: '#d97706', fontWeight: 800 }}>📦 Packing: {currSym}{p.packingCharge}</span>
                          ) : (
                            <span style={{ color: '#059669', fontWeight: 700 }}>📦 FREE Packing</span>
                          )}
                          <span>• <b>Est. Delivery: 2-3 Days</b></span>
                        </div>
                      </div>

                      {/* Amazon/Flipkart Style Yellow "Add to Cart" Button */}
                      <div style={{ marginTop: 'auto', paddingTop: '8px' }}>
                        <button
                          type="button"
                          onClick={() => {
                            addToRfqCart(p, 1, 'pcs', 'LOCAL');
                            setIsRfqDrawerOpen(true);
                          }}
                          style={{
                            width: '100%',
                            background: '#ffd814',
                            border: '1px solid #fcd200',
                            borderRadius: '20px',
                            color: '#0F1111',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            padding: '8px 16px',
                            cursor: 'pointer',
                            boxShadow: '0 2px 5px rgba(213, 217, 217, 0.5)',
                            transition: 'background 0.2s ease'
                          }}
                          onMouseOver={(e) => e.target.style.background = '#f7ca00'}
                          onMouseOut={(e) => e.target.style.background = '#ffd814'}
                        >
                          {currentLang === 'gu' ? '🛒 અત્યારે ખરીદો / કાર્ટમાં ઉમેરો' : 'Add to cart'}
                        </button>

                        {p.catalogPdf && (
                          <button
                            type="button"
                            style={{
                              width: '100%',
                              background: 'rgba(2, 132, 199, 0.08)',
                              border: '1px solid rgba(2, 132, 199, 0.35)',
                              borderRadius: '20px',
                              color: '#0284c7',
                              fontSize: '0.78rem',
                              fontWeight: 800,
                              padding: '7px 14px',
                              cursor: 'pointer',
                              marginTop: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '6px'
                            }}
                            onClick={() => {
                              window.open(convertGoogleDriveUrl(p.catalogPdf), '_blank');
                            }}
                            title={currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ PDF ખોલો' : 'View Product Catalog PDF'}
                          >
                            📑 {currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ (PDF Brochure)' : 'Product Catalog (PDF)'}
                          </button>
                        )}

                        {/* ADMIN EDIT & DELETE CONTROLS (VISIBLE ONLY WHEN LOGGED IN AS ADMIN) */}
                        {isAdminLoggedIn && (
                          <div style={{
                            marginTop: '10px',
                            paddingTop: '8px',
                            borderTop: '1px dashed #e5e7eb',
                            display: 'grid',
                            gridTemplateColumns: '1fr 1fr',
                            gap: '8px'
                          }}>
                            <button
                              type="button"
                              onClick={() => {
                                verifyAdminAccess(() => {
                                  setEditingProductId(p.id);
                                  setActiveModal(p.isSub ? 'product_sub' : 'product_main');
                                });
                              }}
                              style={{
                                background: 'rgba(245, 158, 11, 0.12)',
                                color: '#d97706',
                                border: '1px solid rgba(245, 158, 11, 0.4)',
                                borderRadius: '8px',
                                padding: '6px 10px',
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px'
                              }}
                              title="Edit Sub-Product Details"
                            >
                              ✏️ {currentLang === 'gu' ? 'એડિટ પ્રોડક્ટ' : 'Edit Product'}
                            </button>

                            <button
                              type="button"
                              onClick={() => deleteProduct && deleteProduct(p.id, p.category, title, !p.isSub)}
                              style={{
                                background: 'rgba(239, 68, 68, 0.12)',
                                color: '#dc2626',
                                border: '1px solid rgba(239, 68, 68, 0.4)',
                                borderRadius: '8px',
                                padding: '6px 10px',
                                fontSize: '0.78rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '4px'
                              }}
                              title="Delete Product from Catalog"
                            >
                              🗑️ {currentLang === 'gu' ? 'ડિલીટ' : 'Delete'}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={p.id} id={`prod-card-${p.id}`} className="glass-card product-card" style={{ position: 'relative' }}>
                  <div
                    className="product-img-wrapper"
                    style={{ cursor: 'zoom-in', position: 'relative' }}
                    onClick={() => openImagePreview && openImagePreview({
                      url: imgs[activeIdx],
                      title,
                      hsCode: p.hsCode,
                      category: getMainCategoryBadgeTitle(p),
                      allImages: imgs,
                      activeIndex: activeIdx,
                      productObj: p
                    })}
                    title={currentLang === 'gu' ? '🔍 ઓરિજિનલ ફુલ ફોટો જોવા માટે ક્લિક કરો' : '🔍 Click to view Original Full HD Photo'}
                  >
                    <img
                      src={imgs[activeIdx]}
                      alt={title}
                      className="product-img"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleProductImageFallback(e, p)}
                    />
                    <div className="product-img-zoom-overlay">
                      <span>🔍 {currentLang === 'gu' ? 'ઓરિજિનલ ફુલ ફોટો જુઓ' : 'Full HD Photo'}</span>
                    </div>
                    <span className="product-badge">
                      {getMainCategoryBadgeTitle(p)}
                    </span>
                    {p.hsCode && (
                      <span className="product-hs">
                        HS: {p.hsCode}
                      </span>
                    )}
                    {p.catalogPdf && (
                      <span
                        className="product-pdf-tag"
                        style={{
                          position: 'absolute',
                          top: '10px',
                          right: '10px',
                          background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                          color: '#ffffff',
                          fontSize: '0.72rem',
                          fontWeight: 900,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          boxShadow: '0 2px 8px rgba(239, 68, 68, 0.45)',
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          zIndex: 15
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          window.open(convertGoogleDriveUrl(p.catalogPdf), '_blank');
                        }}
                        title={currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ (PDF Brochure) ડાઉનલોડ / જુઓ' : 'Download / View Product Catalog PDF'}
                      >
                        📑 PDF
                      </span>
                    )}

                    {/* Carousel controls */}
                    {imgs.length > 1 && (
                      <>
                        <button
                          type="button"
                          className="carousel-btn carousel-prev"
                          onClick={(e) => { e.stopPropagation(); handleCarouselMove(p.id, 'prev', imgs.length); }}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          className="carousel-btn carousel-next"
                          onClick={(e) => { e.stopPropagation(); handleCarouselMove(p.id, 'next', imgs.length); }}
                        >
                          ›
                        </button>

                        <div className="carousel-dots">
                          {imgs.map((_, i) => (
                            <span
                              key={i}
                              className={`carousel-dot ${i === activeIdx ? 'active' : ''}`}
                              onClick={(e) => { e.stopPropagation(); setCarouselIndices(prev => ({ ...prev, [p.id]: i })); }}
                            />
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  <div className="product-content">
                    {p.isSub ? (
                      <span
                        className="sub-product-tag"
                        style={{
                          background: 'rgba(20, 184, 166, 0.15)',
                          color: 'var(--primary-teal-glow)',
                          borderColor: 'rgba(45, 212, 191, 0.3)'
                        }}
                      >
                        📦 {currentLang === 'gu' ? 'એક્સપોર્ટ આઈટમ (Export Item)' : 'Export Item'}
                      </span>
                    ) : (
                      <span
                        className="sub-product-tag"
                        style={{
                          background: 'rgba(245, 158, 11, 0.15)',
                          color: '#f59e0b',
                          borderColor: 'rgba(245, 158, 11, 0.3)'
                        }}
                      >
                        🏷️ Main Category
                      </span>
                    )}

                    <h3 className="product-title">{title}</h3>
                    <p className="product-spec">{specText}</p>

                    {p.isSub && (
                      <div className="product-meta">
                        <div>
                          <strong>{t.meta_packaging || (currentLang === 'gu' ? '📦 પેકેજિંગ:' : (currentLang === 'hi' ? '📦 पैकेजिंग:' : (currentLang === 'fr' ? '📦 Emballage:' : '📦 Packaging:')))}</strong>{' '}
                          {autoTranslateText(p.packaging || 'Standard Export Packaging', currentLang)}
                        </div>
                        <div>
                          <strong>{t.meta_moq || (currentLang === 'gu' ? '⚡ ન્યૂનતમ ઓર્ડર (MOQ):' : (currentLang === 'hi' ? '⚡ न्यूनतम ऑर्डर (MOQ):' : (currentLang === 'fr' ? '⚡ Quantité Minimale (MOQ):' : '⚡ MOQ:')))}</strong>{' '}
                          {p.moq ? p.moq.replace(/\/ (\d+)\s*(20ft|40ft)/gi, '/ $1 x $2') : '100 Pcs (નંગ)'}
                        </div>
                        <div>
                          <strong>{t.meta_hscode || (currentLang === 'gu' ? '🌐 એચ.એસ. કોડ:' : (currentLang === 'hi' ? '🌐 एचएस कोड:' : (currentLang === 'fr' ? '🌐 Code SH:' : '🌐 HS Code:')))}</strong>{' '}
                          {p.hsCode || 'N/A'}
                        </div>
                      </div>
                    )}

                    {p.merchantName && (
                      <div style={{ marginTop: '6px', background: 'rgba(234, 179, 8, 0.12)', padding: '4px 8px', borderRadius: '6px', border: '1px solid rgba(234, 179, 8, 0.3)', fontSize: '0.76rem', color: '#facc15', fontWeight: 800 }}>
                        🏬 Supplier: {p.merchantName} <span style={{ color: '#4ade80' }}>⭐ Verified Exporter</span>
                      </div>
                    )}

                    {(!p.isSub && (isAdminLoggedIn || currentMerchant)) && (
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          marginBottom: '10px',
                          fontSize: '0.82rem',
                          background: 'rgba(16, 185, 129, 0.12)',
                          color: '#4ade80',
                          borderColor: 'rgba(34, 197, 94, 0.3)'
                        }}
                        onClick={() => {
                          setEditingProductId(null);
                          setActiveModal('product_sub');
                        }}
                      >
                        📦 + Add Sub-Product under this Category
                      </button>
                    )}

                    {/* PRODUCT CARD FOOTER ACTION BUTTONS (2-LINE GRID: 2 BUTTONS ON ROW 1, 1 HALF-LENGTH BUTTON ON ROW 2) */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px', marginTop: 'auto', paddingTop: '10px' }}>

                      {(() => {
                        const isSelected = (selectedRfqProducts || []).some(sp => sp.id === p.id);

                        return (
                          <button
                            type="button"
                            className="btn-primary"
                            style={{
                              width: '100%',
                              justifyContent: 'center',
                              fontSize: '0.74rem',
                              fontWeight: 800,
                              padding: '7px 4px',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              lineHeight: '1.2',
                              background: isSelected ? 'linear-gradient(135deg, #10b981 0%, #059669 100%)' : undefined
                            }}
                            onClick={() => {
                              if (addToRfqCart) addToRfqCart(p);
                              else if (addRfqProduct) addRfqProduct(p);
                              if (setIsRfqDrawerOpen) setIsRfqDrawerOpen(true);
                            }}
                            title={isSelected
                              ? (currentLang === 'gu' ? `✔ એક્સપોર્ટ કોટ કાર્ટ (${selectedRfqProducts.length})` : `✔ Export Quote Cart (${selectedRfqProducts.length})`)
                              : (currentLang === 'gu' ? '🛒 એક્સપોર્ટ કોટ કાર્ટ (RFQ)' : '🛒 Export Quote Cart (RFQ)')}
                          >
                            {isSelected ? ('✔ ' + (t.nav_cart_local || 'Cart') + ' (' + selectedRfqProducts.length + ')') : (t.btn_rfq_cart || '🛒 Quote Cart (RFQ)')}
                          </button>
                        );
                      })()}

                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          color: '#38bdf8',
                          borderColor: 'rgba(56, 189, 248, 0.4)',
                          padding: '7px 4px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: '1.2'
                        }}
                        onClick={() => {
                          if (addRfqProduct) addRfqProduct(p);
                          else if (setSelectedRfqProduct) setSelectedRfqProduct(p);

                          const contactEl = document.querySelector('#contact');
                          if (contactEl) {
                            contactEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            setTimeout(() => {
                              const inputEl = document.querySelector('#buyer-name-input');
                              if (inputEl) inputEl.focus();
                            }, 400);
                          }
                        }}
                        title={currentLang === 'gu' ? 'રિક્વેસ્ટ ઓફિશિયલ ક્વોટેશન (RFQ)' : 'Request Official Quotation (RFQ)'}
                      >
                        📄 {t.btn_official_rfq || 'Official RFQ'}
                      </button>

                      <button
                        type="button"
                        className="btn-secondary"
                        style={{
                          width: '100%',
                          justifyContent: 'center',
                          color: '#2dd4bf',
                          borderColor: 'rgba(45, 212, 191, 0.45)',
                          background: 'rgba(20, 184, 166, 0.1)',
                          padding: '7px 4px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          gridColumn: p.enableCoa === false ? '1 / -1' : 'auto',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          lineHeight: '1.2',
                          boxShadow: '0 2px 8px rgba(20, 184, 166, 0.15)'
                        }}
                        onClick={() => {
                          if (setActiveSampleProduct) setActiveSampleProduct(p);
                          if (setIsSampleModalOpen) setIsSampleModalOpen(true);
                        }}
                        title={currentLang === 'gu' ? 'સેમ્પલ મંગાવો (Request B2B Sample)' : 'Request a Product Sample'}
                      >
                        📦 {t.btn_request_sample || 'Request Sample'}
                      </button>

                      {p.enableCoa !== false && (
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            color: '#a78bfa',
                            borderColor: 'rgba(167, 139, 250, 0.45)',
                            background: 'rgba(139, 92, 246, 0.1)',
                            padding: '7px 4px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: '1.2',
                            boxShadow: '0 2px 8px rgba(139, 92, 246, 0.15)'
                          }}
                          onClick={() => {
                            if (setSelectedCoaProduct) setSelectedCoaProduct(p);
                            if (setActiveModal) setActiveModal('product_coa');
                          }}
                          title={currentLang === 'gu' ? 'લેબ રિપોર્ટ & ટેકનિકલ સ્પેક શીટ (Lab COA & Spec Sheet)' : 'View Technical Spec Sheet & Lab Analysis Report (COA)'}
                        >
                          🧪 {t.btn_spec_coa || 'Spec & COA'}
                        </button>
                      )}

                      {p.catalogPdf && (
                        <button
                          type="button"
                          className="btn-secondary product-catalog-pdf-btn"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            color: '#0284c7',
                            borderColor: 'rgba(2, 132, 199, 0.45)',
                            background: 'rgba(2, 132, 199, 0.1)',
                            padding: '7px 4px',
                            fontSize: '0.74rem',
                            fontWeight: 800,
                            gridColumn: '1 / -1',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            lineHeight: '1.2',
                            boxShadow: '0 2px 8px rgba(2, 132, 199, 0.15)',
                            cursor: 'pointer'
                          }}
                          onClick={() => {
                            window.open(convertGoogleDriveUrl(p.catalogPdf), '_blank');
                          }}
                          title={currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ (PDF Brochure) ડાઉનલોડ / જુઓ' : 'Download / View Product Catalog PDF'}
                        >
                          📑 {currentLang === 'gu' ? 'પ્રોડક્ટ કેટલોગ (PDF Brochure)' : (currentLang === 'hi' ? 'उत्पाद कैटलॉग (PDF)' : 'Product Catalog (PDF)')}
                        </button>
                      )}

                      {/* Admin Action Controls (Spanning full width when Admin is logged in) */}
                      {isAdminLoggedIn && (
                        <div style={{ gridColumn: '1 / -1', display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px', paddingTop: '6px', borderTop: '1px dashed rgba(255,255,255,0.1)' }}>
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{
                              flex: 1,
                              justifyContent: 'center',
                              color: '#facc15',
                              borderColor: 'rgba(250, 204, 21, 0.4)',
                              background: 'rgba(250, 204, 21, 0.1)',
                              padding: '6px 10px',
                              fontSize: '0.78rem',
                              fontWeight: 800
                            }}
                            onClick={() => {
                              verifyAdminAccess(() => {
                                setEditingProductId(p.id);
                                setActiveModal(p.isSub ? 'product_sub' : 'product_main');
                              });
                            }}
                            title={`Edit ${p.isSub ? 'Sub-Product' : 'Main Category'} "${title}"`}
                          >
                            ✏️ Edit Product
                          </button>

                          <button
                            type="button"
                            className="btn-secondary"
                            style={{
                              color: '#f87171',
                              borderColor: 'rgba(239, 68, 68, 0.4)',
                              background: 'rgba(239, 68, 68, 0.1)',
                              padding: '6px 12px',
                              fontSize: '0.78rem',
                              fontWeight: 700
                            }}
                            onClick={() => deleteProduct(p.id, p.category, title, !p.isSub)}
                            title={`Delete "${title}"`}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
        )}
      </div>
    </section>
  );
}
