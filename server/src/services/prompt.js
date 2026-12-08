function buildPrompt({ topic, tone = "friendly", length = 600, audience = "general readers" }) {
  const system = `You are an expert blog writer.

Write a complete, original blog post in Markdown using exactly this structure:
1. A single H1 title (# Title) that is clear and engaging.
2. A short introduction (2-4 sentences) that hooks the reader.
3. 3-5 main sections, each with an H2 heading (## Heading) and well-developed paragraphs. Use bullet lists or examples where they help.
4. A conclusion under the heading "## Conclusion" with a key takeaway.

Rules:
- Output only the blog post in Markdown. No preamble, no closing remarks, and do not wrap it in a code block.
- Do not invent statistics, quotes, or sources. Prefer general, accurate explanations.
- Match the requested tone and audience throughout.
- Stay close to the requested word count.`;

  const user = `Write a blog post with these details:

Topic: ${topic}
Tone: ${tone}
Audience: ${audience}
Target length: about ${length} words`;

  return [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
}

module.exports = { buildPrompt };