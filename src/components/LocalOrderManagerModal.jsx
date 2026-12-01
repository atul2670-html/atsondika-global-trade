import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { dispatchCustomerNotifications, isValidEmail, normalizePhoneDigits } from '../utils/notificationHelpers';
import {
  getCourierDisplayName,
  getMergedCourierChoices,
  getCarrierTrackingUrl,
  callCourierRelay
} from '../utils/courierHelpers';

const DISPATCH_STAGES = {
  confirmed: {
    label: 'Payment Confirmed',
    labelGu: 'પેમેન્ટ કન્ફર્મ',
    color: '#38bdf8',
    bg: 'rgba(56, 189, 248, 0.15)',
    border: 'rgba(56, 189, 248, 0.4)',
    icon: '💳'
  },
  packaging: {
    label: 'QC & Packaging Done',
    labelGu: 'ક્વોલિટી ચેક & પેકિંગ',
    color: '#f59e0b',
    bg: 'rgba(245, 158, 11, 0.15)',
    border: 'rgba(245, 158, 11, 0.4)',
    icon: '📦'
  },
  dispatched: {
    label: 'Dispatched via Courier',
    labelGu: 'કુરિયર / ટ્રાન્સપોર્ટ દ્વારા રવાના',
    color: '#818cf8',
    bg: 'rgba(129, 140, 248, 0.15)',
    border: 'rgba(129, 140, 248, 0.4)',
    icon: '🚚'
  },
  delivered: {
    label: 'Delivered (OTP Verified)',
    labelGu: 'ડિલિવર થઈ ગયું (OTP વેરીફાઈડ)',
    color: '#4ade80',
    bg: 'rgba(74, 222, 128, 0.15)',
    border: 'rgba(74, 222, 128, 0.4)',
    icon: '✅'
  }
};

const COURIER_PRESETS = [
  'BlueDart Express',
  'DTDC Courier',
  'Delhivery',
  'VRL Logistics',
  'Trackon Courier',
  'Tirupati Courier',
  'Self / Local Transport'
];

const formatWhatsAppPhone = (rawPhone) => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 10) return '91' + digits;
  return digits;
};

