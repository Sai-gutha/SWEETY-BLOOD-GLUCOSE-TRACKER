export async function api(path, method = "GET", body) {
  const response = await fetch(import.meta.env.VITE_API_URL + path, {
    method,
    credentials: "include",
    headers: body ? { "Content-Type": "application/json" } : {},
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error("Cannot reach Sweety. Check your connection and retry.");
  });
  const result = await response.json();
  if (response.status === 401 && path !== "/auth/login")
    window.dispatchEvent(new Event("expired"));
  if (!response.ok) throw Error(result.message);
  return result.data;
}
