import {createContext, useContext, useEffect, useRef, useState} from 'react';
import {useFetcher} from 'react-router';

const CartDetailsContext = createContext(null);

export function CartDetailsProvider({children}) {
  const fetcher = useFetcher();
  const [draft, setDraft] = useState({});
  const [ready, setReady] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const timer = useRef(null);
  const requestNumber = useRef(0);
  const inFlight = useRef(null);
  const savedCheckoutUrl = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  function edit(cartId, values, delay = 0) {
    clearTimeout(timer.current);
    setDraft((current) =>
      current.cartId === cartId ? {...current, ...values} : {cartId, ...values},
    );
    setSaveFailed(false);
    setReady(false);
    timer.current = setTimeout(() => setReady(true), delay);
  }

  function goToCheckout(cartId, url) {
    clearTimeout(timer.current);
    setSaveFailed(false);
    setCheckout({cartId, url});
    setReady(true);
  }

  useEffect(() => {
    if (fetcher.state !== 'idle') return;

    const pending = inFlight.current;
    if (pending) {
      if (fetcher.data?.requestNumber !== pending.requestNumber) return;
      inFlight.current = null;
      if (!fetcher.data.ok) {
        setSaveFailed(true);
        setCheckout(null);
        setReady(false);
        return;
      }

      savedCheckoutUrl.current = {
        cartId: pending.cartId,
        url: fetcher.data.checkoutUrl,
      };
      setDraft((current) => {
        if (current.cartId !== pending.cartId) return current;
        const remaining = {...current};
        for (const field of ['note', 'shippingConsent']) {
          if (current[field] === pending[field]) delete remaining[field];
        }
        return remaining;
      });
      return;
    }

    if (!ready && !checkout) return;

    const {cartId, note, shippingConsent} = draft;
    const needsSave = note !== undefined || shippingConsent !== undefined;
    if (needsSave && (!checkout || checkout.cartId === cartId)) {
      const payload = new FormData();
      const requestId = String(++requestNumber.current);
      payload.set('saveCartDetails', requestId);
      payload.set('cartId', cartId);
      if (note !== undefined) payload.set('note', note);
      if (shippingConsent !== undefined) {
        payload.set('shippingConsent', shippingConsent ? 'Yes' : 'No');
      }
      inFlight.current = {
        requestNumber: requestId,
        cartId,
        note,
        shippingConsent,
      };
      setReady(false);
      fetcher.submit(payload, {method: 'post', action: '/cart'});
      return;
    }

    if (checkout) {
      const saved = savedCheckoutUrl.current;
      const url = saved?.cartId === checkout.cartId ? saved.url : checkout.url;
      window.location.assign(url || checkout.url);
      setCheckout(null);
    }
    setReady(false);
  }, [checkout, draft, fetcher, ready]);

  return (
    <CartDetailsContext.Provider
      value={{
        draft,
        edit,
        goToCheckout,
        checkingOut: Boolean(checkout),
        saveFailed,
      }}
    >
      {children}
    </CartDetailsContext.Provider>
  );
}

export function useCartDetails() {
  return useContext(CartDetailsContext);
}
