import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import './select-field.css'

export function SelectField({ id, label, value, onChange, options, disabled, placeholder = 'Choose an option', className = '' }) {
  const listId = useId()
  const trigger = useRef(null)
  const list = useRef(null)
  const search = useRef({ text: '', time: 0 })
  const [open, setOpen] = useState(false)
  const [highlight, setHighlight] = useState(0)
  const [position, setPosition] = useState(null)
  const selected = options.findIndex(option => option.value === value)
  const active = Math.min(highlight, options.length - 1)
  const expanded = open && !disabled && options.length > 0

  function show() {
    search.current.text = ''
    setHighlight(Math.max(0, selected))
    setOpen(true)
  }

  function choose(index) {
    setOpen(false)
    if (index >= 0 && index < options.length) onChange(options[index].value)
  }

  useLayoutEffect(() => {
    if (!expanded) return
    function place() {
      const rect = trigger.current.getBoundingClientRect()
      const roomBelow = window.innerHeight - rect.bottom - 10
      const above = roomBelow < Math.min(204, options.length * 40 + 8) && rect.top > roomBelow
      setPosition({
        left: rect.left, width: rect.width,
        maxHeight: Math.min(260, Math.max(64, above ? rect.top - 10 : roomBelow)),
        ...(above ? { bottom: window.innerHeight - rect.top + 4 } : { top: rect.bottom + 4 }),
      })
    }
    function onScroll(event) {
      if (!list.current?.contains(event.target)) place()
    }
    place()
    window.addEventListener('resize', place)
    document.addEventListener('scroll', onScroll, true)
    return () => {
      window.removeEventListener('resize', place)
      document.removeEventListener('scroll', onScroll, true)
    }
  }, [expanded, options.length])

  useEffect(() => {
    if (!expanded) return
    function dismiss(event) {
      if (!trigger.current?.contains(event.target) && !list.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismiss)
    return () => document.removeEventListener('pointerdown', dismiss)
  }, [expanded])

  useEffect(() => {
    if (expanded) list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [active, expanded])

  function handleKey(event) {
    const key = event.key
    if (key === 'Tab' || key === 'Escape') {
      if (expanded && key === 'Escape') event.preventDefault()
      setOpen(false)
      return
    }
    if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      if (expanded) choose(active)
      else show()
      return
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) {
      event.preventDefault()
      if (!expanded) show()
      const current = expanded ? active : Math.max(0, selected)
      const index = key === 'Home' ? 0 : key === 'End' ? options.length - 1 : current + (key === 'ArrowDown' ? 1 : -1)
      setHighlight(Math.max(0, Math.min(index, options.length - 1)))
      return
    }
    if (key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return
    event.preventDefault()
    if (!expanded) show()
    const now = performance.now()
    const previous = search.current
    const text = (now - previous.time < 650 ? previous.text : '') + key.toLocaleLowerCase()
    search.current = { text, time: now }
    const index = options.findIndex(option => option.label.toLocaleLowerCase().startsWith(text))
    if (index !== -1) setHighlight(index)
  }

  return <>
    <button id={id} ref={trigger} type="button" role="combobox" aria-label={label} aria-haspopup="listbox"
      aria-controls={expanded ? listId : undefined} aria-expanded={expanded}
      aria-activedescendant={expanded && active >= 0 ? `${listId}-${active}` : undefined}
      disabled={disabled || !options.length} className={`select-field ${className}`.trim()}
      onKeyDown={handleKey} onClick={() => { if (expanded) setOpen(false); else show() }}
      onBlur={event => { if (!list.current?.contains(event.relatedTarget)) setOpen(false) }}>
      <span>{options[selected]?.label ?? placeholder}</span><ChevronDown size={15} aria-hidden="true" />
    </button>
    {expanded && position && createPortal(
      <ul id={listId} role="listbox" aria-label={label} ref={list} className="select-options" style={position}
        onMouseDown={event => event.preventDefault()}>
        {options.map((option, index) => <li key={option.value} id={`${listId}-${index}`}
          role="option" aria-selected={index === selected} data-highlighted={index === active || undefined}
          onPointerMove={event => { if (event.pointerType === 'mouse') setHighlight(index) }} onClick={() => choose(index)}>
          <span>{option.label}</span>{index === selected && <Check size={15} aria-hidden="true" />}
        </li>)}
      </ul>, document.body)}
  </>
}
