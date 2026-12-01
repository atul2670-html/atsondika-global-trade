import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getGlobalGatewayName } from '../utils/paymentHelpers';
import { getCarrierTrackingUrl } from '../utils/courierHelpers';

const DEMO_ORDERS = [
  {
    id: 'EXP-2026-8801',
    blNumber: 'BL-ADIDEV-99201',
    containerNo: 'MSCU-884920-1',
    client: 'Al-Maktoum Trading LLC',
    destination: 'Jebel Ali Port, Dubai, UAE',
    vessel: 'MSC MEDITERRANEAN V.204',
    product: 'Premium Cumin Seeds 99% Pure & Basmati Rice 1121',
    quantity: '2 x 20ft FCL (48 MT)',
    status: 'IN_TRANSIT',
    progress: 70,
    eta: '2026-08-16',
    timeline: [
      { step: 1, title: 'Order & RFQ Confirmed', date: '2026-08-01', status: 'completed', desc: 'Contract signed & Advance Payment Verified' },
      { step: 2, title: 'APEDA & ISO Quality Audit', date: '2026-08-04', status: 'completed', desc: 'Laboratory Certificate & Phytosanitary Issued' },
      { step: 3, title: 'Container Stuffing at Factory', date: '2026-08-06', status: 'completed', desc: '20ft Containers sealed with Custom Bolt Seals' },
      { step: 4, title: 'Customs Clearance (Hazira/Surat Port)', date: '2026-08-08', status: 'completed', desc: 'Shipping Bill Passed & Port Gate-In Complete' },
      { step: 5, title: 'Vessel Departed Port', date: '2026-08-10', status: 'active', desc: 'Sailing Arabian Sea en-route to Jebel Ali Port' },
      { step: 6, title: 'Destination Customs & Delivery', date: '2026-08-16', status: 'pending', desc: 'Arrival at Jebel Ali Port, UAE' }
    ]
  },
  {
    id: 'EXP-2026-8802',
    blNumber: 'BL-ADIDEV-77405',
    containerNo: 'MAEU-339210-4',
    client: 'Dubois Import-Export S.A.',
    destination: 'Port of Marseille, France',
    vessel: 'MAERSK MC-KINNEY V.402',
    product: 'Used Textile CNC Machines & Jute Eco Bags',
    quantity: '1 x 40ft HQ FCL',
    status: 'CUSTOMS_CLEARED',
    progress: 45,
    eta: '2026-08-25',
    timeline: [
      { step: 1, title: 'Order & RFQ Confirmed', date: '2026-08-03', status: 'completed', desc: 'Proforma Invoice Accepted' },
      { step: 2, title: 'Quality Audit & Machine Testing', date: '2026-08-06', status: 'completed', desc: 'Video Inspection & Wooden Box Packaging' },
      { step: 3, title: 'Customs Clearance at Mundra Port', date: '2026-08-11', status: 'completed', desc: 'Export Duty & Chamber of Commerce Document Seals' },
      { step: 4, title: 'Vessel Departure', date: '2026-08-14', status: 'active', desc: 'Scheduled for Loading on Maersk Vessel' },
      { step: 5, title: 'Destination Customs Clearance', date: '2026-08-24', status: 'pending', desc: 'Marseille Port Customs Entry' },
      { step: 6, title: 'Delivered to Customer Warehouse', date: '2026-08-25', status: 'pending', desc: 'Final Unloading in France' }
    ]
  }
];

