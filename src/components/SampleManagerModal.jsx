import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { generateDigitalRoundStampSvg } from '../utils/address';
import { dispatchCustomerNotifications } from '../utils/notificationHelpers';
import {
  getCourierDisplayName,
  getMergedCourierChoices,
  getCarrierTrackingUrl,
  callCourierRelay
} from '../utils/courierHelpers';

const STATUS_CONFIG = {
  pending: { label: 'Pending Review', labelGu: 'ચકાસણી બાકી', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)', border: 'rgba(245, 158, 11, 0.4)', icon: '⏳' },
  approved: { label: 'Approved / Packaging', labelGu: 'મંજૂર / પેકિંગ ચાલુ', color: '#38bdf8', bg: 'rgba(56, 189, 248, 0.15)', border: 'rgba(56, 189, 248, 0.4)', icon: '📦' },
  dispatched: { label: 'Dispatched / In-Transit', labelGu: 'ડિસ્પેચ / રવાના', color: '#818cf8', bg: 'rgba(129, 140, 248, 0.15)', border: 'rgba(129, 140, 248, 0.4)', icon: '✈️' },
  delivered: { label: 'Delivered to Buyer', labelGu: 'ડિલિવર થઈ ગયું', color: '#4ade80', bg: 'rgba(74, 222, 128, 0.15)', border: 'rgba(74, 222, 128, 0.4)', icon: '✅' },
  rejected: { label: 'Rejected', labelGu: 'અસ્વીકાર', color: '#f87171', bg: 'rgba(248, 113, 113, 0.15)', border: 'rgba(248, 113, 113, 0.4)', icon: '❌' }
};

