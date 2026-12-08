const fail = (message) => Object.assign(new Error(message), { friendly: true });

export async function streamGenerate(input, { onChunk, signal }) {
  const token = localStorage.getItem("token");

  let res;
  try {
    res = await fetch(`${import.meta.env.VITE_API_URL}/posts/generate-stream`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(input),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err;
    throw fail(
      navigator.onLine === false
        ? "You're offline. Check your internet connection and try again."
        : "Can't reach the server. Please try again in a moment."
    );
  }

  if (res.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    window.location.href = "/login";
    throw fail("Session expired. Please log in again.");
  }

  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw fail(data.message || "Failed to generate the post");
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let post = null;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split("\n\n");
      buffer = events.pop(); // keep the incomplete event

      for (const ev of events) {
        const line = ev.trim();
        if (!line.startsWith("data:")) continue;
        const msg = JSON.parse(line.slice(5).trim());

        if (msg.type === "chunk") onChunk(msg.text);
        else if (msg.type === "error") throw fail(msg.message);
        else if (msg.type === "done") post = msg.post;
      }
    }
  } catch (err) {
    if (err.name === "AbortError" || err.friendly) throw err;
    throw fail("The connection was lost while writing the post. Please try again.");
  }

  if (!post) throw fail("The post didn't finish. Please try again.");
  return post;
}