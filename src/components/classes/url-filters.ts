/**
 * Write filter values into the current URL without a navigation.
 *
 * `history.replaceState` integrates with the Next router, so every
 * `useSearchParams()` reader re-renders with the new values; nothing is
 * refetched. Replace (not push) keeps the back button for real navigation.
 * Unrelated params (e.g. `?gym=`) are kept.
 */
export function setUrlParams(updates: Record<string, string | null>): void {
  const params = new URLSearchParams(window.location.search);
  for (const [name, value] of Object.entries(updates)) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  const query = params.toString();
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
  );
}

export function setUrlParam(name: string, value: string | null): void {
  setUrlParams({ [name]: value });
}
