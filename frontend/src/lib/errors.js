function collectMessages(value, path, fields) {
  if (typeof value === 'string') {
    const key = path || 'non_field_errors'
    fields[key] = [fields[key], value].filter(Boolean).join(' ')
  } else if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      const nested = typeof entry === 'string' ? path : [path, index].filter(part => part !== '').join('.')
      collectMessages(entry, nested, fields)
    })
  } else if (value && typeof value === 'object') {
    for (const [key, entry] of Object.entries(value)) {
      collectMessages(entry, [path, key].filter(Boolean).join('.'), fields)
    }
  }
}

export function getFieldErrors(error) {
  const response = error?.response
  if (!response || response.status >= 500) return {}
  const body = response.data
  if (!body || typeof body !== 'object') return {}
  const validation = body.error?.details ?? (!body.error && !body.detail ? body : null)
  const fields = {}
  collectMessages(validation, '', fields)
  return fields
}

export function getErrorMessage(error) {
  const response = error?.response
  if (!response) return 'Could not reach StockFlow. Check your connection and try again.'
  if (response.status >= 500) return 'StockFlow could not complete the request. Please try again.'
  const fields = getFieldErrors(error)
  if (fields.non_field_errors) return fields.non_field_errors
  if (Object.keys(fields).length) return Object.values(fields)[0]
  const message = response.data?.error?.message ?? response.data?.detail
  if (typeof message === 'string' && message.trim()) return message
  const messages = {
    400: 'Check the information you entered.',
    401: 'Your session has expired. Please sign in again.',
    403: 'You do not have permission to perform this action.',
    404: 'The requested record could not be found.',
  }
  return messages[response.status] || 'The request could not be completed. Please try again.'
}
