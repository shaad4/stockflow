import { queryOptions } from "@tanstack/react-query";
import api from "@/lib/axios";

export async function getProducts(page = 1, pageSize = 20, signal) {
  const { data } = await api.get("/products/", {
    params: { page, page_size: pageSize },
    signal,
  });
  return data;
}

export function productPageOptions(page = 1, pageSize = 20) {
  return queryOptions({
    queryKey: ["products", "page", page, pageSize],
    queryFn: ({ signal }) => getProducts(page, pageSize, signal),
  });
}
