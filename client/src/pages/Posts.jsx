import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search, Plus, FileText, ArrowUpRight, Globe, EyeOff, Trash2,
  CalendarDays, RefreshCw,
} from "lucide-react";
import api, { getErrorMessage } from "../api/axios";
import StatusBadge from "../components/StatusBadge";
import ConfirmDialog from "../components/ConfirmDialog";

const FILTERS = [
  { key: "all", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "published", label: "Published" },
];

const formatDate = (iso) =>
  new Date(iso).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

const shimmer =
  "animate-shimmer rounded bg-linear-to-r from-slate-100 via-slate-200 to-slate-100 bg-[length:200%_100%]";

export default function Posts() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // fetch posts, waiting 400ms after the user stops typing
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get("/posts", {
          params: search.trim() ? { search: search.trim() } : {},
        });
        if (!cancelled) {
          setPosts(res.data.data);
          setError("");
        }
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err, "Failed to load posts"));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 400);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, reloadKey]);

  // reload automatically when the connection comes back
  useEffect(() => {
    const reload = () => setReloadKey((k) => k + 1);
    window.addEventListener("online", reload);
    return () => window.removeEventListener("online", reload);
  }, []);

  const counts = useMemo(
    () => ({
      all: posts.length,
      draft: posts.filter((p) => p.status === "draft").length,
      published: posts.filter((p) => p.status === "published").length,
    }),
    [posts]
  );

  const visible =
    filter === "all" ? posts : posts.filter((p) => p.status === filter);

  const handleToggleStatus = async (post) => {
    const status = post.status === "published" ? "draft" : "published";
    setBusyId(post._id);
    try {
      const res = await api.put(`/posts/${post._id}`, { status });
      setPosts((prev) =>
        prev.map((p) =>
          p._id === post._id ? { ...p, status: res.data.data.status } : p
        )
      );
    } catch (err) {
      setError(getErrorMessage(err, "Failed to update the post"));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/posts/${toDelete._id}`);
      setPosts((prev) => prev.filter((p) => p._id !== toDelete._id));
    } catch (err) {
      setError(getErrorMessage(err, "Failed to delete the post"));
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  const initialLoading = loading && posts.length === 0;
  const filtering = search.trim() || filter !== "all";

  return (
    <>
      <ConfirmDialog
        open={!!toDelete}
        title="Delete this post?"
        message={toDelete ? `"${toDelete.title}" will be permanently deleted. This can't be undone.` : ""}
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setToDelete(null)}
      />

      <div className="page">
        {/* header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">My posts</h1>
            <p className="mt-1 text-slate-500">
              {posts.length > 0
                ? `${counts.all} post${counts.all === 1 ? "" : "s"} · ${counts.published} published`
                : "Everything you generate is saved here."}
            </p>
          </div>
          <Link to="/generate">
            <span className="inline-flex items-center gap-2 rounded-lg bg-linear-to-r from-brand-600 to-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-brand-600/25 transition hover:-translate-y-0.5">
              <Plus className="h-4 w-4" /> New post
            </span>
          </Link>
        </div>

        {/* search + filters */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setFilter(f.key)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium shadow-none ring-1 transition ${
                  filter === f.key
                    ? "bg-brand-600 text-white ring-brand-600"
                    : "bg-white text-slate-700 ring-slate-200 hover:bg-brand-50 hover:text-brand-700"
                }`}
              >
                {f.label}
                <span className={`ml-1.5 text-xs ${filter === f.key ? "text-brand-100" : "text-slate-400"}`}>
                  {counts[f.key]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="pl-10"
              placeholder="Search by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        {/* error with retry */}
        {error && (
          <div className="error flex items-center justify-between gap-3">
            <span>{error}</span>
            <button
              className="btn-ghost !py-1 shrink-0"
              onClick={() => { setError(""); setReloadKey((k) => k + 1); }}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Try again
            </button>
          </div>
        )}

        {/* list */}
        {initialLoading ? (
          <ul className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <li key={i} className="card gap-3">
                <div className={`h-5 w-3/4 ${shimmer}`} />
                <div className={`h-3 w-1/2 ${shimmer}`} />
                <div className="flex gap-2 pt-1">
                  <div className={`h-9 w-20 ${shimmer}`} />
                  <div className={`h-9 w-24 ${shimmer}`} />
                </div>
              </li>
            ))}
          </ul>
        ) : visible.length === 0 && !loading && !error ? (
          <div className="card items-center gap-3 py-14 text-center">
            <div className="flex h-14 w-14 animate-float items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <FileText className="h-7 w-7" />
            </div>
            <h3 className="text-lg font-semibold">
              {filtering ? "No posts match your filters" : "No posts yet"}
            </h3>
            <p className="max-w-xs text-sm text-slate-500">
              {filtering
                ? "Try a different search or switch the filter."
                : "Generate your first blog post. It only takes a few seconds."}
            </p>
            {!filtering && (
              <Link to="/generate">
                <span className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700">
                  <Plus className="h-4 w-4" /> Generate your first post
                </span>
              </Link>
            )}
          </div>
        ) : (
          <ul className={`flex flex-col gap-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
            {visible.map((post, i) => (
              <li
                key={post._id}
                className="card animate-fade-up gap-3 transition hover:-translate-y-0.5 hover:shadow-md"
                style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}
              >
                <div className="flex items-start justify-between gap-3">
                  <Link
                    to={`/posts/${post._id}`}
                    className="text-lg font-semibold leading-snug text-slate-900 transition hover:text-brand-600"
                  >
                    {post.title}
                  </Link>
                  <StatusBadge status={post.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="max-w-full truncate rounded-full bg-slate-100 px-2.5 py-1 font-medium text-slate-600">
                    {post.topic}
                  </span>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 font-medium capitalize text-brand-700">
                    {post.tone}
                  </span>
                  <span className="text-slate-500">~{post.length} words</span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDate(post.createdAt)}
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Link to={`/posts/${post._id}`}>
                    <span className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold text-brand-700 ring-1 ring-brand-100 transition hover:bg-brand-50">
                      Open <ArrowUpRight className="h-4 w-4" />
                    </span>
                  </Link>
                  <button
                    className="btn-ghost !py-1.5"
                    disabled={busyId === post._id}
                    onClick={() => handleToggleStatus(post)}
                  >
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
                    disabled={busyId === post._id}
                    onClick={() => setToDelete(post)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}