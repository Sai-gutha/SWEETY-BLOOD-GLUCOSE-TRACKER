export const slots = {
  morning_fasting: "Morning (fasting)",
  after_breakfast: "After breakfast",
  after_lunch: "After lunch",
  after_dinner: "After dinner",
};
export function dateError(date, today) {
  if (
    typeof date !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < "0001-01-01" ||
    isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    return "Please enter a valid date.";
  if (date > today) return "Date cannot be in the future.";
}
export function readingError({ date, timeSlot, value }, today) {
  const error = dateError(date, today);
  if (error) return error;
  if (typeof timeSlot !== "string" || !Object.hasOwn(slots, timeSlot))
    return "Please select a valid time slot.";
  if (value == null || (typeof value === "string" && !value.trim()))
    return "Please enter a glucose value.";
  if (
    !["string", "number"].includes(typeof value) ||
    !/^-?\d+$/.test(String(value))
  )
    return "Please enter a whole number.";
  if (Number(value) < 40 || Number(value) > 600)
    return "Value must be between 40 and 600 mg/dL.";
}
export function accountError(
  { name, email, password, confirmPassword },
  register,
) {
  if (
    register &&
    (typeof name !== "string" || !name.trim() || name.length > 100)
  )
    return "Please enter your full name (up to 100 characters).";
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !/^\S+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
    email.split("@").length !== 2
  )
    return "Please enter a valid email address.";
  if (
    typeof password !== "string" ||
    [...password].length < 8 ||
    !password.trim()
  )
    return "Use at least 8 characters for your password.";
  if (new TextEncoder().encode(password).length > 72)
    return "Password exceeds 72 bytes.";
  if (register && password !== confirmPassword)
    return "Passwords do not match.";
}
