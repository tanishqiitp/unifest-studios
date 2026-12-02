// A number box that lets you type freely and tidies the value only when you leave it: clamping or adding
// Indian commas on every key press made typing 400 turn into 10, 100, 1000 and threw the cursor to the end.
import { useState } from 'react'

export function NumberField({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  money,
  className = '',
  placeholder,
  label,
  disabled,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  money?: boolean // shown with Indian digit grouping (12,34,567) when not being edited
  className?: string
  placeholder?: string
  label: string
  disabled?: boolean
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? (money ? (value ? value.toLocaleString('en-IN') : '') : String(value))
  const commit = () => {
    if (draft === null) return
    const n = Math.round(+draft.replace(/[^\d.]/g, '') || 0)
    onChange(Math.min(max, Math.max(min, n)))
    setDraft(null)
  }
  return (
    <input
      className={`field ${className}`}
      inputMode="numeric"
      aria-label={label}
      placeholder={placeholder}
      disabled={disabled}
      value={shown}
      onFocus={() => setDraft(money ? (value ? String(value) : '') : String(value))}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.currentTarget as HTMLInputElement).blur()
        if (e.key === 'Escape') setDraft(null)
      }}
    />
  )
}
