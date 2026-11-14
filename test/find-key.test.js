import { describe, test, expect, vi } from 'vitest'
import { SearchItem } from '../src/setup/menuitems.js'

describe('find key', () => {

  function itemFor() {
    return new SearchItem({ keymap: { search: 'Mod-f' }, toolbar: { icons: {}, help: {} } })
  }

  test('the command reports the key as handled when it shows the find bar', () => {
    const item = itemFor()
    item.showing = () => false
    item.showSearchbar = vi.fn()
    expect(item.command({}, () => {}, {})).toBe(true)
    expect(item.showSearchbar).toHaveBeenCalled()
  })

  test('the command reports the key as handled when it hides the find bar', () => {
    const item = itemFor()
    item.showing = () => true
    item.hideSearchbar = vi.fn()
    expect(item.command({}, () => {}, {})).toBe(true)
    expect(item.hideSearchbar).toHaveBeenCalled()
  })
})
