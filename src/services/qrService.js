const fs = require('fs');
const path = require('path');
const QRCode = require('qrcode');

/**
 * Build the standardized JSON string payload encoded into attendee QR passes.
 * @param {object} attendee
 * @returns {string}
 */
const buildQrPayload = (attendee) => {
  return JSON.stringify({
    conference: 'MVCON 2027',
    regId: attendee.registrationId,
    name: attendee.fullName,
    email: attendee.email,
    profession: attendee.profession,
    designation: attendee.designation,
    institution: attendee.institution,
    councilNumber: attendee.stateMedicalCouncilNumber,
    verified: true,
    paid: attendee.paid !== undefined ? Boolean(attendee.paid) : attendee.paymentStatus === 'completed',
  });
};

/**
 * Generate QR code directly as a Base64 PNG Data URI (no disk storage required).
 * @param {string} registrationId - Unique registration ID (e.g. MVC27-XXXX)
 * @param {object|string} payload - Data to encode into QR code
 * @returns {Promise<string>} Data URI e.g. data:image/png;base64,...
 */
const generateQrCodeBase64 = async (registrationId, payload) => {
  if (!registrationId) {
    throw new Error('registrationId is required to generate QR code');
  }

  const qrText = typeof payload === 'string' ? payload : JSON.stringify(payload);

  return await QRCode.toDataURL(qrText, {
    errorCorrectionLevel: 'M',
    type: 'image/png',
    margin: 2,
    width: 320,
    color: {
      dark: '#0b1623',
      light: '#ffffff',
    },
  });
};

/**
 * Ensure an attendee registration document has a Base64 Data URI QR code.
 * Backfills missing QR codes or converts legacy file-path QR codes to Base64 in MongoDB.
 * @param {object} doc - Mongoose Registration document or plain object
 * @param {object} RegistrationModel - Mongoose Registration model for persistence
 * @returns {Promise<string>}
 */
const ensureBase64QrCode = async (doc, RegistrationModel) => {
  if (!doc || !doc.registrationId) {
    return doc?.qrCode || '';
  }

  if (typeof doc.qrCode === 'string' && doc.qrCode.startsWith('data:image/')) {
    return doc.qrCode;
  }

  const qrPayload = buildQrPayload(doc);
  const base64Qr = await generateQrCodeBase64(doc.registrationId, qrPayload);
  doc.qrCode = base64Qr;

  if (RegistrationModel && doc._id) {
    await RegistrationModel.updateOne({ _id: doc._id }, { $set: { qrCode: base64Qr } });
  }

  return base64Qr;
};

/**
 * Get physical disk path of a legacy file-stored QR code (if any)
 * @param {string} qrCodeUrl - Stored relative url e.g. /uploads/qrcodes/qr-xxx.png
 * @returns {string|null} Full filesystem path if file exists, or null
 */
const getQrDiskPath = (qrCodeUrl) => {
  if (!qrCodeUrl || typeof qrCodeUrl !== 'string') return null;
  if (qrCodeUrl.startsWith('data:')) return null;

  const cleanPath = qrCodeUrl.replace(/^\/?uploads\//, '');
  const fullPath = path.join(__dirname, '../../uploads', cleanPath);
  if (fs.existsSync(fullPath)) {
    return fullPath;
  }
  return null;
};

module.exports = {
  buildQrPayload,
  generateQrCodeBase64,
  ensureBase64QrCode,
  getQrDiskPath,
};
