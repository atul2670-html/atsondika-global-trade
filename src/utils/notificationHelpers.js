/**
 * Multi-Channel Notification & OTP Gateway Utilities (B2B Global + B2C Local)
 * Supports Paid SMS APIs (Fast2SMS, MSG91, Twilio, 2Factor, Textlocal, Custom),
 * WhatsApp (Instant wa.me Link + Paid Cloud APIs), and Email (Resend, Brevo, SendGrid, Custom, mailto fallback).
 * Automatically delivers updates across every channel provided by the customer (Mobile, WhatsApp, Email).
 */

import { getCarrierTrackingUrl } from './courierHelpers.js';

export const SMS_LOCAL_PROVIDER_OPTIONS = [
  { id: 'fast2sms', name: 'Fast2SMS India (Recommended — DLT & Quick OTP API)' },
  { id: 'msg91', name: 'MSG91 India (DLT Flow, Transactional SMS & OTP)' },
  { id: '2factor', name: '2Factor.in (High-Delivery Indian OTP & SMS)' },
  { id: 'textlocal', name: 'Textlocal India (DLT Transactional & Alerts)' },
  { id: 'kaleyra', name: 'Kaleyra / Solutions Infini (Enterprise DLT SMS)' },
  { id: 'gupshup', name: 'Gupshup India (Transactional & OTP SMS API)' },
  { id: 'valuefirst', name: 'ValueFirst (Tanla Enterprise SMS Gateway)' },
  { id: 'exotel', name: 'Exotel SMS (Cloud Telephony & Transactional SMS)' },
  { id: 'airtel_iq', name: 'Airtel IQ SMS (Direct Telco DLT Gateway)' },
  { id: 'twilio', name: 'Twilio SMS (India & Global Programmable SMS)' },
  { id: 'custom', name: '✏️ Custom / Other Indian SMS API (પોતાની SMS API લિંક)' }
];

export const SMS_GLOBAL_PROVIDER_OPTIONS = [
  { id: 'twilio', name: 'Twilio Global (Recommended — 180+ Countries B2B SMS & OTP)' },
  { id: 'vonage', name: 'Vonage / Nexmo (Global Enterprise SMS API)' },
  { id: 'msg91_global', name: 'MSG91 International (Global B2B SMS & OTP)' },
  { id: 'sinch', name: 'Sinch Global Messaging (Direct Carrier B2B SMS)' },
  { id: 'plivo', name: 'Plivo SMS API (Global Transactional & OTP)' },
  { id: 'infobip', name: 'Infobip Global (Omnichannel Enterprise SMS)' },
  { id: 'aws_sns', name: 'AWS SNS / Pinpoint Relay (Amazon Global SMS)' },
  { id: 'custom', name: '✏️ Custom / Other Global SMS API (પોતાની Global SMS API)' }
];

export const WHATSAPP_PROVIDER_OPTIONS = [
  { id: 'wa_link', name: 'WhatsApp Instant App Link (wa.me — 0 Cost, 1-Click Send)' },
  { id: 'meta_cloud', name: 'Meta WhatsApp Cloud API (Official Auto-Send API)' },
  { id: 'aisensy', name: 'AiSensy WhatsApp Business API (India & Global)' },
  { id: 'wati', name: 'WATI Business API (Automated WhatsApp Alerts)' },
  { id: 'interakt', name: 'Interakt by Jio / Haptik (WhatsApp Commerce API)' },
  { id: 'gupshup_wa', name: 'Gupshup WhatsApp API (Official BSP)' },
  { id: 'twilio_wa', name: 'Twilio WhatsApp Business API' },
  { id: 'custom_wa', name: '✏️ Custom / Other WhatsApp API Webhook' }
];

export const EMAIL_PROVIDER_OPTIONS = [
  { id: 'mailto_fallback', name: 'Email App Fallback (mailto: — 0 Cost, Default Mail App)' },
  { id: 'resend', name: 'Resend Email API (Instant Transactional & OTP Emails)' },
  { id: 'brevo', name: 'Brevo / Sendinblue SMTP API (300 Free/Day + Paid Plans)' },
  { id: 'sendgrid', name: 'SendGrid Email API (Global Enterprise Delivery)' },
  { id: 'mailgun', name: 'Mailgun Email API (High-Volume Transactional Mail)' },
  { id: 'postmark', name: 'Postmark API (Ultra-Fast Order & OTP Emails)' },
  { id: 'zeptomail', name: 'Zoho ZeptoMail API (India & Global Transactional Email)' },
  { id: 'custom_email', name: '✏️ Custom / Other Email API / SMTP Webhook' }
];

