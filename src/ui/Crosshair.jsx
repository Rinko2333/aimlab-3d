import { useState, useEffect, useRef } from 'react'

/**
 * SVG 渲染的准星，支持大小/厚度/间距/透明度/颜色/样式
 */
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

  const { crosshairColor: color, crosshairStyle: style } = settings
  const size = settings.crosshairSize
  const t = settings.crosshairThickness
  const g = settings.crosshairGap
  const op = settings.crosshairOpacity / 100

  const half = size + g + t
  const svgSize = half * 2

  const lineProps = { fill: color, opacity: op }

  return (
    <>
      <svg
        className={`crosshair-svg ${visible ? '' : 'hidden'}`}
        width={svgSize}
        height={svgSize}
        viewBox={`${-half} ${-half} ${svgSize} ${svgSize}`}
        style={{ filter: `drop-shadow(0 0 ${t + 2}px ${color}55)` }}
      >
        {style === 'cross' && (
          <>
            <rect x={-t / 2} y={-half} width={t} height={size} {...lineProps} />
            <rect x={-t / 2} y={g} width={t} height={size} {...lineProps} />
            <rect x={-half} y={-t / 2} width={size} height={t} {...lineProps} />
            <rect x={g} y={-t / 2} width={size} height={t} {...lineProps} />
          </>
        )}
        {style === 'dot' && (
          <circle cx={0} cy={0} r={t} {...lineProps} />
        )}
        {style === 'circle' && (
          <>
            <circle cx={0} cy={0} r={size} fill="none" stroke={color} strokeWidth={t} opacity={op} />
            <circle cx={0} cy={0} r={t * 0.7} {...lineProps} />
          </>
        )}
        {style === 't' && (
          <>
            <rect x={-size} y={-(size + g)} width={size * 2} height={t} {...lineProps} />
            <rect x={-t / 2} y={-(size + g)} width={t} height={(size + g) + size} {...lineProps} />
          </>
        )}
      </svg>
      <div className={`hit-marker ${hitShow && visible ? 'show' : ''}`} />
    </>
  )
}
