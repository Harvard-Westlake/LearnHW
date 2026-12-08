import { describe, expect, it, vi } from 'vitest'
import { handleSelectionDelete } from './deletion'

function keyEvent(key: string, editing = false) {
  return { key, target: { closest: () => editing ? {} : null } as unknown as Element,
    isComposing: false, defaultPrevented: false, preventDefault: vi.fn(), stopPropagation: vi.fn() }
}

describe('selected-wire deletion across focus changes', () => {
  it('deletes the selected wire with Delete or Backspace when focus is on a button or the page', () => {
    for (const key of ['Delete', 'Backspace']) {
      const action = vi.fn(), event = keyEvent(key)
      handleSelectionDelete(event, 'wire-selected-earlier', action)
      expect(action).toHaveBeenCalledExactlyOnceWith('wire-selected-earlier')
      expect(event.preventDefault).toHaveBeenCalledOnce()
      expect(event.stopPropagation).toHaveBeenCalledOnce()
    }
  })
  it('works when the event target has no DOM closest method', () => {
    const action = vi.fn()
    handleSelectionDelete({ ...keyEvent('Delete'), target: null }, 'w1', action)
    expect(action).toHaveBeenCalledExactlyOnceWith('w1')
  })
  it('lets text fields and editable controls use deletion keys without deleting the wire', () => {
    for (const key of ['Delete', 'Backspace']) {
      const action = vi.fn(), event = keyEvent(key, true)
      handleSelectionDelete(event, 'w1', action)
      expect(action).not.toHaveBeenCalled()
      expect(event.preventDefault).not.toHaveBeenCalled()
    }
  })
  it('does nothing without a selection or when the key is already handled or composing text', () => {
    for (const [event, id] of [
      [keyEvent('Delete'), null], [keyEvent('Enter'), 'w1'],
      [{ ...keyEvent('Delete'), defaultPrevented: true }, 'w1'],
      [{ ...keyEvent('Delete'), isComposing: true }, 'w1'],
    ] as const) {
      const action = vi.fn()
      handleSelectionDelete(event, id, action)
      expect(action).not.toHaveBeenCalled()
    }
  })
})
