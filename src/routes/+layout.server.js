export const prerender = "auto";

// Routes that are not pages of the client's site: the wireframer scaffold's
// component gallery this repo was forked with (titled "... | Reddoor
// Wireframer", lorem ipsum and all) and the Prismic slice simulator. They were
// public and indexable on www.datadynamiq.com until 2026-12-22. Deleting the
// gallery is the real fix; until then no crawler should keep them.
// tests/seo/noindex.spec.ts lists the same paths and fails if one of them loses
// the tag; a new scaffold route must be added to both lists by hand.
const NOT_SITE_ROUTES = new Set([
  "/blogs",
  "/contacts",
  "/content",
  "/ctas",
  "/faqs",
  "/footers",
  "/lists",
  "/mastheads",
  "/navs",
  "/plans",
  "/sliders",
  "/teams",
  "/testimonials",
  "/values",
  "/slice-simulator",
]);

export const load = async ({ cookies, route, params }) => {
  // An active Prismic preview session is signalled by this cookie: editors who
  // arrive via a Prismic preview link have it set, normal visitors never do.
  // Gate the Prismic toolbar on it (the toolbar sets ~21 third-party cookies
  // that otherwise hit every visitor and fail Lighthouse Best Practices).
  const isPreviewSession = !!cookies.get("io.prismic.preview");

  // /preview/... is the editors' copy of a real page (the optional
  // `[[preview=preview]]` segment), so it must not be indexed beside the page.
  const notForSearch = NOT_SITE_ROUTES.has(route.id ?? "") || params.preview !== undefined;

  // `noindex` is set only when true: a page's own `noindex` (the privacy
  // page's draft flag) merges over this in `page.data` either way, and leaving
  // the key out keeps every other page's data as it was.
  return {
    isPreviewSession,
    ...(notForSearch ? { noindex: true } : {}),
  };
};
