// The API stores eight fractional digits. Scaled integers preserve each digit in previews.
const SCALE = 100_000_000n
const MAX_UNITS = 10n ** 20n - 1n

export function quantityUnits(value) {
  const input = String(value ?? '').trim()
  if (!/^(?:\d+(?:\.\d{0,8})?|\.\d{1,8})$/.test(input)) return null
  const [whole, fraction = ''] = input.split('.')
  const integer = whole.replace(/^0+/, '') || '0'
  if (integer.length > 12) return null
  return BigInt(integer) * SCALE + BigInt(fraction.padEnd(8, '0'))
}

export function displayUnits(units) {
  const fraction = (units % SCALE).toString().padStart(8, '0').replace(/0+$/, '')
  return fraction ? `${units / SCALE}.${fraction}` : String(units / SCALE)
}

export function formatQuantity(value) {
  const units = quantityUnits(value)
  return units === null ? '—' : displayUnits(units)
}

export function movementPreview(type, input, available, productTotal) {
  const current = quantityUnits(available)
  const amount = quantityUnits(input)
  if (current === null) return { error: 'Refresh the page to check the available quantity.' }
  if (amount === null) {
    return { error: 'Enter a quantity with up to 12 whole digits and 8 decimal places.' }
  }
  if (amount === 0n) return { error: 'Enter a quantity greater than zero.' }
  if (type === 'sale' && amount > current) {
    return { error: `Insufficient stock. Only ${displayUnits(current)} available.` }
  }
  const balance = type === 'sale' ? current - amount : current + amount
  const total = quantityUnits(productTotal)
  if (balance > MAX_UNITS || (type === 'purchase' && total !== null && total + amount > MAX_UNITS)) {
    return { error: 'This purchase would exceed the maximum stock quantity.' }
  }
  return { quantity: displayUnits(amount), balance: displayUnits(balance) }
}
