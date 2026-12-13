import type { ElectronApplication, Page } from '@playwright/test'

export const UPSTREAM_BRAND = /hermes|nous/i

export interface BrandHit {
  source: 'text' | 'value' | 'title' | 'aria-label' | 'placeholder' | 'alt' | 'window-title' | 'menu'
  text: string
}

/** Every user-visible upstream brand hit on the current screen: rendered text,
 *  form field values, the four text attributes, the window title and the
 *  native menu labels. */
export async function findUpstreamBrand(page: Page, app: ElectronApplication): Promise<BrandHit[]> {
  const pattern = UPSTREAM_BRAND.source

  const pageHits = await page.evaluate(source => {
    const re = new RegExp(source, 'i')
    const hits: { source: string; text: string }[] = []

    for (const line of (document.body.innerText ?? '').split('\n')) {
      if (re.test(line)) {
        hits.push({ source: 'text', text: line.trim() })
      }
    }

    for (const field of Array.from(document.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input:not([type=password]), textarea'))) {
      if (re.test(field.value)) {
        hits.push({ source: 'value', text: field.value })
      }
    }

    for (const attr of ['title', 'aria-label', 'placeholder', 'alt']) {
      for (const el of Array.from(document.querySelectorAll(`[${attr}]`))) {
        const value = el.getAttribute(attr) ?? ''

        if (re.test(value)) {
          hits.push({ source: attr, text: value })
        }
      }
    }

    return hits
  }, pattern)

  const nativeHits = await app.evaluate(({ BrowserWindow, Menu }, source) => {
    const re = new RegExp(source, 'i')
    const hits: { source: string; text: string }[] = []

    for (const win of BrowserWindow.getAllWindows()) {
      if (re.test(win.getTitle())) {
        hits.push({ source: 'window-title', text: win.getTitle() })
      }
    }

    const walk = (items: Electron.MenuItem[]) => {
      for (const item of items) {
        if (item.label && re.test(item.label)) {
          hits.push({ source: 'menu', text: item.label })
        }

        if (item.submenu) {
          walk(item.submenu.items)
        }
      }
    }

    walk(Menu.getApplicationMenu()?.items ?? [])

    return hits
  }, pattern)

  return [...pageHits, ...nativeHits] as BrandHit[]
}