export default function SampleManagerModal() {
  const {
    activeModal,
    setActiveModal,
    sampleRequestsList,
    updateSampleRequest,
    deleteSampleRequest,
    activeCompany,
    currentLang,
    showLiveToast,
    setSelectedRfqProducts,
    setIsRfqDrawerOpen,
    notificationGatewaysConfig,
    courierGatewaysConfig
  } = useApp();

  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingSample, setEditingSample] = useState(null);
  const [invoicePreviewSample, setInvoicePreviewSample] = useState(null);
  const [useCustomSampleCourier, setUseCustomSampleCourier] = useState(false);

  // Dispatch Edit Form State
  const [dispatchData, setDispatchData] = useState({
    status: 'dispatched',
    courierName: 'DHL Express',
    trackingNumber: '',
    dispatchedDate: new Date().toISOString().split('T')[0],
    adminNotes: ''
  });

  if (activeModal !== 'admin_samples') return null;

  const samples = Array.isArray(sampleRequestsList) ? sampleRequestsList : [];

  const filteredSamples = samples.filter(s => {
    if (statusFilter !== 'all' && (s.status || 'pending') !== statusFilter) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (s.id || '').toLowerCase().includes(q) ||
      (s.buyerName || '').toLowerCase().includes(q) ||
      (s.companyName || '').toLowerCase().includes(q) ||
      (s.country || '').toLowerCase().includes(q) ||
      (s.productName || '').toLowerCase().includes(q) ||
      (s.trackingNumber || '').toLowerCase().includes(q)
    );
  });

  const counts = {
    all: samples.length,
    pending: samples.filter(s => (s.status || 'pending') === 'pending').length,
    approved: samples.filter(s => s.status === 'approved').length,
    dispatched: samples.filter(s => s.status === 'dispatched').length,
    delivered: samples.filter(s => s.status === 'delivered').length
  };

  const courierChoices = getMergedCourierChoices(courierGatewaysConfig);

  const handleOpenDispatch = (sample) => {
    const linkedIntlCourier = (courierGatewaysConfig?.international?.status === 'active' && courierGatewaysConfig?.automation?.autoSelectLinkedCourier !== false)
      ? getCourierDisplayName(courierGatewaysConfig.international.provider, courierGatewaysConfig.international.customName)
      : 'DHL Express';
    const initialCourier = sample.courierName || linkedIntlCourier;
    setUseCustomSampleCourier(Boolean(initialCourier && !courierChoices.includes(initialCourier)));
    setEditingSample(sample);
    setDispatchData({
      status: sample.status === 'pending' ? 'approved' : (sample.status || 'dispatched'),
      courierName: initialCourier,
      trackingNumber: sample.trackingNumber || '',
      dispatchedDate: sample.dispatchedDate || new Date().toISOString().split('T')[0],
      adminNotes: sample.notes || ''
    });
  };

  const handleAutoBookIntlCourier = async () => {
    if (!editingSample) return;
    const res = await callCourierRelay({
      action: 'create_shipment',
      segment: 'international',
      accountConfig: courierGatewaysConfig?.international || {},
      order: editingSample
    });
    if (res.success && res.awb) {
      setDispatchData(prev => ({
        ...prev,
        trackingNumber: res.awb,
        status: prev.status === 'pending' || prev.status === 'approved' ? 'dispatched' : prev.status
      }));
      if (showLiveToast) showLiveToast(`⚡ ${res.message}`, 'success');
    } else if (showLiveToast) {
      showLiveToast(`⚠️ ${res.message || 'Could not auto-generate AWB.'}`, 'error');
    }
  };

  const handleSaveDispatch = () => {
    if (!editingSample) return;
    const cleanTracking = dispatchData.trackingNumber.trim();
    const trackingUrl = cleanTracking
      ? getCarrierTrackingUrl(dispatchData.courierName, cleanTracking, courierGatewaysConfig?.international?.trackingUrlTemplate)
      : '';
    const patch = {
      status: dispatchData.status,
      courierName: dispatchData.courierName,
      trackingNumber: cleanTracking,
      trackingUrl,
      dispatchedDate: dispatchData.dispatchedDate,
      notes: dispatchData.adminNotes.trim()
    };
    updateSampleRequest(editingSample.id, patch);

    if (notificationGatewaysConfig?.triggers?.b2bSampleUpdates !== false) {
      dispatchCustomerNotifications({
        order: { ...editingSample, ...patch },
        stage: dispatchData.status,
        segment: 'b2b',
        config: notificationGatewaysConfig,
        companyName: activeCompany?.name || 'ATSONDIKA GLOBAL TRADE',
        openInteractiveFallbacks: false
      }).catch(() => {});
    }

    if (showLiveToast) {
      showLiveToast(`✅ Sample Order ${editingSample.id} updated to "${dispatchData.status}"!`, 'success');
    }
    setEditingSample(null);
  };

  const handleExportCSV = () => {
    const csvRows = [
      ["Sample ID", "Date", "Product Name", "HS Code", "Sample Quantity", "Buyer Name", "Company", "Email", "Phone", "Country", "Port / City", "Courier Mode", "Carrier", "Account No", "Status", "AWB Tracking No", "Notes"],
      ...samples.map(s => [
        s.id, s.date, s.productName, s.hsCode, s.sampleQty,
        s.buyerName, s.companyName, s.email, s.phone,
        s.country, s.portCity, s.courierType, s.courierName, s.courierAccountNo,
        s.status, s.trackingNumber, s.notes
      ])
    ];

    const csvContent = "data:text/csv;charset=utf-8," + csvRows.map(e => e.map(x => `"${(x || '').toString().replace(/"/g, '""')}"`).join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `b2b_sample_requests_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const handleConvertToFclRfq = (s) => {
    const rfqItem = {
      id: s.productId || 'item_' + Date.now(),
      name: s.productName,
      hsCode: s.hsCode,
      category: s.category || 'agro',
      moq: '1 x 20ft FCL Container',
      unit: 'MT'
    };
    if (setSelectedRfqProducts) {
      setSelectedRfqProducts([rfqItem]);
    }
    if (setIsRfqDrawerOpen) {
      setIsRfqDrawerOpen(true);
    }
    setActiveModal(null);
    if (showLiveToast) {
      showLiveToast(`🚀 Converted Sample ${s.id} for "${s.buyerName}" into Full Container RFQ!`, 'success');
    }
  };

  const handlePrintSampleInvoice = () => {
    const sheet = document.getElementById('printableSampleManagerInvoice');
    if (!sheet) {
      window.print();
      return;
    }

    const docTitle = `COMMERCIAL SAMPLE PROFORMA INVOICE - ${activeCompany?.name || 'Atsondika Global Trade'}`;
    const printWin = window.open('', '_blank', 'width=900,height=800');

    if (printWin) {
      printWin.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
          <title>${docTitle}</title>
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <style>
            @page { size: A4 portrait; margin: 8mm; }
            * { box-sizing: border-box; }
            html, body {
              background: #ffffff !important;
              color: #111827 !important;
              margin: 0;
              padding: 12px;
              font-family: serif;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            #printableSampleManagerInvoice {
              width: 100% !important;
              max-width: 100% !important;
              margin: 0 !important;
              padding: 0 !important;
              box-shadow: none !important;
              border: none !important;
            }
            table { width: 100%; border-collapse: collapse; margin-bottom: 14px; page-break-inside: avoid; }
            th { background-color: #f3f4f6 !important; color: #111827 !important; padding: 6px; text-align: left; -webkit-print-color-adjust: exact; print-color-adjust: exact; border-top: 1px solid #111827; border-bottom: 1px solid #111827; }
            td { padding: 8px 6px; border-bottom: 1px solid #e5e7eb; }
            img { max-width: 100%; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            @media print {
              body { padding: 0; }
              #printableSampleManagerInvoice { padding: 0 !important; }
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
      document.body.classList.add('printing-sample-invoice');
      window.print();
      setTimeout(() => {
        document.body.classList.remove('printing-sample-invoice');
      }, 1000);
    }
  };

  return (
    <>
      <div className="modal-backdrop show" style={{ zIndex: 10000 }} onClick={() => setActiveModal(null)}>
        <div
          className="glass-card modal-card"
          style={{
            maxWidth: '1050px',
            width: '95vw',
            maxHeight: '92vh',
            overflowY: 'auto',
            borderRadius: '24px',
            padding: '24px',
            background: 'linear-gradient(145deg, #0b1120 0%, #030712 100%)',
            border: '1px solid rgba(45, 212, 191, 0.4)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.95)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            className="modal-close"
            onClick={() => setActiveModal(null)}
            style={{ top: '16px', right: '18px', zIndex: 10 }}
          >
            &times;
          </button>

        {/* MAIN MODAL HEADER */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '2.2rem' }}>📦</span>
              <div>
                <h3 style={{ fontSize: '1.45rem', fontWeight: 900, color: '#ffffff', margin: 0 }}>
                  {currentLang === 'gu' ? 'B2B સેમ્પલ ઓર્ડર્સ & કુરિયર ડિસ્પેચ કંટ્રોલ' : 'B2B Sample Inquiries & Courier Dispatch Center'}
                </h3>
                <span style={{ fontSize: '0.82rem', color: '#2dd4bf', fontWeight: 800 }}>
                  Total {samples.length} Global Buyer Requests • Realtime Cloud Synchronized
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: '0.8rem', color: '#4ade80', borderColor: 'rgba(34,197,94,0.4)', padding: '8px 14px' }}
              onClick={handleExportCSV}
            >
              📊 Export CSV / Excel
            </button>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginBottom: '18px', background: 'rgba(255,255,255,0.02)', padding: '10px', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.08)' }}>
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', flex: 1 }}>
            {[
              { id: 'all', label: `All (${counts.all})` },
              { id: 'pending', label: `⏳ Pending (${counts.pending})` },
              { id: 'approved', label: `📦 Approved (${counts.approved})` },
              { id: 'dispatched', label: `✈️ Dispatched (${counts.dispatched})` },
              { id: 'delivered', label: `✅ Delivered (${counts.delivered})` }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                style={{
                  background: statusFilter === tab.id ? 'linear-gradient(135deg, #0d9488, #14b8a6)' : 'rgba(255,255,255,0.04)',
                  color: statusFilter === tab.id ? '#ffffff' : '#94a3b8',
                  border: statusFilter === tab.id ? '1px solid #2dd4bf' : '1px solid rgba(255,255,255,0.1)',
                  padding: '6px 12px',
                  borderRadius: '20px',
                  fontSize: '0.78rem',
                  fontWeight: 800,
                  cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div style={{ minWidth: '240px' }}>
            <input
              type="text"
              className="form-control"
              placeholder="🔍 Search by buyer, company, country, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ fontSize: '0.82rem', padding: '6px 12px' }}
            />
          </div>
        </div>

        {/* SAMPLES TABLE / LIST */}
        {filteredSamples.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: 'rgba(255,255,255,0.02)', borderRadius: '16px', border: '1px dashed rgba(255,255,255,0.15)' }}>
            <div style={{ fontSize: '3rem', marginBottom: '10px' }}>📭</div>
            <h4 style={{ fontSize: '1.1rem', color: '#cbd5e1', margin: '0 0 4px 0' }}>
              No sample requests found matching "{statusFilter}" filter.
            </h4>
            <span style={{ fontSize: '0.8rem', color: '#64748b' }}>
              New sample orders placed by global buyers will appear here in real time.
            </span>
          </div>
        ) : (
          <div style={{ overflowX: 'auto', borderRadius: '14px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', textAlign: 'left' }}>
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.05)', borderBottom: '1px solid rgba(255,255,255,0.12)', color: '#94a3b8' }}>
                  <th style={{ padding: '10px 12px' }}>Sample ID & Date</th>
                  <th style={{ padding: '10px 12px' }}>Product & Sample Qty</th>
                  <th style={{ padding: '10px 12px' }}>Buyer & Overseas Importer</th>
                  <th style={{ padding: '10px 12px' }}>Courier & AWB Tracking</th>
                  <th style={{ padding: '10px 12px' }}>Status</th>
                  <th style={{ padding: '10px 12px', textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSamples.map(sample => {
                  const statusInfo = STATUS_CONFIG[sample.status || 'pending'] || STATUS_CONFIG.pending;

                  return (
                    <tr
                      key={sample.id}
                      style={{
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                        background: 'rgba(255,255,255,0.015)'
                      }}
                    >
                      {/* ID & Date */}
                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        <strong style={{ color: '#2dd4bf', display: 'block', fontSize: '0.86rem' }}>
                          {sample.id}
                        </strong>
                        <span style={{ fontSize: '0.72rem', color: '#64748b' }}>
                          {sample.date}
                        </span>
                      </td>

                      {/* Product */}
                      <td style={{ padding: '12px', minWidth: '180px' }}>
                        <strong style={{ color: '#ffffff', display: 'block', fontSize: '0.86rem' }}>
                          {sample.productName}
                        </strong>
                        <div style={{ fontSize: '0.74rem', color: '#38bdf8', marginTop: '2px' }}>
                          HS: {sample.hsCode} • <b>{sample.sampleQty}</b>
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#94a3b8', fontStyle: 'italic', marginTop: '2px' }}>
                          {sample.evaluationPurpose}
                        </div>
                      </td>

                      {/* Buyer */}
                      <td style={{ padding: '12px', minWidth: '190px' }}>
                        <strong style={{ color: '#ffffff', display: 'block', fontSize: '0.86rem' }}>
                          {sample.buyerName}
                        </strong>
                        <span style={{ fontSize: '0.75rem', color: '#facc15', fontWeight: 700, display: 'block' }}>
                          🏢 {sample.companyName}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>
                          📍 {sample.portCity}, <b>{sample.country}</b>
                        </span>
                        <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: '2px' }}>
                          📞 {sample.phone} | ✉️ {sample.email}
                        </div>
                      </td>

                      {/* Courier */}
                      <td style={{ padding: '12px', minWidth: '170px' }}>
                        <span style={{ fontSize: '0.78rem', color: '#ffffff', fontWeight: 800, display: 'block' }}>
                          {sample.courierName}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: sample.courierType === 'freight_collect' ? '#38bdf8' : '#f59e0b', fontWeight: 700 }}>
                          {sample.courierType === 'freight_collect' ? `Collect A/c: ${sample.courierAccountNo}` : 'Prepaid Air Express'}
                        </span>
                        {sample.trackingNumber ? (
                          <div style={{ marginTop: '4px' }}>
                            <span style={{ fontSize: '0.72rem', background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', padding: '2px 6px', borderRadius: '4px', fontWeight: 800 }}>
                              AWB: {sample.trackingNumber}
                            </span>
                          </div>
                        ) : (
                          <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '2px' }}>
                            (AWB Pending)
                          </div>
                        )}
                      </td>

                      {/* Status */}
                      <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                            background: statusInfo.bg,
                            color: statusInfo.color,
                            border: `1px solid ${statusInfo.border}`,
                            padding: '3px 10px',
                            borderRadius: '20px',
                            fontSize: '0.75rem',
                            fontWeight: 800
                          }}
                        >
                          <span>{statusInfo.icon}</span> {currentLang === 'gu' ? statusInfo.labelGu : statusInfo.label}
                        </span>
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '12px', textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <div style={{ display: 'inline-flex', gap: '6px', alignItems: 'center' }}>
                          {/* Dispatch / Update */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#2dd4bf', borderColor: 'rgba(45, 212, 191, 0.4)' }}
                            onClick={() => handleOpenDispatch(sample)}
                            title="Update Status & Tracking AWB"
                          >
                            ✏️ Update / AWB
                          </button>

                          {/* Customs Invoice */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                            onClick={() => setInvoicePreviewSample(sample)}
                            title="View / Print WCO 9803 Sample Invoice"
                          >
                            📄 Invoice
                          </button>

                          {/* Multi-Channel Notify B2B Buyer (SMS / WhatsApp / Email) */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#38bdf8', borderColor: 'rgba(56, 189, 248, 0.4)' }}
                            onClick={async () => {
                              const res = await dispatchCustomerNotifications({
                                order: sample,
                                stage: sample.status || 'approved',
                                segment: 'b2b',
                                config: notificationGatewaysConfig,
                                companyName: activeCompany?.name || 'ATSONDIKA GLOBAL TRADE',
                                openInteractiveFallbacks: true
                              });
                              const parts = [];
                              if (res.contactsPresent.phone) parts.push(`SMS: ${res.sms.message}`);
                              if (res.contactsPresent.whatsapp) parts.push(`WA: ${res.whatsapp.message}`);
                              if (res.contactsPresent.email) parts.push(`Email: ${res.email.message}`);
                              if (showLiveToast) showLiveToast(parts.length ? `📨 B2B Notify: ${parts.join(' | ')}` : '⚠️ No phone or email on sample request.', parts.length ? 'info' : 'error');
                            }}
                            title="Notify B2B Buyer across provided channels (SMS, WhatsApp & Email)"
                          >
                            📨 Notify All
                          </button>

                          {/* WhatsApp Buyer */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#4ade80', borderColor: 'rgba(74, 222, 128, 0.4)' }}
                            onClick={() => {
                              const cleanPhone = (sample.phone || '').replace(/[^0-9]/g, '');
                              const msg = encodeURIComponent(
                                `Hello ${sample.buyerName},\n\n` +
                                `Greetings from ${activeCompany?.name || 'Atsondika Global Trade'}! Regarding your sample request [${sample.id}] for *${sample.productName}*:\n\n` +
                                `Status: *${sample.status === 'dispatched' ? 'DISPATCHED VIA AIR EXPRESS' : (sample.status || 'IN PACKAGING')}*\n` +
                                (sample.trackingNumber ? `Carrier: *${sample.courierName}*\nAWB Tracking No: *${sample.trackingNumber}*\n` : '') +
                                `Destination: ${sample.portCity}, ${sample.country}\n\n` +
                                `Please feel free to connect for any questions. Thank you!`
                              );
                              window.open(`https://wa.me/${cleanPhone || '917861997755'}?text=${msg}`, '_blank');
                            }}
                            title="Message Buyer on WhatsApp"
                          >
                            💬
                          </button>

                          {/* Convert to Full Container RFQ */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#f59e0b', borderColor: 'rgba(245, 158, 11, 0.4)' }}
                            onClick={() => handleConvertToFclRfq(sample)}
                            title="Convert to Full Container (FCL/LCL) RFQ"
                          >
                            🚀 FCL Deal
                          </button>

                          {/* Delete */}
                          <button
                            type="button"
                            className="btn-secondary"
                            style={{ fontSize: '0.74rem', padding: '4px 8px', color: '#f87171', borderColor: 'rgba(248, 113, 113, 0.4)' }}
                            onClick={() => {
                              if (confirm(`🗑️ Delete sample request "${sample.id}" for ${sample.buyerName}?`)) {
                                deleteSampleRequest(sample.id);
                              }
                            }}
                            title="Delete Request"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>

    {/* CUSTOMS INVOICE PREVIEW MODAL */}
    {invoicePreviewSample && (
      <div
        className="sample-invoice-modal-backdrop"
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(2, 6, 23, 0.92)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          zIndex: 100050,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '24px 16px 40px 16px',
          overflowY: 'auto'
        }}
        onClick={() => setInvoicePreviewSample(null)}
      >
        <div
          style={{
            background: '#ffffff',
            color: '#111827',
            width: '100%',
            maxWidth: '820px',
            borderRadius: '16px',
            padding: '24px 30px',
            boxShadow: '0 25px 70px rgba(0,0,0,0.7)',
            fontFamily: 'serif',
            position: 'relative',
            margin: '20px auto'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {/* Top Sticky Controls Header */}
          <div
            className="sample-invoice-top-controls"
            style={{
              position: 'sticky',
              top: '-24px',
              zIndex: 100,
              background: '#ffffff',
              borderBottom: '2px solid #0284c7',
              padding: '10px 0 14px 0',
              marginBottom: '18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '12px',
              flexWrap: 'wrap',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.4rem' }}>📄</span>
              <div>
                <div style={{ fontSize: '0.92rem', fontWeight: 900, color: '#0f172a' }}>
                  {currentLang === 'gu' ? 'કમર્શિયલ સેમ્પલ પ્રોફોર્મા ઇન્વોઇસ' : 'Commercial Sample Proforma Invoice'}
                </div>
                <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 700 }}>
                  WCO HS 9803 • International Commercial Sample Declaration
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <button
                type="button"
                onClick={handlePrintSampleInvoice}
                style={{
                  background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                  color: '#ffffff',
                  border: 'none',
                  padding: '10px 22px',
                  borderRadius: '10px',
                  fontWeight: 900,
                  cursor: 'pointer',
                  fontSize: '0.92rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)'
                }}
              >
                <span style={{ fontSize: '1.1rem' }}>📥</span>
                <span>{currentLang === 'gu' ? 'PDF ડાઉનલોડ કરો / પ્રિન્ટ કરો' : 'Download PDF / Print'}</span>
              </button>

              <button
                type="button"
                onClick={() => setInvoicePreviewSample(null)}
                style={{
                  background: '#f1f5f9',
                  color: '#334155',
                  border: '1px solid #cbd5e1',
                  padding: '10px 18px',
                  borderRadius: '10px',
                  fontWeight: 800,
                  cursor: 'pointer',
                  fontSize: '0.88rem'
                }}
              >
                ✕ {currentLang === 'gu' ? 'બંધ કરો' : 'Close'}
              </button>
            </div>
          </div>

          {/* Printable Invoice Sheet */}
          <div id="printableSampleManagerInvoice">
            <div style={{ textAlign: 'center', borderBottom: '1px solid #111827', paddingBottom: '10px', marginBottom: '14px' }}>
              <h2 style={{ margin: '0 0 4px 0', fontSize: '1.4rem', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1px', color: '#000000' }}>
                {activeCompany?.name || 'Atsondika Global Trade'}
              </h2>
              <div style={{ fontSize: '0.82rem', color: '#4b5563', lineHeight: '1.4' }}>
                {activeCompany?.tagline || 'GLOBAL TRADING HOUSE & EXPORT HOUSE'}<br />
                {activeCompany?.address || 'Surat, Gujarat, India - 395006'} | Phone: {activeCompany?.phone || '+91 78619 97755'}<br />
                Email: {activeCompany?.email || 'info@atsondikaglobaltrade.com'} | GSTIN: {activeCompany?.gstin || '24AAACA0000A1Z5'}
              </div>
              <div style={{ marginTop: '8px', display: 'inline-block', background: '#000000', color: '#ffffff', padding: '3px 14px', fontWeight: 800, fontSize: '0.85rem', textTransform: 'uppercase' }}>
                COMMERCIAL SAMPLE PROFORMA INVOICE
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', fontSize: '0.82rem', marginBottom: '14px' }}>
              <div style={{ border: '1px solid #d1d5db', padding: '10px', borderRadius: '6px' }}>
                <strong style={{ display: 'block', borderBottom: '1px solid #e5e7eb', paddingBottom: '4px', marginBottom: '4px', textTransform: 'uppercase', color: '#374151' }}>
                  Shipper / Exporter:
                </strong>
                <strong>{activeCompany?.name || 'Atsondika Global Trade'}</strong><br />
                {activeCompany?.address || 'Surat, Gujarat, India'}<br />
                Origin: <b>INDIA</b>
              </div>

              <div style={{ border: '1px solid #d1d5db', padding: '10px', borderRadius: '6px' }}>
                <strong style={{ display: 'block', borderBottom: '1px solid #e5e7eb', paddingBottom: '4px', marginBottom: '4px', textTransform: 'uppercase', color: '#374151' }}>
                  Consignee / Importer:
                </strong>
                <strong>{invoicePreviewSample.buyerName}</strong> ({invoicePreviewSample.companyName})<br />
                {invoicePreviewSample.address}<br />
                {invoicePreviewSample.portCity}, <b>{invoicePreviewSample.country}</b><br />
                Phone: {invoicePreviewSample.phone} | Email: {invoicePreviewSample.email}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', background: '#f9fafb', padding: '8px 12px', border: '1px solid #e5e7eb', borderRadius: '6px', marginBottom: '14px' }}>
              <div><b>Sample Invoice:</b> {invoicePreviewSample.id}</div>
              <div><b>Date:</b> {invoicePreviewSample.date}</div>
              <div><b>AWB / Tracking:</b> {invoicePreviewSample.trackingNumber || 'PENDING DISPATCH'}</div>
              <div><b>Courier:</b> {invoicePreviewSample.courierName}</div>
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.82rem', marginBottom: '14px' }}>
              <thead>
                <tr style={{ background: '#f3f4f6', borderTop: '1px solid #111827', borderBottom: '1px solid #111827' }}>
                  <th style={{ padding: '6px', textAlign: 'left' }}>Item #</th>
                  <th style={{ padding: '6px', textAlign: 'left' }}>Description of Goods</th>
                  <th style={{ padding: '6px', textAlign: 'center' }}>HS Tariff Code</th>
                  <th style={{ padding: '6px', textAlign: 'center' }}>Sample Qty</th>
                  <th style={{ padding: '6px', textAlign: 'right' }}>Declared Value (USD)</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e5e7eb' }}>
                  <td style={{ padding: '8px 6px' }}>1</td>
                  <td style={{ padding: '8px 6px' }}>
                    <b>{invoicePreviewSample.productName}</b><br />
                    <span style={{ fontSize: '0.75rem', color: '#4b5563' }}>
                      Purpose: {invoicePreviewSample.evaluationPurpose}
                    </span>
                  </td>
                  <td style={{ padding: '8px 6px', textAlign: 'center' }}>{invoicePreviewSample.hsCode}</td>
                  <td style={{ padding: '8px 6px', textAlign: 'center' }}>{invoicePreviewSample.sampleQty}</td>
                  <td style={{ padding: '8px 6px', textAlign: 'right' }}>$10.00</td>
                </tr>
              </tbody>
            </table>

            <div style={{ border: '1px dashed #9ca3af', padding: '10px 12px', fontSize: '0.78rem', background: '#fffbeb', color: '#92400e', marginBottom: '16px', lineHeight: '1.4' }}>
              <strong>⚠️ LEGAL CUSTOMS DECLARATION:</strong><br />
              "WE HEREBY DECLARE THAT THE CONTENTS OF THIS SHIPMENT ARE FREE COMMERCIAL SAMPLES OF NO COMMERCIAL VALUE, SENT SOLELY FOR LABORATORY TESTING, INSPECTION AND EVALUATION PURPOSES. VALUE DECLARED HEREIN ($10.00 USD) IS STRICTLY FOR CUSTOMS CLEARANCE PURPOSES ONLY PER WCO HS 9803 REGULATIONS."
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '20px' }}>
              <div style={{ textAlign: 'center' }}>
                <img
                  src={activeCompany?.stamp || generateDigitalRoundStampSvg(activeCompany?.name || 'ATSONDIKA GLOBAL TRADE', activeCompany?.apedaReg || activeCompany?.gstin || 'REGISTERED EXPORTER')}
                  alt="Official Export Seal"
                  style={{ width: '105px', height: '105px', objectFit: 'contain', margin: '0 auto', display: 'block' }}
                />
                <div style={{ fontSize: '0.72rem', color: '#0369a1', fontWeight: 800, marginTop: '4px' }}>
                  OFFICIAL EXPORT SEAL
                </div>
              </div>

              <div style={{ textAlign: 'right', fontSize: '0.82rem' }}>
                <div style={{ fontWeight: 800, color: '#111827', textTransform: 'uppercase' }}>
                  For {activeCompany?.name || 'Atsondika Global Trade'}
                </div>
                <div style={{ margin: '14px 0 4px 0', fontSize: '1.1rem', fontFamily: 'cursive', color: '#1e3a8a' }}>
                  Authorized Signatory
                </div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', borderTop: '1px solid #9ca3af', paddingTop: '4px' }}>
                  Export Director / Documentation Officer
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Action Bar */}
          <div
            className="sample-invoice-bottom-controls"
            style={{
              marginTop: '28px',
              paddingTop: '18px',
              borderTop: '2px solid #e2e8f0',
              display: 'flex',
              justifyContent: 'center',
              gap: '14px',
              fontFamily: 'system-ui, -apple-system, sans-serif'
            }}
          >
            <button
              type="button"
              onClick={handlePrintSampleInvoice}
              style={{
                background: 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '12px 28px',
                borderRadius: '10px',
                fontWeight: 900,
                cursor: 'pointer',
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 4px 15px rgba(2, 132, 199, 0.4)'
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>📥</span>
              <span>{currentLang === 'gu' ? 'PDF ડાઉનલોડ કરો / પ્રિન્ટ કરો' : 'Download PDF / Print Invoice'}</span>
            </button>
            <button
              type="button"
              onClick={() => setInvoicePreviewSample(null)}
              style={{
                background: '#f1f5f9',
                color: '#334155',
                border: '1px solid #cbd5e1',
                padding: '12px 22px',
                borderRadius: '10px',
                fontWeight: 800,
                cursor: 'pointer',
                fontSize: '0.92rem'
              }}
            >
              ✕ {currentLang === 'gu' ? 'બંધ કરો' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    )}

    {/* DISPATCH / EDIT MODAL */}
    {editingSample && (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(2, 6, 23, 0.9)',
          backdropFilter: 'blur(6px)',
          WebkitBackdropFilter: 'blur(6px)',
          zIndex: 100060,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '16px'
        }}
        onClick={() => setEditingSample(null)}
      >
        <div
          style={{
            background: '#0f172a',
            color: '#ffffff',
            width: '100%',
            maxWidth: '520px',
            borderRadius: '18px',
            padding: '24px',
            border: '1px solid rgba(45, 212, 191, 0.4)',
            boxShadow: '0 25px 60px rgba(0,0,0,0.9)'
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <h3 style={{ margin: '0 0 14px 0', fontSize: '1.25rem', fontWeight: 900, color: '#2dd4bf', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span>📦</span> Update Sample Dispatch [{editingSample.id}]
          </h3>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>
              Status:
            </label>
            <select
              className="form-control"
              value={dispatchData.status}
              onChange={(e) => setDispatchData({ ...dispatchData, status: e.target.value })}
            >
              <option value="pending">⏳ Pending Review</option>
              <option value="approved">📦 Approved & Packaging</option>
              <option value="dispatched">✈️ Dispatched / In-Transit</option>
              <option value="delivered">✅ Delivered to Buyer</option>
              <option value="rejected">❌ Rejected</option>
            </select>
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>
              Courier Carrier:
            </label>
            <select
              className="form-control"
              value={useCustomSampleCourier || (dispatchData.courierName && !courierChoices.includes(dispatchData.courierName)) ? '__custom__' : (dispatchData.courierName || courierChoices[0] || '')}
              onChange={(e) => {
                const val = e.target.value;
                if (val === '__custom__') {
                  setUseCustomSampleCourier(true);
                  setDispatchData({ ...dispatchData, courierName: '' });
                } else {
                  setUseCustomSampleCourier(false);
                  setDispatchData({ ...dispatchData, courierName: val });
                }
              }}
            >
              {courierChoices.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="__custom__">✏️ Custom / Other Courier</option>
            </select>
            {(useCustomSampleCourier || (dispatchData.courierName && !courierChoices.includes(dispatchData.courierName))) && (
              <input
                type="text"
                className="form-control"
                style={{ marginTop: '8px' }}
                placeholder="Type custom courier carrier..."
                value={dispatchData.courierName}
                onChange={(e) => setDispatchData({ ...dispatchData, courierName: e.target.value })}
              />
            )}
          </div>

          <div style={{ marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', margin: 0 }}>
                Airway Bill (AWB) Tracking Number:
              </label>
              {courierGatewaysConfig?.international?.status === 'active' && (
                <button
                  type="button"
                  onClick={handleAutoBookIntlCourier}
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
                >
                  ⚡ Auto-AWB
                </button>
              )}
            </div>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. DHL-8839201948 / 9876543210"
              value={dispatchData.trackingNumber}
              onChange={(e) => setDispatchData({ ...dispatchData, trackingNumber: e.target.value })}
            />
          </div>

          <div style={{ marginBottom: '12px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>
              Dispatched Date:
            </label>
            <input
              type="date"
              className="form-control"
              value={dispatchData.dispatchedDate}
              onChange={(e) => setDispatchData({ ...dispatchData, dispatchedDate: e.target.value })}
            />
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', color: '#94a3b8', marginBottom: '4px' }}>
              Internal Notes / Packing Details:
            </label>
            <textarea
              className="form-control"
              rows={2}
              placeholder="e.g. Lab Phytosanitary Certificate #8849 enclosed in pouch."
              value={dispatchData.adminNotes}
              onChange={(e) => setDispatchData({ ...dispatchData, adminNotes: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setEditingSample(null)}
            >
              Cancel
            </button>
            <button
              type="button"
              className="btn-primary"
              style={{ background: 'linear-gradient(135deg, #10b981, #059669)', fontWeight: 800 }}
              onClick={handleSaveDispatch}
            >
              Save & Update Status
            </button>
          </div>
        </div>
      </div>
    )}
  </>
  );
}
