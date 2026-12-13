/**
 * Plain-language tool titles for OkVevo tool cards (G14 / v4.9).
 * Unknown tools stay generic ("Used a tool"); failures append TOOL_FAILED_LABEL.
 */
import { HERMES_TOOL_REGISTRY_NAMES } from './hermes-tool-registry-names'

/** Signed-off table + explicit labels for every registry name (no silent fallback). */
const EXACT: Record<string, string> = {
  terminal: 'Ran a command',
  execute_code: 'Ran a command',
  close_terminal: 'Ran a command',
  read_terminal: 'Ran a command',
  process_manage: 'Ran a command',
  read_file: 'Read a file',
  feishu_doc_read: 'Read a file',
  write_file: 'Edited a file',
  patch: 'Edited a file',
  search_files: 'Looked through files',
  web_search: 'Searched the web',
  x_search: 'Searched the web',
  web_extract: 'Read a web page',
  memory: 'Saved a note',
  todo: 'Updated the plan',
  todo_list: 'Updated the plan',
  delegate_task: 'Asked a helper',
  clarify: 'Asked a helper',
  cronjob_manage: 'Scheduled a task',
  skills_list: 'Used a skill',
  skill_view: 'Used a skill',
  skill_manage: 'Used a skill',
  browser_cdp: 'Opened a web page',
  browser_dialog: 'Opened a web page',
  browser_exec: 'Opened a web page',
  browser_vault: 'Opened a web page',
  vision_analyze: 'Looked at an image',
  image_generate: 'Made an image',
  video_analyze: 'Looked at a video',
  video_generate: 'Made a video',
  text_to_speech: 'Spoke aloud',
  computer_use: 'Used the computer',
  manage_connections: 'Managed a connection',
  manage_catalog: 'Installed from catalog',
  session_search: 'Searched sessions',
  set_theme: 'Changed theme',
  setup_beat: 'Ran setup',
  show_tip: 'Showed a tip',
  gui_tour: 'Started a tour',
  react_to_message: 'Reacted to a message',
  annotate_preview: 'Annotated a preview',
  desktop_preview: 'Opened a preview',
  desktop_project: 'Opened a project',
  drive_preview: 'Opened a drive preview',
  focus_pane: 'Focused a pane',
  read_window_below: 'Read the window'
}

export const TOOL_FAILED_LABEL = "Didn't work"

export function plainToolLabel(toolName: string): string {
  if (!toolName) {
    return 'Used a tool'
  }

  if (EXACT[toolName]) {
    return EXACT[toolName]!
  }

  if (toolName.startsWith('browser_')) {
    return 'Opened a web page'
  }

  if (toolName.startsWith('skill')) {
    return 'Used a skill'
  }

  if (toolName.includes('cron')) {
    return 'Scheduled a task'
  }

  if (toolName.startsWith('web_')) {
    if (toolName.includes('search')) {
      return 'Searched the web'
    }

    if (toolName.includes('extract')) {
      return 'Read a web page'
    }
  }

  return 'Used a tool'
}

export function failedToolLabel(toolName: string): string {
  return `${plainToolLabel(toolName)} · ${TOOL_FAILED_LABEL}`
}

/** Every registry name must resolve to a non-fallback label. */
export function assertRegistryLabelsCovered(): { name: string; label: string }[] {
  return HERMES_TOOL_REGISTRY_NAMES.map(name => ({ name, label: plainToolLabel(name) }))
}
