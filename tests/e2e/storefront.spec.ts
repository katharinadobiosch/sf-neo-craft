import {test, expect, type Page} from '@playwright/test';

const pathOf = (page: Page) => new URL(page.url()).pathname;
const money = (value: string) => {
  const match = value.match(
    /(?:€\s*([\d.,\s]+)|([\d.,\s]+)\s*€)/
  );
  if (!match) throw new Error('Kein EUR-Preis gefunden: ' + value);

  const raw = (match[1] || match[2]).trim().replace(/\s/g, '');
  const lastComma = raw.lastIndexOf(',');
  const lastDot = raw.lastIndexOf('.');

  const decimalSeparator = lastComma > lastDot ? ',' : '.';
  const thousandsSeparator = decimalSeparator === ',' ? '.' : ',';

  const normalized = raw
    .replaceAll(thousandsSeparator, '')
    .replace(decimalSeparator, '.');

  const amount = Number(normalized);
  if (!Number.isFinite(amount)) {
    throw new Error('Ungültiger Preis: ' + value);
  }
  return amount;
};

async function openDia(page: Page) {
  await page.goto('/products/dia');
  await expect(page.locator('.product-form')).toBeVisible();
  await expect(page.locator('.cta-price')).toContainText('€');
}

test('Navigation: Menu, interne Links und Browser-Zurück', async ({page}) => {
  await page.goto('/');
  const initialUrl = page.url();
  await page.getByRole('button', {name: 'Toggle menu'}).click();
  const menu = page.locator('.header__overlay.open');
  await expect(menu).toBeVisible();
  await menu.getByRole('link', {name: /PROJECTS/i}).first().click();
  await expect(page).toHaveURL(/\/projects(?:\?|$)/);
  await expect(page.locator('.project-gallery')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(initialUrl);
  await page.getByRole('button', {name: 'Toggle menu'}).click();
  await page.locator('.header__overlay.open').getByRole('link', {name: /BESPOKE/i}).first().click();
  await expect(page).toHaveURL(/\/bespoke(?:\?|$)/);
});

test('Produkt: Bild, Variantenwahl, URL und positiver Preis', async ({page}) => {
  await openDia(page);
  const media = page.locator('.product-main__media img').first();
  await expect(media).toBeVisible();
  await expect.poll(() => media.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBeTruthy();
  const original = money(await page.locator('.cta-price').innerText());
  expect(original).toBeGreaterThan(0);

  const height = page.locator('.cfg-row').filter({has: page.locator('.cfg-label', {hasText: /^Height$/})});
  await expect(height.getByRole('button', {name: '45 cm'})).toBeVisible();
  await height.getByRole('button', {name: '45 cm'}).click();
  await expect(page).toHaveURL(/Metal.Rod=H.45.cm/i);
  await expect(height.getByRole('button', {name: '45 cm'})).toHaveAttribute('aria-pressed', 'true');

  const rods = page.locator('.cfg-row').filter({has: page.locator('.cfg-label', {hasText: /^Metal Rod$/})});
  await rods.getByRole('button', {name: 'Stainless Steel'}).click();
  await expect(page).toHaveURL(/Metal.Rod=H.45.cm.Silver/i);
  await expect(rods.getByRole('button', {name: 'Stainless Steel'})).toHaveAttribute('aria-pressed', 'true');
  expect(money(await page.locator('.cta-price').innerText())).toBeGreaterThan(0);
});

test('Warenkorb: korrekte Variante, Stückpreis und Menge', async ({page}) => {
  await openDia(page);
  const rods = page.locator('.cfg-row').filter({has: page.locator('.cfg-label', {hasText: /^Metal Rod$/})});
  await rods.getByRole('button', {name: 'Brass'}).click();
  await expect(page).toHaveURL(/Metal.Rod=H.\d+.cm.Brass/i);
  const expectedPrice = money(await page.locator('.cta-price').innerText());
  const expectedRod = new URL(page.url()).searchParams.get('Metal Rod');
  expect(expectedRod).toBeTruthy();

  await page.getByRole('button', {name: 'Add To Cart'}).click();
  const dialog = page.locator('.overlay.expanded[data-aside-type="cart"]');
  await expect(dialog).toBeVisible();
  const line = dialog.locator('.cart-line').first();
  await expect(line).toBeVisible({timeout: 20_000});
  await expect(line.locator('.cart-line__meta')).toContainText(expectedRod!);
  const unitPrice = money(await line.locator('.cart-line__unit-price').innerText());
  expect(unitPrice).toBeCloseTo(expectedPrice, 2);
  await expect(line.locator('.qty-value')).toHaveText('1');
  await line.getByRole('button', {name: 'Increase quantity'}).click();
  await expect(line.locator('.qty-value')).toHaveText('2', {timeout: 20_000});
});

test('Warenkorb-Seite: Checkout-Button mit Summe, Kontaktlink, Notiz und Einwilligung', async ({page}) => {
  await page.goto('/locale/EN?redirectTo=/products/dia');
  await expect(page.locator('.product-form')).toBeVisible();
  await page.getByRole('button', {name: 'Add To Cart'}).click();
  await expect(page.locator('.overlay.expanded[data-aside-type="cart"] .cart-line').first()).toBeVisible({timeout: 20_000});
  await page.goto('/cart');

  const summary = page.locator('.nc-cart-summary--page');
  const checkout = summary.getByRole('button', {name: /Check Out/});
  await expect(checkout).toBeVisible();
  await expect(checkout).toContainText('€');
  await expect(checkout).toContainText('incl. VAT, plus shipping costs');
  const subtotal = money(await checkout.locator('.nc-cart-summary__amount').innerText());
  expect(subtotal).toBeGreaterThan(0);
  await expect(checkout.locator('a')).toHaveCount(0);

  const contact = summary.getByRole('link', {name: 'Question About Your Cart?'});
  await expect(contact).toHaveAttribute('href', /^mailto:info@neocraft\.com\?subject=/);
  await expect(contact).not.toContainText('€');
  expect(decodeURIComponent((await contact.getAttribute('href'))!)).toContain('Product: https://neocraft.com/products/dia');

  const isCartSave = (response: {url(): string; request(): {method(): string}}) =>
    response.request().method() === 'POST' && /^\/cart(\.data)?$/.test(new URL(response.url()).pathname);

  const consent = summary.getByRole('checkbox');
  const consentSaved = page.waitForResponse(isCartSave);
  await consent.check();
  await consentSaved;

  const noteSaved = page.waitForResponse(isCartSave);
  await summary.getByPlaceholder('Add a note to your order (optional)').fill('Bitte vorsichtig verpacken');
  await noteSaved;

  await page.reload();
  await expect(summary.getByRole('checkbox')).toBeChecked();
  await expect(summary.getByPlaceholder('Add a note to your order (optional)')).toHaveValue('Bitte vorsichtig verpacken');
});

test('Mobile: Header, Konfigurator, Cart und Footer ohne horizontales Overflow', async ({page, isMobile}) => {
  test.skip(!isMobile, 'Nur auf Mobile relevant');
  await page.goto('/');
  await expect(page.locator('header.header')).toBeVisible();
  await page.getByRole('button', {name: 'Toggle menu'}).click();
  await expect(page.locator('.header__overlay.open')).toBeVisible();
  await page.getByRole('button', {name: 'Toggle menu'}).click();
  await openDia(page);
  await expect(page.locator('.configurator')).toBeVisible();
  await expect(page.getByRole('button', {name: 'Add To Cart'})).toBeVisible();
  await page.goto('/cart');
  await expect(page.locator('.cart-main:visible').first()).toBeVisible();
  await page.goto('/projects');
  await expect(page.locator('footer').first()).toBeAttached();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, 'Horizontales Scrollen auf Mobile').toBeLessThanOrEqual(2);
});

for (const path of ['/bespoke', '/projects']) {
  test(`${path}: Bilder, Grid, Hover und Reload`, async ({page, isMobile}) => {
    await page.goto(path);
    const entries = page.locator('.project-gallery__entry');
    await expect(entries.first()).toBeVisible();

    async function checkLayout() {
      const first = entries.first();
      const grid = first.locator('.hs-grid');
      const text = first.locator('.hs-quote__inner');
      await expect(grid).toHaveCSS('display', 'grid');
      await expect(text).toHaveCSS('text-align', /^(start|left)$/);
      await expect(text).toHaveCSS('font-weight', '400');
      await expect(first.locator('.hs-leftBottom')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
      const heading = text.locator('h1, h2, h3, h4, h5, h6').first();
      if (await heading.count()) {
        await expect(heading).toHaveCSS('font-weight', '400');
      }
      for (const entry of await entries.all()) {
        const grid = entry.locator('.hs-grid');
        await expect(entry.locator('.hs-leftTop')).toBeVisible();
        await expect(entry.locator('.hs-leftBottom')).toBeVisible();
        await expect(entry.locator('.hs-right')).toBeVisible();
        await expect(grid).toHaveCSS(
          'grid-template-areas',
          (await page.evaluate(() => matchMedia('(min-width: 768px)').matches)) === false
            ? '"right" "leftTop" "leftBottom"'
            : '"leftTop right" "leftBottom right"',
        );
      }
      const image = first.locator('.hs-img > img').first();
      await expect(image).toBeVisible();
    }

    await checkLayout();
    await page.reload();
    await checkLayout();

    if (!isMobile) {
      const slots = entries.locator('.hs-img').filter({has: page.locator('.hs-img__hover')});
      for (const slot of await slots.all()) {
        await slot.hover();
        await expect(slot.locator('.hs-img__hover')).toHaveCSS('opacity', '1');
        await page.locator('.location-bar').hover();
        await expect(slot.locator('.hs-img__hover')).toHaveCSS('opacity', '0');
      }
    }
  });
}

test('Content: offensichtliche Testtitel und Platzhalter erkennen', async ({page}) => {
  for (const route of ['/bespoke', '/projects']) {
    await page.goto(route);
    const titles = await page.locator('.project-gallery__details').allInnerTexts();
    expect(titles.length, `Keine Projekte in ${route}`).toBeGreaterThan(0);
    const suspicious = titles.filter(text =>
      /(?:titel?\s+(?:unter\s+bild|querformat|hochformat)|\btest\b|\bkopie\b|\bcopy\s*\d+\b|\blorem\b|\bplaceholder\b)/i.test(text)
    );
    expect(suspicious, `Test- oder Platzhalterdaten in ${route}`).toEqual([]);
  }
});


test('Projects: each image slot has at most one hover image', async ({page}) => {
  await page.goto('/projects');
  const projects = page.locator('.project-gallery__entry');
  await expect(projects.first()).toBeVisible();
  expect(await page.locator('.project-gallery__extra').count()).toBe(0);
  for (const project of await projects.all()) {
    for (const slot of ['.hs-leftTop', '.hs-right']) {
      const images = project.locator(`${slot} .hs-img > img`);
      expect(await images.count()).toBeLessThanOrEqual(2);
    }
  }
});

test('Warranty: page title appears in the location bar once', async ({page}) => {
  await page.goto('/pages/warranty');
  await expect(page.locator('.location-bar h1')).toBeVisible();
  await expect(page.locator('.location-bar h1')).not.toHaveText('PAGES');
  await expect(page.locator('main .page > header h1')).toHaveCount(0);
});


test('Refund policy: actual policy title is in the location bar', async ({page}) => {
  await page.goto('/policies/refund-policy');
  const title = page.locator('.location-bar h1');
  await expect(title).toBeVisible();
  await expect(title).not.toHaveText('POLICIES');
  await expect(page.locator('main .policy > h1')).toHaveCount(0);
  await expect(page.locator('main .policy section')).not.toBeEmpty();
});
