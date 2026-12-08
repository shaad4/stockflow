import api from '@/lib/axios'

export function transactionPageOptions(page = 1, pageSize = 20) {
  return {
    queryKey: ['transactions', page, pageSize],
    queryFn: async ({ signal }) => {
      const { data } = await api.get('/inventory/transactions/', {
        params: { page, page_size: pageSize },
        signal,
      })
      return data
    },
  }
}

export function stockPageOptions(productId, page = 1, pageSize = 20) {
  return {
    queryKey: ['stocks', productId, page, pageSize],
    enabled: Boolean(productId),
    queryFn: async ({ signal }) => {
      const { data } = await api.get(`/inventory/stocks/${productId}/`, {
        params: { page, page_size: pageSize },
        signal,
      })
      return data
    },
  }
}

export async function recordMovement({ type, stockId, quantity, remarks }) {
  const endpoint = { purchase: '/inventory/purchase/', sale: '/inventory/sale/' }[type]
  if (!endpoint) throw new Error('Unknown stock movement.')
  const { data } = await api.post(endpoint, { stock_id: stockId, quantity, remarks })
  return data
}
