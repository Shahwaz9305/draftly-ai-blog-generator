const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const { buildPrompt } = require("../services/prompt");
const { generateText } = require("../services/llm");
const { generateLimiter } = require("../middleware/rateLimit");
const { streamText } = require("../services/llm");
const { parseGenerateInput, extractTitle } = require("../services/generateInput");

const router = express.Router();

const LIMITS = {
  topic: 200,
  tone: 50,
  audience: 50,
  title: 200,
  content: 20000,
};

// returns a trimmed string, or null if the value isn't a non-empty string
const cleanString = (value) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

// validate the :id param once for all routes
router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res
      .status(400)
      .json({ status: "error", message: "Invalid post id" });
  }
  next();
});

// POST /api/posts/generate
router.post("/generate",generateLimiter, async (req, res) => {
  try {
    const { topic, tone, audience } = req.body;
    const length = Number(req.body.length) || 600;

    const cleanTopic = cleanString(topic);
    if (!cleanTopic) {
      return res
        .status(400)
        .json({ status: "error", message: "topic is required" });
    }
    if (cleanTopic.length > LIMITS.topic) {
      return res.status(400).json({
        status: "error",
        message: `topic must be at most ${LIMITS.topic} characters`,
      });
    }

    // tone and audience are optional, but if sent they must be valid strings
    for (const [name, value] of [["tone", tone], ["audience", audience]]) {
      if (value === undefined) continue;
      if (typeof value !== "string") {
        return res
          .status(400)
          .json({ status: "error", message: `${name} must be a string` });
      }
      if (value.trim().length > LIMITS[name]) {
        return res.status(400).json({
          status: "error",
          message: `${name} must be at most ${LIMITS[name]} characters`,
        });
      }
    }

    if (length < 300 || length > 1500) {
      return res.status(400).json({
        status: "error",
        message: "length must be between 300 and 1500 words",
      });
    }

    const input = {
      topic: cleanTopic,
      tone: cleanString(tone) || "friendly",
      audience: cleanString(audience) || "general readers",
      length,
    };

    let content;
    try {
      const messages = buildPrompt(input);
      content = await generateText(messages);
    } catch (llmErr) {
      console.error("LLM error:", llmErr.message);
      return res.status(502).json({
        status: "error",
        message: "Failed to generate the post. Please try again.",
      });
    }

    const match = content.match(/^#\s+(.+)$/m);
    const title = match ? match[1].trim() : input.topic;

    const post = await Post.create({
      user: req.userId,
      title,
      ...input,
      content,
    });

    return res.status(201).json({ status: "success", data: post });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: "error", message: "Server error" });
  }
});

router.post("/generate-stream", generateLimiter, async (req, res) => {
  // 1. validate BEFORE opening the stream, so errors are normal JSON responses
  const { error, input } = parseGenerateInput(req.body);
  if (error) {
    return res.status(400).json({ status: "error", message: error });
  }

  // 2. open the event stream
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
    "X-Accel-Buffering": "no", // stops proxies from buffering the stream
  });
  res.flushHeaders();

  const send = (obj) => res.write(`data: ${JSON.stringify(obj)}\n\n`);

  // stop the LLM call if the user closes the tab or presses Stop
  const controller = new AbortController();
  res.on("close", () => {
    if (!res.writableEnded) controller.abort();
  });
  const timer = setTimeout(() => controller.abort(), 90000); // hard limit

  let content = "";
  try {
    for await (const chunk of streamText(buildPrompt(input), {
      signal: controller.signal,
    })) {
      content += chunk;
      send({ type: "chunk", text: chunk });
    }

    if (!content.trim()) throw new Error("LLM returned an empty response");

    const post = await Post.create({
      user: req.userId,
      title: extractTitle(content, input.topic),
      ...input,
      content,
    });
    send({ type: "done", post });
  } catch (err) {
    if (!controller.signal.aborted) {
      console.error("Stream error:", err.message);
      send({
        type: "error",
        message: "Failed to generate the post. Please try again.",
      });
    }
  } finally {
    clearTimeout(timer);
    res.end();
  }
});

// GET /api/posts?search=react
router.get("/", async (req, res) => {
  try {
    const { search } = req.query;
    const filter = { user: req.userId };

    if (typeof search === "string" && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.title = { $regex: escaped, $options: "i" };
    }

    const posts = await Post.find(filter)
      .select("-content")
      .sort({ createdAt: -1 });

    return res.json({ status: "success", data: posts });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: "error", message: "Server error" });
  }
});

router
  .route("/:id")
  .get(async (req, res) => {
    try {
      const post = await Post.findOne({
        _id: req.params.id,
        user: req.userId,
      });
      if (!post) {
        return res
          .status(404)
          .json({ status: "error", message: "Post not found" });
      }
      return res.status(200).json({ status: "success", data: post });
    } catch (err) {
      console.error(err);
      return res
        .status(500)
        .json({ status: "error", message: "Server error" });
    }
  })
  .put(async (req, res) => {
    try {
      const { title, content, status } = req.body;
      const update = {};

      // every field is optional, but if sent it must be valid
      if (title !== undefined) {
        const t = cleanString(title);
        if (!t || t.length > LIMITS.title) {
          return res.status(400).json({
            status: "error",
            message: `title must be a non-empty string up to ${LIMITS.title} characters`,
          });
        }
        update.title = t;
      }

      if (content !== undefined) {
        const c = cleanString(content);
        if (!c || c.length > LIMITS.content) {
          return res.status(400).json({
            status: "error",
            message: `content must be a non-empty string up to ${LIMITS.content} characters`,
          });
        }
        update.content = c;
      }

      if (status !== undefined) {
        if (!["draft", "published"].includes(status)) {
          return res.status(400).json({
            status: "error",
            message: 'status must be "draft" or "published"',
          });
        }
        update.status = status;
      }

      if (Object.keys(update).length === 0) {
        return res.status(400).json({
          status: "error",
          message: "Provide title, content or status to update",
        });
      }

      const post = await Post.findOneAndUpdate(
        { _id: req.params.id, user: req.userId },
        update,
        { new: true, runValidators: true }
      );
      if (!post) {
        return res
          .status(404)
          .json({ status: "error", message: "Post not found" });
      }
      return res.status(200).json({
        status: "success",
        message: "Post updated successfully",
        data: post,
      });
    } catch (err) {
      if (err.name === "ValidationError") {
        return res
          .status(400)
          .json({ status: "error", message: err.message });
      }
      console.error(err);
      return res
        .status(500)
        .json({ status: "error", message: "Server error" });
    }
  })
  .delete(async (req, res) => {
    try {
      const post = await Post.findOneAndDelete({
        _id: req.params.id,
        user: req.userId,
      });
      if (!post) {
        return res
          .status(404)
          .json({ status: "error", message: "Post not found" });
      }
      return res.status(200).json({
        status: "success",
        message: "Post deleted successfully",
      });
    } catch (err) {
      console.error(err);
      return res
        .status(500)
        .json({ status: "error", message: "Server error" });
    }
  });

module.exports = router;