import { useState } from 'react';
import toast from 'react-hot-toast';
import { billingApi } from '../../api/billing';
import { getErrorMessage } from '../../utils/errors';

/**
 * Sends the browser to Safepay's hosted checkout. Card and wallet details
 * are entered on Safepay's page, never in Klient.
 */
export function useBillingActions() {
  const [busy, setBusy] = useState(null);

  const upgrade = async (plan = 'pro') => {
    setBusy('checkout');
    try {
      const { url } = await billingApi.checkout(plan);
      window.location.assign(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not open the payment page. Please try again.'));
      setBusy(null);
    }
  };

  /** Resolves to the API's answer, or null if it failed. */
  const cancel = async () => {
    setBusy('cancel');
    try {
      const res = await billingApi.cancel();
      toast.success(res.message);
      return res;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not cancel right now. Please try again.'));
      return null;
    } finally {
      setBusy(null);
    }
  };

  return { busy, upgrade, cancel };
}
