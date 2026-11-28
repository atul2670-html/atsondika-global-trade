import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import {
  SMS_LOCAL_PROVIDER_OPTIONS,
  SMS_GLOBAL_PROVIDER_OPTIONS,
  WHATSAPP_PROVIDER_OPTIONS,
  EMAIL_PROVIDER_OPTIONS,
  DEFAULT_NOTIFICATION_CONFIG,
  getSmsFieldConfig,
  dispatchCustomerNotifications
} from '../utils/notificationHelpers';

export default function NotificationGatewayModal() {
  const {
    activeModal,
    setActiveModal,
    notificationGatewaysConfig,
    saveNotificationGatewaysConfig,
    activeCompany,
    showLiveToast
  } = useApp();

  const [cfg, setCfg] = useState(() => ({
    smsLocal: { ...DEFAULT_NOTIFICATION_CONFIG.smsLocal, ...(notificationGatewaysConfig?.smsLocal || {}) },
    smsGlobal: { ...DEFAULT_NOTIFICATION_CONFIG.smsGlobal, ...(notificationGatewaysConfig?.smsGlobal || {}) },
    whatsapp: { ...DEFAULT_NOTIFICATION_CONFIG.whatsapp, ...(notificationGatewaysConfig?.whatsapp || {}) },
    email: { ...DEFAULT_NOTIFICATION_CONFIG.email, ...(notificationGatewaysConfig?.email || {}) },
    triggers: { ...DEFAULT_NOTIFICATION_CONFIG.triggers, ...(notificationGatewaysConfig?.triggers || {}) }
  }));

  const [testSegment, setTestSegment] = useState('b2c');
  const [testPhone, setTestPhone] = useState('');
  const [testWhatsapp, setTestWhatsapp] = useState('');
  const [testEmail, setTestEmail] = useState('');
  const [testResultMsg, setTestResultMsg] = useState('');
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (activeModal === 'admin_notification_gateways' && notificationGatewaysConfig) {
      setCfg({
        smsLocal: { ...DEFAULT_NOTIFICATION_CONFIG.smsLocal, ...(notificationGatewaysConfig.smsLocal || {}) },
        smsGlobal: { ...DEFAULT_NOTIFICATION_CONFIG.smsGlobal, ...(notificationGatewaysConfig.smsGlobal || {}) },
        whatsapp: { ...DEFAULT_NOTIFICATION_CONFIG.whatsapp, ...(notificationGatewaysConfig.whatsapp || {}) },
        email: { ...DEFAULT_NOTIFICATION_CONFIG.email, ...(notificationGatewaysConfig.email || {}) },
        triggers: { ...DEFAULT_NOTIFICATION_CONFIG.triggers, ...(notificationGatewaysConfig.triggers || {}) }
      });
      setTestResultMsg('');
    }
  }, [activeModal, notificationGatewaysConfig]);

  if (activeModal !== 'admin_notification_gateways') return null;

  const localSmsFields = getSmsFieldConfig(cfg.smsLocal.provider);
  const globalSmsFields = getSmsFieldConfig(cfg.smsGlobal.provider);

  const updateSection = (section, patch) => {
    setCfg(prev => ({
      ...prev,
      [section]: { ...(prev[section] || {}), ...patch }
    }));
  };

  const toggleSectionStatus = (section) => {
    const nextStatus = cfg[section]?.status === 'active' ? 'disabled' : 'active';
    const nextCfg = {
      ...cfg,
      [section]: { ...(cfg[section] || {}), status: nextStatus }
    };
    setCfg(nextCfg);
    if (saveNotificationGatewaysConfig) saveNotificationGatewaysConfig(nextCfg);
  };

  const handleSaveAll = () => {
    if (saveNotificationGatewaysConfig) saveNotificationGatewaysConfig(cfg);
    setActiveModal('admin_control');
  };

  const handleRunTest = async () => {
    if (!testPhone.trim() && !testWhatsapp.trim() && !testEmail.trim()) {
      setTestResultMsg('⚠️ Enter at least one Phone, WhatsApp, or Email address to test.');
      return;
    }
    setIsTesting(true);
    setTestResultMsg('');
    try {
      const dummyOrder = {
        orderId: testSegment === 'b2b' ? 'SMP-TEST-2026' : 'ORD-TEST-2026',
        customerName: 'Test Customer',
        phone: testPhone.trim(),
        whatsappPhone: (testWhatsapp || testPhone).trim(),
        email: testEmail.trim(),
        courierName: testSegment === 'b2b' ? 'DHL Air Express' : 'BlueDart Express',
        trackingNumber: 'TEST-AWB-998811',
        deliveryOtp: '482910',
        totalAmount: 4430,
        paymentStatus: 'PAID (Test)'
      };
      const res = await dispatchCustomerNotifications({
        order: dummyOrder,
        stage: 'dispatched',
        segment: testSegment,
        config: cfg,
        companyName: activeCompany?.name || 'ATSONDIKA GLOBAL TRADE',
        openInteractiveFallbacks: false
      });
      const summary = [
        res.contactsPresent.phone ? `SMS: ${res.sms.message}` : 'SMS: No Phone',
        res.contactsPresent.whatsapp ? `WhatsApp: ${res.whatsapp.message}` : 'WhatsApp: No Number',
        res.contactsPresent.email ? `Email: ${res.email.message}` : 'Email: No Email'
      ].join(' | ');
      setTestResultMsg(summary);
      if (showLiveToast) showLiveToast('🧪 Notification Gateway test completed!', 'info');
    } finally {
      setIsTesting(false);
    }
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
            if (saveNotificationGatewaysConfig) saveNotificationGatewaysConfig(cfg);
            setActiveModal(null);
          }}
          title="Close"
        >
          ✕
        </button>
        <button
          type="button"
          className="modal-back-btn"
          onClick={handleSaveAll}
        >
          ← Admin Panel
        </button>

        <div style={{ textAlign: 'center', marginBottom: '20px', marginTop: '12px' }}>
          <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '4px' }}>📱</span>
          <h3 className="admin-pg-title" style={{ fontSize: '1.4rem', fontWeight: 900, margin: 0 }}>
            SMS, WhatsApp &amp; Email Gateway Setup (B2B + B2C)
          </h3>
          <p className="admin-pg-subtitle" style={{ fontSize: '0.84rem', margin: '4px 0 0' }}>
            B2C લોકલ અને B2B ગ્લોબલ બંને માટે Paid SMS API, WhatsApp અને Email ગેટવે સેટ કરો — કસ્ટમરે આપેલ દરેક માધ્યમ પર ઓટોમેટિક અપડેટ જશે.
          </p>
        </div>

        <div style={{ display: 'grid', gap: '18px' }}>
          {/* 1. B2C DOMESTIC INDIA SMS & OTP GATEWAY */}
          <div className="admin-pg-card local-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title local-pg-title">
                🇮🇳 B2C Domestic India SMS &amp; OTP Gateway (ભારતીય ગ્રાહકો)
              </h4>
              <button
                type="button"
                className={`pg-status-badge ${cfg.smsLocal.status === 'active' ? 'active' : 'disabled'}`}
                onClick={() => toggleSectionStatus('smsLocal')}
                style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
              >
                {cfg.smsLocal.status === 'active' ? '● Live Active' : '○ Disabled'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div>
                <label className="admin-pg-label">SMS પ્રોવાઈડર પસંદ કરો (Select India SMS Provider)</label>
                <select
                  className="input-field"
                  value={cfg.smsLocal.provider}
                  onChange={(e) => updateSection('smsLocal', { provider: e.target.value })}
                >
                  {SMS_LOCAL_PROVIDER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              {(cfg.smsLocal.provider === 'custom' || !['fast2sms', 'msg91', '2factor', 'textlocal', 'twilio'].includes(cfg.smsLocal.provider)) && (
                <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '10px', borderRadius: '10px', border: '1px dashed rgba(59, 130, 246, 0.4)' }}>
                  <label className="admin-pg-label" style={{ color: '#60a5fa' }}>
                    🔗 SMS API Endpoint URL (HTTP POST Webhook)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="https://api.your-sms-provider.com/v1/send"
                    value={cfg.smsLocal.customEndpoint || ''}
                    onChange={(e) => updateSection('smsLocal', { customEndpoint: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{localSmsFields.keyLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={localSmsFields.keyPlaceholder}
                    value={cfg.smsLocal.apiKey || ''}
                    onChange={(e) => updateSection('smsLocal', { apiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">{localSmsFields.secretLabel}</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={localSmsFields.secretPlaceholder}
                    value={cfg.smsLocal.dltTemplateId || ''}
                    onChange={(e) => updateSection('smsLocal', { dltTemplateId: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">DLT Sender ID (6-Char Header)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={localSmsFields.senderPlaceholder}
                    value={cfg.smsLocal.senderId || ''}
                    onChange={(e) => updateSection('smsLocal', { senderId: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">DLT Entity / PE ID (Optional)</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="e.g. 1101xxxxxxxxxxxx"
                    value={cfg.smsLocal.dltEntityId || ''}
                    onChange={(e) => updateSection('smsLocal', { dltEntityId: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 2. B2B GLOBAL EXPORT SMS GATEWAY */}
          <div className="admin-pg-card global-pg-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
              <h4 className="pg-card-title global-pg-title">
                🌐 B2B Global Export SMS &amp; OTP Gateway (આંતરરાષ્ટ્રીય બાયર્સ)
              </h4>
              <button
                type="button"
                className={`pg-status-badge ${cfg.smsGlobal.status === 'active' ? 'active' : 'disabled'}`}
                onClick={() => toggleSectionStatus('smsGlobal')}
                style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
              >
                {cfg.smsGlobal.status === 'active' ? '● Live Active' : '○ Disabled'}
              </button>
            </div>

            <div style={{ display: 'grid', gap: '10px' }}>
              <div>
                <label className="admin-pg-label">ગ્લોબલ SMS પ્રોવાઈડર પસંદ કરો (Select Global SMS Provider)</label>
                <select
                  className="input-field"
                  value={cfg.smsGlobal.provider}
                  onChange={(e) => updateSection('smsGlobal', { provider: e.target.value })}
                >
                  {SMS_GLOBAL_PROVIDER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
              </div>

              {(cfg.smsGlobal.provider === 'custom' || !['twilio', 'vonage', 'msg91_global'].includes(cfg.smsGlobal.provider)) && (
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '10px', border: '1px dashed rgba(16, 185, 129, 0.4)' }}>
                  <label className="admin-pg-label" style={{ color: '#34d399' }}>
                    🔗 Global SMS API Endpoint URL (HTTP POST Webhook)
                  </label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder="https://api.global-sms-provider.com/send"
                    value={cfg.smsGlobal.customEndpoint || ''}
                    onChange={(e) => updateSection('smsGlobal', { customEndpoint: e.target.value })}
                  />
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px' }}>
                <div>
                  <label className="admin-pg-label">{globalSmsFields.keyLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={globalSmsFields.keyPlaceholder}
                    value={cfg.smsGlobal.accountSid || ''}
                    onChange={(e) => updateSection('smsGlobal', { accountSid: e.target.value, apiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">{globalSmsFields.secretLabel}</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder={globalSmsFields.secretPlaceholder}
                    value={cfg.smsGlobal.apiKey || ''}
                    onChange={(e) => updateSection('smsGlobal', { apiKey: e.target.value })}
                  />
                </div>
                <div>
                  <label className="admin-pg-label">From Number / Sender ID</label>
                  <input
                    type="text"
                    className="input-field"
                    placeholder={globalSmsFields.senderPlaceholder}
                    value={cfg.smsGlobal.fromNumber || ''}
                    onChange={(e) => updateSection('smsGlobal', { fromNumber: e.target.value })}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 3. WHATSAPP & EMAIL GATEWAYS (B2B + B2C) */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
            {/* WhatsApp Card */}
            <div className="admin-pg-card" style={{ borderColor: 'rgba(16, 185, 129, 0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '6px' }}>
                <h4 className="pg-card-title" style={{ color: '#4ade80', fontSize: '0.96rem', margin: 0 }}>
                  💬 WhatsApp Gateway (B2B + B2C)
                </h4>
                <button
                  type="button"
                  className={`pg-status-badge ${cfg.whatsapp.status === 'active' ? 'active' : 'disabled'}`}
                  onClick={() => toggleSectionStatus('whatsapp')}
                  style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
                >
                  {cfg.whatsapp.status === 'active' ? '● Live Active' : '○ Disabled'}
                </button>
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                <select
                  className="input-field"
                  value={cfg.whatsapp.provider}
                  onChange={(e) => updateSection('whatsapp', { provider: e.target.value })}
                >
                  {WHATSAPP_PROVIDER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
                {cfg.whatsapp.provider !== 'wa_link' && (
                  <>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="WhatsApp Business API Token / Key"
                      value={cfg.whatsapp.apiKey || ''}
                      onChange={(e) => updateSection('whatsapp', { apiKey: e.target.value })}
                    />
                    <input
                      type="text"
                      className="input-field"
                      placeholder={cfg.whatsapp.provider === 'meta_cloud' ? 'Meta Phone Number ID' : 'Webhook / API URL'}
                      value={cfg.whatsapp.provider === 'meta_cloud' ? (cfg.whatsapp.phoneNumberId || '') : (cfg.whatsapp.customEndpoint || '')}
                      onChange={(e) => updateSection('whatsapp', cfg.whatsapp.provider === 'meta_cloud' ? { phoneNumberId: e.target.value } : { customEndpoint: e.target.value })}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Email Card */}
            <div className="admin-pg-card" style={{ borderColor: 'rgba(56, 189, 248, 0.4)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', gap: '6px' }}>
                <h4 className="pg-card-title" style={{ color: '#38bdf8', fontSize: '0.96rem', margin: 0 }}>
                  ✉️ Email Gateway (B2B + B2C)
                </h4>
                <button
                  type="button"
                  className={`pg-status-badge ${cfg.email.status === 'active' ? 'active' : 'disabled'}`}
                  onClick={() => toggleSectionStatus('email')}
                  style={{ cursor: 'pointer', border: 'none', outline: 'none' }}
                >
                  {cfg.email.status === 'active' ? '● Live Active' : '○ Disabled'}
                </button>
              </div>
              <div style={{ display: 'grid', gap: '8px' }}>
                <select
                  className="input-field"
                  value={cfg.email.provider}
                  onChange={(e) => updateSection('email', { provider: e.target.value })}
                >
                  {EMAIL_PROVIDER_OPTIONS.map(opt => (
                    <option key={opt.id} value={opt.id}>{opt.name}</option>
                  ))}
                </select>
                <input
                  type="email"
                  className="input-field"
                  placeholder="From Email (e.g. info@atsondikaglobaltrade.com)"
                  value={cfg.email.fromEmail || ''}
                  onChange={(e) => updateSection('email', { fromEmail: e.target.value })}
                />
                {cfg.email.provider !== 'mailto_fallback' && (
                  <>
                    <input
                      type="password"
                      className="input-field"
                      placeholder="Email API Key (Resend / Brevo / SendGrid)"
                      value={cfg.email.apiKey || ''}
                      onChange={(e) => updateSection('email', { apiKey: e.target.value })}
                    />
                    {!['resend', 'brevo', 'sendgrid'].includes(cfg.email.provider) && (
                      <input
                        type="text"
                        className="input-field"
                        placeholder="Custom Email API Endpoint URL"
                        value={cfg.email.customEndpoint || ''}
                        onChange={(e) => updateSection('email', { customEndpoint: e.target.value })}
                      />
                    )}
                  </>
                )}
              </div>
            </div>
          </div>

          {/* 4. AUTO-NOTIFICATION TRIGGERS (B2B & B2C) */}
          <div className="admin-pg-card" style={{ borderColor: 'rgba(250, 204, 21, 0.35)' }}>
            <h4 className="pg-card-title" style={{ color: '#facc15', fontSize: '0.96rem', margin: '0 0 10px 0' }}>
              🎯 B2B &amp; B2C Auto-Notification Triggers (SMS + WhatsApp + Email)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px', fontSize: '0.82rem' }}>
              {[
                { key: 'b2cOrderConfirmed', label: '💳 B2C Order & Payment Confirmed' },
                { key: 'b2cPackaging', label: '📦 B2C QC & Packaging Update' },
                { key: 'b2cDispatchedOtp', label: '🚚 B2C Dispatched + Delivery OTP' },
                { key: 'b2cDelivered', label: '✅ B2C Delivered (OTP Verified)' },
                { key: 'b2bSampleUpdates', label: '🌐 B2B Sample Approved / Air Dispatch' },
                { key: 'b2bExportQuotes', label: '📑 B2B Export RFQ & Proforma Updates' }
              ].map(t => (
                <label key={t.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={cfg.triggers?.[t.key] !== false}
                    onChange={(e) => updateSection('triggers', { [t.key]: e.target.checked })}
                  />
                  <span>{t.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* 5. TEST CONSOLE */}
          <div className="admin-pg-card" style={{ borderColor: 'rgba(129, 140, 248, 0.4)' }}>
            <h4 className="pg-card-title" style={{ color: '#a5b4fc', fontSize: '0.96rem', margin: '0 0 10px 0' }}>
              🧪 Test Multi-Channel Notification (SMS + WhatsApp + Email)
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '110px 1fr 1fr 1fr', gap: '8px', marginBottom: '10px' }}>
              <select
                className="input-field"
                value={testSegment}
                onChange={(e) => setTestSegment(e.target.value)}
              >
                <option value="b2c">🇮🇳 B2C</option>
                <option value="b2b">🌐 B2B</option>
              </select>
              <input
                type="text"
                className="input-field"
                placeholder="Mobile (SMS)"
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
              />
              <input
                type="text"
                className="input-field"
                placeholder="WhatsApp (optional)"
                value={testWhatsapp}
                onChange={(e) => setTestWhatsapp(e.target.value)}
              />
              <input
                type="email"
                className="input-field"
                placeholder="Email (optional)"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                {testResultMsg || 'કસ્ટમરના આપેલા Mobile / WhatsApp / Email પર એકસાથે ટેસ્ટ અપડેટ ચેક કરો.'}
              </span>
              <button
                type="button"
                className="btn-secondary"
                disabled={isTesting}
                onClick={handleRunTest}
                style={{ padding: '7px 14px', fontSize: '0.8rem' }}
              >
                {isTesting ? '⏳ Testing...' : '🧪 Run Gateway Test'}
              </button>
            </div>
          </div>

          <button
            type="button"
            className="btn-primary"
            style={{ width: '100%', padding: '14px', fontSize: '1rem', fontWeight: 900, background: 'linear-gradient(135deg, #10b981, #059669)' }}
            onClick={handleSaveAll}
          >
            💾 Save SMS, WhatsApp &amp; Email Gateway Setup
          </button>
        </div>
      </div>
    </div>
  );
}
