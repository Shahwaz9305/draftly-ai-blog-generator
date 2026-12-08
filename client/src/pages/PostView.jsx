import { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import {
  ArrowLeft, Pencil, Copy, Check, Globe, EyeOff, Trash2,
  Clock, CalendarDays, Save, X, FileText,
} from "lucide-react";
import api, { getErrorMessage } from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import ConfirmDialog from "../components/ConfirmDialog";

const proseClass =
  "prose prose-slate max-w-none prose-headings:tracking-tight prose-h2:mt-10 prose-h2:text-2xl prose-p:leading-8 prose-a:text-brand-600";

const shimmer =
  "animate-shimmer rounded bg-linear-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%]";

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

export default function PostView() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState("write"); // write | preview
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  const [copied, setCopied] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [toast, setToast] = useState(null); // { message, type }
  const toastTimer = useRef(null);
  const [progress, setProgress] = useState(0);

  const showToast = (message, type = "success") => {
    clearTimeout(toastTimer.current);
    setToast({ message, type });
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  };

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  // load the post
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .get(`/posts/${id}`)
      .then((res) => !cancelled && setPost(res.data.data))
      .catch((err) => {
        if (cancelled) return;
        setError(
          err.response?.status === 404
            ? "Post not found"
            : getErrorMessage(err, "Failed to load the post")
        );
      })
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [id]);

  // reading progress bar
  useEffect(() => {
    const onScroll = () => {
      const el = document.documentElement;
      const max = el.scrollHeight - el.clientHeight;
      setProgress(max > 0 ? (el.scrollTop / max) * 100 : 0);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [post, editing]);

  // the header already shows the title, so hide the "# Title" line in the article
  const articleBody = useMemo(
    () => (post ? post.content.replace(/^\s*#\s+.+\n+/, "") : ""),
    [post]
  );
  const words = post ? post.content.trim().split(/\s+/).length : 0;
  const readMin = Math.max(1, Math.round(words / 200));

  const startEditing = () => {
    setTitle(post.title);
    setContent(post.content);
    setTab("write");
    setEditing(true);
  };

  const update = async (body, successMessage) => {
    setSaving(true);
    try {
      const res = await api.put(`/posts/${id}`, body);
      setPost(res.data.data);
      showToast(successMessage);
      return true;
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to save the changes"), "error");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim() || !content.trim()) {
      showToast("Title and content can't be empty", "error");
      return;
    }
    const ok = await update({ title, content }, "Changes saved");
    if (ok) setEditing(false);
  };

  const handleTogglePublish = () => {
    const status = post.status === "published" ? "draft" : "published";
    update(
      { status },
      status === "published" ? "Post published" : "Moved back to drafts"
    );
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(post.content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      showToast("Markdown copied to clipboard");
    } catch {
      showToast("Couldn't copy to the clipboard", "error");
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/posts/${id}`);
      navigate("/posts");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to delete the post"), "error");
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  /* ---------- loading / error states ---------- */
  if (loading)
    return (
      <div className="page">
        <div className={`h-4 w-28 ${shimmer}`} />
        <div className={`h-9 w-4/5 ${shimmer}`} />
        <div className="card gap-3">
          {[100, 95, 100, 70, 100, 88, 60].map((w, i) => (
            <div key={i} className={`h-3 ${shimmer}`} style={{ width: `${w}%` }} />
          ))}
        </div>
      </div>
    );

  if (!post)
    return (
      <div className="page">
        <div className="card items-center gap-3 py-14 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
            <FileText className="h-7 w-7" />
          </div>
          <h3 className="text-lg font-semibold">{error || "Post not found"}</h3>
          <Link to="/posts">
            <span className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
              <ArrowLeft className="h-4 w-4" /> Back to posts
            </span>
          </Link>
        </div>
      </div>
    );

  /* ---------- main view ---------- */
  return (
    <>
      {/* reading progress */}
      <div className="fixed inset-x-0 top-0 z-20 h-0.5">
        <div
          className="h-full bg-linear-to-r from-brand-600 to-accent transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this post?"
        message="This post will be permanently deleted. This can't be undone."
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />

      {/* toast */}
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex justify-center px-4">
          <div
            className={`animate-pop rounded-xl px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
              toast.type === "error" ? "bg-red-600" : "bg-slate-900"
            }`}
          >
            {toast.message}
          </div>
        </div>
      )}

      <div className="page">
        <Link
          to="/posts"
          className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to posts
        </Link>

        {/* header */}
        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <StatusBadge status={post.status} />
            <span className="rounded-full bg-brand-50 px-2.5 py-1 font-medium capitalize text-brand-700">
              {post.tone}
            </span>
            {post.audience && (
              <span className="rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                {post.audience}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-slate-500">
              <Clock className="h-3.5 w-3.5" /> {readMin} min read · {words} words
            </span>
            <span className="inline-flex items-center gap-1 text-slate-500">
              <CalendarDays className="h-3.5 w-3.5" /> {formatDate(post.createdAt)}
            </span>
          </div>

          {/* toolbar */}
          {!editing && (
            <div className="flex flex-wrap gap-2">
              <button className="btn-ghost !py-1.5" onClick={startEditing}>
                <Pencil className="mr-1.5 h-4 w-4" /> Edit
              </button>
              <button className="btn-ghost !py-1.5" onClick={handleCopy}>
                {copied ? (
                  <><Check className="mr-1.5 h-4 w-4 text-green-600" /> Copied</>
                ) : (
                  <><Copy className="mr-1.5 h-4 w-4" /> Copy Markdown</>
                )}
              </button>
              <button className="btn-ghost !py-1.5" disabled={saving} onClick={handleTogglePublish}>
                {post.status === "published" ? (
                  <><EyeOff className="mr-1.5 h-4 w-4" /> Unpublish</>
                ) : (
                  <><Globe className="mr-1.5 h-4 w-4" /> Publish</>
                )}
              </button>
              <button
                className="btn-ghost ml-auto !p-2 !text-red-600 hover:!bg-red-50"
                aria-label="Delete post"
                title="Delete"
                onClick={() => setConfirmDelete(true)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* article or editor */}
        {editing ? (
          <div className="card gap-4 sm:p-8">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="title">Title</label>
              <input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={200}
              />
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <div className="flex gap-1 rounded-lg bg-slate-100 p-1">
                  {["write", "preview"].map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTab(t)}
                      className={`rounded-md px-3 py-1 text-sm font-medium capitalize shadow-none ${
                        tab === t
                          ? "bg-white text-slate-900 shadow-sm"
                          : "bg-transparent text-slate-500 hover:text-slate-700"
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
                <span className="text-xs text-slate-400">
                  {content.trim() ? content.trim().split(/\s+/).length : 0} words
                </span>
              </div>

              {tab === "write" ? (
                <textarea
                  rows={20}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-80 font-mono leading-relaxed"
                />
              ) : (
                <div className="min-h-80 rounded-lg border border-slate-200 p-4">
                  <div className={proseClass}>
                    <ReactMarkdown>{content}</ReactMarkdown>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2">
              <button disabled={saving} onClick={handleSave}>
                <Save className="mr-1.5 h-4 w-4" />
                {saving ? "Saving..." : "Save changes"}
              </button>
              <button className="btn-ghost" disabled={saving} onClick={() => setEditing(false)}>
                <X className="mr-1.5 h-4 w-4" /> Cancel
              </button>
            </div>
          </div>
        ) : (
          <article className="card sm:p-10">
            <div className={proseClass}>
              <ReactMarkdown>{articleBody}</ReactMarkdown>
            </div>
          </article>
        )}
      </div>
    </>
  );
}