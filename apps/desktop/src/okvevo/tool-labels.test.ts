import { describe, expect, it } from 'vitest'

import { HERMES_TOOL_REGISTRY_NAMES } from './hermes-tool-registry-names'
import { assertRegistryLabelsCovered, failedToolLabel, plainToolLabel, TOOL_FAILED_LABEL } from './tool-labels'

describe('tool-labels (G14)', () => {
  it('maps signed-off table rows', () => {
    expect(plainToolLabel('terminal')).toBe('Ran a command')
    expect(plainToolLabel('read_file')).toBe('Read a file')
    expect(plainToolLabel('write_file')).toBe('Edited a file')
    expect(plainToolLabel('patch')).toBe('Edited a file')
    expect(plainToolLabel('search_files')).toBe('Looked through files')
    expect(plainToolLabel('web_search')).toBe('Searched the web')
    expect(plainToolLabel('web_extract')).toBe('Read a web page')
    expect(plainToolLabel('browser_navigate')).toBe('Opened a web page')
    expect(plainToolLabel('browser_exec')).toBe('Opened a web page')
    expect(plainToolLabel('skills_list')).toBe('Used a skill')
    expect(plainToolLabel('skill_view')).toBe('Used a skill')
    expect(plainToolLabel('skill_manage')).toBe('Used a skill')
    expect(plainToolLabel('memory')).toBe('Saved a note')
    expect(plainToolLabel('todo_list')).toBe('Updated the plan')
    expect(plainToolLabel('delegate_task')).toBe('Asked a helper')
    expect(plainToolLabel('cronjob_manage')).toBe('Scheduled a task')
    expect(plainToolLabel('unknown_widget')).toBe('Used a tool')
  })

  it('covers every checked-in registry name with a non-fallback label', () => {
    expect(HERMES_TOOL_REGISTRY_NAMES.length).toBeGreaterThan(20)

    for (const { name, label } of assertRegistryLabelsCovered()) {
      expect(label, name).not.toBe('Used a tool')
      expect(label.length).toBeGreaterThan(0)
    }
  })

  it('formats failed rows', () => {
    expect(TOOL_FAILED_LABEL).toBe("Didn't work")
    expect(failedToolLabel('terminal')).toBe("Ran a command · Didn't work")
  })
})
