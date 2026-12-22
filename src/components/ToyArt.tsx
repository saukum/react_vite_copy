import { useId } from 'react'
import type { Shape } from '../../shared/catalog'

interface Props {
  shape: Shape
  colors: [string, string]
}

/** Рисунок игрушки в SVG, чтобы не зависеть от файлов с фотографиями. */
export function ToyArt({ shape, colors }: Props) {
  const id = useId()
  const fill = `url(#${id})`

  return (
    <svg
      viewBox="0 0 100 100"
      width="100%"
      height="100%"
      style={{ display: 'block' }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={id} cx="35%" cy="35%" r="75%">
          <stop offset="0%" stopColor={colors[0]} />
          <stop offset="100%" stopColor={colors[1]} />
        </radialGradient>
      </defs>
      {drawing(shape, fill, colors, id)}
    </svg>
  )
}

const cap = (
  <>
    <circle cx="50" cy="16" r="5" fill="none" stroke="#b9922f" strokeWidth="2" />
    <rect x="42" y="20" width="16" height="10" rx="2" fill="#d9b44a" />
  </>
)

const shine = (
  <ellipse
    cx="38"
    cy="45"
    rx="6"
    ry="10"
    fill="#fff"
    opacity="0.45"
    transform="rotate(35 38 45)"
  />
)

function drawing(
  shape: Shape,
  fill: string,
  colors: [string, string],
  id: string,
) {
  switch (shape) {
    case 'ball':
      return (
        <>
          {cap}
          <circle cx="50" cy="58" r="30" fill={fill} />
          {shine}
        </>
      )
    case 'striped':
      return (
        <>
          {cap}
          <circle cx="50" cy="58" r="30" fill={fill} />
          <g stroke="#fff" strokeWidth="3" fill="none" opacity="0.85">
            <path d="M23 46q27 10 54 0" />
            <path d="M21 62l7-6 7 6 8-6 7 6 7-6 8 6 7-6 7 6" />
            <path d="M25 74q25 9 50 0" />
          </g>
          {shine}
        </>
      )
    case 'dotted':
      return (
        <>
          {cap}
          <circle cx="50" cy="58" r="30" fill={fill} />
          <g fill="#fff4c2">
            <circle cx="52" cy="40" r="3.5" />
            <circle cx="68" cy="52" r="4" />
            <circle cx="33" cy="64" r="4" />
            <circle cx="52" cy="60" r="3" />
            <circle cx="63" cy="75" r="3.5" />
            <circle cx="43" cy="79" r="2.5" />
          </g>
          {shine}
        </>
      )
    case 'bell':
      return (
        <>
          {cap}
          <path d="M50 28c-18 0-20 18-21 32-1 9-5 13-9 16h60c-4-3-8-7-9-16-1-14-3-32-21-32z" fill={fill} />
          <circle cx="50" cy="82" r="7" fill={colors[1]} />
          {shine}
        </>
      )
    case 'snowman':
      return (
        <>
          <circle cx="50" cy="70" r="22" fill="#eef6ff" stroke="#b8cfe6" />
          <circle cx="50" cy="38" r="15" fill="#eef6ff" stroke="#b8cfe6" />
          <path d="M36 48q14 8 28 0l1 6q-15 8-30 0z" fill={colors[1]} />
          <rect x="58" y="52" width="7" height="18" rx="2" fill={colors[1]} />
          <path d="M39 26h22l-4-17H43z" fill="#2b3a55" />
          <circle cx="45" cy="36" r="2" fill="#222" />
          <circle cx="55" cy="36" r="2" fill="#222" />
          <path d="M50 40l12 3-12 2z" fill="#f08a24" />
          <circle cx="50" cy="66" r="2.5" fill="#222" />
          <circle cx="50" cy="76" r="2.5" fill="#222" />
        </>
      )
    case 'house':
      return (
        <>
          <rect x="26" y="48" width="48" height="40" rx="3" fill={fill} />
          <path d="M18 52L50 22l32 30z" fill="#a63b2c" />
          <path d="M18 52L50 22l32 30" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
          <rect x="43" y="66" width="14" height="22" rx="7" fill="#5a2e12" />
          <rect x="31" y="58" width="9" height="9" fill="#ffe58a" />
          <rect x="60" y="58" width="9" height="9" fill="#ffe58a" />
          <circle cx="50" cy="17" r="5" fill="none" stroke="#b9922f" strokeWidth="2" />
        </>
      )
    case 'tree':
      return (
        <>
          <rect x="45" y="80" width="10" height="12" fill="#7a4a22" />
          <path d="M50 10l18 25h-9l17 23H65l17 24H18l17-24H24l17-23h-9z" fill={fill} />
          <circle cx="47" cy="32" r="3.5" fill="#ffd45c" />
          <circle cx="58" cy="52" r="3.5" fill="#ff6b6b" />
          <circle cx="40" cy="58" r="3.5" fill="#7cc8ff" />
          <circle cx="62" cy="73" r="3.5" fill="#ffd45c" />
          <circle cx="37" cy="75" r="3.5" fill="#ff6b6b" />
        </>
      )
    case 'star':
      return (
        <path
          d="M50 8l11.8 26.8L91 37.8 69 57.2l6.3 28.7L50 71.1 24.7 85.9 31 57.2 9 37.8l29.2-3z"
          fill={fill}
          stroke="#d39400"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )
    case 'spire':
      return (
        <>
          <path d="M50 4l6 36H44z" fill={fill} />
          <circle cx="50" cy="52" r="17" fill={fill} />
          <circle cx="50" cy="74" r="9" fill={fill} />
          <path d="M44 81h12l3 13H41z" fill="#d9b44a" />
          <path d="M35 52q15 7 30 0" stroke="#fff" strokeWidth="3" fill="none" />
        </>
      )
    case 'lights':
      return (
        <>
          <path d="M6 24q22 30 44 8t44 6M8 62q20 28 42 8t42 4" fill="none" stroke="#2f5d46" strokeWidth="2.5" />
          {[
            [17, 36],
            [34, 41],
            [52, 31],
            [70, 42],
            [86, 40],
            [20, 74],
            [37, 79],
            [54, 69],
            [72, 78],
            [86, 76],
          ].map(([x, y], index) => (
            <ellipse
              key={`${id}-${x}-${y}`}
              cx={x}
              cy={y + 5}
              rx="4.5"
              ry="7"
              fill={index % 2 ? colors[1] : colors[0]}
            />
          ))}
        </>
      )
    case 'beads':
      return (
        <g fill={fill}>
          {Array.from({ length: 22 }, (_, index) => {
            const angle = (index / 22) * Math.PI * 2
            return (
              <circle
                key={index}
                cx={50 + Math.cos(angle) * 34}
                cy={52 + Math.sin(angle) * 28}
                r={index % 2 ? 4.5 : 6.5}
              />
            )
          })}
        </g>
      )
  }
}
