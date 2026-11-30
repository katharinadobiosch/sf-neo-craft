import {createContext, useContext, useEffect, useRef, useState} from 'react';
import {useFetcher} from 'react-router';

const CartDetailsContext = createContext(null);
const noteStorageKey = 'neocraft:pending-cart-note';

function readPendingNote() {
  try {
    return JSON.parse(window.sessionStorage.getItem(noteStorageKey) ?? 'null');
  } catch {
    return null;
  }
}

function rememberNote(cartId, note) {
  try {
    window.sessionStorage.setItem(
      noteStorageKey,
      JSON.stringify({cartId, note}),
    );
  } catch {
    // The current page can still save if storage is unavailable.
  }
}

function forgetNote(cartId, note) {
  const stored = readPendingNote();
  if (stored?.cartId !== cartId || stored.note !== note) return;

  try {
    window.sessionStorage.removeItem(noteStorageKey);
  } catch {
    // The next page can discard the draft when it matches the saved note.
  }
}

export function CartDetailsProvider({cart, children}) {
  const fetcher = useFetcher();
  const [draft, setDraft] = useState({});
  const [ready, setReady] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const timer = useRef(null);
  const requestNumber = useRef(0);
  const inFlight = useRef(null);
  const savedCheckoutUrl = useRef(null);
  const loadedCartId = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    let active = true;
    Promise.resolve(cart).then(
      (current) => {
        if (!active || !current?.id || loadedCartId.current === current.id)
          return;

        loadedCartId.current = current.id;
        const stored = readPendingNote();
        if (stored?.cartId !== current.id || typeof stored.note !== 'string')
          return;
        if (stored.note === (current.note ?? '')) {
          forgetNote(current.id, stored.note);
          return;
        }

        setDraft((previous) =>
          previous.cartId === current.id
            ? {note: stored.note, ...previous}
            : {cartId: current.id, note: stored.note},
        );
        setReady(true);
      },
      () => {},
    );
    return () => {
      active = false;
    };
  }, [cart]);

  function edit(cartId, values, delay = 0) {
    clearTimeout(timer.current);
    if (values.note !== undefined) {
      loadedCartId.current = cartId;
      rememberNote(cartId, values.note);
    }
    setDraft((current) =>
      current.cartId === cartId ? {...current, ...values} : {cartId, ...values},
    );
    setSaveFailed(false);
    setReady(delay === 0);
    if (delay > 0) timer.current = setTimeout(() => setReady(true), delay);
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

      if (pending.note !== undefined) forgetNote(pending.cartId, pending.note);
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
