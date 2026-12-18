/**
 * A6 — OkVevo image/video model picker (Capabilities → Image / Video).
 *
 * Reads the OkVevo media catalog from the bundled plugin route
 * `/api/plugins/okvevo/media-models` (same cache the agent tools use) and
 * saves the user's default through the upstream toolset model endpoint.
 * "Ask me each time" (`ask`) is first and is the default.
 */
import { type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'

import type { ProfileScope } from '@/api/client'
import { pluginRest } from '@/api/plugins'
import { getToolsetModels, selectToolsetModel } from '@/api/toolsets'
import { Pill } from '@/app/settings/primitives'
import { Input } from '@/components/ui/input'
import { Check, Loader2, RefreshCw } from '@/lib/icons'
import { cn } from '@/lib/utils'
import { notifyError } from '@/store/notifications'

export const OKVEVO_MEDIA_TOOLSETS = new Set(['image_gen', 'video_gen'])
export const ASK_EACH_TIME = 'ask'

export interface MediaSale {
  was_price_credits: number
  now_price_credits: number
  ends_at: string | null
  countdown: boolean
}

export interface MediaModel {
  id: string
  display_name: string
  description: string
  credits: number
  sale: MediaSale | null
}

/** Decision 18: countdown only for an OkVevo promo; a vendor end date only when the portal sends one. */
export function saleLabel(sale: MediaSale, nowMs: number): string {
  if (!sale.ends_at) {
    return 'Limited time, may end without notice'
  }

  const endsMs = Date.parse(sale.ends_at)

  if (!sale.countdown) {
    return `Ends ${new Date(endsMs).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`
  }

  const minutes = Math.max(0, Math.floor((endsMs - nowMs) / 60_000))
  const days = Math.floor(minutes / 1440)
  const hours = Math.floor((minutes % 1440) / 60)

  return days > 0 ? `Ends in ${days}d ${hours}h` : `Ends in ${hours}h ${minutes % 60}m`
}

export function filterMediaModels(models: MediaModel[], query: string): MediaModel[] {
  const q = query.trim().toLowerCase()

  return q
    ? models.filter(m => [m.id, m.display_name, m.description].some(v => v.toLowerCase().includes(q)))
    : models
}

function useMinuteClock(): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000)

    return () => window.clearInterval(timer)
  }, [])

  return now
}

interface OkvevoMediaModelPickerProps {
  toolset: string
  profile?: ProfileScope
}

export function OkvevoMediaModelPicker({ toolset, profile }: OkvevoMediaModelPickerProps) {
  const type = toolset === 'video_gen' ? 'video' : 'image'
  const [models, setModels] = useState<MediaModel[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [current, setCurrent] = useState(ASK_EACH_TIME)
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState<string | null>(null)
  const now = useMinuteClock()

  const load = useCallback(
    async (refresh: boolean) => {
      setLoading(true)
      setError(null)

      try {
        const [catalog, selection] = await Promise.all([
          pluginRest<{ models: MediaModel[] }>('okvevo', `/media-models?type=${type}${refresh ? '&refresh=true' : ''}`),
          getToolsetModels(toolset, undefined, profile).catch(() => null)
        ])

        setModels(catalog.models)
        setCurrent(selection?.current ?? ASK_EACH_TIME)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'The OkVevo model list is unavailable right now.')
      } finally {
        setLoading(false)
      }
    },
    [type, toolset, profile]
  )

  useEffect(() => {
    void load(false)
  }, [load])

  const pick = async (modelId: string) => {
    setSaving(modelId)

    try {
      await selectToolsetModel(toolset, modelId, undefined, profile)
      setCurrent(modelId)
    } catch (err) {
      notifyError(err, 'Couldn’t save your default model')
    } finally {
      setSaving(null)
    }
  }

  const visible = useMemo(() => filterMediaModels(models ?? [], query), [models, query])

  const row = (id: string, name: string, body: ReactNode) => (
    <button
      aria-pressed={current === id}
      className={cn(
        'grid gap-0.5 rounded-lg border px-2.5 py-2 text-left transition',
        current === id
          ? 'border-(--ui-stroke-secondary) bg-(--ui-bg-tertiary)'
          : 'border-transparent bg-background/55 hover:bg-accent/40'
      )}
      data-model-id={id}
      disabled={saving !== null}
      key={id}
      onClick={() => void pick(id)}
      type="button"
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium">{name}</span>
        {current === id && <Check className="size-3" />}
        {saving === id && <Loader2 className="size-3 animate-spin" />}
      </span>
      {body}
    </button>
  )

  return (
    <div className="grid gap-1.5">
      <div className="flex items-center gap-2 px-0.5">
        <span className="text-[0.72rem] font-medium">{type === 'video' ? 'Video model' : 'Image model'}</span>
        <button
          aria-label="Refresh models"
          className="ml-auto rounded p-1 text-muted-foreground hover:text-foreground"
          disabled={loading}
          onClick={() => void load(true)}
          type="button"
        >
          {loading ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
        </button>
      </div>
      <Input onChange={event => setQuery(event.target.value)} placeholder="Search models" value={query} />
      {error && <p className="px-0.5 text-[0.68rem] text-muted-foreground">{error}</p>}
      <div className="grid gap-1">
        {row(
          ASK_EACH_TIME,
          'Ask me each time',
          <span className="text-[0.68rem] text-muted-foreground">I’ll suggest models and ask before generating.</span>
        )}
        {visible.map(model =>
          row(
            model.id,
            model.display_name || model.id,
            <>
              {model.description && (
                <span className="line-clamp-1 text-[0.68rem] text-muted-foreground">{model.description}</span>
              )}
              <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[0.68rem] text-muted-foreground">
                <span className="font-mono">{model.credits} credits</span>
                {model.sale && (
                  <>
                    <Pill tone="primary">Sale</Pill>
                    <span className="font-mono line-through">{model.sale.was_price_credits}</span>
                    <span>{saleLabel(model.sale, now)}</span>
                  </>
                )}
              </span>
            </>
          )
        )}
      </div>
    </div>
  )
}