const loadLocalCustomerOrders = (contextOrders) => {
  if (Array.isArray(contextOrders) && contextOrders.length > 0) {
    return contextOrders;
  }
  try {
    const parsed = JSON.parse(localStorage.getItem('site_customer_orders_v1') || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
};

const formatLocalOrderForTracker = (ord) => {
  const orderDate = ord.date || ord.orderDate || new Date().toLocaleDateString('en-IN');
  const txnRef = ord.utrRef || ('TXN-' + String(ord.orderId || '').replace(/[^0-9]/g, ''));
  const itemsText = (Array.isArray(ord.items) && ord.items.length > 0)
    ? ord.items.map(it => `${it.name} (${it.qty} ${it.unit || 'pcs'})`).join(', ')
    : 'Local Trade Order';
  const totalFormatted = `₹${Number(ord.totalAmount || 0).toLocaleString('en-IN')}`;
  const isCod = String(ord.paymentMethod || '').toUpperCase() === 'COD';

  const stage = ord.dispatchStatus || 'confirmed';
  const isPackagingDone = stage === 'packaging' || stage === 'dispatched' || stage === 'delivered';
  const isDispatchedDone = stage === 'dispatched' || stage === 'delivered';
  const isDeliveredDone = stage === 'delivered';

  const progressMap = {
    confirmed: 40,
    packaging: 60,
    dispatched: 80,
    delivered: 100
  };
  const statusLabelMap = {
    confirmed: isCod ? 'COD_CONFIRMED' : 'PAYMENT_CONFIRMED',
    packaging: 'QC_AND_PACKAGING_DONE',
    dispatched: 'DISPATCHED_IN_TRANSIT',
    delivered: 'DELIVERED'
  };

  const courierDisplay = ord.courierName
    ? `${ord.courierName}${ord.trackingNumber ? ` (${ord.trackingNumber})` : ''}`
    : (ord.company || 'Atsondika Express Logistics');

  return {
    id: ord.orderId,
    blNumber: ord.trackingNumber ? `${txnRef} | LR: ${ord.trackingNumber}` : txnRef,
    containerNo: `${ord.paymentMethod || 'ONLINE'} • ${ord.paymentStatus || 'PAID'}`,
    client: `${ord.customerName || 'Valued Customer'}${ord.phone ? ` (${ord.phone})` : ''}`,
    destination: `${ord.deliveryAddress || 'Customer Delivery Address'}${ord.pincode ? ` - ${ord.pincode}` : ''}`,
    vessel: courierDisplay,
    product: itemsText,
    quantity: `Total Paid: ${totalFormatted}`,
    status: statusLabelMap[stage] || 'PAYMENT_CONFIRMED',
    progress: progressMap[stage] ?? 40,
    eta: isDeliveredDone ? `Delivered (${ord.deliveredDate || 'Completed'})` : (isDispatchedDone ? '1 - 2 Business Days' : '2 - 4 Business Days'),
    isLocalOrder: true,
    dispatchStage: stage,
    deliveryOtp: ord.deliveryOtp || '',
    deliveryOtpVerified: !!ord.deliveryOtpVerified,
    otpVerifiedAt: ord.otpVerifiedAt || '',
    courierName: ord.courierName || '',
    trackingNumber: ord.trackingNumber || '',
    trackingUrl: ord.trackingUrl || (ord.trackingNumber ? getCarrierTrackingUrl(ord.courierName, ord.trackingNumber) : ''),
    paymentStatus: ord.paymentStatus || 'PAID (Successful)',
    timeline: [
      {
        step: 1,
        title: 'Order Placed & Confirmed',
        date: orderDate,
        status: 'completed',
        desc: `Order ${ord.orderId} confirmed for ${ord.customerName || 'Customer'}.`
      },
      {
        step: 2,
        title: isCod ? 'COD Verification Confirmed' : `Payment Confirmed (${ord.paymentMethod || 'ONLINE'})`,
        date: orderDate,
        status: 'completed',
        desc: isCod
          ? `Cash on Delivery verified. Payable on delivery: ${totalFormatted}.`
          : `Paid ${totalFormatted} successfully. Transaction Ref: ${txnRef}.`
      },
      {
        step: 3,
        title: 'Quality Check & Dispatch Packaging',
        date: isPackagingDone ? (ord.packagingDate || 'Completed') : 'In Progress',
        status: isPackagingDone ? 'completed' : 'active',
        desc: isPackagingDone
          ? `Quality verified & securely packed for dispatch.${ord.dispatchNotes ? ' Note: ' + ord.dispatchNotes : ''}`
          : `Preparing & packing ${itemsText} at warehouse.`
      },
      {
        step: 4,
        title: 'Dispatched via Local Courier / Transport',
        date: isDispatchedDone ? (ord.dispatchDate || 'Dispatched') : (isPackagingDone ? 'Ready for Pickup' : 'Scheduled'),
        status: isDispatchedDone ? 'completed' : (isPackagingDone ? 'active' : 'pending'),
        desc: isDispatchedDone
          ? `Handed over to ${ord.courierName || 'Courier'}.${ord.trackingNumber ? ` Tracking / LR No: ${ord.trackingNumber}.` : ''} En-route to ${ord.deliveryAddress || 'customer address'}.`
          : `Dispatching to ${ord.deliveryAddress || 'delivery address'}${ord.pincode ? ` (${ord.pincode})` : ''}.`
      },
      {
        step: 5,
        title: isDeliveredDone && ord.deliveryOtpVerified ? 'Delivered to Customer (OTP Verified ✓)' : 'Delivered to Customer',
        date: isDeliveredDone ? (ord.deliveredDate || ord.otpVerifiedAt || 'Delivered') : (isDispatchedDone ? 'Out for Delivery' : 'Est. 2 - 4 Days'),
        status: isDeliveredDone ? 'completed' : (isDispatchedDone ? 'active' : 'pending'),
        desc: isDeliveredDone
          ? `Parcel received & verified via Customer Mobile OTP${ord.otpVerifiedAt ? ` on ${ord.otpVerifiedAt}` : ''}.`
          : (isDispatchedDone
              ? `Delivery agent arriving soon. Share your 6-digit Delivery OTP at handover to confirm delivery to ${ord.customerName || 'Customer'}.`
              : `Final handover with Customer Mobile OTP verification for ${ord.customerName || 'Customer'}.`)
      }
    ]
  };
};

export default function OrderTrackerModal() {
  const {
    isOrderTrackerOpen,
    setIsOrderTrackerOpen,
    trackerTargetOrderId,
    setTrackerTargetOrderId,
    customerOrdersList,
    t,
    sampleRequestsList,
    paymentGatewaysConfig,
    currentLang
  } = useApp();

  const [localOrders, setLocalOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('EXP-2026-8801');
  const [activeOrder, setActiveOrder] = useState(DEMO_ORDERS[0]);
  const [errorMessage, setErrorMessage] = useState('');
  const [revealOtp, setRevealOtp] = useState(false);

  useEffect(() => {
    if (!isOrderTrackerOpen) return;
    const savedLocal = loadLocalCustomerOrders(customerOrdersList);
    setLocalOrders(savedLocal);
    setErrorMessage('');
    setRevealOtp(false);

    const target = (trackerTargetOrderId || '').trim().toUpperCase();
    if (target) {
      const localMatch = savedLocal.find(o => String(o.orderId || '').toUpperCase() === target);
      if (localMatch) {
        const formatted = formatLocalOrderForTracker(localMatch);
        setActiveOrder(formatted);
        setSearchQuery(formatted.id);
        if (setTrackerTargetOrderId) setTrackerTargetOrderId('');
        return;
      }
      const demoMatch = DEMO_ORDERS.find(o => o.id.toUpperCase() === target);
      if (demoMatch) {
        setActiveOrder(demoMatch);
        setSearchQuery(demoMatch.id);
        if (setTrackerTargetOrderId) setTrackerTargetOrderId('');
        return;
      }
      if (setTrackerTargetOrderId) setTrackerTargetOrderId('');
    }

    // Keep currently viewed local order updated if customerOrdersList changed
    if (activeOrder?.isLocalOrder && savedLocal.length > 0) {
      const refreshedCurrent = savedLocal.find(o => String(o.orderId || '').toUpperCase() === String(activeOrder.id || '').toUpperCase());
      if (refreshedCurrent) {
        setActiveOrder(formatLocalOrderForTracker(refreshedCurrent));
        return;
      }
    }

    if (savedLocal.length > 0 && savedLocal[0].orderId) {
      const latest = formatLocalOrderForTracker(savedLocal[0]);
      setActiveOrder(latest);
      setSearchQuery(latest.id);
    } else {
      setActiveOrder(DEMO_ORDERS[0]);
      setSearchQuery(DEMO_ORDERS[0].id);
    }
  }, [isOrderTrackerOpen, trackerTargetOrderId, customerOrdersList]);

  if (!isOrderTrackerOpen) return null;

  const handleSearchOrder = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setRevealOtp(false);
    const query = searchQuery.trim().toUpperCase();
    if (!query) {
      setErrorMessage('⚠️ Please enter an Order ID, Transaction Ref, Tracking No., Container No., or Sample ID.');
      return;
    }

    // 1. Check Demo FCL/LCL Container Orders
    let found = DEMO_ORDERS.find(
      o => o.id.toUpperCase().includes(query) ||
           o.blNumber.toUpperCase().includes(query) ||
           o.containerNo.toUpperCase().includes(query) ||
           o.client.toUpperCase().includes(query)
    );

    // 2. Check Confirmed Local Trade Orders
    const freshLocalOrders = loadLocalCustomerOrders(customerOrdersList);
    setLocalOrders(freshLocalOrders);
    if (!found && freshLocalOrders.length > 0) {
      const localMatch = freshLocalOrders.find(o => {
        const orderId = String(o.orderId || '').toUpperCase();
        const utrRef = String(o.utrRef || '').toUpperCase();
        const custName = String(o.customerName || '').toUpperCase();
        const phone = String(o.phone || '').toUpperCase();
        const trackingNo = String(o.trackingNumber || '').toUpperCase();
        const courierName = String(o.courierName || '').toUpperCase();
        const itemsMatch = Array.isArray(o.items) && o.items.some(it => String(it.name || '').toUpperCase().includes(query));
        return orderId.includes(query) || utrRef.includes(query) || custName.includes(query) || phone.includes(query) || trackingNo.includes(query) || courierName.includes(query) || itemsMatch;
      });
      if (localMatch) {
        found = formatLocalOrderForTracker(localMatch);
      }
    }

    // 3. Check B2B Air Express Sample Requests
    if (!found && Array.isArray(sampleRequestsList)) {
      const sampleMatch = sampleRequestsList.find(
        s => (s.id || '').toUpperCase().includes(query) ||
             (s.trackingNumber || '').toUpperCase().includes(query) ||
             (s.buyerName || '').toUpperCase().includes(query) ||
             (s.companyName || '').toUpperCase().includes(query)
      );

      if (sampleMatch) {
        const isDispatched = sampleMatch.status === 'dispatched';
        const isDelivered = sampleMatch.status === 'delivered';
        const isApproved = sampleMatch.status === 'approved';

        found = {
          id: sampleMatch.id,
          blNumber: sampleMatch.trackingNumber || `AWB-${sampleMatch.id}`,
          containerNo: `${sampleMatch.courierName} Air Express`,
          client: `${sampleMatch.buyerName} (${sampleMatch.companyName})`,
          destination: `${sampleMatch.portCity}, ${sampleMatch.country}`,
          vessel: `${sampleMatch.courierName} Air Cargo`,
          product: `${sampleMatch.productName} [Sample: ${sampleMatch.sampleQty}]`,
          quantity: sampleMatch.sampleQty,
          status: isDelivered ? 'DELIVERED' : (isDispatched ? 'IN_TRANSIT' : (isApproved ? 'PACKAGING' : 'PENDING_REVIEW')),
          progress: isDelivered ? 100 : (isDispatched ? 70 : (isApproved ? 35 : 15)),
          eta: '3 - 5 Business Days',
          timeline: [
            { step: 1, title: 'Sample Request Verified', date: sampleMatch.date?.split(' ')[0] || '2026-08-10', status: 'completed', desc: 'Commercial sample request approved by export department.' },
            { step: 2, title: 'Quality Inspection & Lab Packing', date: sampleMatch.date?.split(' ')[0] || '2026-08-11', status: (isApproved || isDispatched || isDelivered) ? 'completed' : 'active', desc: 'Moisture-controlled vacuum foil sealing & Phytosanitary/COA documentation.' },
            { step: 3, title: `Air Courier Dispatch (${sampleMatch.courierName})`, date: sampleMatch.dispatchedDate || '2026-08-12', status: (isDispatched || isDelivered) ? 'completed' : 'pending', desc: sampleMatch.trackingNumber ? `Handed over to carrier. AWB Tracking: ${sampleMatch.trackingNumber}` : 'Scheduled for air courier pickup.' },
            { step: 4, title: 'International Air Transit', date: sampleMatch.dispatchedDate || '2026-08-13', status: isDelivered ? 'completed' : (isDispatched ? 'active' : 'pending'), desc: `Air express flight en-route to ${sampleMatch.country}.` },
            { step: 5, title: 'Destination Customs Clearance', date: 'Estimated +2 Days', status: isDelivered ? 'completed' : 'pending', desc: 'WCO HS 9803 Commercial Sample entry & airport clearance.' },
            { step: 6, title: 'Final Delivery to Buyer', date: 'Estimated +3 Days', status: isDelivered ? 'completed' : 'pending', desc: `Delivery to ${sampleMatch.address}.` }
          ]
        };
      }
    }

    if (found) {
      setActiveOrder(found);
    } else {
      const sampleHint = freshLocalOrders.length > 0 ? ` Your Order: "${freshLocalOrders[0].orderId}",` : '';
      setErrorMessage(`⚠️ No active shipment found matching "${query}". Try${sampleHint} Container: "EXP-2026-8801" or Sample ID: "SMP-2026-8942".`);
    }
  };

  return (
    <div className="modal-backdrop show" style={{ zIndex: 99999 }} onClick={() => setIsOrderTrackerOpen(false)}>
      <div className="modal-card tracker-modal-card" style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ fontSize: '2rem' }}>🌐</span>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 900 }}>Realtime Shipment &amp; Order Tracker</h3>
              <span style={{ fontSize: '0.82rem', color: 'var(--text-sub)' }}>
                Amazon / Flipkart Style Global Container &amp; Local Order Tracking System
              </span>
            </div>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={() => setIsOrderTrackerOpen(false)}
            aria-label="Close Tracker"
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.1)',
              border: '1px solid rgba(255,255,255,0.25)',
              color: '#ffffff',
              fontSize: '1.2rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              flexShrink: 0
            }}
          >
            ✕
          </button>
        </div>

        {/* Search Bar */}
        <div className="tracker-search-container">
          <form onSubmit={handleSearchOrder} style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              className="tracker-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Enter Order ID (ORD-LOCAL-...), Tracking No., Container (EXP-2026-8801)..."
            />
            <button type="submit" className="btn-primary" style={{ minWidth: '140px' }}>
              🔍 Track Live
            </button>
          </form>

          {errorMessage && (
            <div style={{ color: '#ef4444', fontSize: '0.85rem', marginTop: '8px', fontWeight: 600 }}>
              {errorMessage}
            </div>
          )}

          {localOrders.length > 0 && (
            <div className="tracker-quick-demos">
              <span style={{ fontSize: '0.8rem', color: '#4ade80', fontWeight: 800 }}>Your Paid Orders:</span>
              {localOrders.slice(0, 5).map((ord, idx) => (
                <button
                  key={ord.orderId || idx}
                  type="button"
                  className={`demo-pill ${activeOrder?.id === ord.orderId ? 'active' : ''}`}
                  onClick={() => {
                    const formatted = formatLocalOrderForTracker(ord);
                    setSearchQuery(formatted.id);
                    setActiveOrder(formatted);
                    setErrorMessage('');
                    setRevealOtp(false);
                  }}
                >
                  ✅ {ord.orderId} ({ord.customerName || 'Order'})
                </button>
              ))}
            </div>
          )}

          <div className="tracker-quick-demos">
            <span style={{ fontSize: '0.8rem', color: 'var(--text-sub)' }}>Quick Demos:</span>
            {DEMO_ORDERS.map(demo => (
              <button
                key={demo.id}
                type="button"
                className={`demo-pill ${activeOrder?.id === demo.id ? 'active' : ''}`}
                onClick={() => {
                  setSearchQuery(demo.id);
                  setActiveOrder(demo);
                  setErrorMessage('');
                  setRevealOtp(false);
                }}
              >
                📍 {demo.id} ({demo.destination.split(',')[0]})
              </button>
            ))}
          </div>
        </div>

        {/* Active Order Details */}
        {activeOrder && (
          <div className="tracker-body">
            {/* Overview Card */}
            <div className="tracker-overview-card">
              <div className="tracker-overview-grid">
                <div>
                  <span className="tracker-label">{activeOrder.isLocalOrder ? 'Order / Receipt ID' : 'Order Reference'}</span>
                  <div className="tracker-val" style={{ color: 'var(--accent-teal)' }}>{activeOrder.id}</div>
                </div>
                <div>
                  <span className="tracker-label">{activeOrder.isLocalOrder ? 'Transaction / Tracking Ref' : 'Bill of Lading (BL)'}</span>
                  <div className="tracker-val">{activeOrder.blNumber}</div>
                </div>
                <div>
                  <span className="tracker-label">{activeOrder.isLocalOrder ? 'Payment & Status' : 'Container Seal No.'}</span>
                  <div className="tracker-val">{activeOrder.containerNo}</div>
                </div>
                <div>
                  <span className="tracker-label">{activeOrder.isLocalOrder ? 'Courier / Logistics' : 'Vessel & Voyage'}</span>
                  <div className="tracker-val">{activeOrder.vessel}</div>
                </div>
              </div>

              {activeOrder.isLocalOrder && (
                <div style={{ marginTop: '12px', fontSize: '0.82rem', color: 'var(--text-sub)' }}>
                  <span>👤 <b>Customer:</b> {activeOrder.client}</span>
                  {activeOrder.destination && (
                    <span style={{ marginLeft: '14px' }}>📍 <b>Destination:</b> {activeOrder.destination}</span>
                  )}
                </div>
              )}

              <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(255,255,255,0.1)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                <div>
                  <span className="tracker-label">{activeOrder.isLocalOrder ? 'Ordered Items' : 'Product Cargo'}</span>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>{activeOrder.product}</div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-sub)' }}>{activeOrder.quantity}</span>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <span className="tracker-label">Estimated Delivery (ETA)</span>
                  <div style={{ fontWeight: 900, fontSize: '1.2rem', color: '#38bdf8' }}>{activeOrder.eta}</div>
                </div>
              </div>

              {activeOrder.isLocalOrder ? (
                <div style={{ marginTop: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', padding: '10px 14px', borderRadius: '12px', fontSize: '0.78rem', color: '#6ee7b7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                    <div>
                      <strong style={{ color: 'white', display: 'block' }}>
                        {activeOrder.deliveryOtpVerified
                          ? '✅ Delivery Verified via Customer Mobile OTP'
                          : '✅ Verified Order Payment & Dispatch Active'}
                      </strong>
                      <span>
                        {activeOrder.paymentStatus}
                        {activeOrder.courierName ? ` • Courier: ${activeOrder.courierName}` : ''}
                        {activeOrder.trackingNumber ? ` • Tracking: ${activeOrder.trackingNumber}` : ''}
                      </span>
                    </div>
                    <span style={{ background: 'rgba(52,211,153,0.2)', color: '#34d399', padding: '4px 10px', borderRadius: '8px', fontWeight: 800, fontSize: '0.75rem' }}>
                      {activeOrder.deliveryOtpVerified ? '✓ OTP Verified' : '✓ Receipt Verified'}
                    </span>
                  </div>

                  {activeOrder.trackingUrl && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(56, 189, 248, 0.1)', border: '1px solid rgba(56, 189, 248, 0.35)', padding: '8px 14px', borderRadius: '10px', flexWrap: 'wrap', gap: '8px' }}>
                      <span style={{ fontSize: '0.78rem', color: '#bae6fd', fontWeight: 700 }}>
                        🚛 Carrier: <strong>{activeOrder.courierName || 'Courier'}</strong> • AWB/LR: <strong>{activeOrder.trackingNumber}</strong>
                      </span>
                      <a
                        href={activeOrder.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                        style={{ padding: '5px 12px', fontSize: '0.76rem', textDecoration: 'none', background: 'linear-gradient(135deg, #0284c7, #2563eb)' }}
                      >
                        🔗 Track Live on Carrier Website
                      </a>
                    </div>
                  )}

                  {!activeOrder.deliveryOtpVerified && activeOrder.deliveryOtp && (
                    <div style={{ background: 'rgba(245, 158, 11, 0.12)', border: '1px solid rgba(245, 158, 11, 0.4)', padding: '10px 14px', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
                      <div>
                        <strong style={{ color: '#fde047', fontSize: '0.84rem', display: 'block' }}>
                          🔐 {currentLang === 'gu' ? 'કસ્ટમર ડિલિવરી વેરીફિકેશન OTP' : 'Customer Delivery Verification OTP'}
                        </strong>
                        <span style={{ fontSize: '0.74rem', color: '#e2e8f0' }}>
                          {currentLang === 'gu'
                            ? 'માલ ડિલિવરી લેતી વખતે આ 6-ડિજિટ OTP ડિલિવરી એજન્ટને બતાવવો:'
                            : 'Share this 6-digit OTP only at parcel handover to verify delivery:'}
                        </span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{
                          padding: '6px 14px',
                          borderRadius: '8px',
                          background: 'rgba(15, 23, 42, 0.9)',
                          border: '1px solid rgba(250, 204, 21, 0.45)',
                          color: '#facc15',
                          fontSize: '1.05rem',
                          fontWeight: 900,
                          letterSpacing: '3px'
                        }}>
                          {revealOtp ? activeOrder.deliveryOtp : '••••••'}
                        </span>
                        <button
                          type="button"
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: '0.75rem' }}
                          onClick={() => setRevealOtp(prev => !prev)}
                        >
                          {revealOtp ? '🙈 Hide' : '👁️ Show OTP'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ marginTop: '14px', background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.3)', padding: '10px 14px', borderRadius: '12px', fontSize: '0.78rem', color: '#6ee7b7', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div>
                    <strong style={{ color: 'white', display: 'block' }}>🌐 {getGlobalGatewayName(paymentGatewaysConfig?.global)} B2B Inward Remittance Verified</strong>
                    <span>RBI PA-CB Certified • 0% Forex Markup • FIRA Receipt Issued</span>
                  </div>
                  <span style={{ background: 'rgba(52,211,153,0.2)', color: '#34d399', padding: '4px 10px', borderRadius: '8px', fontWeight: 800, fontSize: '0.75rem' }}>
                    ✓ FIRA Ready
                  </span>
                </div>
              )}
            </div>

            {/* Progress Bar */}
            <div style={{ margin: '24px 0 16px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '0.85rem', fontWeight: 800 }}>
                <span>Shipment Status: <span style={{ color: '#2dd4bf' }}>{activeOrder.status.replace(/_/g, ' ')}</span></span>
                <span>{activeOrder.progress}% Completed</span>
              </div>
              <div className="tracker-progress-track">
                <div
                  className="tracker-progress-fill"
                  style={{ width: `${activeOrder.progress}%` }}
                >
                  <div className="tracker-ship-icon">{activeOrder.isLocalOrder ? '🚚' : '🚢'}</div>
                </div>
              </div>
            </div>

            {/* Timeline Steps */}
            <div className="tracker-timeline">
              <h4 style={{ margin: '0 0 16px 0', fontSize: '1rem', fontWeight: 800 }}>
                {activeOrder.isLocalOrder ? 'Live Order & Delivery Timeline' : 'Live Container Journey Timeline'}
              </h4>

              <div className="timeline-container">
                {activeOrder.timeline.map((step) => (
                  <div key={step.step} className={`timeline-step ${step.status}`}>
                    <div className="step-badge">
                      {step.status === 'completed' ? '✓' : step.status === 'active' ? (activeOrder.isLocalOrder ? '🚚' : '🚢') : step.step}
                    </div>
                    <div className="step-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                        <h5 className="step-title">{step.title}</h5>
                        <span className="step-date">{step.date}</span>
                      </div>
                      <p className="step-desc">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
