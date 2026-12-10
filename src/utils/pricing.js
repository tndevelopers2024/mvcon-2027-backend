/**
 * Conference registration pricing & coupon rules.
 * Delegates: ₹5,000 (DELOFF50 -> 50% off = ₹2,500)
 * Post Graduate (PG): ₹3,000 (PGOFF50 -> 50% off = ₹1,500)
 */
const REGISTRATION_COUPONS = {
  PGOFF50: {
    code: 'PGOFF50',
    profession: 'PG',
    discountPercent: 50,
  },
  DELOFF50: {
    code: 'DELOFF50',
    profession: 'Delegates',
    discountPercent: 50,
  },
};

const normalizeProfessionCategory = (profession) => {
  return String(profession || '').trim().toLowerCase() === 'pg' ? 'PG' : 'Delegates';
};

const getRegistrationFeeInr = (profession) => {
  if (normalizeProfessionCategory(profession) === 'PG') {
    return Number(process.env.PG_REGISTRATION_FEE_INR) || 3000;
  }
  return Number(process.env.DELEGATE_REGISTRATION_FEE_INR) || 5000;
};

const calculateRegistrationPricing = (profession, couponCode) => {
  const category = normalizeProfessionCategory(profession);
  const baseFeeInr = getRegistrationFeeInr(category);
  const normalizedCoupon = String(couponCode || '').trim().toUpperCase();

  if (!normalizedCoupon) {
    return {
      category,
      baseFeeInr,
      discountPercent: 0,
      discountAmountInr: 0,
      finalFeeInr: baseFeeInr,
      appliedCoupon: '',
      couponValid: true,
      couponError: null,
    };
  }

  const coupon = REGISTRATION_COUPONS[normalizedCoupon];
  if (!coupon) {
    return {
      category,
      baseFeeInr,
      discountPercent: 0,
      discountAmountInr: 0,
      finalFeeInr: baseFeeInr,
      appliedCoupon: '',
      couponValid: false,
      couponError: `Invalid coupon code "${normalizedCoupon}".`,
    };
  }

  if (coupon.profession !== category) {
    const targetLabel = coupon.profession === 'PG' ? 'Post Graduate (PG)' : 'Delegates';
    return {
      category,
      baseFeeInr,
      discountPercent: 0,
      discountAmountInr: 0,
      finalFeeInr: baseFeeInr,
      appliedCoupon: '',
      couponValid: false,
      couponError: `Coupon ${normalizedCoupon} is only valid for ${targetLabel} registrations.`,
    };
  }

  const discountAmountInr = Math.round((baseFeeInr * coupon.discountPercent) / 100);
  const finalFeeInr = Math.max(0, baseFeeInr - discountAmountInr);

  return {
    category,
    baseFeeInr,
    discountPercent: coupon.discountPercent,
    discountAmountInr,
    finalFeeInr,
    appliedCoupon: coupon.code,
    couponValid: true,
    couponError: null,
  };
};

module.exports = {
  REGISTRATION_COUPONS,
  getRegistrationFeeInr,
  calculateRegistrationPricing,
};
