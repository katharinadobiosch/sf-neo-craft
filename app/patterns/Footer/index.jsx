import {NavLink} from 'react-router';

export const REFUND_POLICY_PATH = '/policies/refund-policy';
export const WARRANTY_PATH = '/pages/warranty';

const legalLinks = [
  ['/pages/imprint-1', 'Impressum', 'Legal Notice'],
  ['/pages/general-terms-and-conditions', 'AGB', 'Terms & Conditions'],
  [
    '/pages/data-protection-declaration',
    'Datenschutzerklärung',
    'Privacy Policy',
  ],
  [REFUND_POLICY_PATH, 'Widerrufsbelehrung', 'Withdrawal Policy'],
  ['/withdrawal', 'Vertrag widerrufen', 'Withdrawal from contract'],
  [WARRANTY_PATH, 'Garantie', 'Warranty'],
];

export function Footer({language, variant = 'default'}) {
  const english = language === 'EN';

  return (
    <footer className={`footer footer--${variant}`}>
      <nav
        className="footer-menu"
        aria-label={english ? 'Legal' : 'Rechtliches'}
      >
        {legalLinks.map(([path, de, en]) => (
          <NavLink end key={path} to={path} style={activeLinkStyle}>
            {english ? en : de}
          </NavLink>
        ))}
      </nav>
    </footer>
  );
}

/**
 * @param {{
 *   isActive: boolean;
 *   isPending: boolean;
 * }}
 */
function activeLinkStyle({isActive, isPending}) {
  return {
    fontWeight: isActive ? 'bold' : undefined,
    color: isPending ? 'grey' : 'black',
  };
}
