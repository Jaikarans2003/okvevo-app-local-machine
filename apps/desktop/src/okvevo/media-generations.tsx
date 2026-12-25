/**
 * D2 — the signed-in account's OkVevo generations under Artifacts.
 *
 * Reads every page of `/api/plugins/okvevo/media-jobs` (the portal's job list for this
 * account), newest first. A running job shows "Still generating" and is checked again
 * every 30 s until its file arrives. Files stay on OkVevo until "Available until".
 */
import { useCallback, useEffect, useState } from 'react'

import { pluginRest } from '@/api/plugins'
import { cn } from '@/lib/utils'

export interface MediaJob {
  id: string
  model: string
  state: 'running' | 'completed' | 'failed'
  credits: number
  outputs: { url: string; expires_at: string; bytes: number }[]
  available_until: string | null
  error: { message: string } | null
  created_at: string
  updated_at: string
}

const OPEN_EVERY_MS = 30_000
// ponytail: every page is read to sort newest first; a newest-first portal listing would cap this.
const MAX_PAGES = 20

async function loadAll(): Promise<MediaJob[]> {
  const byId = new Map<string, MediaJob>()
  let after: string | null = null

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const res: { jobs: MediaJob[]; next: string | null } = await pluginRest(
      'okvevo',
      after ? `/media-jobs?after=${encodeURIComponent(after)}` : '/media-jobs'
    )

    res.jobs.forEach(j => byId.set(j.id, j))
    after = res.next

    if (!after) {
      break
    }
  }

  return [...byId.values()].sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at))
}

function open(url: string) {
  if (window.hermesDesktop?.openExternal) {
    void window.hermesDesktop.openExternal(url)
  } else {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

function day(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}

function Output({ url }: { url: string }) {
  const path = new URL(url).pathname.toLowerCase()

  if (/\.(mp4|webm|mov)$/.test(path)) {
    return <video className="size-full object-cover" controls preload="metadata" src={url} />
  }

  return <img alt="" className="size-full object-cover" loading="lazy" src={url} />
}

export function MediaGenerations({ className }: { className?: string }) {
  const [jobs, setJobs] = useState<MediaJob[]>([])

  const refresh = useCallback(async () => {
    try {
      setJobs(await loadAll())
    } catch {
      setJobs([])
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const running = jobs.some(j => j.state === 'running')

  useEffect(() => {
    if (!running) {
      return
    }

    const timer = window.setInterval(() => void refresh(), OPEN_EVERY_MS)

    return () => window.clearInterval(timer)
  }, [refresh, running])

  if (jobs.length === 0) {
    return null
  }

  return (
    <section className={cn('flex flex-col gap-2 border-t border-border px-3 py-2', className)}>
      <div className="text-xs font-medium text-muted-foreground">OkVevo generations</div>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] items-start gap-2">
        {jobs.map(j => (
          <div className="flex flex-col gap-1 text-xs" data-job={j.id} data-testid="okvevo-generation" key={j.id}>
            <button
              className="aspect-square overflow-hidden rounded-md bg-muted text-muted-foreground"
              disabled={!j.outputs[0]}
              onClick={() => j.outputs[0] && open(j.outputs[0].url)}
              type="button"
            >
              {j.state === 'running' ? (
                'Still generating'
              ) : j.outputs[0] ? (
                <Output url={j.outputs[0].url} />
              ) : (
                (j.error?.message ?? 'No file')
              )}
            </button>
            <div className="truncate">{j.model}</div>
            {j.available_until && (
              <div className="text-muted-foreground">Available until {day(j.available_until)}</div>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}
