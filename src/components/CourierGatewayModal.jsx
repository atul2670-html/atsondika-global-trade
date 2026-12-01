import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  DOMESTIC_COURIER_OPTIONS,
  INTERNATIONAL_COURIER_OPTIONS,
  DEFAULT_COURIER_GATEWAYS_CONFIG,
  getCourierFieldConfig,
  callCourierRelay
} from '../utils/courierHelpers';

export default function CourierGatewayModal() {
  const {
    activeModal,
    setActiveModal,
    courierGatewaysConfig,
    saveCourierGatewaysConfig,
    showLiveToast
  } = useApp();

  const [cfg, setCfg] = useState(() => ({
    domestic: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.domestic, ...(courierGatewaysConfig?.domestic || {}) },
    international: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.international, ...(courierGatewaysConfig?.international || {}) },
    automation: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.automation, ...(courierGatewaysConfig?.automation || {}) }
  }));

  const [domTestStatus, setDomTestStatus] = useState('');
  const [intlTestStatus, setIntlTestStatus] = useState('');

  useEffect(() => {
    if (activeModal === 'admin_courier_gateways' && courierGatewaysConfig) {
      setCfg({
        domestic: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.domestic, ...(courierGatewaysConfig.domestic || {}) },
        international: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.international, ...(courierGatewaysConfig.international || {}) },
        automation: { ...DEFAULT_COURIER_GATEWAYS_CONFIG.automation, ...(courierGatewaysConfig.automation || {}) }
      });
      setDomTestStatus('');
      setIntlTestStatus('');
    }
  }, [activeModal, courierGatewaysConfig]);

  if (activeModal !== 'admin_courier_gateways') return null;

  const domFields = getCourierFieldConfig(cfg.domestic.provider);
  const intlFields = getCourierFieldConfig(cfg.international.provider);

  const updateSection = (section, patch) => {
    setCfg(prev => ({
      ...prev,
      [section]: { ...(prev[section] || {}), ...patch }
    }));
  };

  const toggleStatus = (section) => {
    const nextStatus = cfg[section]?.status === 'active' ? 'disabled' : 'active';
    const nextCfg = {
      ...cfg,
      [section]: { ...(cfg[section] || {}), status: nextStatus }
    };
    setCfg(nextCfg);
    if (saveCourierGatewaysConfig) saveCourierGatewaysConfig(nextCfg);
  };

  const handleSave = () => {
    if (saveCourierGatewaysConfig) saveCourierGatewaysConfig(cfg);
    setActiveModal('admin_control');
  };

  const handleTest = async (segment) => {
    const accountConfig = segment === 'domestic' ? cfg.domestic : cfg.international;
    const setter = segment === 'domestic' ? setDomTestStatus : setIntlTestStatus;
    setter('⏳ Testing...');
    const res = await callCourierRelay({ action: 'test', segment, accountConfig });
    setter(res.success ? `✅ ${res.message}` : `⚠️ ${res.message}`);
    if (showLiveToast) showLiveToast(res.message, res.success ? 'success' : 'error');
  };

  return (
    <div className="modal-backdrop show" style={{ zIndex: 99999 }}>
      <div
        className="glass-card modal-card admin-pg-modal"
        style={{ maxWidth: '760px', width: '96vw', maxHeight: '92vh', overflowY: 'auto', borderRadius: '24px', position: 'relative' }}
      >
        <button
          type="button"
          className="modal-close-round"
          onClick={() => {
            if (saveCourierGatewaysConfig) saveCourierGatewaysConfig(cfg);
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
          <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>🚚</span>
          <h3 className="admin-pg-title" style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
            Courier &amp; Logistics Account Setup (Domestic + International)
          </h3>
          <p className="admin-pg-subtitle" style={{ fontSize: '0.84rem', margin: '4px 0 0' }}>
            ભારતના ડોમેસ્ટિક કુરિયર (Shiprocket, BlueDart, Delhivery, DTDC) અને ઇન્ટરનેશનલ એક્સપોર્ટ કુરિયર (DHL, FedEx, UPS) એકાઉન્ટ્સ લિંક કરો.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '18px' }}>
          {/* 1. DOMESTIC COURIER ACCOUNT */}
          <div className="admin-pg-card local-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title local-pg-title">
                🇮🇳 Domestic India Courier &amp; Transport Account (B2C + India B2B)
              </h4>
              <button
                type="button"
                className={`pg-status-badge ${cfg.domestic.status === 'active' ? 'active' : 'disabled'}`}
                onClick={() => toggleStatus('domestic')}
                style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
              >
                {cfg.domestic.status === 'active' ? '● Live Active' : '○ Disabled'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div>
                <label className="admin-pg-label">ડોમેસ્ટિક કુરિયર પસંદ કરો (Select Domestic Courier / Aggregator)</label>
                <select
                  className="input-field"
                  value={cfg.domestic.provider}
                  onChange={(e) => updateSection('domestic', { provider: e.target.value })}
                >
                  {DOMESTIC_COURIER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              {cfg.domestic.provider === 'custom' && (
                <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '10px', borderRadius: '10px', border: '1px dashed rgba(59, 130, 246, 0.4)', display: 'grid', gap: '8px' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Custom Courier / Transport Name (e.g. Anjani Courier, Maruti Courier...)"
                    value={cfg.domestic.customName || ''}
                    onChange={(e) => updateSection('domestic', { customName: e.target.value })}
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Optional Live API Webhook URL (https://...)"
                    value={cfg.domestic.customEndpoint || ''}
                    onChange={(e) => updateSection('domestic', { customEndpoint: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{domFields.accountLabel}</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={domFields.accountPlaceholder}
                    value={cfg.domestic.accountCode || ''}
                    onChange={(e) => updateSection('domestic', { accountCode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">Pickup Warehouse Pincode</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. 395023"
                    value={cfg.domestic.pickupPincode || ''}
                    onChange={(e) => updateSection('domestic', { pickupPincode: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{domFields.keyLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={domFields.keyPlaceholder}
                    value={cfg.domestic.apiKey || ''}
                    onChange={(e) => updateSection('domestic', { apiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">{domFields.secretLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={domFields.secretPlaceholder}
                    value={cfg.domestic.apiSecret || ''}
                    onChange={(e) => updateSection('domestic', { apiSecret: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="admin-pg-label">Custom Tracking URL Template (Optional — use {'{AWB}'})</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Auto-filled for major couriers, or enter e.g. https://track.example.com/{AWB}"
                  value={cfg.domestic.trackingUrlTemplate || ''}
                  onChange={(e) => updateSection('domestic', { trackingUrlTemplate: e.target.value })}
                />
              </div>

              <div className="admin-pg-info local-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span>{domTestStatus || domFields.info}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.78rem', flexShrink: 0 }}
                  onClick={() => handleTest('domestic')}
                >
                  🧪 Test Domestic Link
                </button>
              </div>
            </div>
          </div>

          {/* 2. INTERNATIONAL COURIER ACCOUNT */}
          <div className="admin-pg-card global-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title global-pg-title">
                🌐 International Export Courier Account (Global B2B &amp; Samples)
              </h4>
              <button
                type="button"
                className={`pg-status-badge ${cfg.international.status === 'active' ? 'active' : 'disabled'}`}
                onClick={() => toggleStatus('international')}
                style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
              >
                {cfg.international.status === 'active' ? '● Live Active' : '○ Disabled'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div>
                <label className="admin-pg-label">ઇન્ટરનેશનલ કુરિયર પસંદ કરો (Select Global Courier)</label>
                <select
                  className="input-field"
                  value={cfg.international.provider}
                  onChange={(e) => updateSection('international', { provider: e.target.value })}
                >
                  {INTERNATIONAL_COURIER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              {cfg.international.provider === 'custom' && (
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '10px', border: '1px dashed rgba(16, 185, 129, 0.4)', display: 'grid', gap: '8px' }}>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Custom Global Courier Name (e.g. Skynet, Kerry Express...)"
                    value={cfg.international.customName || ''}
                    onChange={(e) => updateSection('international', { customName: e.target.value })}
                  />
                  <input
                    type="text"
                    className="input-field"
                    placeholder="Optional Global Courier API Webhook URL (https://...)"
                    value={cfg.international.customEndpoint || ''}
                    onChange={(e) => updateSection('international', { customEndpoint: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{intlFields.accountLabel}</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={intlFields.accountPlaceholder}
                    value={cfg.international.accountCode || ''}
                    onChange={(e) => updateSection('international', { accountCode: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">Default Billing Mode</label>
                  <select
                    className="input-field"
                    value={cfg.international.billingMode || 'prepaid'}
                    onChange={(e) => updateSection('international', { billingMode: e.target.value })}
                  >
                    <option value="prepaid">Prepaid (Seller Account)</option>
                    <option value="freight_collect">Freight Collect (Buyer Account)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{intlFields.keyLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={intlFields.keyPlaceholder}
                    value={cfg.international.apiKey || ''}
                    onChange={(e) => updateSection('international', { apiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">{intlFields.secretLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={intlFields.secretPlaceholder}
                    value={cfg.international.apiSecret || ''}
                    onChange={(e) => updateSection('international', { apiSecret: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="admin-pg-label">Custom Global Tracking URL Template (Optional — use {'{AWB}'})</label>
                <input
                  type="text"
                  className="input-field"
                  placeholder="Auto-filled for DHL/FedEx/UPS/Aramex, or enter custom URL with {AWB}"
                  value={cfg.international.trackingUrlTemplate || ''}
                  onChange={(e) => updateSection('international', { trackingUrlTemplate: e.target.value })}
                />
              </div>

              <div className="admin-pg-info global-info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span>{intlTestStatus || intlFields.info}</span>
                <button
                  type="button"
                  className="btn-secondary"
                  style={{ padding: '6px 12px', fontSize: '0.78rem', flexShrink: 0 }}
                  onClick={() => handleTest('international')}
                >
                  🧪 Test Global Link
                </button>
              </div>
            </div>
          </div>

          {/* 3. AUTOMATION SETTINGS */}
          <div className="admin-pg-card" style={{ borderColor: 'rgba(250, 204, 21, 0.35)' }}>
            <h4 className="pg-card-title" style={{ color: '#facc15', fontSize: '0.96rem', margin: '0 0 10px 0' }}>
              ⚙️ Courier Linking &amp; Tracking Automation
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '8px', fontSize: '0.82rem' }}>
              {[
                { key: 'autoSelectLinkedCourier', label: '🚚 Auto-select linked courier on dispatch forms' },
                { key: 'includeTrackingLinkInAlerts', label: '🔗 Include live Carrier Tracking URL in SMS/WA/Email' },
                { key: 'preferLiveApiBooking', label: '⚡ Enable 1-Click Book Courier & Generate AWB' }
              ].map(item => (
                <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={cfg.automation?.[item.key] !== false}
                    onChange={(e) => updateSection('automation', { [item.key]: e.target.checked })}
                  />
                  <span>{item.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 900, background: 'linear-gradient(135deg, #10b981, #059669)' }}
            onClick={handleSave}
          >
            💾 Save Courier &amp; Logistics Account Setup
          </button>
        </div>
      </div>
    </div>
  );
}
