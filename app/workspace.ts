const endpoint = "https://bridge-research-workspace.jackbashed.chatgpt.site/api/workspace";
const sessionKey = "hci-bridge-session-v1";

export function workspaceRequest(options: RequestInit) {
  let session = localStorage.getItem(sessionKey);
  if (!session) {
    session = crypto.randomUUID();
    localStorage.setItem(sessionKey, session);
  }
  const headers = new Headers(options.headers);
  headers.set("X-Bridge-Session", session);
  return fetch(endpoint, { ...options, headers, credentials: "omit" });
}
