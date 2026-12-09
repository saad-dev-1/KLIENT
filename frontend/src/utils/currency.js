import { useAuth } from '../context/useAuth';

export const CURRENCIES = [
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'PKR', symbol: 'Rs', name: 'Pakistani Rupee' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
];

export const CURRENCY_SYMBOLS = Object.fromEntries(CURRENCIES.map((c) => [c.code, c.symbol]));

export function getCurrencySymbol(code) {
  return CURRENCY_SYMBOLS[code] || '$';
}

/**
 * Format an amount with the currency symbol and thousands separators,
 * e.g. "Rs 12,500.00". `compact` drops the cents for big dashboard figures.
 */
export function formatMoney(amount, code = 'USD', { compact = false } = {}) {
  const value = Number.parseFloat(amount || 0);
  const number = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: compact ? 0 : 2,
    maximumFractionDigits: compact ? 0 : 2,
  }).format(Number.isFinite(value) ? value : 0);
  const symbol = getCurrencySymbol(code);
  return symbol.length > 1 ? `${symbol} ${number}` : `${symbol}${number}`;
}

/** The signed-in user's currency and a formatter bound to it. */
export function useCurrency() {
  const { user } = useAuth();
  const code = user?.currency || 'USD';
  return {
    code,
    symbol: getCurrencySymbol(code),
    format: (amount, options) => formatMoney(amount, code, options),
  };
}
