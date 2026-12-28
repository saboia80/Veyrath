type Dismiss = () => void

const dismissers = new Set<Dismiss>()
let target: EventTarget | undefined

function dismissAll() {
  for (const dismiss of dismissers) dismiss()
}

function dismissOnEscape(event: Event) {
  if ('key' in event && event.key === 'Escape') dismissAll()
}

export function subscribeCardPreviewDismiss(dismiss: Dismiss, eventTarget: EventTarget = window) {
  const first = dismissers.size === 0
  dismissers.add(dismiss)
  if (first) {
    target = eventTarget
    target.addEventListener('resize', dismissAll)
    target.addEventListener('scroll', dismissAll, true)
    target.addEventListener('keydown', dismissOnEscape)
  }

  let active = true
  return () => {
    if (!active) return
    active = false
    dismissers.delete(dismiss)
    if (dismissers.size) return
    target?.removeEventListener('resize', dismissAll)
    target?.removeEventListener('scroll', dismissAll, true)
    target?.removeEventListener('keydown', dismissOnEscape)
    target = undefined
  }
}
