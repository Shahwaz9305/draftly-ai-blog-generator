const LIMITS = { topic: 200, tone: 50, audience: 50 };

const cleanString = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

// returns { error } or { input }
function parseGenerateInput(body) {
  const { topic, tone, audience } = body;
  const length = Number(body.length) || 600;

  const cleanTopic = cleanString(topic);
  if (!cleanTopic) return { error: "topic is required" };
  if (cleanTopic.length > LIMITS.topic)
    return { error: `topic must be at most ${LIMITS.topic} characters` };

  for (const [name, value] of [["tone", tone], ["audience", audience]]) {
    if (value === undefined) continue;
    if (typeof value !== "string") return { error: `${name} must be a string` };
    if (value.trim().length > LIMITS[name])
      return { error: `${name} must be at most ${LIMITS[name]} characters` };
  }

  if (length < 300 || length > 1500)
    return { error: "length must be between 300 and 1500 words" };

  return {
    input: {
      topic: cleanTopic,
      tone: cleanString(tone) || "friendly",
      audience: cleanString(audience) || "general readers",
      length,
    },
  };
}

function extractTitle(content, fallback) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : fallback;
}

module.exports = { parseGenerateInput, extractTitle };