import {Await, Link, useMatches} from 'react-router';
import {Suspense, useId} from 'react';
import {Footer} from '~/patterns/Footer';
import {Header, HeaderMenu} from '~/patterns/Header';
import {CartMain} from '~/patterns/Cart/CartMain';
import {CartDetailsProvider} from '~/patterns/Cart/CartDetails';
import {
  SEARCH_ENDPOINT,
  SearchFormPredictive,
} from '~/patterns/Search/SearchFormPredictive';
import {SearchResultsPredictive} from '~/patterns/Search/SearchResultsPredictive';
import {useLocation} from 'react-router';
import {Aside, AsideProvider} from '~/patterns/Aside';

/**
 * @param {PageLayoutProps}
 */
export function PageLayout({
  cart,
  children = null,
  header,
  isLoggedIn,
  publicStoreDomain,
  consent,
}) {
  const location = useLocation();
  const matches = useMatches();
  const pageTitle = location.pathname.startsWith('/pages/')
    ? matches.find((match) => match.id === 'routes/pages.$handle')?.data?.page?.title
    : location.pathname.startsWith('/policies/')
      ? matches.find((match) => match.id === 'routes/policies.$handle')?.data?.policy?.title
      : undefined;

  function getHeaderVariant(pathname) {
    // Kunde: Cart Header schwarz, sonst weiß
    if (pathname.startsWith('/cart')) return 'black';

    // existing special case
    if (pathname.startsWith('/about')) return 'orange';

    // fallback
    return 'white';
  }
  const bgHeaderColor = getHeaderVariant(location.pathname);

  const isCollectionHomepage =
    location.pathname === '/' ||
    location.pathname === '/collections/main-collection';

  const showLocationBar = !isCollectionHomepage;
  const isLegalContentPage =
    location.pathname.startsWith('/pages/') ||
    location.pathname.startsWith('/policies/') ||
    location.pathname === '/withdrawal';

  const formatLocationPart = (value = '') => {
    let decodedValue = value;

    try {
      decodedValue = decodeURIComponent(value);
    } catch {
      // Bei ungültiger Kodierung den ursprünglichen Wert verwenden.
    }

    return decodedValue.replace(/-/g, ' ').toUpperCase();
  };

  function getLocationLabel(pathname) {
    const parts = pathname.split('/').filter(Boolean);

    if (!parts.length) return '';

    const seriesLabels = {
      isom: 'ISOM & OSOM',
      'isom-osom': 'ISOM & OSOM',
      'isom-and-osom': 'ISOM & OSOM',
      fifty: 'FIFTY FINAL',
      camo: 'CAMO FINAL',
      dia: 'DIA FINAL',
      'iris-globe': 'IRIS GLOBE FINAL',
      'iris-tube': 'IRIS TUBE FINAL',
    };

    if (parts[0] === 'series') {
      const seriesHandle = parts[1];

      return `COLLECTION / ${
        seriesLabels[seriesHandle] || formatLocationPart(seriesHandle)
      }`;
    }

    if (parts[0] === 'products') {
      return `COLLECTION / ${formatLocationPart(parts[1])}`;
    }

    if (parts[0] === 'collections') {
      return `COLLECTION / ${formatLocationPart(parts[1])}`;
    }

    if (parts[0] === 'pages' || (parts[0] === 'policies' && parts[1])) {
      return pageTitle?.toUpperCase() || formatLocationPart(parts[1]);
    }

    const labels = {
      bespoke: 'BESPOKE',
      projects: 'PROJECTS',
      downloads: 'DOWNLOADS',
      dealers: 'DEALERS',
      about: 'ABOUT',
      materials: 'MATERIALS',
      cart: 'CART',
    };

    return labels[parts[0]] || formatLocationPart(parts[0]);
  }

  const locationLabel = getLocationLabel(location.pathname);

  function getFooterVariant(pathname) {
    // footer purple: projects, products, materials
    // footer black: stockists, downloads
    // sonst footer und header weiß
    if (
      pathname.startsWith('/projects') ||
      pathname.startsWith('/products')
      // pathname.startsWith('/materials')
    )
      return 'purple';
    if (
      pathname.startsWith('/pages/about') ||
      pathname.startsWith('/pages/stockists') ||
      pathname.startsWith('/pages/downloads')
    )
      return 'black';

    if (pathname === '/') return 'transparent';
    // return 'white';
  }
  const bgFooterColor = getFooterVariant(location.pathname);

  return (
    <CartDetailsProvider cart={cart}>
      <AsideProvider>
        <CartAside cart={cart} />
        <SearchAside />
        <MobileMenuAside header={header} publicStoreDomain={publicStoreDomain} />
        {header && (
          <Header
            header={header}
            cart={cart}
            language={
              typeof consent?.language === 'string' ? consent.language : 'DE'
            }
            isLoggedIn={isLoggedIn}
            publicStoreDomain={publicStoreDomain}
            primaryDomainUrl={header?.shop?.primaryDomain?.url}
            variant={bgHeaderColor}
          />
        )}

        {showLocationBar && locationLabel && (
          <div className="location-bar">
            <svg
              className="location-bar__arrow"
              viewBox="0 0 32 22"
              aria-hidden="true"
              focusable="false"
            >
              <path
                d="M1 11H29M20 2L29 11L20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              />
            </svg>
            {pageTitle ? (
              <h1 className="location-bar__title">{locationLabel}</h1>
            ) : (
              <span>{locationLabel}</span>
            )}
          </div>
        )}

        <main
          className={[
            showLocationBar && 'main--with-location',
            isLegalContentPage && 'main--legal',
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {children}
        </main>

        <Footer
          language={consent?.language}
          variant={bgFooterColor}
        />
      </AsideProvider>
    </CartDetailsProvider>
  );
}

/**
 * @param {{cart: PageLayoutProps['cart']}}
 */
function CartAside({cart}) {
  return (
    <Aside
      type="cart"
      heading={
        <div className="cart-aside-heading">
          <Suspense fallback={null}></Suspense>
        </div>
      }
    >
      <Suspense fallback={<p>Loading cart ...</p>}>
        <Await resolve={cart}>
          {(cart) => {
            return <CartMain cart={cart} layout="aside" />;
          }}
        </Await>
      </Suspense>
    </Aside>
  );
}

function SearchAside() {
  const queriesDatalistId = useId();
  return (
    <Aside type="search" heading="SEARCH">
      <div className="predictive-search">
        <br />
        <SearchFormPredictive>
          {({fetchResults, goToSearch, inputRef}) => (
            <>
              <input
                name="q"
                onChange={fetchResults}
                onFocus={fetchResults}
                placeholder="Search"
                ref={inputRef}
                type="search"
                list={queriesDatalistId}
              />
              &nbsp;
              <button onClick={goToSearch}>Search</button>
            </>
          )}
        </SearchFormPredictive>

        <SearchResultsPredictive>
          {({items, total, term, state, closeSearch}) => {
            const {articles, collections, pages, products, queries} = items;

            if (state === 'loading' && term.current) {
              return <div>Loading...</div>;
            }

            if (!total) {
              return <SearchResultsPredictive.Empty term={term} />;
            }

            return (
              <>
                <SearchResultsPredictive.Queries
                  queries={queries}
                  queriesDatalistId={queriesDatalistId}
                />
                <SearchResultsPredictive.Products
                  products={products}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Collections
                  collections={collections}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Pages
                  pages={pages}
                  closeSearch={closeSearch}
                  term={term}
                />
                <SearchResultsPredictive.Articles
                  articles={articles}
                  closeSearch={closeSearch}
                  term={term}
                />
                {term.current && total ? (
                  <Link
                    onClick={closeSearch}
                    to={`${SEARCH_ENDPOINT}?q=${term.current}`}
                  >
                    <p>
                      View all results for <q>{term.current}</q>
                      &nbsp; →
                    </p>
                  </Link>
                ) : null}
              </>
            );
          }}
        </SearchResultsPredictive>
      </div>
    </Aside>
  );
}

/**
 * @param {{
 *   header: PageLayoutProps['header'];
 *   publicStoreDomain: PageLayoutProps['publicStoreDomain'];
 * }}
 */
function MobileMenuAside({header, publicStoreDomain}) {
  return (
    header.menu &&
    header.shop.primaryDomain?.url && (
      <Aside type="mobile" heading="MENU">
        <HeaderMenu
          menu={header.menu}
          viewport="mobile"
          primaryDomainUrl={header.shop.primaryDomain.url}
          publicStoreDomain={publicStoreDomain}
        />
      </Aside>
    )
  );
}

/**
 * @typedef {Object} PageLayoutProps
 * @property {Promise<CartApiQueryFragment|null>} cart
 * @property {HeaderQuery} header
 * @property {Promise<boolean>} isLoggedIn
 * @property {string} publicStoreDomain
 * @property {React.ReactNode} [children]
 */

/** @typedef {import('storefrontapi.generated').CartApiQueryFragment} CartApiQueryFragment */
/** @typedef {import('storefrontapi.generated').FooterQuery} FooterQuery */
/** @typedef {import('storefrontapi.generated').HeaderQuery} HeaderQuery */
