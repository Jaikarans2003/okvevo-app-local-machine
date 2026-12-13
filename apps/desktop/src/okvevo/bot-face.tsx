/**
 * Layout v3 F10 / v4 G9 — OkVevo BotFace on open-bot-avatar@0.5.2.
 * Rows: still SVG. Large surfaces (size ≥ 64): mountAvatar with material.
 */
import { mountAvatar, type MountedAvatar } from 'open-bot-avatar/dom'
import { useLayoutEffect, useRef } from 'react'

import {
  isDefaultProductBot,
  materialForName,
  obaDefinition,
  type ObaMaterialName,
  obaStillSvg,
  parseObaShape
} from './oba-face'

type FaceMood = 'idle' | 'work' | 'think' | string

export interface BotFaceProps {
  color: string
  image?: null | string
  material?: ObaMaterialName
  mood?: FaceMood
  name?: string
  shape: string
  size?: number
  /** Picker preview: one painted still frame instead of live mount. */
  still?: boolean
}

function mapMood(mood: FaceMood | undefined): {
  state: 'idle' | 'thinking' | 'working'
  mood: 'neutral' | 'happy'
} {
  if (mood === 'work') {
    return { state: 'working', mood: 'neutral' }
  }

  if (mood === 'think') {
    return { state: 'thinking', mood: 'neutral' }
  }

  return { state: 'idle', mood: 'neutral' }
}

const ROSTER_FLAT_MAX = 18
const ROSTER_FLAT_COLOR = '#ff6d1f'

export function BotFace({
  shape,
  color,
  image,
  material,
  size = 36,
  name = 'agent',
  mood = 'idle',
  still = false
}: BotFaceProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const avatarRef = useRef<MountedAvatar | null>(null)
  const parts = parseObaShape(shape, name)
  // parseObaShape locks brand orange for the product default; ignore Hermes violet.
  const fill = isDefaultProductBot(name) ? parts.color : color || parts.color
  const resolvedMaterial = isDefaultProductBot(name) ? parts.material : (material ?? parts.material)
  const rosterFlat = size <= ROSTER_FLAT_MAX && resolvedMaterial === 'flat'
  // F5: still SVG cannot paint fluffy/glass — mountAvatar paints material frames.
  // Roster (≥28): one still material frame (not live WebGL — that OOM'd the shell).
  const needsMaterialPaint = resolvedMaterial !== 'flat'
  const materialStill = still || (needsMaterialPaint && size < 64)

  const live =
    !image &&
    !rosterFlat &&
    needsMaterialPaint &&
    (size >= 64 || size >= 28) &&
    (!still || needsMaterialPaint)

  const mapped = mapMood(mood)

  useLayoutEffect(() => {
    if (!live) {
      avatarRef.current?.destroy()
      avatarRef.current = null

      return
    }

    const el = hostRef.current

    if (!el) {
      return
    }

    const definition = obaDefinition(parts.shapeId)

    if (!definition) {
      return
    }

    avatarRef.current?.destroy()
    avatarRef.current = mountAvatar(el, {
      definition,
      color: fill,
      material: materialForName(resolvedMaterial),
      state: mapped.state,
      mood: mapped.mood,
      label: '',
      reducedMotion: 'system',
      still: materialStill
    })

    return () => {
      avatarRef.current?.destroy()
      avatarRef.current = null
    }
  }, [live, parts.shapeId, fill, mapped.state, mapped.mood, resolvedMaterial, materialStill])

  if (image) {
    return (
      <img
        alt=""
        aria-hidden
        src={image}
        style={{
          width: size,
          height: size,
          borderRadius: '22%',
          objectFit: 'cover',
          display: 'block'
        }}
      />
    )
  }

  if (live) {
    return <div aria-hidden data-bot-face={name} ref={hostRef} style={{ width: size, height: size }} />
  }

  const stillMaterial: ObaMaterialName = rosterFlat ? 'flat' : resolvedMaterial
  const stillColor = rosterFlat ? ROSTER_FLAT_COLOR : fill
  const svg = obaStillSvg(parts.shapeId, stillColor, size, stillMaterial)

  if (!svg) {
    return (
      <span
        aria-hidden
        data-bot-face={name}
        style={{
          display: 'block',
          width: size,
          height: size,
          borderRadius: '22%',
          background: stillColor
        }}
      />
    )
  }

  return (
    <span
      aria-hidden
      dangerouslySetInnerHTML={{ __html: svg }}
      data-bot-face={name}
      style={{ width: size, height: size, display: 'block', lineHeight: 0 }}
    />
  )
}