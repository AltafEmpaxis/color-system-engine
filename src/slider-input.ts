// Slider number-field parsing: an emptied field is "still typing",
// never 0. Only a finite number commits (clamped to the slider range);
// empty or partial text returns null and the caller keeps the value.
export function parseSliderText(
  text: string,
  min: number,
  max: number,
): number | null {
  if (text.trim() === '') return null;
  const value = Number(text);
  if (!Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, value));
}
