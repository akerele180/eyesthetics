/** Accepts 080..., 0803 123 4567, +234 803..., 234803...; returns +234XXXXXXXXXX or null. */
export function normalisePhone(input: string) {
  const digits = input.replace(/[\s()-]/g, "");
  const m = digits.match(/^(?:\+?234|0)([789][01]\d{8})$/);
  return m ? `+234${m[1]}` : null;
}

/** +2348031234567 → 0803 123 4567 */
export function displayPhone(e164: string) {
  const m = e164.match(/^\+234(\d{3})(\d{3})(\d{4})$/);
  return m ? `0${m[1]} ${m[2]} ${m[3]}` : e164;
}
