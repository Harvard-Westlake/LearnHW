/** Delete a selected circuit item even when focus has moved to a button or
 * another part of the page. Text-editing keys always belong to the editor. */
export function handleSelectionDelete(
  event: Pick<KeyboardEvent, 'key' | 'target' | 'isComposing' | 'defaultPrevented' | 'preventDefault' | 'stopPropagation'>,
  selectedId: string | null,
  deleteItem: (id: string) => void,
) {
  if (!selectedId || event.defaultPrevented || event.isComposing || !['Delete', 'Backspace'].includes(event.key)) return
  const target = event.target as Element | null
  if (typeof target?.closest === 'function' && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"]')) return
  event.preventDefault()
  event.stopPropagation()
  deleteItem(selectedId)
}
