import { MessageSquareText, UserRound } from 'lucide-react'
import { oracleFaceLabel, type OracleFaceState } from './oracle-face-state'

type AvatarProps =
  | { variant: 'oracle'; size: 16 | 32 | 48; state: OracleFaceState; decorative?: boolean }
  | { variant: 'session' | 'user'; size: 20 | 32 | 48; label?: string; initials?: string; decorative?: boolean }

// The vision demo's head and antenna, centered in a 16x16 grid.
const head = [
  '................',
  '.......aa.......',
  '.......oo.......',
  '...oooooooooo...',
  '..obbbbbbbbbbo..',
  '.obbvvvvvvvvbbo.',
  '.obvvvvvvvvvvbo.',
  '.obvvvvvvvvvvbo.',
  '.obvvvvvvvvvvbo.',
  '.obvvvvvvvvvvbo.',
  '.obbvvvvvvvvbbo.',
  '..obbbbbbbbbbo..',
  '...oooooooooo...',
  '................',
  '................',
  '................',
]

type Pixel = readonly [x: number, y: number]

const openEyes: Pixel[] = [[5, 7], [6, 7], [5, 8], [6, 8], [9, 7], [10, 7], [9, 8], [10, 8]]
const flatMouth: Pixel[] = [[7, 10], [8, 10]]

function sprite(eyes: Pixel[] = openEyes, mouth: Pixel[] = flatMouth, offsetY = 1) {
  const grid = head.map((row) => row.split(''))
  for (const [x, y] of eyes) grid[y][x] = 'e'
  for (const [x, y] of mouth) grid[y][x] = 'e'
  const paths = new Map<string, string>()
  grid.forEach((row, y) => row.forEach((color, x) => {
    if (color !== '.') paths.set(color, `${paths.get(color) ?? ''}M${x} ${y + offsetY}h1v1h-1z`)
  }))
  return [...paths]
}

const idle = sprite()
const working = sprite([[4, 7], [5, 7], [4, 8], [5, 8], [8, 7], [9, 7], [8, 8], [9, 8]])
const speaking = sprite(openEyes, [[7, 9], [8, 9], [6, 10], [7, 10], [8, 10], [9, 10]])
const poses: Record<OracleFaceState, ReturnType<typeof sprite>> = {
  idle,
  working,
  recovering: working,
  speaking,
  replying: speaking,
  offline: sprite([[5, 8], [6, 8], [9, 8], [10, 8]]),
  listening: sprite([...openEyes, [5, 6], [6, 6], [9, 6], [10, 6]]),
  thinking: sprite([[4, 6], [5, 6], [4, 7], [5, 7], [8, 6], [9, 6], [8, 7], [9, 7]]),
  replied: sprite(
    [[4, 8], [5, 7], [6, 7], [7, 8], [8, 8], [9, 7], [10, 7], [11, 8]],
    [[5, 9], [10, 9], [6, 10], [7, 10], [8, 10], [9, 10]],
    0,
  ),
}

export function Avatar(props: AvatarProps) {
  const { variant, size, decorative } = props
  if (variant === 'oracle') {
    return (
      <svg
        aria-hidden={decorative || undefined}
        aria-label={decorative ? undefined : `Oracle, ${oracleFaceLabel[props.state].toLowerCase()}`}
        className="v2-avatar"
        data-avatar={variant}
        data-size={size}
        data-state={props.state}
        height={size}
        role={decorative ? undefined : 'img'}
        shapeRendering="crispEdges"
        viewBox="0 0 16 16"
        width={size}
      >
        {poses[props.state].map(([color, path]) => <path key={color} data-pixel={color} d={path} />)}
      </svg>
    )
  }
  const Icon = variant === 'session' ? MessageSquareText : UserRound
  return (
    <span
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : (props.label ?? (variant === 'session' ? 'Session' : 'User'))}
      className="v2-avatar"
      data-avatar={variant}
      data-size={size}
      role={decorative ? undefined : 'img'}
    >
      {variant === 'user' && props.initials ? props.initials : <Icon aria-hidden="true" size={Math.round(size * 0.56)} />}
    </span>
  )
}
