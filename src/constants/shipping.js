export const FREE_SHIPPING_THRESHOLD = 2000;
export const SHIPPING_CHARGE = 99;

export const getAmountUntilFreeShipping = (subtotal) =>
  Math.max(0, FREE_SHIPPING_THRESHOLD - Number(subtotal || 0));
