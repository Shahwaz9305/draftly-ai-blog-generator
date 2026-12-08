import { useState, useRef, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  Sparkles, Square, RotateCcw, Copy, Check, ArrowRight,
} from "lucide-react";
import { streamGenerate } from "../api/stream";

const TONES = ["friendly", "professional", "casual", "persuasive", "humorous"];
const AUDIENCES = ["beginners", "developers", "managers", "students"];
const TOPIC_IDEAS = [
  "Benefits of learning React",
  "Remote work productivity tips",
  "Getting started with personal finance",
  "How to prepare for a job interview",
];
const LENGTH_PRESETS = [
  { label: "Short", value: 400 },
  { label: "Medium", value: 800 },
  { label: "Long", value: 1200 },
];

const chip =
  "rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600 shadow-none transition hover:bg-brand-50 hover:text-brand-700";

export default function Generate() {
  const [topic, setTopic] = useState("");
  const [tone, setTone] = useState("friendly");
  const [audience, setAudience] = useState("");
  const [length, setLength] = useState(600);

  const [formError, setFormError] = useState("");
  const [streamError, setStreamError] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [text, setText] = useState("");
  const [savedPost, setSavedPost] = useState(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const wordCount = useMemo(
    () => (text.trim() ? text.trim().split(/\s+/).length : 0),
    [text]
  );
  const progress = Math.min(100, Math.round((wordCount / Number(length || 1)) * 100));

  const status = savedPost
    ? "Saved to My Posts"
    : streaming
    ? text ? "Writing your post..." : "Thinking..."
    : streamError ? "Interrupted" : "Stopped";

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!topic.trim()) return setFormError("Topic is required");
    if (topic.length > 200) return setFormError("Topic is too long (max 200)");
    const len = Number(length);
    if (!len || len < 300 || len > 1500)
      return setFormError("Length must be between 300 and 1500");

    setFormError("");
    setStreamError("");
    setSavedPost(null);
    setText("");
    setShowForm(false);
    setStreaming(true);
    window.scrollTo({ top: 0, behavior: "smooth" });

    const controller = new AbortController();
    abortRef.current = controller;
    let received = false;

    try {
      const post = await streamGenerate(
        {
          topic: topic.trim(),
          tone,
          audience: audience.trim() || undefined,
          length: len,
        },
        {
          signal: controller.signal,
          onChunk: (t) => {
            received = true;
            setText((prev) => prev + t);
          },
        }
      );
      setSavedPost(post);
    } catch (err) {
      if (err.name !== "AbortError") setStreamError(err.message);
    } finally {
      setStreaming(false);
      if (!received) setShowForm(true);
    }
  };

  const handleStop = () => abortRef.current?.abort();

  const handleNewPost = () => {
    setShowForm(true);
    setText("");
    setSavedPost(null);
    setStreamError("");
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStreamError("Couldn't copy to the clipboard");
    }
  };

  return (
    <div className="page">
      {showForm ? (
        <>
          {/* hero */}
          <div className="text-center">
            <span className="inline-flex animate-float items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100">
              <Sparkles className="h-3.5 w-3.5" /> AI writing assistant
            </span>
            <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
              What should we{" "}
              <span className="bg-linear-to-r from-brand-600 to-accent bg-clip-text text-transparent">
                write
              </span>{" "}
              today?
            </h1>
            <p className="mt-2 text-slate-500">
              Pick a topic, tone and audience. Your draft appears in seconds.
            </p>
          </div>

          {/* form */}
          <form className="card gap-5 sm:p-8" onSubmit={handleSubmit}>
            {/* topic */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="topic">Topic</label>
                <span className="text-xs text-slate-400">{topic.length}/200</span>
              </div>
              <input
                id="topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g. Benefits of learning React"
                maxLength={200}
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {TOPIC_IDEAS.map((idea) => (
                  <button key={idea} type="button" className={chip} onClick={() => setTopic(idea)}>
                    {idea}
                  </button>
                ))}
              </div>
            </div>

            {/* tone */}
            <div className="flex flex-col gap-2">
              <label>Tone</label>
              <div className="flex flex-wrap gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`rounded-full px-3.5 py-1.5 text-sm font-medium capitalize shadow-none ring-1 transition ${
                      tone === t
                        ? "bg-brand-600 text-white ring-brand-600"
                        : "bg-white text-slate-700 ring-slate-200 hover:bg-brand-50 hover:text-brand-700 hover:ring-brand-500"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            {/* audience */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="audience">Audience</label>
              <input
                id="audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                placeholder="e.g. beginners"
                maxLength={50}
              />
              <div className="flex flex-wrap gap-2 pt-1">
                {AUDIENCES.map((a) => (
                  <button key={a} type="button" className={chip} onClick={() => setAudience(a)}>
                    {a}
                  </button>
                ))}
              </div>
            </div>

            {/* length */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <label htmlFor="length">Length</label>
                <span className="badge">
                  ~{length} words · {Math.max(1, Math.round(length / 200))} min read
                </span>
              </div>
              <input
                id="length"
                type="range"
                min="300"
                max="1500"
                step="50"
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
              />
              <div className="flex gap-2">
                {LENGTH_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => setLength(p.value)}
                    className={`${chip} ${length === p.value ? "!bg-brand-100 !text-brand-700" : ""}`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {formError && <p className="error animate-pop">{formError}</p>}
            {streamError && <p className="error animate-pop">{streamError}</p>}

            <button className="group mt-1 w-full bg-linear-to-r from-brand-600 to-brand-500 py-3 text-base shadow-lg shadow-brand-600/25 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-brand-600/30 active:translate-y-0">
              <Sparkles className="mr-2 h-4 w-4 transition group-hover:rotate-12" />
              Generate post
            </button>
          </form>
        </>
      ) : (
        /* summary bar while generating or after */
        <div className="card gap-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="badge max-w-full truncate">{topic}</span>
              <span className="badge capitalize">{tone}</span>
              <span className="badge">{audience.trim() || "general readers"}</span>
              <span className="badge">~{length} words</span>
            </div>

            {streaming ? (
              <button type="button" className="btn-ghost !py-1.5" onClick={handleStop}>
                <Square className="mr-1.5 h-3.5 w-3.5 fill-current" /> Stop
              </button>
            ) : (
              <button type="button" className="btn-ghost !py-1.5" onClick={handleNewPost}>
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" /> New post
              </button>
            )}
          </div>
          {streamError && <p className="error animate-pop">{streamError}</p>}
        </div>
      )}

      {/* result */}
      {(text || streaming) && (
        <div className="card gap-4">
          {/* header: status + actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="relative flex h-2.5 w-2.5">
                {streaming && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-60" />
                )}
                <span
                  className={`relative inline-flex h-2.5 w-2.5 rounded-full ${
                    savedPost ? "bg-green-500" : streaming ? "bg-brand-600" : "bg-slate-400"
                  }`}
                />
              </span>
              <h3 className="text-sm font-semibold text-slate-700">{status}</h3>
              {wordCount > 0 && (
                <span className="text-xs text-slate-400">{wordCount} words</span>
              )}
            </div>

            {savedPost && (
              <div className="flex animate-pop items-center gap-2">
                <button type="button" className="btn-ghost !py-1.5" onClick={handleCopy}>
                  {copied ? (
                    <><Check className="mr-1.5 h-3.5 w-3.5 text-green-600" /> Copied</>
                  ) : (
                    <><Copy className="mr-1.5 h-3.5 w-3.5" /> Copy Markdown</>
                  )}
                </button>
                <Link
                  to={`/posts/${savedPost._id}`}
                  className="inline-flex items-center gap-1 text-sm font-semibold"
                >
                  Open post <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            )}
          </div>

          {/* progress bar */}
          <div className="h-1 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-linear-to-r from-brand-500 to-accent transition-all duration-500"
              style={{ width: `${savedPost ? 100 : progress}%` }}
            />
          </div>

          {/* skeleton until the first words arrive */}
          {streaming && !text ? (
            <div className="space-y-3 py-2">
              {[40, 100, 92, 100, 70, 96, 55].map((w, i) => (
                <div
                  key={i}
                  className="h-3 animate-shimmer rounded bg-linear-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%]"
                  style={{ width: `${w}%`, animationDelay: `${i * 0.12}s` }}
                />
              ))}
            </div>
          ) : (
            <div className="prose prose-slate max-w-none prose-headings:tracking-tight prose-a:text-brand-600">
              <ReactMarkdown>{text}</ReactMarkdown>
              {streaming && (
                <span className="inline-block h-4 w-0.5 animate-blink bg-brand-600 align-middle" />
              )}
            </div>
          )}

          {!streaming && text && !savedPost && !streamError && (
            <p className="hint">Stopped. This partial draft was not saved.</p>
          )}
        </div>
      )}
    </div>
  );
}