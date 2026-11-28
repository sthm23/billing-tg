interface Props {
  value: number
  max: number
  onChange: (value: number) => void
}

export function Stepper({ value, max, onChange }: Props) {
  return (
    <div className="stepper">
      <button aria-label="−" onClick={() => onChange(value - 1)}>
        −
      </button>
      <span>{value}</span>
      <button aria-label="+" disabled={value >= max} onClick={() => onChange(value + 1)}>
        +
      </button>
    </div>
  )
}
