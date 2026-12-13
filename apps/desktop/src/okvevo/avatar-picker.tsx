/**
 * Layout v3 F10 / v4 G9 — OkVevo AvatarPicker: gallery shapes × token hex × material.
 */
import { useMemo, useState } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { BotFace } from './bot-face'
import {
  encodeObaShape,
  OBA_COLOR_SWATCHES,
  OBA_SHAPE_IDS,
  type ObaMaterialName,
  parseObaShape,
  randomObaShape
} from './oba-face'

const DEFAULT_COLOR = OBA_COLOR_SWATCHES[0].hex
const DEFAULT_MATERIAL: ObaMaterialName = 'fluffy'

interface AvatarPickerProps {
  color: null | string
  generateSeed?: { description?: string; name?: string; title?: string } | null
  image: null | string
  onColor: (color: null | string) => void
  onImage: (image: null | string) => void
  onShape: (shape: string) => void
  shape: string
}

const MATERIALS: { id: ObaMaterialName; label: string }[] = [
  { id: 'fluffy', label: 'Fluffy' },
  { id: 'flat', label: 'Flat' },
  { id: 'glass', label: 'Glass' }
]

export function AvatarPicker({ shape, color, onShape, onColor, onImage, generateSeed }: AvatarPickerProps) {
  const botName = generateSeed?.name || 'agent'
  const parts = useMemo(() => parseObaShape(shape, botName), [shape, botName])
  // Create dialog often starts blobatar/null — seed fluffy + brand orange once.
  const [pickedShape, setPickedShape] = useState(() => parts.shapeId || OBA_SHAPE_IDS[0] || 'chat')
  const [pickedColor, setPickedColor] = useState(() => (color || parts.color || DEFAULT_COLOR).toLowerCase())
  const [pickedMaterial, setPickedMaterial] = useState<ObaMaterialName>(() => parts.material || DEFAULT_MATERIAL)

  const apply = (nextShape: string, nextColor: string, nextMaterial: ObaMaterialName = pickedMaterial) => {
    const wire = encodeObaShape(nextShape, nextColor, nextMaterial)
    setPickedShape(nextShape)
    setPickedColor(nextColor)
    setPickedMaterial(nextMaterial)
    onShape(wire)
    onColor(nextColor.toLowerCase())
    onImage(null)
  }

  const previewShape = encodeObaShape(pickedShape, pickedColor, pickedMaterial)
  const selectedSwatch = OBA_COLOR_SWATCHES.some(swatch => swatch.hex === pickedColor.toLowerCase())

  return (
    <div className="mx-auto grid max-w-md gap-4" data-slot="okvevo-avatar-picker">
      <div className="flex flex-col items-center gap-3">
        <BotFace
          color={pickedColor}
          material={pickedMaterial}
          name={botName}
          shape={previewShape}
          size={72}
          still
        />
        <div className="flex flex-wrap justify-center gap-2">
          <Button
            onClick={() => {
              const auto = parseObaShape(null, botName)
              apply(auto.shapeId, auto.color, auto.material)
            }}
            size="sm"
            type="button"
            variant="secondary"
          >
            Auto
          </Button>
          <Button
            onClick={() => {
              const next = parseObaShape(randomObaShape(), botName)
              apply(next.shapeId, next.color, next.material)
            }}
            size="sm"
            type="button"
            variant="secondary"
          >
            Randomize
          </Button>
        </div>
      </div>

      <fieldset className="grid gap-2 border-0 p-0">
        <legend className="text-[0.6875rem] font-semibold text-(--ui-text-quaternary)">Material</legend>
        <div aria-label="Avatar material" className="flex justify-center gap-2" role="radiogroup">
          {MATERIALS.map(entry => {
            const selected = pickedMaterial === entry.id

            return (
              <label
                className={cn(
                  'flex cursor-pointer items-center gap-2 rounded-[length:var(--okvevo-radius-md)] border px-3 py-1.5 text-[0.8125rem]',
                  selected
                    ? 'border-(--okvevo-accent) ring-2 ring-(--okvevo-accent) ring-offset-2 ring-offset-(--okvevo-surface-canvas)'
                    : 'border-(--okvevo-line-subtle)'
                )}
                key={entry.id}
              >
                <input
                  checked={selected}
                  className="sr-only"
                  name="oba-material"
                  onChange={() => apply(pickedShape, pickedColor, entry.id)}
                  type="radio"
                  value={entry.id}
                />
                <span aria-hidden className={selected ? 'font-semibold' : undefined}>
                  {selected ? '✓ ' : ''}
                  {entry.label}
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <div className="grid gap-1.5">
        <div className="text-[0.6875rem] font-semibold text-(--ui-text-quaternary)">Shape</div>
        <div className="flex flex-wrap justify-center gap-1.5">
          {OBA_SHAPE_IDS.map(id => (
            <button
              aria-label={id}
              aria-pressed={pickedShape === id}
              className={cn(
                'grid size-10 place-items-center rounded-[length:var(--okvevo-radius-md)] border border-transparent bg-(--okvevo-surface-raised) hover:bg-(--okvevo-surface-hover)',
                pickedShape === id && 'border-(--okvevo-line-subtle) bg-(--okvevo-surface-selected)'
              )}
              key={id}
              onClick={() => apply(id, pickedColor, pickedMaterial)}
              type="button"
            >
              <BotFace
                color={pickedColor}
                material={pickedMaterial}
                name={botName}
                shape={encodeObaShape(id, pickedColor, pickedMaterial)}
                size={28}
              />
            </button>
          ))}
        </div>
      </div>

      <fieldset className="grid gap-1.5 border-0 p-0">
        <legend className="text-[0.6875rem] font-semibold text-(--ui-text-quaternary)">Color</legend>
        <div aria-label="Avatar color" className="flex flex-wrap items-center justify-center gap-2" role="radiogroup">
          {OBA_COLOR_SWATCHES.map(swatch => {
            const selected = selectedSwatch && pickedColor.toLowerCase() === swatch.hex

            return (
              <label
                className={cn(
                  'size-7 cursor-pointer rounded-full border-2',
                  selected
                    ? 'border-(--okvevo-text-primary) ring-2 ring-(--okvevo-accent) ring-offset-2 ring-offset-(--okvevo-surface-canvas)'
                    : 'border-transparent'
                )}
                key={swatch.hex}
                style={{ background: swatch.hex }}
                title={swatch.name}
              >
                <input
                  checked={Boolean(selected)}
                  className="sr-only"
                  name="oba-color"
                  onChange={() => apply(pickedShape, swatch.hex, pickedMaterial)}
                  type="radio"
                  value={swatch.hex}
                />
                <span className="sr-only">{swatch.name}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
    </div>
  )
}
