import {Money} from '@shopify/hydrogen';
import {useRouteLoaderData} from 'react-router';
import {WARRANTY_PATH} from '~/patterns/Footer';
import {useCartDetails} from './CartDetails';
import './cart.scss';

/**
 * @param {CartSummaryProps}
 */
export function CartSummary({cart, layout}) {
  const rootData = useRouteLoaderData('root');
  const language = rootData?.consent?.language === 'EN' ? 'en' : 'de';
  const legalGuaranteeImage = rootData?.legalGuaranteeImages?.[language];

  const subtotal = cart?.cost?.subtotalAmount;
  const checkoutUrl = cart?.checkoutUrl;
  const lines = cart?.lines?.nodes ?? [];

  const english = language === 'en';
  const {draft, edit, goToCheckout, checkingOut, saveFailed} = useCartDetails();
  const activeDraft = draft.cartId === cart?.id ? draft : {};
  const note = activeDraft.note ?? cart?.note ?? '';
  const shippingConsent =
    activeDraft.shippingConsent ??
    cart?.attributes?.some(
      ({key, value}) => key === 'Shipping Consent' && value === 'Yes',
    ) ??
    false;

  const products = lines.map((line) => {
    const options = line.merchandise.selectedOptions
      .map(({name, value}) => `${name}: ${value}`)
      .join(', ');

    return [
      line.merchandise.product.title,
      `${english ? 'Quantity' : 'Menge'}: ${line.quantity}`,
      options,
      `Product: https://neocraft.com/products/${line.merchandise.product.handle}`,
    ]
      .filter(Boolean)
      .join('\n');
  });

  const emailBody = [
    english ? 'Hello NEOCRAFT Team,' : 'Hallo NEOCRAFT-Team,',
    '',
    english
      ? 'I have a question about the following products:'
      : 'Ich habe eine Frage zu den folgenden Produkten:',
    '',
    ...products.flatMap((product) => [product, '']),
  ].join('\n');

  const contactHref =
    'mailto:info@neocraft.com?subject=' +
    encodeURIComponent(
      english
        ? 'Product inquiry - Shopping Cart'
        : 'Produktanfrage – Warenkorb',
    ) +
    '&body=' +
    encodeURIComponent(emailBody);

  return (
    <section
      className={`nc-cart-summary nc-cart-summary--${layout}`}
      aria-label={english ? 'Cart summary' : 'Warenkorbübersicht'}
    >
      <div className="nc-cart-summary__table">
        <div className="nc-cart-summary__row">
          <div className="nc-cart-summary__label">
            {english ? 'Message' : 'Nachricht'}
          </div>
          <div className="nc-cart-summary__value">
            <textarea
              className="nc-cart-summary__note"
              name="note"
              value={note}
              onChange={(event) => {
                const value = event.target.value;
                edit(cart.id, {note: value}, value === '' ? 0 : 800);
              }}
              placeholder={
                english
                  ? 'Leave us a message'
                  : 'Hinterlasse eine Nachricht zu deiner Bestellung'
              }
              aria-label={english ? 'Order message' : 'Bestellnachricht'}
            />
          </div>
        </div>

        <div className="nc-cart-summary__row">
          <div className="nc-cart-summary__label">
            {english ? 'Notices' : 'Hinweise'}
          </div>
          <div className="nc-cart-summary__value nc-cart-summary__notices">
            <a
              href="/pages/electrical-appliances-return-disposal"
              target="_blank"
              rel="noopener noreferrer"
            >
              {english
                ? 'Electrical Appliances – Return & Disposal'
                : 'Elektrogeräte – Rückgabe & Entsorgung'}
            </a>
            <a href={WARRANTY_PATH} target="_blank" rel="noopener noreferrer">
              {english
                ? '5-Year Manufacturer’s Warranty'
                : '5 Jahre Herstellergarantie'}
            </a>
          </div>
        </div>

        <div className="nc-cart-summary__row">
          <div className="nc-cart-summary__label">
            {english ? 'Shipping Information' : 'Versandinformationen'}
          </div>
          <div className="nc-cart-summary__value nc-cart-summary__shipping">
            <p>
              {english
                ? 'Depending on the product, orders are shipped either as standard parcels or on pallets. Certain items, such as glass or marble coffee tables, require pallet shipping for safe transportation. Please note that pallet deliveries are available curbside only.'
                : 'Je nach Produkt versenden wir deine Bestellung als Paket oder auf einer Palette. Bestimmte Artikel, etwa Couchtische aus Glas oder Marmor, werden zum sicheren Transport auf Paletten verschickt. Palettenlieferungen erfolgen bis zur Bordsteinkante.'}
            </p>
            <p>
              {english
                ? 'Shipping costs are calculated at checkout based on the items ordered and the delivery destination. For an overview of shipping rates and lead times, please see our'
                : 'Die Versandkosten werden an der Kasse anhand der bestellten Artikel und des Lieferorts berechnet. Eine Übersicht findest du auf der Seite'}{' '}
              <a
                href="/pages/versandkosten"
                target="_blank"
                rel="noopener noreferrer"
              >
                {english
                  ? 'Shipping & Delivery'
                  : 'Versandkosten und Lieferzeiten'}
              </a>{english ? ' page.' : '.'}
            </p>
          </div>
        </div>

        <div className="nc-cart-summary__row">
          <div className="nc-cart-summary__label">
            {english ? 'Shipping Consent' : 'Einwilligung zur Lieferung'}
          </div>
          <div className="nc-cart-summary__value">
            <label className="nc-cart-summary__consent">
              <input
                type="checkbox"
                name="shippingConsent"
                checked={shippingConsent}
                onChange={(event) =>
                  edit(cart.id, {shippingConsent: event.target.checked})
                }
              />
              <span>
                {english
                  ? 'I agree that my e-mail address and telephone number may be passed on to the transport company so that the parcel or shipping company can contact me by e-mail or telephone before delivery of the goods for the purpose of coordinating a delivery date or transmitting status information on the delivery of the consignment. I can revoke the consent I have given in this regard at any time.'
                  : 'Ich bin damit einverstanden, dass meine E-Mail-Adresse und meine Telefonnummer an das Transportunternehmen weitergegeben werden, damit es mich zur Abstimmung der Zustellung oder für Statusinformationen zu meiner Sendung per E-Mail oder Telefon kontaktieren kann. Ich kann meine Einwilligung jederzeit widerrufen.'}
              </span>
            </label>
          </div>
        </div>
      </div>

      <div className="nc-cart-summary__actions">
        <div className="nc-cart-summary__subtotal">
          <span className="nc-cart-summary__arrow" aria-hidden="true">
            →
          </span>
          <div>
            <strong>
              {subtotal?.amount ? <Money data={subtotal} /> : '—'}
            </strong>
            <small>
              {english
                ? 'Subtotal, incl. VAT, plus shipping costs*'
                : 'Zwischensumme, inkl. MwSt., zzgl. Versandkosten*'}
              <br />
              {english
                ? '(*will be calculated at check out)'
                : '(*werden an der Kasse berechnet)'}
            </small>
          </div>
        </div>

        <button
          type="button"
          className="nc-cart-summary__action"
          disabled={!checkoutUrl || checkingOut}
          onClick={() => goToCheckout(cart.id, checkoutUrl)}
        >
          {english ? 'Check Out' : 'Zur Kasse gehen'}
        </button>

        <a className="nc-cart-summary__action" href={contactHref}>
          {english ? 'Contact our Team' : 'Unser Team kontaktieren'}
        </a>
      </div>

      {saveFailed && (
        <p className="nc-cart-summary__error" role="alert">
          {english
            ? 'Your cart changes could not be saved. Please try again.'
            : 'Deine Änderungen konnten nicht gespeichert werden. Bitte versuche es erneut.'}
        </p>
      )}

      {legalGuaranteeImage && (
        <div className="nc-cart-summary__legal">
          <img
            src={legalGuaranteeImage}
            alt={
              language === 'de'
                ? 'Informationen zur gesetzlichen Gewährleistung'
                : 'Information about the legal guarantee'
            }
            loading="lazy"
          />
        </div>
      )}
    </section>
  );
}

/**
 * @typedef {{
 *   cart: import('@shopify/hydrogen').OptimisticCart<import('storefrontapi.generated').CartApiQueryFragment | null>;
 *   layout: import('~/patterns/Cart/CartMain').CartLayout;
 * }} CartSummaryProps
 */
