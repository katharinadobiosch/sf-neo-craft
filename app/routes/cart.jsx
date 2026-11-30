import {useLoaderData} from 'react-router';
import {CartForm} from '@shopify/hydrogen';
import {data} from '@shopify/remix-oxygen';
import {CartMain} from '~/patterns/Cart/CartMain';

/**
 * @type {MetaFunction}
 */
export const meta = () => {
  return [{title: `Cart | NEOCRAFT`}];
};

/**
 * @type {HeadersFunction}
 */
export const headers = ({actionHeaders}) => actionHeaders;

/**
 * @param {ActionFunctionArgs}
 */
export async function action({request, context}) {
  const {cart} = context;

  const formData = await request.formData();

  if (formData.has('saveCartDetails')) {
    try {
      return await saveCartDetails(cart, formData);
    } catch (error) {
      console.error('Cart details could not be saved', error);
      return data(
        {requestNumber: formData.get('saveCartDetails'), ok: false},
        {status: 502},
      );
    }
  }

  const {action, inputs} = CartForm.getFormInput(formData);

  if (!action) {
    throw new Error('No action provided');
  }

  let status = 200;
  let result;

  switch (action) {
    case CartForm.ACTIONS.LinesAdd:
      result = await cart.addLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesUpdate:
      result = await cart.updateLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesRemove:
      result = await cart.removeLines(inputs.lineIds);
      break;
    case CartForm.ACTIONS.DiscountCodesUpdate: {
      const formDiscountCode = inputs.discountCode;

      // User inputted discount code
      const discountCodes = formDiscountCode ? [formDiscountCode] : [];

      // Combine discount codes already applied on cart
      discountCodes.push(...inputs.discountCodes);

      result = await cart.updateDiscountCodes(discountCodes);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesUpdate: {
      const formGiftCardCode = inputs.giftCardCode;

      // User inputted gift card code
      const giftCardCodes = formGiftCardCode ? [formGiftCardCode] : [];

      // Combine gift card codes already applied on cart
      giftCardCodes.push(...inputs.giftCardCodes);

      result = await cart.updateGiftCardCodes(giftCardCodes);
      break;
    }
    case CartForm.ACTIONS.NoteUpdate: {
      const note = String(formData.get('note') ?? '');
      result = await cart.updateNote(note);
      break;
    }
    case CartForm.ACTIONS.AttributesUpdateInput: {
      result = await cart.updateAttributes(inputs.attributes);
      break;
    }
    case CartForm.ACTIONS.BuyerIdentityUpdate: {
      result = await cart.updateBuyerIdentity({
        ...inputs.buyerIdentity,
      });
      break;
    }
    default:
      throw new Error(`${action} cart action is not defined`);
  }

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(result.cart.id) : new Headers();
  const {cart: cartResult, errors, warnings} = result;

  const redirectTo = formData.get('redirectTo') ?? null;
  if (typeof redirectTo === 'string') {
    status = 303;
    headers.set('Location', redirectTo);
  }

  return data(
    {
      cart: cartResult,
      errors,
      warnings,
      analytics: {
        cartId,
      },
    },
    {status, headers},
  );
}

async function saveCartDetails(cart, formData) {
  const requestNumber = formData.get('saveCartDetails');
  const failed = () => data({requestNumber, ok: false}, {status: 400});
  const current = await cart.get();
  if (!current || current.id !== formData.get('cartId')) return failed();

  let updated = current;
  const note = formData.get('note');
  if (typeof note === 'string' && note !== (current.note ?? '')) {
    const result = await cart.updateNote(note);
    if (
      !result.cart ||
      result.errors?.length ||
      result.userErrors?.length ||
      (note === '' && Boolean(result.cart.note))
    )
      return failed();
    updated = result.cart;
  }

  const consent = formData.get('shippingConsent');
  if (consent === 'Yes' || consent === 'No') {
    const attributes = (current.attributes ?? []).filter(
      ({key}) => key !== 'Shipping Consent',
    );
    const result = await cart.updateAttributes([
      ...attributes,
      {key: 'Shipping Consent', value: consent},
    ]);
    if (!result.cart || result.errors?.length || result.userErrors?.length)
      return failed();
    updated = result.cart;
  }

  return data(
    {
      requestNumber,
      ok: true,
      checkoutUrl: updated.checkoutUrl ?? current.checkoutUrl,
    },
    {headers: cart.setCartId(updated.id)},
  );
}

/**
 * @param {LoaderFunctionArgs}
 */
export async function loader({context}) {
  const {cart} = context;
  return await cart.get();
}

export default function Cart() {
  /** @type {LoaderReturnData} */
  const cart = useLoaderData();

  return (
    <div className="cart">
      <CartMain layout="page" cart={cart} />
    </div>
  );
}

/** @template T @typedef {import('react-router').MetaFunction<T>} MetaFunction */
/** @typedef {import('@shopify/hydrogen').CartQueryDataReturn} CartQueryDataReturn */
/** @typedef {import('@shopify/remix-oxygen').LoaderFunctionArgs} LoaderFunctionArgs */
/** @typedef {import('@shopify/remix-oxygen').ActionFunctionArgs} ActionFunctionArgs */
/** @typedef {import('@shopify/remix-oxygen').HeadersFunction} HeadersFunction */
/** @typedef {import('@shopify/remix-oxygen').SerializeFrom<typeof loader>} LoaderReturnData */
/** @typedef {import('@shopify/remix-oxygen').SerializeFrom<typeof action>} ActionReturnData */
