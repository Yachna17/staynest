// same formula as the backend src/pricing.js
export const getDiscountedPrice = (price: number, discount = 0) => {
  const pct = Math.min(100, Math.max(0, discount));
  return Math.round((price * (100 - pct)) / 100);
};
