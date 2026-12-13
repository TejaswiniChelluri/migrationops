import { useEffect, useState } from "react";
import {
  FolderKanban,
  Database,
  CheckCircle2,
  XCircle,
  Activity,
  RefreshCw,
} from "lucide-react";
import api from "../api/axios";

const metrics = [
  {
    key: "totalProjects",
    label: "Total Projects",
    icon: FolderKanban,
    color: "bg-blue-100 text-blue-700",
  },
  {
    key: "totalMigrationJobs",
    label: "Migration Jobs",
    icon: Database,
    color: "bg-violet-100 text-violet-700",
  },
  {
    key: "successfulMigrations",
    label: "Successful Migrations",
    icon: CheckCircle2,
    color: "bg-emerald-100 text-emerald-700",
  },
  {
    key: "failedMigrations",
    label: "Failed Migrations",
    icon: XCircle,
    color: "bg-red-100 text-red-700",
  },
];

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = async (showLoader = false) => {
  if (showLoader) {
    setLoading(true);
  }

  try {
    setError("");
    const response = await api.get("/dashboard");
    setData(response.data.data);
  } catch (err) {
    setError(
      err.response?.data?.message ||
      err.response?.data?.error ||
      "Unable to load dashboard data. Please try again."
    );
  } finally {
    setLoading(false);
  }
};
  useEffect(() => {
  const timer = setTimeout(() => {
    loadDashboard();
  }, 0);

  return () => clearTimeout(timer);
}, []);
  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-500">
        <RefreshCw className="mr-2 animate-spin" size={20} />
        Loading dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="font-medium text-red-600">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const recentActivity = data?.recentActivity || [];

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Dashboard
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your database migration activities.
          </p>
        </div>

        <button
          onClick={() => loadDashboard(true)}s
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <section className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map(({ key, label, icon: Icon, color }) => (
          <div
            key={key}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-500">{label}</p>
              <div className={`rounded-lg p-2.5 ${color}`}>
                <Icon size={20} />
              </div>
            </div>
            <p className="mt-4 text-3xl font-bold text-slate-900">
              {data?.[key] ?? 0}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-200 p-5">
          <div className="rounded-lg bg-blue-100 p-2 text-blue-700">
            <Activity size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">
              Recent Migration Activity
            </h3>
            <p className="text-sm text-slate-500">
              Your latest migration jobs.
            </p>
          </div>
        </div>

        {recentActivity.length === 0 ? (
          <div className="p-10 text-center">
            <Database className="mx-auto mb-3 text-slate-300" size={36} />
            <p className="font-medium text-slate-700">
              No migration activity yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create a project to start your first migration.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Project</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Progress</th>
                  <th className="px-5 py-3">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentActivity.map((job, index) => (
                  <tr key={job._id || job.id || index}>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {job.projectName || job.name || "Migration"}
                    </td>
                    <td className="px-5 py-4">
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium capitalize text-slate-700">
                        {job.status || "Unknown"}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {job.progressPercent ?? 0}%
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">
                      {formatDate(job.createdAt || job.startedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
