import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  History as HistoryIcon,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock3,
  AlertCircle,
} from "lucide-react";
import api from "../api/axios";

const statusStyles = {
  completed: "bg-green-100 text-green-700",
  failed: "bg-red-100 text-red-700",
  running: "bg-blue-100 text-blue-700",
  pending: "bg-amber-100 text-amber-700",
  interrupted: "bg-slate-200 text-slate-700",
};

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function getProjectId(job) {
  if (typeof job.project === "string") return job.project;

  return (
    job.project?._id ||
    job.project?.id ||
    job.projectId?._id ||
    job.projectId ||
    ""
  );
}

function getProjectName(job) {
  if (typeof job.project === "object" && job.project?.name) {
    return job.project.name;
  }

  return job.projectName || "Project";
}

function StatusBadge({ status }) {
  const normalized = String(status || "unknown").toLowerCase();

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        statusStyles[normalized] || "bg-slate-100 text-slate-600"
      }`}
    >
      {normalized}
    </span>
  );
}

export default function History() {
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    totalPages: 1,
    total: 0,
    limit: 10,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHistory = useCallback(async (requestedPage = 1, requestedStatus = "") => {
    try {
      setLoading(true);
      setError("");

      const params = {
        page: requestedPage,
        limit: 10,
      };

      if (requestedStatus) {
        params.status = requestedStatus;
      }

      const response = await api.get("/migrations/history", { params });
      const data = response.data?.data || {};

      setJobs(data.jobs || []);

      const paginationData = data.pagination || {};

      setPagination({
        page: Number(paginationData.page || requestedPage),
        totalPages: Math.max(1, Number(paginationData.totalPages || 1)),
        total: Number(paginationData.total ?? (data.jobs || []).length),
        limit: Number(paginationData.limit || 10),
      });

      setPage(Number(paginationData.page || requestedPage));
    } catch (err) {
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Unable to load migration history. Please try again."
      );
        } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
  const timer = setTimeout(() => {
    loadHistory(1, "");
  }, 0);

  return () => clearTimeout(timer);
}, [loadHistory]);

  const handleStatusChange = (event) => {
    const nextStatus = event.target.value;
    setStatus(nextStatus);
    setPage(1);
    loadHistory(1, nextStatus);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage < 1 || nextPage > pagination.totalPages) return;

    setPage(nextPage);
    loadHistory(nextPage, status);
  };

  const completedCount = jobs.filter(
    (job) => job.status === "completed"
  ).length;

  const failedCount = jobs.filter(
    (job) => job.status === "failed"
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Migration History
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Review previous migration jobs, execution results, and project activity.
          </p>
        </div>

        <button
          onClick={() => loadHistory(page, status)}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={17} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Total Jobs
            </p>
            <HistoryIcon size={20} className="text-blue-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {pagination.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Matching migration records
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Completed on This Page
            </p>
            <CheckCircle2 size={20} className="text-green-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {completedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Successfully completed jobs
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-slate-500">
              Failed on This Page
            </p>
            <XCircle size={20} className="text-red-600" />
          </div>
          <p className="mt-3 text-3xl font-bold text-slate-900">
            {failedCount}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Jobs requiring attention
          </p>
        </div>
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center">
        <div>
          <h3 className="font-semibold text-slate-900">
            All Migration Jobs
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Filter the history by execution status.
          </p>
        </div>

        <select
          value={status}
          onChange={handleStatusChange}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-blue-500"
        >
          <option value="">All statuses</option>
          <option value="completed">Completed</option>
          <option value="failed">Failed</option>
          <option value="running">Running</option>
          <option value="pending">Pending</option>
          <option value="interrupted">Interrupted</option>
        </select>
      </div>

      {error && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="flex items-center gap-2 text-sm text-red-700">
            <AlertCircle size={18} />
            {error}
          </p>
          <button
            onClick={() => loadHistory(page, status)}
            className="text-sm font-semibold text-red-700 underline"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-48 items-center justify-center text-slate-500">
          <RefreshCw className="mr-2 animate-spin" size={20} />
          Loading migration history...
        </div>
      ) : jobs.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <HistoryIcon
            className="mx-auto mb-4 text-slate-300"
            size={44}
          />
          <h3 className="text-lg font-semibold text-slate-800">
            No migration history found
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            {status
              ? `There are no ${status} migration jobs. Try another status filter.`
              : "Start a migration from one of your projects to see its history here."}
          </p>
          <Link
            to="/projects"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            View Projects
            <ExternalLink size={16} />
          </Link>
        </div>
      ) : (
        <>
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-semibold">Project / Job</th>
                    <th className="px-5 py-4 font-semibold">Status</th>
                    <th className="px-5 py-4 font-semibold">Records</th>
                    <th className="px-5 py-4 font-semibold">Successful</th>
                    <th className="px-5 py-4 font-semibold">Failed</th>
                    <th className="px-5 py-4 font-semibold">Started</th>
                    <th className="px-5 py-4 font-semibold">Completed</th>
                    <th className="px-5 py-4 font-semibold">Action</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {jobs.map((job) => {
                    const jobId = job._id || job.id;
                    const projectId = getProjectId(job);

                    return (
                      <tr key={jobId} className="hover:bg-slate-50">
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-900">
                            {getProjectName(job)}
                          </p>
                          <p className="mt-1 max-w-48 truncate text-xs text-slate-400">
                            Job ID: {jobId}
                          </p>
                        </td>

                        <td className="px-5 py-4">
                          <StatusBadge status={job.status} />
                        </td>

                        <td className="px-5 py-4 font-medium text-slate-700">
                          {job.totalRecords ?? job.recordCount ?? 0}
                        </td>

                        <td className="px-5 py-4 font-medium text-green-700">
                          {job.successfulRecords ?? 0}
                        </td>

                        <td className="px-5 py-4 font-medium text-red-600">
                          {job.failedRecords ?? 0}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 size={14} className="text-slate-400" />
                            {formatDate(job.startedAt || job.createdAt)}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatDate(job.completedAt)}
                        </td>

                        <td className="px-5 py-4">
                          {projectId ? (
                            <Link
                              to={`/projects/${projectId}`}
                              className="inline-flex items-center gap-1.5 font-semibold text-blue-700 hover:text-blue-900"
                            >
                              View
                              <ExternalLink size={14} />
                            </Link>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <p className="text-sm text-slate-500">
              Page {pagination.page} of {pagination.totalPages} ·{" "}
              {pagination.total} total jobs
            </p>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1 || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={17} />
                Previous
              </button>

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= pagination.totalPages || loading}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