export const DEFAULT_NOTIFICATION_CONFIG = {
  smsLocal: {
    status: 'disabled', // 'active' | 'disabled'
    provider: 'fast2sms',
    customName: '',
    apiKey: '',
    apiSecret: '',
    senderId: 'ATSNDI',
    dltEntityId: '',
    dltTemplateId: '',
    customEndpoint: ''
  },
  smsGlobal: {
    status: 'disabled', // 'active' | 'disabled'
    provider: 'twilio',
    customName: '',
    accountSid: '',
    apiKey: '',
    fromNumber: '',
    customEndpoint: ''
  },
  whatsapp: {
    status: 'active', // 'active' | 'disabled'
    provider: 'wa_link',
    customName: '',
    apiKey: '',
    phoneNumberId: '',
    templateName: '',
    customEndpoint: ''
  },
  email: {
    status: 'active', // 'active' | 'disabled'
    provider: 'mailto_fallback',
    customName: '',
    apiKey: '',
    fromEmail: 'info@atsondikaglobaltrade.com',
    fromName: 'Atsondika Global Trade',
    customEndpoint: ''
  },
  triggers: {
    b2cOrderConfirmed: true,
    b2cPackaging: true,
    b2cDispatchedOtp: true,
    b2cDelivered: true,
    b2bSampleUpdates: true,
    b2bExportQuotes: true
  }
};

export const normalizePhoneDigits = (rawPhone, defaultCountryCode = '91') => {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (!digits || digits.length < 7) return '';
  if (digits.length === 10 && defaultCountryCode) return defaultCountryCode + digits;
  return digits;
};

