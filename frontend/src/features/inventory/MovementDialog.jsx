import { useEffect, useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm, useWatch } from 'react-hook-form'
import { ArrowDownLeft, ArrowUpRight, X } from 'lucide-react'
import { toast } from 'sonner'
import { getErrorMessage, getFieldErrors } from '@/lib/errors'
import { recordMovement } from './api'
import { formatQuantity, movementPreview } from './quantity'

export function MovementDialog({ type, product, stock, onClose }) {
  const dialog = useRef(null)
  const submitting = useRef(false)
  const queryClient = useQueryClient()
  const { register, handleSubmit, setError, setFocus, control, formState: { errors } } = useForm({
    defaultValues: { quantity: '', remarks: '' },
  })
  const quantity = useWatch({ control, name: 'quantity' })
  const preview = movementPreview(type, quantity, stock.quantity, product.TotalStock)
  const isPurchase = type === 'purchase'
  const Icon = isPurchase ? ArrowDownLeft : ArrowUpRight
  const action = isPurchase ? 'purchase' : 'sale'

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    setFocus('quantity')
    return () => element.close()
  }, [setFocus])

  async function refreshInventory() {
    await Promise.all([
      ['products'], ['stocks', product.id], ['transactions'], ['dashboard'],
    ].map(queryKey => queryClient.invalidateQueries({ queryKey })))
  }

  const mutation = useMutation({
    mutationFn: recordMovement,
    retry: false,
    onSuccess: async () => {
      await refreshInventory()
      toast.success(isPurchase ? 'Purchase recorded' : 'Sale recorded')
      onClose()
    },
    onError: async error => {
      const fields = getFieldErrors(error)
      for (const name of ['quantity', 'remarks']) {
        if (fields[name]) setError(name, { type: 'server', message: fields[name] })
      }
      await refreshInventory()
    },
    onSettled: () => { submitting.current = false },
  })

  function submit(values) {
    if (submitting.current) return
    const result = movementPreview(type, values.quantity, stock.quantity, product.TotalStock)
    if (result.error) {
      setError('quantity', { type: 'validate', message: result.error }, { shouldFocus: true })
      return
    }
    submitting.current = true
    mutation.mutate({ type, stockId: stock.id, quantity: result.quantity, remarks: values.remarks.trim() })
  }

  const quantityError = (quantity && preview.error) || errors.quantity?.message

  return (
    <dialog
      ref={dialog}
      className={`inventory-dialog ${isPurchase ? 'purchase' : 'sale'}`}
      aria-labelledby="movement-title"
      onCancel={event => { event.preventDefault(); if (!submitting.current) onClose() }}
    >
      <form onSubmit={handleSubmit(submit)} noValidate>
        <header className="inventory-dialog-heading">
          <div className={`inventory-icon ${isPurchase ? 'purchase' : 'sale'}`}><Icon size={21} /></div>
          <h2 id="movement-title">Record {action}</h2>
          <button type="button" className="inventory-icon-button" disabled={mutation.isPending} aria-label="Close dialog" onClick={onClose}><X size={18} /></button>
        </header>
        <div className="inventory-dialog-body">
          <div className="movement-product">
            <strong>{product.ProductName}</strong>
            <span className="inventory-sku">{stock.sku}</span>
            <div className="combination-values">{stock.options.map(option => <span key={option.id}>{option.variant} · {option.value}</span>)}</div>
          </div>
          <label className="inventory-field" htmlFor="movement-quantity">
            Quantity
            <input id="movement-quantity" type="text" inputMode="decimal" autoComplete="off" placeholder="0" maxLength={32}
              readOnly={mutation.isPending} aria-invalid={Boolean(quantityError)}
              aria-describedby={quantityError ? 'quantity-error' : undefined}
              {...register('quantity', { required: 'Enter a quantity.' })} />
          </label>
          {quantityError && <p className="inventory-error" role="alert" id="quantity-error">{quantityError}</p>}
          <label className="inventory-field" htmlFor="movement-remarks">
            <span>Remarks <small>Optional</small></span>
            <textarea id="movement-remarks" rows={3} maxLength={500} readOnly={mutation.isPending}
              aria-invalid={Boolean(errors.remarks)} aria-describedby={errors.remarks ? 'remarks-error' : undefined}
              {...register('remarks')} />
          </label>
          {errors.remarks && <p id="remarks-error" className="inventory-error" role="alert">{errors.remarks.message}</p>}
          <dl className="movement-preview" aria-live="polite">
            <div><dt>Current stock</dt><dd>{formatQuantity(stock.quantity)}</dd></div>
            <div><dt>After {action}</dt><dd>{preview.balance ?? '—'}</dd></div>
          </dl>
          {mutation.error && <p className="inventory-error" role="alert">{getErrorMessage(mutation.error)}{!mutation.error.response && ' Check transaction history before retrying.'}</p>}
        </div>
        <footer className="inventory-dialog-footer">
          <button type="button" className="btn btn-secondary" disabled={mutation.isPending} onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={mutation.isPending || Boolean(quantity && preview.error) || !product.Active}>
            {mutation.isPending ? 'Recording…' : `Confirm ${action}`}
          </button>
        </footer>
      </form>
    </dialog>
  )
}
