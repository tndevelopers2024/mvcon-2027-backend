const Razorpay = require('razorpay');
require('dotenv').config();
const { calculateRegistrationPricing } = require('../utils/pricing');

// Helper to initialize Razorpay instance
const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    throw new Error('Razorpay credentials not configured in environment.');
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

/**
 * @desc    Create Razorpay order for registration fee (₹5,000 Delegates / ₹3,000 PG)
 * @route   POST /api/payment/create-order
 * @access  Public
 */
const createOrder = async (req, res, next) => {
  try {
    const { fullName, email, phone, profession, couponCode } = req.body;

    const pricing = calculateRegistrationPricing(profession, couponCode);
    if (!pricing.couponValid) {
      return res.status(400).json({
        success: false,
        message: pricing.couponError,
      });
    }

    const razorpay = getRazorpayInstance();

    // 1 INR = 100 paise
    const feeInr = pricing.finalFeeInr;
    const amountInPaise = feeInr * 100;

    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `rcpt_${Date.now().toString().slice(-8)}`,
      notes: {
        eventName: 'MVCON 2027',
        attendeeName: fullName || 'Attendee',
        attendeeEmail: email || '',
        attendeeProfession: profession || 'Delegates',
        couponCode: pricing.appliedCoupon || 'NONE',
        discountPercent: String(pricing.discountPercent || 0),
      },
    };

    const order = await razorpay.orders.create(options);

    res.status(200).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      feeInr,
      baseFeeInr: pricing.baseFeeInr,
      discountAmountInr: pricing.discountAmountInr,
      discountPercent: pricing.discountPercent,
      appliedCoupon: pricing.appliedCoupon,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
    });
  } catch (error) {
    console.error('Razorpay order creation error:', error);
    next(error);
  }
};

module.exports = {
  createOrder,
};
