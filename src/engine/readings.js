// Phase 3, step 2: two readings of a vague decision (README section 1: builder vs client).
// These are possible interpretations from a fixed table, NOT things the client said.
// They are shown only for Unclear or Missing decisions, and never enter the brief.

const READINGS = {
  type: {
    builder: 'A simple brochure site.',
    client: 'A full custom product with accounts and payments.',
  },
  style: {
    builder: 'A clean template with the client\'s logo and colours.',
    client: 'A fully custom design with animation and bespoke illustration.',
  },
  deadline: {
    builder: 'A comfortable timeline of a couple of weeks.',
    client: 'Live within a few days.',
  },
  scope: {
    builder: 'A small set of static pages, about three.',
    client: 'A custom store with payments, logins and an admin area.',
  },
  budget: {
    builder: 'A modest fixed price for a small build.',
    client: 'A low price for a large build, or a much bigger budget than assumed.',
  },
  content: {
    builder: 'The client supplies all text, logo and photos.',
    client: 'The builder writes the copy and sources the images.',
  },
  audience: {
    builder: 'Visitors who will read about the business.',
    client: 'Visitors who will buy or book directly on the site.',
  },
};

export function buildReadings(rows) {
  return rows
    .filter((r) => r.status !== 'confirmed' && READINGS[r.id])
    .map((r) => ({
      id: r.id,
      label: r.label,
      status: r.status,
      said: r.quote ?? null,
      builder: READINGS[r.id].builder,
      client: READINGS[r.id].client,
    }));
}