export const isValidEmail = (rawEmail) => {
  const s = String(rawEmail || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
};

export const getSmsFieldConfig = (provider) => {
  switch (provider) {
    case 'msg91':
    case 'msg91_global':
      return {
        keyLabel: 'MSG91 Auth Key',
        keyPlaceholder: 'Enter MSG91 authkey...',
        secretLabel: 'Flow / Template ID',
        secretPlaceholder: 'e.g. 64f8a9d2...',
        senderPlaceholder: 'ATSNDI'
      };
    case 'twilio':
      return {
        keyLabel: 'Twilio Account SID',
        keyPlaceholder: 'ACxxxxxxxxxxxxxxxx...',
        secretLabel: 'Twilio Auth Token',
        secretPlaceholder: 'Auth Token...',
        senderPlaceholder: '+14155550100'
      };
    case 'vonage':
      return {
        keyLabel: 'Vonage API Key',
        keyPlaceholder: 'API Key...',
        secretLabel: 'Vonage API Secret',
        secretPlaceholder: 'API Secret...',
        senderPlaceholder: 'ATSONDIKA'
      };
    case '2factor':
      return {
        keyLabel: '2Factor API Key',
        keyPlaceholder: 'xxxxxxxx-xxxx-xxxx...',
        secretLabel: 'Template Name (Optional)',
        secretPlaceholder: 'ORDER_OTP_TEMPLATE',
        senderPlaceholder: 'ATSNDI'
      };
    case 'textlocal':
      return {
        keyLabel: 'Textlocal API Key',
        keyPlaceholder: 'Enter Textlocal API Key...',
        secretLabel: 'DLT Template ID',
        secretPlaceholder: '1107xxxxxxxxxxxx',
        senderPlaceholder: 'ATSNDI'
      };
    case 'custom':
      return {
        keyLabel: 'API Bearer Key / Token',
        keyPlaceholder: 'API Key or Header Token...',
        secretLabel: 'Template / Route ID',
        secretPlaceholder: 'Optional Template ID',
        senderPlaceholder: 'ATSNDI'
      };
    case 'fast2sms':
    default:
      return {
        keyLabel: 'Fast2SMS Authorization API Key',
        keyPlaceholder: 'Paste Fast2SMS API Key...',
        secretLabel: 'DLT Message / Template ID',
        secretPlaceholder: 'DLT Template ID (or leave blank for Quick OTP)',
        senderPlaceholder: 'ATSNDI'
      };
  }
};

export const buildOrderNotificationContent = ({
  order,
  stage = 'dispatched',
  segment = 'b2c', // 'b2c' | 'b2b'
  companyName = 'ATSONDIKA GLOBAL TRADE'
}) => {
  const id = order?.orderId || order?.id || 'ORDER';
  const customerName = order?.customerName || order?.buyerName || 'Valued Customer';
  const courier = order?.courierName || (segment === 'b2b' ? 'International Air Express' : 'Local Express Courier');
  const trackingNo = order?.trackingNumber || 'Will be updated shortly';
  const trackingUrl = order?.trackingUrl || (trackingNo && trackingNo !== 'Will be updated shortly' ? getCarrierTrackingUrl(courier, trackingNo) : '');
  const otp = order?.deliveryOtp || '';
  const totalStr = order?.totalAmount ? `₹${Number(order.totalAmount).toLocaleString('en-IN')}` : '';

  const stageLabelMap = {
    confirmed: 'Order & Payment Confirmed',
    approved: 'Sample Request Approved / Packaging',
    packaging: 'Quality Check & Dispatch Packaging Completed',
    dispatched: segment === 'b2b' ? 'Dispatched via Air Express Courier' : 'Dispatched via Local Courier / Transport',
    delivered: order?.deliveryOtpVerified ? 'Delivered to Customer (OTP Verified)' : 'Delivered to Customer'
  };
  const stageTitle = stageLabelMap[stage] || stageLabelMap.dispatched;

  const itemsSummary = Array.isArray(order?.items) && order.items.length > 0
    ? order.items.map(it => `${it.name} (${it.qty} ${it.unit || 'pcs'})`).join(', ')
    : (order?.productName ? `${order.productName} (${order.sampleQty || 'Sample'})` : 'Order Items');

  const smsText = [
    `${companyName}: ${stageTitle}.`,
    `Order: ${id}`,
    trackingNo && trackingNo !== 'Will be updated shortly' ? `Courier: ${courier} (${trackingNo})` : '',
    trackingUrl ? `Track: ${trackingUrl}` : '',
    otp && stage !== 'delivered' ? `Delivery OTP: ${otp}. Share OTP only at parcel handover.` : '',
    stage === 'delivered' ? 'Thank you for trading with us!' : ''
  ].filter(Boolean).join(' ');

  const whatsappText = [
    `🔔 *${stageTitle.toUpperCase()}*`,
    `*${companyName}* (${segment.toUpperCase()})`,
    `---------------------------------------`,
    `🧾 *Order / Ref ID:* ${id}`,
    `👤 *Customer:* ${customerName}`,
    totalStr ? `💰 *Amount:* ${totalStr} (${order?.paymentStatus || 'PAID'})` : '',
    `📦 *Items:* ${itemsSummary}`,
    `🚛 *Courier / Carrier:* ${courier}`,
    `🔎 *Tracking / AWB / LR:* ${trackingNo}`,
    trackingUrl ? `🔗 *Live Tracking Link:* ${trackingUrl}` : '',
    otp && stage !== 'delivered' ? `---------------------------------------\n🔐 *DELIVERY VERIFICATION OTP:* *${otp}*\n⚠️ કૃપા કરીને ડિલિવરી લેતી વખતે આ 6-ડિજિટ OTP બતાવવો. (Share OTP only upon receiving parcel.)` : '',
    `---------------------------------------`,
    `Thank you for choosing ${companyName}!`
  ].filter(Boolean).join('\n');

  const emailSubject = `[${companyName}] ${stageTitle} - ${id}`;
  const emailText = whatsappText.replace(/\*/g, '');
  const emailHtml = `
    <div style="font-family:Arial,sans-serif;max-width:620px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;color:#0f172a;">
      <div style="background:#0f766e;color:#ffffff;padding:16px 20px;">
        <h2 style="margin:0;font-size:18px;">${companyName}</h2>
        <div style="font-size:13px;opacity:0.9;margin-top:4px;">${stageTitle} (${segment.toUpperCase()})</div>
      </div>
      <div style="padding:18px 20px;background:#ffffff;font-size:14px;line-height:1.6;">
        <p style="margin-top:0;">Dear <strong>${customerName}</strong>,</p>
        <p>Your order status has been updated:</p>
        <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:13px;">
          <tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Order / Ref ID</b></td><td style="padding:6px;border:1px solid #e2e8f0;">${id}</td></tr>
          <tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Status</b></td><td style="padding:6px;border:1px solid #e2e8f0;"><b>${stageTitle}</b></td></tr>
          <tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Items</b></td><td style="padding:6px;border:1px solid #e2e8f0;">${itemsSummary}</td></tr>
          <tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Courier / Carrier</b></td><td style="padding:6px;border:1px solid #e2e8f0;">${courier}</td></tr>
          <tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Tracking / AWB / LR</b></td><td style="padding:6px;border:1px solid #e2e8f0;">${trackingNo}${trackingUrl ? ` &nbsp;<a href="${trackingUrl}" style="color:#0f766e;font-weight:bold;">Track Live &rarr;</a>` : ''}</td></tr>
          ${totalStr ? `<tr><td style="padding:6px;border:1px solid #e2e8f0;background:#f8fafc;"><b>Amount</b></td><td style="padding:6px;border:1px solid #e2e8f0;">${totalStr}</td></tr>` : ''}
        </table>
        ${otp && stage !== 'delivered' ? `
          <div style="background:#fef9c3;border:1px solid #fde047;border-radius:8px;padding:12px 16px;margin:14px 0;text-align:center;">
            <div style="font-size:12px;color:#854d0e;font-weight:bold;">CUSTOMER DELIVERY VERIFICATION OTP</div>
            <div style="font-size:24px;font-weight:900;letter-spacing:4px;color:#0f172a;margin:4px 0;">${otp}</div>
            <div style="font-size:12px;color:#713f12;">Share this OTP with our delivery agent only at parcel handover.</div>
          </div>
        ` : ''}
        <p style="margin-bottom:0;color:#475569;font-size:12px;">Regards,<br/><strong>${companyName}</strong></p>
      </div>
    </div>
  `;

  return { smsText, whatsappText, emailSubject, emailText, emailHtml };
};

/**
 * Dispatches updates to whichever contact details the customer has provided:
 * - Mobile Phone -> SMS (B2C Domestic or B2B Global SMS API)
 * - WhatsApp Phone (or Mobile Phone) -> WhatsApp Cloud API or wa.me Link
 * - Email ID -> Email API or mailto: Link
 */
export const dispatchCustomerNotifications = async ({
  order,
  stage = 'dispatched',
  segment = 'b2c', // 'b2c' | 'b2b'
  config,
  companyName = 'ATSONDIKA GLOBAL TRADE',
  openInteractiveFallbacks = false,
  requestedChannels = null // null = all available customer contacts, or ['sms','whatsapp','email']
}) => {
  const safeCfg = config || DEFAULT_NOTIFICATION_CONFIG;
  const rawPhone = String(order?.phone || '').trim();
  const rawWaPhone = String(order?.whatsappPhone || order?.phone || '').trim();
  const rawEmail = String(order?.email || '').trim();

  const smsPhone = normalizePhoneDigits(rawPhone, segment === 'b2c' ? '91' : '');
  const waPhone = normalizePhoneDigits(rawWaPhone, segment === 'b2c' ? '91' : '');
  const emailAddr = isValidEmail(rawEmail) ? rawEmail : '';

  const allowChannel = (ch) => !Array.isArray(requestedChannels) || requestedChannels.includes(ch);
  const content = buildOrderNotificationContent({ order, stage, segment, companyName });

  const waUrl = waPhone ? `https://wa.me/${waPhone}?text=${encodeURIComponent(content.whatsappText)}` : '';
  const mailtoUrl = emailAddr
    ? `mailto:${encodeURIComponent(emailAddr)}?subject=${encodeURIComponent(content.emailSubject)}&body=${encodeURIComponent(content.emailText)}`
    : '';

  const result = {
    contactsPresent: {
      phone: Boolean(smsPhone),
      whatsapp: Boolean(waPhone),
      email: Boolean(emailAddr)
    },
    sms: { attempted: false, ok: false, mode: 'skipped', message: smsPhone ? 'SMS Gateway Disabled' : 'No Mobile Number' },
    whatsapp: { attempted: false, ok: false, mode: 'skipped', waUrl, message: waPhone ? 'WhatsApp Ready' : 'No WhatsApp Number' },
    email: { attempted: false, ok: false, mode: 'skipped', mailtoUrl, message: emailAddr ? 'Email Ready' : 'No Email Address' }
  };

  const smsCfg = segment === 'b2b' && safeCfg.smsGlobal?.status === 'active'
    ? safeCfg.smsGlobal
    : (safeCfg.smsLocal?.status === 'active' ? safeCfg.smsLocal : (safeCfg.smsGlobal?.status === 'active' ? safeCfg.smsGlobal : null));

  const shouldCallBackendSms = allowChannel('sms') && Boolean(smsPhone) && Boolean(smsCfg);
  const shouldCallBackendWa = allowChannel('whatsapp') && Boolean(waPhone) && safeCfg.whatsapp?.status === 'active' && safeCfg.whatsapp?.provider && safeCfg.whatsapp.provider !== 'wa_link';
  const shouldCallBackendEmail = allowChannel('email') && Boolean(emailAddr) && safeCfg.email?.status === 'active' && safeCfg.email?.provider && safeCfg.email.provider !== 'mailto_fallback';

  if (shouldCallBackendSms || shouldCallBackendWa || shouldCallBackendEmail) {
    try {
      const resp = await fetch('/api/notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segment,
          stage,
          orderId: order?.orderId || order?.id || '',
          otp: order?.deliveryOtp || '',
          recipients: {
            phone: shouldCallBackendSms ? smsPhone : '',
            whatsappPhone: shouldCallBackendWa ? waPhone : '',
            email: shouldCallBackendEmail ? emailAddr : ''
          },
          channels: {
            sms: shouldCallBackendSms ? smsCfg : null,
            whatsapp: shouldCallBackendWa ? safeCfg.whatsapp : null,
            email: shouldCallBackendEmail ? safeCfg.email : null
          },
          content
        })
      });

      if (resp.ok) {
        const data = await resp.json();
        if (data?.sms) result.sms = { ...result.sms, ...data.sms, attempted: shouldCallBackendSms };
        if (data?.whatsapp) result.whatsapp = { ...result.whatsapp, ...data.whatsapp, waUrl, attempted: shouldCallBackendWa };
        if (data?.email) result.email = { ...result.email, ...data.email, mailtoUrl, attempted: shouldCallBackendEmail };
      } else {
        const errText = await resp.text().catch(() => '');
        if (shouldCallBackendSms) result.sms = { attempted: true, ok: false, mode: 'api_error', message: `SMS API error (${resp.status})${errText ? ': ' + errText.slice(0, 80) : ''}` };
        if (shouldCallBackendWa) result.whatsapp = { attempted: true, ok: false, mode: 'wa_link_fallback', waUrl, message: 'WhatsApp API fallback to wa.me' };
        if (shouldCallBackendEmail) result.email = { attempted: true, ok: false, mode: 'mailto_fallback', mailtoUrl, message: 'Email API fallback to mailto:' };
      }
    } catch (err) {
      if (shouldCallBackendSms) result.sms = { attempted: true, ok: false, mode: 'network_error', message: 'SMS relay unreachable (check deployment/key)' };
      if (shouldCallBackendWa) result.whatsapp = { attempted: true, ok: false, mode: 'wa_link_fallback', waUrl, message: 'WhatsApp fallback ready' };
      if (shouldCallBackendEmail) result.email = { attempted: true, ok: false, mode: 'mailto_fallback', mailtoUrl, message: 'Email fallback ready' };
    }
  }

  // Handle interactive wa.me / mailto: fallback if configured and requested
  if (allowChannel('whatsapp') && waPhone && !result.whatsapp.ok && safeCfg.whatsapp?.status !== 'disabled') {
    result.whatsapp = {
      attempted: true,
      ok: true,
      mode: 'wa_link',
      waUrl,
      message: 'WhatsApp Link Ready'
    };
    if (openInteractiveFallbacks && waUrl) {
      window.open(waUrl, '_blank');
    }
  }

  if (allowChannel('email') && emailAddr && !result.email.ok && safeCfg.email?.status !== 'disabled') {
    result.email = {
      attempted: true,
      ok: true,
      mode: 'mailto_link',
      mailtoUrl,
      message: 'Email Draft Ready'
    };
    if (openInteractiveFallbacks && mailtoUrl) {
      window.open(mailtoUrl, '_blank');
    }
  }

  return result;
};
