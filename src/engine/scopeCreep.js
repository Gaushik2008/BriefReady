// Scope-creep detector: features the client's reply introduces that neither the original request
// nor an earlier reply mentioned. Every flag carries the exact words from the reply.
// This is a keyword lexicon, not understanding: it can miss a feature phrased unusually.
const FEATURES = [
  { id: 'admin', label: 'Admin dashboard', re: /\badmin(?:istrator)?\s+(?:dashboard|panel|area|portal)\b/i, why: 'An admin area needs login, stored data and a second interface to build and test.' },
  { id: 'payments', label: 'Online payments', re: /\bpayments?\b|\bpay\s+online\b|\bcheckout\b|\bstripe\b|\brazorpay\b|\bpaypal\b/i, why: 'Payments add a gateway integration, security checks, refunds and failure handling.' },
  { id: 'store', label: 'E-commerce store', re: /\be-?commerce\b|\bonline\s+(?:store|shop)\b|\bwebshop\b/i, why: 'A store adds products, cart, orders and inventory, usually the largest single increase in effort.' },
  { id: 'accounts', label: 'User accounts and login', re: /\buser\s+accounts?\b|\blog-?in\b|\bsign-?up\b|\bregistration\b|\bauthentication\b/i, why: 'Accounts bring authentication, password reset and privacy duties.' },
  { id: 'blog', label: 'Blog', re: /\bblog\b/i, why: 'A blog needs a content workflow and usually a way for the client to publish.' },
  { id: 'booking', label: 'Booking or appointments', re: /\bbooking\b|\bappointments?\b|\breservations?\b/i, why: 'Booking needs availability rules, confirmations and often calendar or payment links.' },
  { id: 'languages', label: 'Multiple languages', re: /\bmulti-?lingual\b|\bmulti-?language\b|\btranslations?\b/i, why: 'Each language multiplies content, layout testing and maintenance.' },
  { id: 'mobile', label: 'Mobile app', re: /\bmobile\s+app\b|\bandroid\s+app\b|\bios\s+app\b/i, why: 'A separate app is a separate project, with store review and its own testing.' },
  { id: 'chat', label: 'Live chat or chatbot', re: /\blive\s+chat\b|\bchat-?bot\b/i, why: 'Chat needs a provider or a service to run, plus someone to answer.' },
  { id: 'integrations', label: 'Third-party integration', re: /\bapi\s+integration\b|\bthird-?party\s+integrations?\b|\bcrm\b/i, why: 'Integrations depend on another system\'s documentation, limits and changes.' },
  { id: 'newsletter', label: 'Newsletter or email marketing', re: /\bnewsletter\b|\bemail\s+(?:campaigns?|marketing)\b/i, why: 'Needs a mailing service, sign-up handling and consent rules.' },
  { id: 'cms', label: 'Content management system', re: /\bcms\b|\bcontent\s+management\b/i, why: 'Lets the client edit content, which changes how the site must be built.' },
];

export function detectNewScope(replyText, earlierTexts = []) {
  const prior = earlierTexts.join('\n');
  const found = [];
  for (const f of FEATURES) {
    const m = replyText.match(f.re);
    if (m && !f.re.test(prior)) found.push({ id: f.id, label: f.label, quote: m[0], why: f.why });
  }
  return found;
}
