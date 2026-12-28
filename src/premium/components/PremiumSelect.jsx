import React from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, Check } from 'lucide-react'

function optionLabel(children) {
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  return React.Children.toArray(children).map(child => {
    if (typeof child === 'string' || typeof child === 'number') return String(child)
    return ''
  }).join('')
}

export function PremiumSelect({ value, onChange, children, className = '', disabled = false, required = false, 'aria-label': ariaLabel }) {
  const options = React.Children.toArray(children)
    .filter(child => React.isValidElement(child) && child.type === 'option')
    .map(child => ({
      value: String(child.props.value ?? optionLabel(child.props.children)),
      label: optionLabel(child.props.children),
      disabled: Boolean(child.props.disabled),
    }))
  const selectedIndex = options.findIndex(option => option.value === String(value ?? ''))
  const [open, setOpen] = React.useState(false)
  const [mounted, setMounted] = React.useState(false)
  const [activeIndex, setActiveIndex] = React.useState(Math.max(0, selectedIndex))
  const [invalid, setInvalid] = React.useState(false)
  const [position, setPosition] = React.useState(null)
  const buttonRef = React.useRef(null)
  const menuRef = React.useRef(null)
  const typeahead = React.useRef({ text: '', time: 0 })
  const id = React.useId()

  React.useEffect(() => {
    if (open) {
      setMounted(true)
      return undefined
    }
    const timer = window.setTimeout(() => setMounted(false), 150)
    return () => window.clearTimeout(timer)
  }, [open])

  const updatePosition = React.useCallback(() => {
    const button = buttonRef.current
    if (!button) return
    const rect = button.getBoundingClientRect()
    const gap = 6
    const margin = 8
    const below = window.innerHeight - rect.bottom - margin
    const above = rect.top - margin
    const placeAbove = below < 190 && above > below
    const maxHeight = Math.max(100, Math.min(240, placeAbove ? above - gap : below - gap))
    setPosition({
      left: Math.max(margin, Math.min(rect.left, window.innerWidth - rect.width - margin)),
      width: rect.width,
      maxHeight,
      top: placeAbove ? Math.max(margin, rect.top - maxHeight - gap) : rect.bottom + gap,
    })
  }, [])

  React.useEffect(() => {
    if (!open) return undefined
    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, updatePosition])

  React.useEffect(() => {
    if (!open) return undefined
    const onPointerDown = event => {
      if (!buttonRef.current?.contains(event.target) && !menuRef.current?.contains(event.target)) setOpen(false)
    }
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  React.useEffect(() => {
    if (!open || activeIndex < 0) return
    menuRef.current?.querySelector(`[data-option-index="${activeIndex}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [activeIndex, open])

  const choose = index => {
    const option = options[index]
    if (!option || option.disabled) return
    onChange?.({ target: { value: option.value } })
    setInvalid(false)
    setOpen(false)
    buttonRef.current?.focus()
  }

  const openMenu = direction => {
    if (disabled || options.length === 0) return
    const start = selectedIndex >= 0 ? selectedIndex : (direction > 0 ? -1 : options.length)
    let next = start
    for (let count = 0; count < options.length; count += 1) {
      next = (next + direction + options.length) % options.length
      if (!options[next].disabled) break
    }
    setActiveIndex(next)
    setOpen(true)
  }

  const onButtonKeyDown = event => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (!open) openMenu(event.key === 'ArrowDown' ? 1 : -1)
      else {
        let next = activeIndex
        for (let count = 0; count < options.length; count += 1) {
          next = (next + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length
          if (!options[next].disabled) break
        }
        setActiveIndex(next)
      }
      return
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault()
      const direction = event.key === 'Home' ? 1 : -1
      let next = event.key === 'Home' ? 0 : options.length - 1
      while (options[next]?.disabled && next >= 0 && next < options.length) next += direction
      if (next >= 0 && next < options.length) {
        setActiveIndex(next)
        setOpen(true)
      }
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (open) choose(activeIndex)
      else {
        setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0)
        setOpen(true)
      }
      return
    }
    if (event.key === 'Tab') {
      setOpen(false)
      return
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const now = Date.now()
      typeahead.current.text = now - typeahead.current.time > 700 ? event.key : typeahead.current.text + event.key
      typeahead.current.time = now
      const query = typeahead.current.text.toLocaleLowerCase()
      const found = options.findIndex((option, index) => index > selectedIndex && !option.disabled && option.label.toLocaleLowerCase().startsWith(query))
      const fallback = options.findIndex(option => !option.disabled && option.label.toLocaleLowerCase().startsWith(query))
      const next = found >= 0 ? found : fallback
      if (next >= 0) {
        setActiveIndex(next)
        setOpen(true)
      }
    }
  }

  const menu = mounted && typeof document !== 'undefined' && createPortal(
    <div
      id={`${id}-menu`}
      ref={menuRef}
      className={`premium-select-menu ${open ? 'is-open' : ''}`}
      role="listbox"
      aria-labelledby={ariaLabel ? undefined : `${id}-label`}
      aria-label={ariaLabel}
      aria-hidden={!open}
      style={position ? { left: position.left, top: position.top, width: position.width, maxHeight: position.maxHeight } : undefined}
    >
      {options.map((option, index) => (
        <button
          type="button"
          role="option"
          id={`${id}-option-${index}`}
          aria-selected={index === selectedIndex}
          aria-disabled={option.disabled || undefined}
          data-option-index={index}
          className={`premium-select-option ${index === selectedIndex ? 'is-selected' : ''} ${index === activeIndex ? 'is-active' : ''}`}
          key={`${option.value}-${index}`}
          disabled={option.disabled}
          tabIndex={-1}
          onMouseEnter={() => setActiveIndex(index)}
          onClick={() => choose(index)}
        >
          <span>{option.label}</span>
          {index === selectedIndex && <Check size={14} aria-hidden="true" />}
        </button>
      ))}
    </div>,
    document.body,
  )

  return (
    <span className="premium-select-control">
      <button
        ref={buttonRef}
        type="button"
        className={`premium-select-trigger ${className} ${open ? 'is-open' : ''}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        aria-activedescendant={open ? `${id}-option-${activeIndex}` : undefined}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        aria-required={required || undefined}
        disabled={disabled}
        onClick={() => { if (!disabled) { setActiveIndex(Math.max(0, selectedIndex)); setOpen(current => !current) } }}
        onKeyDown={onButtonKeyDown}
      >
        <span id={`${id}-label`} className="premium-select-value">{selectedIndex >= 0 ? options[selectedIndex].label : (options[0]?.label || '')}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {required && (
        <select
          className="premium-select-validation"
          value={value ?? ''}
          required
          disabled={disabled}
          tabIndex={-1}
          aria-hidden="true"
          onChange={() => {}}
          onInvalid={event => {
            event.preventDefault()
            setInvalid(true)
            buttonRef.current?.focus()
            setOpen(true)
          }}
        >
          {options.map((option, index) => <option key={`${option.value}-${index}`} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select>
      )}
      {menu}
    </span>
  )
}
