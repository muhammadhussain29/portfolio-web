/** Lets any component open the assistant without sharing React state. */
export const OPEN_ASSISTANT_EVENT = "assistant:open";

export function openAssistant(): void {
  window.dispatchEvent(new Event(OPEN_ASSISTANT_EVENT));
}
