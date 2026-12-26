export const prerender = "auto";

export const load = async ({ cookies, route, params }) => {
  // An active Prismic preview session is signalled by this cookie: editors who
  // arrive via a Prismic preview link have it set, normal visitors never do.
  // Gate the Prismic toolbar on it (the toolbar sets ~21 third-party cookies
  // that otherwise hit every visitor and fail Lighthouse Best Practices).
  // The v5 toolbar's share links set only the second one; the toolbar sets the first from it.
  const isPreviewSession =
    !!cookies.get("io.prismic.preview") || !!cookies.get("io.prismic.previewSession");

  // The Prismic slice simulator is a tool, not a page of the site, and
  // /preview/... is the editors' copy of a real page (the optional
  // `[[preview=preview]]` segment). Neither may be indexed.
  const notForSearch = route.id === "/slice-simulator" || params.preview !== undefined;

  // `noindex` is set only when true: a page's own `noindex` (the privacy
  // page's draft flag) merges over this in `page.data` either way, and leaving
  // the key out keeps every other page's data as it was.
  return {
    isPreviewSession,
    ...(notForSearch ? { noindex: true } : {}),
  };
};
