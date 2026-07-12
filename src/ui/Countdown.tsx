interface CountdownProps {
  value: number | string | null
}

export default function Countdown({ value }: CountdownProps) {
  return (
    <div className="countdown">{value}</div>
  )
}
