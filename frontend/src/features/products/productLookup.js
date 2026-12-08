import { queryOptions } from "@tanstack/react-query";
import { productPageOptions } from "./api";

const catalogPrefix = ["products", "page"];
const uuidPattern = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

// The backend exposes product metadata only through the paginated catalog.
// Use a known page when possible, refreshing it if a stock mutation invalidated it.
async function findProduct(client, id, signal) {
  if (!uuidPattern.test(id)) return null;
  const cached = client.getQueriesData({ queryKey: catalogPrefix });
  const hint = cached.find(([, data]) => data?.results.some((item) => item.id === id));
  if (hint) {
    const [, , page, pageSize] = hint[0];
    const fresh = await client.fetchQuery(productPageOptions(page, pageSize));
    const found = fresh.results.find((item) => item.id === id);
    if (found) return found;
  }
  let page = 1;
  while (true) {
    signal.throwIfAborted();
    const data = await client.fetchQuery(productPageOptions(page, 100));
    const found = data.results.find((item) => item.id === id);
    if (found || !data.next) return found ?? null;
    page++;
  }
}

export function productOptions(id) {
  return queryOptions({
    queryKey: ["products", "detail", id],
    queryFn: ({ client, signal }) => findProduct(client, id, signal),
  });
}
