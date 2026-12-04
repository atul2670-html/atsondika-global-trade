import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  GSP_PROVIDER_OPTIONS,
  DEFAULT_GST_GATEWAYS_CONFIG,
  callGstRelay,
  lookupGstByHsn
} from '../utils/gstHsnHelpers';

export default function GstGatewayModal() {
  const {
    activeModal,
    setActiveModal,
    gstGatewaysConfig,
    saveGstGatewaysConfig,
    showLiveToast
  } = useApp();

  const [cfg, setCfg] = useState(() => ({
    ...DEFAULT_GST_GATEWAYS_CONFIG,
    ...(gstGatewaysConfig || {}),
    customOverrides: { ...(gstGatewaysConfig?.customOverrides || {}) }
  }));

  const [testHsnInput, setTestHsnInput] = useState('52081110');
  const [testHsnResult, setTestHsnResult] = useState(null);
  const [gspTestStatus, setGspTestStatus] = useState('');
  const [overrideHsnInput, setOverrideHsnInput] = useState('');
  const [overrideRateInput, setOverrideRateInput] = useState('18');
  const [overrideDescInput, setOverrideDescInput] = useState('');

  useEffect(() => {
    if (activeModal === 'admin_gst_gateways' && gstGatewaysConfig) {
      setCfg({
        ...DEFAULT_GST_GATEWAYS_CONFIG,
        ...gstGatewaysConfig,
        customOverrides: { ...(gstGatewaysConfig.customOverrides || {}) }
      });
      setGspTestStatus('');
    }
  }, [activeModal, gstGatewaysConfig]);

  useEffect(() => {
    if (activeModal !== 'admin_gst_gateways') return;
    const clean = String(testHsnInput || '').replace(/\D/g, '');
    if (clean.length < 2) {
      setTestHsnResult(null);
      return;
    }
    let cancelled = false;
    lookupGstByHsn(clean, cfg).then(res => {
      if (!cancelled) setTestHsnResult(res);
    });
    return () => { cancelled = true; };
  }, [activeModal, testHsnInput, cfg]);

  if (activeModal !== 'admin_gst_gateways') return null;

  const selectedProviderObj = GSP_PROVIDER_OPTIONS.find(p => p.id === cfg.provider) || GSP_PROVIDER_OPTIONS[0];
  const requiresCredentials = selectedProviderObj.requiresKey;

  const toggleStatus = () => {
    const nextStatus = cfg.status === 'active' ? 'disabled' : 'active';
    const nextCfg = { ...cfg, status: nextStatus };
    setCfg(nextCfg);
    if (saveGstGatewaysConfig) saveGstGatewaysConfig(nextCfg);
  };

  const handleSave = () => {
    if (saveGstGatewaysConfig) saveGstGatewaysConfig(cfg);
    setActiveModal('admin_control');
  };

  const handleTestGsp = async () => {
    setGspTestStatus('⏳ Testing connection...');
    const res = await callGstRelay({ action: 'test', accountConfig: cfg });
    setGspTestStatus(res.success ? `✅ ${res.message}` : `⚠️ ${res.message}`);
    if (showLiveToast) showLiveToast(res.message, res.success ? 'success' : 'error');
  };

  const handleAddOverride = () => {
    const cleanCode = String(overrideHsnInput || '').replace(/\D/g, '');
    if (cleanCode.length < 2) {
      if (showLiveToast) showLiveToast('⚠️ Enter at least 2 digits of HSN Code for override.', 'error');
      return;
    }
    const nextCfg = {
      ...cfg,
      customOverrides: {
        ...(cfg.customOverrides || {}),
        [cleanCode]: {
          rate: parseFloat(overrideRateInput) || 0,
          desc: overrideDescInput.trim() || `Custom Admin Rule for HSN ${cleanCode}`
        }
      }
    };
    setCfg(nextCfg);
    if (saveGstGatewaysConfig) saveGstGatewaysConfig(nextCfg);
    setOverrideHsnInput('');
    setOverrideDescInput('');
  };

  const handleRemoveOverride = (code) => {
    const nextOverrides = { ...(cfg.customOverrides || {}) };
    delete nextOverrides[code];
    const nextCfg = { ...cfg, customOverrides: nextOverrides };
    setCfg(nextCfg);
    if (saveGstGatewaysConfig) saveGstGatewaysConfig(nextCfg);
  };

  const overrideEntries = Object.entries(cfg.customOverrides || {});

  return (
    <div className="modal-backdrop show" style={{ zIndex: 99999 }}>
      <div
        className="glass-card modal-card admin-pg-modal"
        style={{ maxWidth: '780px', width: '96vw', maxHeight: '92vh', overflowY: 'auto', borderRadius: '24px', position: 'relative' }}
      >
        <button
          type="button"
          className="modal-close-round"
          onClick={() => {
            if (saveGstGatewaysConfig) saveGstGatewaysConfig(cfg);
            setActiveModal(null);
          }}
          title="Close"
        >
          ✕
        </button>
        <button
          type="button"
          className="modal-back-btn"
          onClick={handleSave}
        >
          ← Admin Panel
        </button>

        <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '12px' }}>
          <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>🧾</span>
          <h3 className="admin-pg-title" style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
            GST / CBIC HSN Master &amp; Paid GSP API Setup
          </h3>
          <p className="admin-pg-subtitle" style={{ fontSize: '0.84rem', margin: '4px 0 0' }}>
            Local HSN Code (8-Digit) નાખતાની સાથે જ ઓટોમેટિક GST દર ફિલિંગ માટે ફ્રી CBIC સેન્ટ્રલ માસ્ટર અને Paid GSP API (Sandbox, ClearTax, Masters India) સેટઅપ કરો.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '18px' }}>
          {/* 1. BUILT-IN CBIC CENTRAL HSN-GST MASTER (FREE & ACTIVE) */}
          <div className="admin-pg-card local-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title local-pg-title">
                🇮🇳 CBIC Central HSN-to-GST Master Database (Built-in Free)
              </h4>
              <span className="pg-status-badge active">● Built-in Active</span>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 700, fontSize: '0.84rem' }}>
                <input
                  type="checkbox"
                  checked={cfg.autoFillOnHsnChange !== false}
                  onChange={(e) => setCfg(prev => ({ ...prev, autoFillOnHsnChange: e.target.checked }))}
                  style={{ width: '16px', height: '16px', accentColor: '#10b981' }}
                />
                <span>⚡ Local HSN Code (8-Digit) નાખતાની સાથે જ Local GST Rate (%) ઓટોમેટિક ભરાય (Auto-Fill)</span>
              </label>

              {/* Live HSN -> GST Tester */}
              <div style={{ background: 'rgba(16, 185, 129, 0.08)', border: '1px solid rgba(16, 185, 129, 0.25)', borderRadius: '10px', padding: '10px 12px' }}>
                <label className="admin-pg-label" style={{ marginBottom: '6px', display: 'block' }}>
                  🔍 Live CBIC HSN-to-GST Lookup Tester (કોઈપણ 2 થી 8 આંકડાનો HSN નાખીને તપાસો):
                </label>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    className="input-field"
                    style={{ maxWidth: '200px', fontWeight: 800 }}
                    placeholder="e.g. 52081110 or 843139"
                    value={testHsnInput}
                    onChange={(e) => setTestHsnInput(e.target.value)}
                  />
                  {testHsnResult && testHsnResult.found ? (
                    <span style={{ fontSize: '0.82rem', fontWeight: 800, color: '#10b981' }}>
                      ✅ {testHsnResult.gstRate}% GST ({testHsnResult.matchedLevel}: {testHsnResult.matchedCode}) — {testHsnResult.desc}
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>
                      Enter 2 to 8 digit HSN code to test lookup
                    </span>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <a
                  href="https://services.gst.gov.in/services/searchtarn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                  style={{ fontSize: '0.76rem', padding: '5px 12px', textDecoration: 'none' }}
                >
                  🏛️ Official GST Portal HSN Search
                </a>
                <a
                  href="https://cbic-gst.gov.in/gst-goods-services-rates.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary"
                  style={{ fontSize: '0.76rem', padding: '5px 12px', textDecoration: 'none' }}
                >
                  📜 Official CBIC GST Rate Schedule
                </a>
              </div>
            </div>
          </div>

          {/* 2. PAID GSP / GSTN API GATEWAY SETUP (LIKE PAYMENT GATEWAYS) */}
          <div className="admin-pg-card global-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title global-pg-title">
                🔑 Paid GSP / GSTN Live API Gateway Setup (Optional / Future Ready)
              </h4>
              <button
                type="button"
                className={`pg-status-badge ${cfg.status === 'active' ? 'active' : 'disabled'}`}
                onClick={toggleStatus}
                style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
              >
                {cfg.status === 'active' ? '● Live Active' : '○ Disabled'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">GSP API Provider પસંદ કરો (Select GST Provider)</label>
                  <select
                    className="input-field"
                    value={cfg.provider}
                    onChange={(e) => setCfg(prev => ({ ...prev, provider: e.target.value }))}
                  >
                    {GSP_PROVIDER_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id}>{opt.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="admin-pg-label">Lookup Priority Mode</label>
                  <select
                    className="input-field"
                    value={cfg.mode || 'hybrid'}
                    onChange={(e) => setCfg(prev => ({ ...prev, mode: e.target.value }))}
                  >
                    <option value="hybrid">⚡ Hybrid (Paid GSP Live First → CBIC Master Fallback)</option>
                    <option value="cbic_only">🇮🇳 Free CBIC Central Master Only</option>
                    <option value="gsp_only">🔑 Paid GSP Live API Only</option>
                  </select>
                </div>
              </div>

              {requiresCredentials ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label className="admin-pg-label">GSP API Key / Auth Token</label>
                      <input
                        type="password"
                        className="input-field"
                        placeholder="Paste Paid GSP API Key (optional right now)"
                        value={cfg.apiKey || ''}
                        onChange={(e) => setCfg(prev => ({ ...prev, apiKey: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="admin-pg-label">API Secret / Client Secret</label>
                      <input
                        type="password"
                        className="input-field"
                        placeholder="Paste API Secret (if required by GSP)"
                        value={cfg.apiSecret || ''}
                        onChange={(e) => setCfg(prev => ({ ...prev, apiSecret: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label className="admin-pg-label">Client ID / GSP Username</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="e.g. client_live_xxx"
                        value={cfg.clientId || ''}
                        onChange={(e) => setCfg(prev => ({ ...prev, clientId: e.target.value }))}
                      />
                    </div>
                    <div>
                      <label className="admin-pg-label">Company GSTIN (Optional)</label>
                      <input
                        type="text"
                        className="input-field"
                        placeholder="e.g. 24AAACA1234A1Z5"
                        value={cfg.gstin || ''}
                        onChange={(e) => setCfg(prev => ({ ...prev, gstin: e.target.value.toUpperCase() }))}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="admin-pg-label">Custom GSP / API Endpoint URL (Optional Webhook)</label>
                    <input
                      type="url"
                      className="input-field"
                      placeholder="https://api.your-gsp.com/v1/hsn-lookup"
                      value={cfg.customEndpoint || ''}
                      onChange={(e) => setCfg(prev => ({ ...prev, customEndpoint: e.target.value }))}
                    />
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.8rem', color: '#38bdf8', background: 'rgba(56, 189, 248, 0.1)', padding: '10px 12px', borderRadius: '10px', border: '1px dashed rgba(56, 189, 248, 0.35)' }}>
                  💡 હાલ <strong>Free Built-in CBIC Central HSN Master</strong> સક્રિય છે — કોઈ Paid API Key ની જરૂર નથી. ભવિષ્યમાં જ્યારે પણ Paid GSP API Key ખરીદો, ઉપરથી Provider પસંદ કરીને સીધી Key અહીં ઉમેરી શકશો.
                </div>
              )}

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '7px 14px', fontSize: '0.8rem', fontWeight: 800 }}
                  onClick={handleTestGsp}
                >
                  🧪 Test GST / GSP Connection
                </button>
                {gspTestStatus && (
                  <span style={{ fontSize: '0.8rem', fontWeight: 700, color: gspTestStatus.startsWith('✅') ? '#10b981' : '#f59e0b' }}>
                    {gspTestStatus}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* 3. CUSTOM HSN-TO-GST ADMIN OVERRIDES */}
          <div className="admin-pg-card">
            <h4 className="pg-card-title" style={{ marginBottom: '8px' }}>
              ✏️ Custom HSN-to-GST Override Rules (Optional — સરકારી નોટિફિકેશન મુજબ કસ્ટમ દર ઉમેરો)
            </h4>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
              <input
                type="text"
                className="input-field"
                style={{ width: '150px' }}
                placeholder="HSN e.g. 843139"
                value={overrideHsnInput}
                onChange={(e) => setOverrideHsnInput(e.target.value)}
              />
              <select
                className="input-field"
                style={{ width: '130px' }}
                value={overrideRateInput}
                onChange={(e) => setOverrideRateInput(e.target.value)}
              >
                <option value="0">0% GST</option>
                <option value="3">3% GST</option>
                <option value="5">5% GST</option>
                <option value="12">12% GST</option>
                <option value="18">18% GST</option>
                <option value="28">28% GST</option>
              </select>
              <input
                type="text"
                className="input-field"
                style={{ flex: 1, minWidth: '180px' }}
                placeholder="Description (e.g. Machinery Parts)"
                value={overrideDescInput}
                onChange={(e) => setOverrideDescInput(e.target.value)}
              />
              <button
                type="button"
                className="btn-primary"
                style={{ padding: '8px 16px', fontSize: '0.82rem', fontWeight: 800 }}
                onClick={handleAddOverride}
              >
                + Add Rule
              </button>
            </div>

            {overrideEntries.length > 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {overrideEntries.map(([code, rule]) => (
                  <div
                    key={code}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      background: 'rgba(56, 189, 248, 0.12)',
                      border: '1px solid rgba(56, 189, 248, 0.35)',
                      padding: '4px 10px',
                      borderRadius: '20px',
                      fontSize: '0.78rem',
                      fontWeight: 700
                    }}
                  >
                    <span>HSN {code} → {typeof rule === 'object' ? rule.rate : rule}% GST</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveOverride(code)}
                      style={{ background: 'transparent', border: 'none', color: '#ef4444', cursor: 'pointer', fontWeight: 900 }}
                      title="Remove override"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <button
          type="button"
          className="btn-primary"
          style={{ width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.96rem', fontWeight: 900, marginTop: '18px' }}
          onClick={handleSave}
        >
          💾 Save GST / CBIC HSN &amp; GSP API Settings
        </button>
      </div>
    </div>
  );
}
