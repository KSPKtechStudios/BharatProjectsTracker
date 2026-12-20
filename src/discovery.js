// The keys are category indices in projects.js. A page is a lead, not a confirmed project.
export const sources = {
  0: "Proposed railway lines in India",
  1: "Proposed expressways in India",
  2: "Road bridges in India",
  3: "Renewable energy power stations in India",
  4: "Proposed airports in India",
};
export const projectKey = (title) =>
  title
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]/g, "");
export function queryUrl(category) {
  const params = new URLSearchParams({
    action: "query",
    format: "json",
    formatversion: "2",
    origin: "*",
    generator: "categorymembers",
    gcmtitle: "Category:" + sources[category],
    gcmsort: "timestamp",
    gcmdir: "desc",
    gcmlimit: 50,
    gcmnamespace: 0,
    prop: "coordinates|revisions|description",
    rvprop: "timestamp|ids",
  });
  return "https://en.wikipedia.org/w/api.php?" + params;
}
export function normalizePages(data, category) {
  const pages = data.query?.pages;
  if (!Array.isArray(pages) || !pages.length) throw Error("No category data");
  return pages.flatMap(
    ({ title, pageid, description, coordinates, revisions }) => {
      const revision = revisions?.[0];
      if (
        !Number.isSafeInteger(pageid) ||
        !Number.isSafeInteger(revision?.revid) ||
        !Date.parse(revision.timestamp) ||
        typeof title !== "string" ||
        /^(List of |Category:)|disambiguation/i.test(title)
      )
        return [];
      const { lat, lon } = coordinates?.[0] || {};
      const point =
        Number.isFinite(lat) &&
        Number.isFinite(lon) &&
        lat >= 6 &&
        lat <= 38 &&
        lon >= 67 &&
        lon <= 98
          ? [lat, lon]
          : null;
      return [
        {
          pageid,
          title,
          category: +category,
          point,
          revision: revision.revid,
          timestamp: revision.timestamp,
        },
      ];
    },
  );
}