export default function LocalOrderManagerModal() {
  const {
    activeModal,
    setActiveModal,
    customerOrdersList,
    updateCustomerOrder,
    activeCompany,
    currentLang,
    showLiveToast,
    setIsOrderTrackerOpen,
    setTrackerTargetOrderId,
    notificationGatewaysConfig,
    courierGatewaysConfig
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingOrder, setEditingOrder] = useState(null);
  const [formState, setFormState] = useState({
    dispatchStatus: 'packaging',
    courierName: 'BlueDart Express',
    trackingNumber: '',
    stageDate: new Date().toISOString().split('T')[0],
    dispatchNotes: '',
    deliveryOtp: '',
    otpVerifyInput: ''
  });
  const [otpError, setOtpError] = useState('');
  const [useCustomCourier, setUseCustomCourier] = useState(false);

  if (activeModal !== 'admin_local_orders') return null;

  const courierChoices = getMergedCourierChoices(courierGatewaysConfig);

  const orders = Array.isArray(customerOrdersList) ? customerOrdersList : [];

  const filteredOrders = orders.filter(ord => {
    const st = ord.dispatchStatus || 'confirmed';
    if (statusFilter !== 'all' && st !== statusFilter) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      String(ord.orderId || '').toLowerCase().includes(q) ||
      String(ord.customerName || '').toLowerCase().includes(q) ||
      String(ord.phone || '').toLowerCase().includes(q) ||
      String(ord.utrRef || '').toLowerCase().includes(q) ||
      String(ord.trackingNumber || '').toLowerCase().includes(q) ||
      String(ord.courierName || '').toLowerCase().includes(q)
    );
  });

  const counts = {
    all: orders.length,
    confirmed: orders.filter(o => (o.dispatchStatus || 'confirmed') === 'confirmed').length,
    packaging: orders.filter(o => o.dispatchStatus === 'packaging').length,
    dispatched: orders.filter(o => o.dispatchStatus === 'dispatched').length,
    delivered: orders.filter(o => o.dispatchStatus === 'delivered').length
  };

  const ensureOrderOtp = (ord) => {
    if (ord.deliveryOtp && /^\d{6}$/.test(String(ord.deliveryOtp))) {
      return String(ord.deliveryOtp);
    }
    const newOtp = String(Math.floor(100000 + Math.random() * 900000));
    if (updateCustomerOrder && ord.orderId) {
      updateCustomerOrder(ord.orderId, { deliveryOtp: newOtp });
    }
    return newOtp;
  };

  const handleOpenEdit = (ord) => {
    const currentStage = ord.dispatchStatus || 'confirmed';
    const nextStage = currentStage === 'confirmed'
      ? 'packaging'
      : (currentStage === 'packaging' ? 'dispatched' : currentStage);
    const ensuredOtp = ensureOrderOtp(ord);
    const defaultLinkedCourier = (courierGatewaysConfig?.domestic?.status === 'active' && courierGatewaysConfig?.automation?.autoSelectLinkedCourier !== false)
      ? getCourierDisplayName(courierGatewaysConfig.domestic.provider, courierGatewaysConfig.domestic.customName)
      : 'BlueDart Express';
    setEditingOrder({ ...ord, deliveryOtp: ensuredOtp });
    setOtpError('');
    const initialCourier = ord.courierName || defaultLinkedCourier;
    setUseCustomCourier(Boolean(initialCourier && !courierChoices.includes(initialCourier)));
    setFormState({
      dispatchStatus: nextStage,
      courierName: initialCourier,
      trackingNumber: ord.trackingNumber || '',
      stageDate: new Date().toISOString().split('T')[0],
      dispatchNotes: ord.dispatchNotes || '',
      deliveryOtp: ensuredOtp,
      otpVerifyInput: ''
    });
  };

  const handleAutoBookDomesticCourier = async () => {
    if (!editingOrder) return;
    const accountCfg = courierGatewaysConfig?.domestic || {};
    const res = await callCourierRelay({
      action: 'create_shipment',
      segment: 'domestic',
      accountConfig: accountCfg,
      order: editingOrder
    });
    if (res.success && res.awb) {
      setFormState(prev => ({
        ...prev,
        trackingNumber: res.awb,
        dispatchStatus: prev.dispatchStatus === 'confirmed' || prev.dispatchStatus === 'packaging' ? 'dispatched' : prev.dispatchStatus
      }));
      if (showLiveToast) showLiveToast(`⚡ ${res.message}`, 'success');
    } else if (showLiveToast) {
      showLiveToast(`⚠️ ${res.message || 'Could not auto-generate AWB.'}`, 'error');
    }
  };

  const handleSendWhatsAppDispatchAlert = async (ord, customStageData = null, requestedChannels = ['whatsapp']) => {
    const otp = customStageData?.deliveryOtp || ensureOrderOtp(ord);
    const enrichedOrder = {
      ...ord,
      courierName: customStageData?.courierName || ord.courierName,
      trackingNumber: customStageData?.trackingNumber || ord.trackingNumber,
      deliveryOtp: otp
    };
    const stage = customStageData?.dispatchStatus || ord.dispatchStatus || 'dispatched';

    const res = await dispatchCustomerNotifications({
      order: enrichedOrder,
      stage,
      segment: 'b2c',
      config: notificationGatewaysConfig,
      companyName: ord.company || activeCompany?.name || 'ATSONDIKA GLOBAL TRADE',
      openInteractiveFallbacks: true,
      requestedChannels
    });

    const parts = [];
    if (res.contactsPresent.phone && (!requestedChannels || requestedChannels.includes('sms'))) parts.push(`SMS: ${res.sms.message}`);
    if (res.contactsPresent.whatsapp && (!requestedChannels || requestedChannels.includes('whatsapp'))) parts.push(`WhatsApp: ${res.whatsapp.message}`);
    if (res.contactsPresent.email && (!requestedChannels || requestedChannels.includes('email'))) parts.push(`Email: ${res.email.message}`);

    if (parts.length === 0) {
      if (showLiveToast) showLiveToast('⚠️ Customer phone/WhatsApp/email not provided on this order.', 'error');
    } else if (showLiveToast) {
      showLiveToast(`📨 ${parts.join(' | ')}`, 'info');
    }
  };

  const handleSaveOrderStage = async () => {
    if (!editingOrder) return;
    setOtpError('');

    const stage = formState.dispatchStatus;
    const expectedOtp = String(formState.deliveryOtp || editingOrder.deliveryOtp || '');

    if (stage === 'delivered' && !editingOrder.deliveryOtpVerified) {
      if (formState.otpVerifyInput.trim() !== expectedOtp) {
        const errMsg = currentLang === 'gu'
          ? '⚠️ ખોટો Delivery OTP! ડિલિવરી કન્ફર્મ કરવા માટે કસ્ટમરના મોબાઈલ/WhatsApp પર આવેલો સાચો 6-ડિજિટ OTP દાખલ કરો.'
          : '⚠️ Invalid Delivery OTP! Please enter the exact 6-digit OTP from the customer mobile/WhatsApp to confirm delivery.';
        setOtpError(errMsg);
        if (showLiveToast) showLiveToast(errMsg, 'error');
        return;
      }
    }

    const todayStr = formState.stageDate || new Date().toISOString().split('T')[0];
    const cleanCourier = formState.courierName.trim();
    const cleanTracking = formState.trackingNumber.trim();
    const computedTrackingUrl = cleanTracking
      ? getCarrierTrackingUrl(cleanCourier, cleanTracking, courierGatewaysConfig?.domestic?.trackingUrlTemplate)
      : '';
    const updates = {
      dispatchStatus: stage,
      courierName: cleanCourier,
      trackingNumber: cleanTracking,
      trackingUrl: computedTrackingUrl,
      dispatchNotes: formState.dispatchNotes.trim(),
      deliveryOtp: expectedOtp
    };

    if (stage === 'packaging') {
      updates.packagingDate = editingOrder.packagingDate || todayStr;
    } else if (stage === 'dispatched') {
      updates.packagingDate = editingOrder.packagingDate || todayStr;
      updates.dispatchDate = todayStr;
    } else if (stage === 'delivered') {
      updates.packagingDate = editingOrder.packagingDate || todayStr;
      updates.dispatchDate = editingOrder.dispatchDate || todayStr;
      updates.deliveredDate = todayStr;
      updates.deliveryOtpVerified = true;
      updates.otpVerifiedAt = editingOrder.otpVerifiedAt || new Date().toLocaleString();
    }

    if (updateCustomerOrder) {
      updateCustomerOrder(editingOrder.orderId, updates);
    }

    const updatedOrderObj = { ...editingOrder, ...updates };
    const triggers = notificationGatewaysConfig?.triggers || {};
    const shouldAutoNotify = (stage === 'packaging' && triggers.b2cPackaging !== false)
      || (stage === 'dispatched' && triggers.b2cDispatchedOtp !== false)
      || (stage === 'delivered' && triggers.b2cDelivered !== false);

    if (shouldAutoNotify) {
      dispatchCustomerNotifications({
        order: updatedOrderObj,
        stage,
        segment: 'b2c',
        config: notificationGatewaysConfig,
        companyName: updatedOrderObj.company || activeCompany?.name || 'ATSONDIKA GLOBAL TRADE',
        openInteractiveFallbacks: false
      }).catch(() => {});
    }

    if (showLiveToast) {
      const stageInfo = DISPATCH_STAGES[stage];
      showLiveToast(`✅ Order ${editingOrder.orderId} updated to "${stageInfo?.label || stage}"!`, 'success');
    }
    setEditingOrder(null);
  };

  return (
    <div
      className="modal-backdrop show"
      style={{ zIndex: 99999, background: 'rgba(3, 7, 18, 0.9)', backdropFilter: 'blur(14px)' }}
      onClick={() => setActiveModal(null)}
    >
      <div
        className="glass-card modal-card"
        style={{
          maxWidth: '1000px',
          width: '96vw',
          maxHeight: '92vh',
          overflowY: 'auto',
          padding: '24px',
          borderRadius: '24px',
          position: 'relative'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="modal-close"
          onClick={() => setActiveModal(null)}
          title="Close"
        >
          &times;
        </button>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '18px', borderBottom: '1px solid var(--border-glass)', paddingBottom: '14px' }}>
          <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '4px' }}>🚚</span>
          <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900 }}>
            {currentLang === 'gu'
              ? 'લોકલ ઓર્ડર ડિસ્પેચ & ડિલિવરી OTP મેનેજર'
              : 'Local Orders Dispatch, WhatsApp Alert & Delivery OTP Manager'}
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: 'var(--text-sub)' }}>
            {currentLang === 'gu'
              ? 'QC & Packaging, Courier Dispatch, WhatsApp Alert અને કસ્ટમર મોબાઈલ OTP વડે ડિલિવરી કન્ફર્મ કરો.'
              : 'Update QC & Packaging, Courier Dispatch, send WhatsApp Alert, and verify Customer Mobile OTP at delivery.'}
          </p>
        </div>

        {/* Filter Pills + Search */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'confirmed', label: `💳 Confirmed (${counts.confirmed})` },
              { id: 'packaging', label: `📦 QC/Packaging (${counts.packaging})` },
              { id: 'dispatched', label: `🚚 Dispatched (${counts.dispatched})` },
              { id: 'delivered', label: `✅ Delivered (${counts.delivered})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`demo-pill ${statusFilter === tab.id ? 'active' : ''}`}
                onClick={() => setStatusFilter(tab.id)}
                style={{ padding: '6px 12px', fontSize: '0.78rem', fontWeight: 800 }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            className="tracker-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Order ID, Name, Phone, Tracking No..."
            style={{ maxWidth: '300px', padding: '8px 12px', fontSize: '0.84rem' }}
          />
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px', border: '1px dashed var(--border-glass)', borderRadius: '14px' }}>
            <span style={{ fontSize: '2.4rem', display: 'block', marginBottom: '8px' }}>📭</span>
            <h4 style={{ margin: '0 0 6px 0' }}>No Local Orders Found</h4>
            <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-sub)' }}>
              Orders placed and confirmed through the Local Trade Cart appear here for QC, Dispatch & Delivery OTP verification.
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {filteredOrders.map((ord, idx) => {
              const stageKey = ord.dispatchStatus || 'confirmed';
              const stageCfg = DISPATCH_STAGES[stageKey] || DISPATCH_STAGES.confirmed;
              return (
                <div
                  key={ord.orderId || idx}
                  style={{
                    background: 'rgba(15, 23, 42, 0.85)',
                    border: '1px solid var(--border-glass)',
                    borderRadius: '14px',
                    padding: '14px 16px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '10px' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: '#facc15', fontSize: '1.05rem' }}>{ord.orderId}</strong>
                        <span style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '0.74rem',
                          fontWeight: 800,
                          color: stageCfg.color,
                          background: stageCfg.bg,
                          border: `1px solid ${stageCfg.border}`
                        }}>
                          {stageCfg.icon} {currentLang === 'gu' ? stageCfg.labelGu : stageCfg.label}
                        </span>
                        {ord.deliveryOtpVerified && (
                          <span style={{
                            padding: '3px 9px',
                            borderRadius: '999px',
                            fontSize: '0.72rem',
                            fontWeight: 800,
                            color: '#4ade80',
                            background: 'rgba(16, 185, 129, 0.15)',
                            border: '1px solid rgba(16, 185, 129, 0.4)'
                          }}>
                            🔐 OTP Verified
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
                        📅 {ord.date || ord.orderDate || '—'} | 💳 {ord.paymentMethod || 'ONLINE'} ({ord.paymentStatus || 'PAID'}) | 💰 <strong style={{ color: '#4ade80' }}>₹{Number(ord.totalAmount || 0).toLocaleString('en-IN')}</strong>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #0284c7, #2563eb)' }}
                        onClick={() => handleOpenEdit(ord)}
                      >
                        ⚙️ Update Stage / Verify OTP
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #10b981, #059669)' }}
                        onClick={() => handleSendWhatsAppDispatchAlert(ord, null, ['whatsapp'])}
                      >
                        📲 WhatsApp Dispatch Alert
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '6px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #0891b2, #0284c7)' }}
                        onClick={() => handleSendWhatsAppDispatchAlert(ord, null, null)}
                        title="Send update to all customer-provided channels (SMS, WhatsApp & Email)"
                      >
                        📨 All (SMS/WA/Email)
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                        onClick={() => {
                          if (setTrackerTargetOrderId) setTrackerTargetOrderId(ord.orderId || '');
                          setActiveModal(null);
                          if (setIsOrderTrackerOpen) setIsOrderTrackerOpen(true);
                        }}
                      >
                        🔎 Track
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px', fontSize: '0.8rem', background: 'rgba(255,255,255,0.03)', padding: '10px', borderRadius: '10px' }}>
                    <div>
                      <div>👤 <b>Customer:</b> {ord.customerName}</div>
                      <div>📞 <b>Mobile:</b> {ord.phone || '—'}{ord.whatsappPhone && ord.whatsappPhone !== ord.phone ? ` | 💬 ${ord.whatsappPhone}` : ''}</div>
                      {ord.email && <div>✉️ <b>Email:</b> {ord.email}</div>}
                    </div>
                    <div>
                      <div>📍 <b>Address:</b> {ord.deliveryAddress}{ord.pincode ? ` - ${ord.pincode}` : ''}</div>
                      <div>📦 <b>Items:</b> {(ord.items || []).map(i => `${i.name} (${i.qty} ${i.unit || 'pcs'})`).join(', ') || '—'}</div>
                    </div>
                    <div>
                      <div>🚛 <b>Courier:</b> {ord.courierName || 'Pending Assignment'}</div>
                      <div>🔖 <b>Tracking / LR:</b> {ord.trackingNumber || 'Not Assigned'}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Dispatch & Delivery OTP Verification Sub-Modal */}
        {editingOrder && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 100000,
              background: 'rgba(2, 6, 23, 0.85)',
              backdropFilter: 'blur(8px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '16px'
            }}
            onClick={() => setEditingOrder(null)}
          >
            <div
              className="glass-card modal-card"
              style={{ maxWidth: '560px', width: '100%', padding: '22px', borderRadius: '20px', maxHeight: '90vh', overflowY: 'auto' }}
              onClick={(e) => e.stopPropagation()}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h4 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 900 }}>
                  🚚 Update Dispatch — <span style={{ color: '#facc15' }}>{editingOrder.orderId}</span>
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingOrder(null)}
                  style={{ background: 'none', border: 'none', color: '#fff', fontSize: '1.3rem', cursor: 'pointer' }}
                >
                  ✕
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '4px' }}>Order Dispatch Stage</label>
                  <select
                    className="tracker-input"
                    style={{ width: '100%' }}
                    value={formState.dispatchStatus}
                    onChange={(e) => {
                      setOtpError('');
                      setFormState(prev => ({ ...prev, dispatchStatus: e.target.value }));
                    }}
                  >
                    <option value="confirmed">💳 1. Payment Confirmed</option>
                    <option value="packaging">📦 2. Quality Check &amp; Dispatch Packaging</option>
                    <option value="dispatched">🚚 3. Dispatched via Local Courier / Transport</option>
                    <option value="delivered">✅ 4. Delivered to Customer (Requires Customer OTP)</option>
                  </select>
                </div>

                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '4px' }}>Courier / Transport Name</label>
                  <select
                    className="tracker-input"
                    style={{ width: '100%' }}
                    value={useCustomCourier || (formState.courierName && !courierChoices.includes(formState.courierName)) ? '__custom__' : (formState.courierName || courierChoices[0] || '')}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__custom__') {
                        setUseCustomCourier(true);
                        setFormState(prev => ({ ...prev, courierName: '' }));
                      } else {
                        setUseCustomCourier(false);
                        setFormState(prev => ({ ...prev, courierName: val }));
                      }
                    }}
                  >
                    {courierChoices.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                    <option value="__custom__">✏️ Custom / Other Courier / Transport (જાતે ટાઈપ કરો)</option>
                  </select>
                  {(useCustomCourier || (formState.courierName && !courierChoices.includes(formState.courierName))) && (
                    <input
                      type="text"
                      className="tracker-input"
                      style={{ width: '100%', marginTop: '8px' }}
                      value={formState.courierName}
                      onChange={(e) => setFormState(prev => ({ ...prev, courierName: e.target.value }))}
                      placeholder="Type custom courier / transport name..."
                    />
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px', gap: '6px' }}>
                      <label className="form-label" style={{ margin: 0 }}>Tracking / LR / AWB No.</label>
                      {courierGatewaysConfig?.domestic?.status === 'active' && (
                        <button
                          type="button"
                          onClick={handleAutoBookDomesticCourier}
                          style={{
                            padding: '2px 8px',
                            borderRadius: '6px',
                            border: '1px solid rgba(56, 189, 248, 0.4)',
                            background: 'rgba(56, 189, 248, 0.15)',
                            color: '#38bdf8',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            cursor: 'pointer'
                          }}
                          title="Book shipment / Generate AWB using linked Domestic Courier Account"
                        >
                          ⚡ Auto-AWB
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      className="tracker-input"
                      style={{ width: '100%' }}
                      value={formState.trackingNumber}
                      onChange={(e) => setFormState(prev => ({ ...prev, trackingNumber: e.target.value }))}
                      placeholder="e.g. BD992837412"
                    />
                  </div>
                  <div>
                    <label className="form-label" style={{ display: 'block', marginBottom: '4px' }}>Update Date</label>
                    <input
                      type="date"
                      className="tracker-input"
                      style={{ width: '100%' }}
                      value={formState.stageDate}
                      onChange={(e) => setFormState(prev => ({ ...prev, stageDate: e.target.value }))}
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label" style={{ display: 'block', marginBottom: '4px' }}>Dispatch / Delivery Notes</label>
                  <input
                    type="text"
                    className="tracker-input"
                    style={{ width: '100%' }}
                    value={formState.dispatchNotes}
                    onChange={(e) => setFormState(prev => ({ ...prev, dispatchNotes: e.target.value }))}
                    placeholder="Optional packaging / driver / landmark notes"
                  />
                </div>

                {/* Multi-Channel Dispatch & OTP Alert Box */}
                <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid rgba(16, 185, 129, 0.35)', borderRadius: '12px', padding: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <div style={{ fontSize: '0.8rem', color: '#a7f3d0' }}>
                      <strong>📲 Customer Multi-Channel Alert (SMS + WhatsApp + Email)</strong>
                      <div style={{ color: '#cbd5e1', fontSize: '0.75rem', marginTop: '2px' }}>
                        {normalizePhoneDigits(editingOrder.phone) ? `📱 SMS: ${editingOrder.phone}` : '📱 SMS: —'}
                        {' • '}
                        {normalizePhoneDigits(editingOrder.whatsappPhone || editingOrder.phone) ? `💬 WA: ${editingOrder.whatsappPhone || editingOrder.phone}` : '💬 WA: —'}
                        {' • '}
                        {isValidEmail(editingOrder.email) ? `✉️ ${editingOrder.email}` : '✉️ No Email'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '7px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #10b981, #059669)' }}
                        onClick={() => handleSendWhatsAppDispatchAlert(editingOrder, formState, ['whatsapp'])}
                      >
                        📲 Send WhatsApp Alert + OTP
                      </button>
                      <button
                        type="button"
                        className="btn-primary"
                        style={{ padding: '7px 12px', fontSize: '0.78rem', background: 'linear-gradient(135deg, #0891b2, #0284c7)' }}
                        onClick={() => handleSendWhatsAppDispatchAlert(editingOrder, formState, null)}
                      >
                        📨 Send All (SMS + WA + Email)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Delivery OTP Verification Gate */}
                {formState.dispatchStatus === 'delivered' && (
                  <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.45)', borderRadius: '12px', padding: '14px' }}>
                    {editingOrder.deliveryOtpVerified ? (
                      <div style={{ color: '#4ade80', fontWeight: 800, fontSize: '0.86rem' }}>
                        ✅ Customer Delivery OTP Already Verified ({editingOrder.otpVerifiedAt || 'Verified'})
                      </div>
                    ) : (
                      <>
                        <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#fde047', marginBottom: '6px' }}>
                          🔐 Customer Mobile Delivery OTP Confirmation Required
                        </div>
                        <p style={{ fontSize: '0.76rem', color: '#e2e8f0', margin: '0 0 10px 0' }}>
                          {currentLang === 'gu'
                            ? 'ડિલિવરી પૂર્ણ કરવા માટે કસ્ટમરના મોબાઈલ (WhatsApp / Order Tracker) પરનો 6-ડિજિટ OTP અહીં દાખલ કરો:'
                            : 'Ask the customer for the 6-digit Delivery OTP shown on their WhatsApp / Order Tracker and enter it below:'}
                        </p>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            maxLength={6}
                            className="tracker-input"
                            style={{ flex: 1, minWidth: '160px', fontSize: '1.05rem', fontWeight: 900, letterSpacing: '3px', textAlign: 'center' }}
                            value={formState.otpVerifyInput}
                            onChange={(e) => {
                              setOtpError('');
                              setFormState(prev => ({ ...prev, otpVerifyInput: e.target.value.replace(/\D/g, '') }));
                            }}
                            placeholder="Enter 6-Digit OTP"
                          />
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ padding: '10px 12px', fontSize: '0.78rem' }}
                            onClick={() => handleSendWhatsAppDispatchAlert(editingOrder, formState)}
                          >
                            📲 Resend OTP
                          </button>
                        </div>
                        {otpError && (
                          <div style={{ color: '#f87171', fontSize: '0.8rem', fontWeight: 700, marginTop: '8px' }}>
                            {otpError}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '6px' }}>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setEditingOrder(null)}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={handleSaveOrderStage}
                    style={{ background: 'linear-gradient(135deg, #10b981, #059669)' }}
                  >
                    {formState.dispatchStatus === 'delivered' && !editingOrder.deliveryOtpVerified
                      ? '🔐 Verify OTP & Mark Delivered'
                      : '💾 Save & Sync Order Status'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
