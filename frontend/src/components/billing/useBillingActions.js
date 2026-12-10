import { useState } from 'react';
import toast from 'react-hot-toast';
import { billingApi } from '../../api/billing';
import { getErrorMessage } from '../../utils/errors';

/**
 * Sends the browser to the payment provider's checkout or customer portal.
 * Card details are entered on the provider's page, never in Klient.
 */
export function useBillingActions() {
  const [busy, setBusy] = useState(null);

  const go = async (action, plan) => {
    setBusy(action);
    try {
      const { url } = await (action === 'portal' ? billingApi.portal() : billingApi.checkout(plan));
      window.location.assign(url);
    } catch (err) {
      // Already paying: switching plans happens in the customer portal.
      if (err?.response?.data?.code === 'use_portal') return go('portal');
      toast.error(getErrorMessage(err, 'Could not open the payment page. Please try again.'));
      setBusy(null);
    }
  };

  return {
    busy,
    upgrade: (plan = 'pro') => go('checkout', plan),
    manage: () => go('portal'),
  };
}
