// price after discount, rounded to a whole rupee (total_price is an INTEGER column)
function discountedPrice(price, discount = 0) {
  const pct = Math.min(100, Math.max(0, Number(discount) || 0));
  return Math.round((price * (100 - pct)) / 100);
}

module.exports = { discountedPrice };
