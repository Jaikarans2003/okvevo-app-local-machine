import { describe, expect, it } from 'vitest'

import { displayPaths, displayText, displayToolLabel, OKVEVO_DATA_LABEL } from './display-text'

describe('P8.6 / PR103 two-tier display sanitizer', () => {
  it('displayPaths maps Mac ~/.hermes and /Users/…/.hermes paths', () => {
    expect(displayPaths('~/.hermes')).toBe(OKVEVO_DATA_LABEL)
    expect(displayPaths('~/.hermes/config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayPaths('/Users/demo/.hermes/config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayPaths('/Users/demo/.hermes/profiles/coder/sessions')).toBe(
      'OkVevo data/profiles/coder/sessions'
    )
    expect(displayPaths('Wrote /Users/demo/.hermes/plans/x.md')).toBe(
      'Wrote OkVevo data/plans/x.md'
    )
  })

  it('displayPaths maps Windows LocalAppData\\hermes (platform default) paths', () => {
    expect(displayPaths('C:\\Users\\demo\\AppData\\Local\\hermes')).toBe(OKVEVO_DATA_LABEL)
    expect(displayPaths('C:\\Users\\demo\\AppData\\Local\\hermes\\config.yaml')).toBe(
      'OkVevo data/config.yaml'
    )
    expect(displayPaths('C:/Users/demo/AppData/Local/hermes/sessions')).toBe(
      'OkVevo data/sessions'
    )
    expect(displayPaths('%LOCALAPPDATA%\\hermes\\config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayPaths('%LOCALAPPDATA%/hermes')).toBe(OKVEVO_DATA_LABEL)
  })

  it('displayPaths maps Windows C:\\Users\\…\\.hermes (HERMES_HOME / e2e spelling)', () => {
    expect(displayPaths("C:\\Users\\demo\\.hermes\\config.yaml")).toBe('OkVevo data/config.yaml')
    expect(displayPaths('C:/Users/demo/.hermes/config.yaml')).toBe('OkVevo data/config.yaml')
  })

  it('displayPaths maps Linux /home/…/.hermes and bare .hermes leftovers', () => {
    expect(displayPaths('/home/demo/.hermes/bin/hermes')).toBe('OkVevo data/bin/hermes')
    expect(displayPaths('under .hermes today')).toBe('under OkVevo data today')
    expect(displayPaths('~/checkout/.hermes/bin/hermes')).toBe('~/checkout/OkVevo data/bin/hermes')
  })

  it('displayPaths leaves brand words and env names alone', () => {
    expect(displayPaths('Compare Hermes and Gucci bags')).toBe('Compare Hermes and Gucci bags')
    expect(displayPaths('Built on Hermes Agent by Nous Research')).toBe(
      'Built on Hermes Agent by Nous Research'
    )
    expect(displayPaths('HERMES_HOME unset; check HERMES_API_KEY')).toBe(
      'HERMES_HOME unset; check HERMES_API_KEY'
    )
    expect(displayPaths('ares-3009.agents.nousresearch.com')).toBe(
      'ares-3009.agents.nousresearch.com'
    )
  })

  it('displayPaths maps an explicit runtime dataHome (custom HERMES_HOME)', () => {
    expect(
      displayPaths('/opt/custom/root/config.yaml', { dataHome: '/opt/custom/root' })
    ).toBe('OkVevo data/config.yaml')
    expect(
      displayPaths('D:\\OkVevoHome\\sessions', { dataHome: 'D:\\OkVevoHome' })
    ).toBe('OkVevo data/sessions')
  })

  it('displayPaths leaves unrelated paths alone', () => {
    expect(displayPaths('/var/log/system.log')).toBe('/var/log/system.log')
    expect(displayPaths('/Users/demo/projects/app/src')).toBe('/Users/demo/projects/app/src')
    expect(displayPaths('C:\\Users\\demo\\Documents\\notes.txt')).toBe(
      'C:\\Users\\demo\\Documents\\notes.txt'
    )
  })

  it('maps internal tool names to friendly labels', () => {
    expect(displayToolLabel('web_search')).toBe('Search')
    expect(displayToolLabel('execute_code')).toBe('Execute Code')
    expect(displayToolLabel('browser_navigate')).toBe('Navigate')
    expect(displayToolLabel('read_file')).toBe('Read File')
    expect(displayToolLabel('terminal')).toBe('Terminal')
  })

  it('displayText maps paths then brand phrases then standalone words; keeps @hermes', () => {
    expect(displayText('Built on Hermes Agent by Nous Research')).toBe(
      'Built on OkVevo agent by OkVevo'
    )
    expect(displayText('Update Hermes')).toBe('Update OkVevo')
    expect(displayText('hermes-agent docs')).toBe('OkVevo agent docs')
    expect(displayText('https://github.com/NousResearch/hermes-agent')).toBe(
      'https://github.com/NousResearch/hermes-agent'
    )
    expect(displayText('Source + hermes desktop')).toBe('Source + hermes desktop')
    expect(displayText('ping @hermes please')).toBe('ping @hermes please')
    expect(displayText('/Users/demo/.hermes/bin/hermes')).toBe('OkVevo data/bin/hermes')
    expect(displayText('https://github.com/NousResearch/hermes-agent')).toBe(
      'https://github.com/NousResearch/hermes-agent'
    )
    expect(displayText('hermes.nousresearch.com/docs')).toBe('hermes.nousresearch.com/docs')
  })

  it('strips media vendor names and fal-ai/ model prefixes from chrome text', () => {
    expect(displayText('Queued on fal.ai')).toBe('Queued on OkVevo')
    expect(displayText('Higgsfield Cinema Studio')).toBe('OkVevo Cinema Studio')
    expect(displayText('fal-ai/flux-2/klein/9b')).toBe('flux-2/klein/9b')
    expect(displayText('via fal queue')).toBe('via OkVevo queue')
    // Model makers stay
    expect(displayText('Google Imagen · Kling')).toBe('Google Imagen · Kling')
  })

  it('never emits OkVevo Research; leaves URLs and HERMES_* env names unchanged', () => {
    expect(displayText('Nous Research')).toBe('OkVevo')
    expect(displayText('Nous')).toBe('OkVevo')
    expect(displayText('ares-3009.agents.nousresearch.com')).toBe(
      'ares-3009.agents.nousresearch.com'
    )
    expect(displayText('HERMES_HOME unset; check HERMES_API_KEY')).toBe(
      'HERMES_HOME unset; check HERMES_API_KEY'
    )
    expect(displayText('hermes_cli.source_check')).toBe('hermes_cli.source_check')
  })

  it('is display-only: empty/null safe and idempotent on already-clean text', () => {
    expect(displayText(null)).toBe('')
    expect(displayText(undefined)).toBe('')
    expect(displayText('')).toBe('')
    expect(displayPaths(null)).toBe('')
    expect(displayText('OkVevo data/config.yaml')).toBe('OkVevo data/config.yaml')
    expect(displayText('Hello OkVevo')).toBe('Hello OkVevo')
  })
})


describe('F7 default bot name / displayText idempotency', () => {
  const cases: Array<[string, string]> = [
    ['OkVevo agent', 'OkVevo agent'],
    ['Hermes Agent', 'OkVevo agent'],
    ['hermes-agent', 'OkVevo agent'],
    ['hermes agent', 'OkVevo agent'],
    ['Hermes agent', 'OkVevo agent']
  ]

  it.each(cases)('maps %s → %s and is idempotent', (input, expected) => {
    const once = displayText(input)
    expect(once).toBe(expected)
    expect(displayText(once)).toBe(expected)
    expect(displayText(displayText(once))).toBe(expected)
  })
})
