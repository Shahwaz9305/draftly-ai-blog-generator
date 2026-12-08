const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const REQUEST_TIMEOUT_MS = 30000;

async function generateText(messages, retries = 3) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    let res;
    try {
      res = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.LLM_API_KEY}`,
        },
        body: JSON.stringify({ model: process.env.LLM_MODEL, messages }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (err) {
      // network failure or timeout: retry, then give up
      if (attempt < retries) {
        await sleep(1000 * 2 ** attempt);
        continue;
      }
      throw new Error(`LLM request failed: ${err.message}`);
    }

    if (res.ok) {
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content;
      if (typeof text !== "string" || !text.trim()) {
        throw new Error("LLM returned an empty or malformed response");
      }
      return text;
    }

    const retryable = res.status === 503 || res.status === 429;
    if (retryable && attempt < retries) {
      await sleep(1000 * 2 ** attempt); // 1s, 2s, 4s
      continue;
    }

    const errText = await res.text();
    throw new Error(`LLM error ${res.status}: ${errText}`);
  }
}

async function* streamText(messages, { signal } = {}) {
  let res;
  for (let attempt = 0; attempt <= 2; attempt++) {
    res = await fetch(`${process.env.LLM_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${process.env.LLM_API_KEY}`,
      },
      body: JSON.stringify({
        model: process.env.LLM_MODEL,
        messages,
        stream: true,
      }),
      signal,
    });

    if (res.ok) break;

    // retry only BEFORE any text has been sent to the user
    const retryable = res.status === 503 || res.status === 429;
    if (retryable && attempt < 2) {
      await sleep(1000 * 2 ** attempt);
      continue;
    }
    throw new Error(`LLM error ${res.status}: ${await res.text()}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop(); // the last line may be incomplete, so keep it
console.log("lines",lines);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const payload = trimmed.slice(5).trim();
      if (payload === "[DONE]") return;
      try {
        const text = JSON.parse(payload).choices?.[0]?.delta?.content;
        if (text) yield text;
      } catch {
        // ignore a line that isn't valid JSON
      }
    }
  }
}

module.exports = { generateText, streamText };