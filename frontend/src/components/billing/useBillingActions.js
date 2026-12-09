import { useState } from 'react';
import toast from 'react-hot-toast';
import { billingApi } from '../../api/billing';
import { getErrorMessage } from '../../utils/errors';

/**
 * Sends the browser to Stripe Checkout or the Stripe customer portal.
 * Card details are entered on Stripe's page, never in Klient.
 */
export function useBillingActions() {
  const [busy, setBusy] = useState(null);

  const go = async (action) => {
    setBusy(action);
    try {
      const { url } = await (action === 'portal' ? billingApi.portal() : billingApi.checkout());
      window.location.assign(url);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not open the payment page. Please try again.'));
      setBusy(null);
    }
  };

  return {
    busy,
    upgrade: () => go('checkout'),
    manage: () => go('portal'),
  };
}
