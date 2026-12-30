export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: process.env.APP_TIMEZONE || "Asia/Kolkata",
  }).format(new Date());
export function fail(status, message) {
  throw Object.assign(new Error(message), { status, publicMessage: message });
}
export function send(res, data, status = 200) {
  res.status(status).json({ success: true, data });
}
