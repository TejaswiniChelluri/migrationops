import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  FolderKanban,
  Database,
  Trash2,
  RefreshCw,
  X,
  ArrowRight,
} from "lucide-react";
import api from "../api/axios";

const initialForm = {
  name: "",
  description: "",
  sourceLabel: "",
  targetLabel: "",
};

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(initialForm);

  const loadProjects = async () => {
    try {
      setError("");
      const response = await api.get("/projects");
      setProjects(response.data.data.projects || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to load projects."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      loadProjects();
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleCreate = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError("");

    try {
      await api.post("/projects", form);
      setForm(initialForm);
      setShowForm(false);
      setLoading(true);
      await loadProjects();
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to create project. Please try again."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (projectId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this project? Its associated migration data may also be affected."
    );

    if (!confirmed) return;

    try {
      await api.delete(`/projects/${projectId}`);
      setProjects((current) =>
        current.filter(
          (project) => (project._id || project.id) !== projectId
        )
      );
    } catch (err) {
      window.alert(
        err.response?.data?.message ||
        err.response?.data?.error ||
        "Unable to delete project."
      );
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Projects</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage your database migration projects.
          </p>
        </div>

        <button
          onClick={() => {
            setFormError("");
            setShowForm(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Project
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Create New Project
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Enter the details of your migration project.
              </p>
            </div>

            <button
              onClick={() => setShowForm(false)}
              aria-label="Close form"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Project Name *
              </label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                required
                maxLength={100}
                placeholder="e.g. Customer Database Migration"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={3}
                maxLength={500}
                placeholder="Describe the purpose of this migration..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Source Database *
                </label>
                <input
                  name="sourceLabel"
                  value={form.sourceLabel}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  placeholder="e.g. MySQL - Source"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">
                  Target Database *
                </label>
                <input
                  name="targetLabel"
                  value={form.targetLabel}
                  onChange={handleChange}
                  required
                  maxLength={100}
                  placeholder="e.g. MongoDB - Target"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            {formError && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {formError}
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Creating..." : "Create Project"}
              </button>
            </div>
          </form>
        </div>
      )}

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="text-sm text-red-700">{error}</p>
          <button
            onClick={() => {
              setLoading(true);
              loadProjects();
            }}
            className="text-sm font-semibold text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center text-slate-500">
          <RefreshCw className="mr-2 animate-spin" size={20} />
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <FolderKanban className="mx-auto mb-4 text-slate-300" size={44} />
          <h3 className="text-lg font-semibold text-slate-800">
            No projects yet
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            Create your first project to begin managing database migrations.
          </p>
          <button
            onClick={() => setShowForm(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={17} />
            Create your first project
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((project) => {
            const projectId = project._id || project.id;

            return (
              <article
                key={projectId}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
                    <FolderKanban size={22} />
                  </div>

                  <button
                    onClick={() => handleDelete(projectId)}
                    title="Delete project"
                    aria-label={`Delete ${project.name}`}
                    className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>

                <h3 className="mt-4 truncate text-lg font-semibold text-slate-900">
                  {project.name}
                </h3>

                <p className="mt-2 min-h-10 text-sm text-slate-500">
                  {project.description || "No description provided."}
                </p>

                <div className="mt-5 space-y-3 border-t border-slate-100 pt-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Database size={16} className="text-slate-400" />
                    <span className="font-medium">Source:</span>
                    <span className="truncate">
                      {project.sourceLabel || "—"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Database size={16} className="text-slate-400" />
                    <span className="font-medium">Target:</span>
                    <span className="truncate">
                      {project.targetLabel || "—"}
                    </span>
                  </div>
                </div>

                <Link
                  to={`/projects/${projectId}`}
                  className="mt-5 flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                >
                  View Project
                  <ArrowRight size={17} />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
