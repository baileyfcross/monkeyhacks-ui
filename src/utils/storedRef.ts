import { ref, watch, type Ref } from 'vue'

/** A ref saved in this browser. Falls back to memory if storage is blocked or unreadable. */
export function storedRef<T>(key: string, fallback: T): Ref<T> {
  const storageKey = `monkeyhacks.${key}`
  let initial = fallback

  try {
    const saved = localStorage.getItem(storageKey)
    if (saved !== null) initial = JSON.parse(saved)
  } catch {
    // Keep the fallback.
  }

  const state = ref(initial) as Ref<T>

  watch(
    state,
    (value) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(value))
      } catch {
        // Nothing to do: the value still works until the page closes.
      }
    },
    { deep: true },
  )

  return state
}
