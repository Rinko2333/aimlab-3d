import { useState, useEffect, useRef } from 'react'

export default function Crosshair({ settings, visible, hitKey }) {
  const [hitShow, setHitShow] = useState(false)
  const hitTimer = useRef(null)
  const firstRender = useRef(true)

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    setHitShow(true)
    clearTimeout(hitTimer.current)
    hitTimer.current = setTimeout(() => setHitShow(false), 90)
  }, [hitKey])

  const size = settings.crosshairSize * 3.7

  return (
    <>
      <div
        className={`crosshair ${settings.crosshairStyle} ${visible ? '' : 'hidden'}`}
        style={{
          color: settings.crosshairColor,
          width: `${size}px`,
          height: `${size}px`,
        }}
      />
      <div className={`hit-marker ${hitShow && visible ? 'show' : ''}`} />
    </>
  )
}
