import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Database,
  Play,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  Activity,
  FileText,
  ShieldCheck,
} from "lucide-react";
import api from "../api/axios";

const TERMINAL_STATUSES = ["completed", "failed", "interrupted"];

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function StatusBadge({ status }) {
  const styles = {
    pending: "bg-amber-100 text-amber-700",
    running: "bg-blue-100 text-blue-700",
    completed: "bg-emerald-100 text-emerald-700",
    failed: "bg-red-100 text-red-700",
    interrupted: "bg-slate-200 text-slate-700",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold capitalize ${
        styles[status] || "bg-slate-100 text-slate-600"
      }`}
    >
      {status || "Unknown"}
    </span>
  );
}

export default function ProjectDetails() {
  const { projectId } = useParams();

  const [project, setProject] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [logs, setLogs] = useState([]);
  const [validation, setValidation] = useState(null);

  const [recordCount, setRecordCount] = useState(1000);
  const [batchSize, setBatchSize] = useState(100);

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [validating, setValidating] = useState(false);
  const [error, setError] = useState("");
  const [actionMessage, setActionMessage] = useState("");

  const isActive = ["pending", "running"].includes(selectedJob?.status);

  const getErrorMessage = (err, fallback) =>
    err.response?.data?.message ||
    err.response?.data?.error ||
    fallback;

  const loadProject = useCallback(async () => {
    const response = await api.get(`/projects/${projectId}`);
    setProject(response.data.data.project);
  }, [projectId]);

  const loadJobs = useCallback(async () => {
    const response = await api.get(`/projects/${projectId}/migrations`);
    const jobList = response.data.data.jobs || [];

    setJobs(jobList);

    return jobList;
  }, [projectId]);

  const loadLogs = useCallback(async (jobId) => {
    const response = await api.get(`/migrations/${jobId}/logs`, {
      params: { page: 1, limit: 100 },
    });

    setLogs(response.data.data.logs || []);
  }, []);

  const loadInitialData = useCallback(async () => {
    try {
      setError("");

      const [, jobList] = await Promise.all([
        loadProject(),
        loadJobs(),
      ]);

      if (jobList.length > 0) {
        setSelectedJob(jobList[0]);
        await loadLogs(jobList[0].id);
      } else {
        setSelectedJob(null);
        setLogs([]);
      }
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load project details."));
    } finally {
      setLoading(false);
    }
  }, [loadProject, loadJobs, loadLogs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadInitialData();
    }, 0);

    return () => clearTimeout(timer);
  }, [loadInitialData]);

  // Refresh active migration progress and logs periodically.
  useEffect(() => {
    if (!selectedJob?.id || !isActive) return undefined;

    const interval = setInterval(async () => {
      try {
        const response = await api.get(
          `/migrations/${selectedJob.id}`
        );

        const updatedJob = response.data.data.job;

        setSelectedJob(updatedJob);

        setJobs((current) =>
          current.map((job) =>
            job.id === updatedJob.id ? updatedJob : job
          )
        );

        const logsResponse = await api.get(
          `/migrations/${selectedJob.id}/logs`,
          { params: { page: 1, limit: 100 } }
        );

        setLogs(logsResponse.data.data.logs || []);
      } catch {
        // A later polling attempt can retry a temporary request failure.
      }
    }, 1200);

    return () => clearInterval(interval);
  }, [selectedJob?.id, isActive]);

  const handleStartMigration = async (event) => {
    event.preventDefault();

    setStarting(true);
    setError("");
    setActionMessage("");
    setValidation(null);

    try {
      const response = await api.post(
        `/projects/${projectId}/migrations`,
        {
          recordCount: Number(recordCount),
          batchSize: Number(batchSize),
        }
      );

      const newJob = response.data.data.job;

      setSelectedJob(newJob);
      setJobs((current) => [newJob, ...current]);
      setLogs([]);

      setActionMessage("Migration simulation started successfully.");
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to start migration.")
      );
    } finally {
      setStarting(false);
    }
  };

  const handleSelectJob = async (job) => {
    setSelectedJob(job);
    setValidation(null);
    setError("");
    setActionMessage("");

    try {
      await loadLogs(job.id);
    } catch (err) {
      setLogs([]);
      setError(getErrorMessage(err, "Unable to load migration logs."));
    }
  };

  const handleValidate = async () => {
    if (!selectedJob?.id) return;

    setValidating(true);
    setError("");
    setActionMessage("");

    try {
      const response = await api.get(
        `/migrations/${selectedJob.id}/validation`
      );

      setValidation(response.data.data.validation);
      setActionMessage("Migration validation completed.");
    } catch (err) {
      setError(
        getErrorMessage(err, "Unable to validate migration.")
      );
    } finally {
      setValidating(false);
    }
  };

  const handleRefresh = async () => {
    setLoading(true);
    await loadInitialData();
  };

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center text-slate-500">
        <RefreshCw className="mr-2 animate-spin" size={20} />
        Loading project...
      </div>
    );
  }

  if (error && !project) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6">
        <p className="text-red-600">{error}</p>
        <Link
          to="/projects"
          className="mt-4 inline-block text-sm font-semibold text-blue-600"
        >
          Back to Projects
        </Link>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="rounded-xl bg-white p-8 text-center">
        <p className="text-slate-600">Project not found.</p>
        <Link to="/projects" className="mt-3 inline-block text-blue-600">
          Back to Projects
        </Link>
      </div>
    );
  }

  const progress = Math.min(
    100,
    Math.max(0, selectedJob?.progressPercent || 0)
  );

  return (
    <div className="mx-auto max-w-7xl space-y-7">
      <Link
        to="/projects"
        className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-blue-600"
      >
        <ArrowLeft size={17} />
        Back to Projects
      </Link>

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {project.name}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {project.description || "No project description provided."}
          </p>
        </div>

        <button
          onClick={handleRefresh}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {actionMessage}
        </div>
      )}

      {/* Project information */}
      <section className="grid gap-5 md:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Database size={21} />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Source Database
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {project.sourceLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-violet-100 p-3 text-violet-700">
              <Database size={21} />
            </div>
            <div>
              <p className="text-xs font-medium uppercase text-slate-500">
                Target Database
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {project.targetLabel}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Start migration */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-lg bg-blue-100 p-2.5 text-blue-700">
            <Play size={20} />
          </div>
          <div>
            <h3 className="font-semibold text-slate-900">
              Start Migration
            </h3>
            <p className="text-sm text-slate-500">
              Configure and run a simulated database migration.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleStartMigration}
          className="grid gap-4 sm:grid-cols-3 sm:items-end"
        >
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Number of Records
            </label>
            <input
              type="number"
              min="1"
              max="10000"
              required
              value={recordCount}
              onChange={(event) => setRecordCount(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
            <p className="mt-1 text-xs text-slate-400">
              Maximum: 10,000
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">
              Batch Size
            </label>
            <input
              type="number"
              min="1"
              max="1000"
              required
              value={batchSize}
              onChange={(event) => setBatchSize(event.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-blue-500"
            />
            <p className="mt-1 text-xs text-slate-400">
              Maximum: 1,000
            </p>
          </div>

          <button
            type="submit"
            disabled={starting || isActive}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {starting ? (
              <RefreshCw size={17} className="animate-spin" />
            ) : (
              <Play size={17} />
            )}
            {starting ? "Starting..." : "Start Migration"}
          </button>
        </form>

        {isActive && (
          <p className="mt-4 text-sm text-amber-700">
            A migration is currently active for this project. Wait for it to finish before starting another.
          </p>
        )}
      </section>

      {/* Migration jobs */}
      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h3 className="font-semibold text-slate-900">
            Migration Jobs
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Select a job to view its progress, logs and validation.
          </p>
        </div>

        {jobs.length === 0 ? (
          <div className="p-10 text-center">
            <Activity className="mx-auto mb-3 text-slate-300" size={36} />
            <p className="font-medium text-slate-700">
              No migrations yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Start your first migration using the form above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {jobs.map((job) => (
              <button
                key={job.id}
                onClick={() => handleSelectJob(job)}
                className={`flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left hover:bg-slate-50 ${
                  selectedJob?.id === job.id ? "bg-blue-50" : ""
                }`}
              >
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Migration Job
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {job.recordCount} records · Batch size {job.batchSize}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={job.status} />
                  <span className="text-sm text-slate-500">
                    {job.progressPercent || 0}%
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Selected job details */}
      {selectedJob && (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Migration Monitor
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Job ID: {selectedJob.id}
                </p>
              </div>
              <StatusBadge status={selectedJob.status} />
            </div>

            <div className="mt-6">
              <div className="mb-2 flex justify-between text-sm">
                <span className="font-medium text-slate-700">
                  Migration Progress
                </span>
                <span className="font-semibold text-blue-700">
                  {progress}%
                </span>
              </div>

              <div className="h-3 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-blue-600 transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {[
                ["Total Records", selectedJob.recordCount],
                ["Processed", selectedJob.processedRecords],
                ["Successful", selectedJob.successfulRecords],
                ["Failed", selectedJob.failedRecords],
              ].map(([label, value]) => (
                <div key={label} className="rounded-lg bg-slate-50 p-4">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 text-2xl font-bold text-slate-900">
                    {value ?? 0}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-5 grid gap-3 text-sm text-slate-500 sm:grid-cols-2">
              <p className="flex items-center gap-2">
                <Clock size={16} />
                Started: {formatDate(selectedJob.startedAt)}
              </p>
              <p className="flex items-center gap-2">
                <Clock size={16} />
                Completed: {formatDate(selectedJob.completedAt)}
              </p>
            </div>

            {selectedJob.errorMessage && (
              <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {selectedJob.errorMessage}
              </div>
            )}
          </section>

          {/* Batch logs */}
          <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-200 p-5">
              <FileText className="text-blue-600" size={20} />
              <div>
                <h3 className="font-semibold text-slate-900">
                  Migration Logs
                </h3>
                <p className="text-sm text-slate-500">
                  Batch execution details.
                </p>
              </div>
            </div>

            {logs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">
                No logs available yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Batch</th>
                      <th className="px-5 py-3">Records</th>
                      <th className="px-5 py-3">Successful</th>
                      <th className="px-5 py-3">Failed</th>
                      <th className="px-5 py-3">Message</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.map((log) => (
                      <tr key={log.batchNumber}>
                        <td className="px-5 py-3 font-medium">
                          #{log.batchNumber}
                        </td>
                        <td className="px-5 py-3">
                          {log.firstRecord}–{log.lastRecord}
                        </td>
                        <td className="px-5 py-3 text-emerald-700">
                          {log.successfulRecords}
                        </td>
                        <td className="px-5 py-3 text-red-600">
                          {log.failedRecords}
                        </td>
                        <td className="px-5 py-3 text-slate-500">
                          {log.message}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Validation */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-violet-100 p-2.5 text-violet-700">
                  <ShieldCheck size={21} />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">
                    Migration Validation
                  </h3>
                  <p className="text-sm text-slate-500">
                    Compare source and target record counts.
                  </p>
                </div>
              </div>

              <button
                onClick={handleValidate}
                disabled={
                  validating ||
                  !TERMINAL_STATUSES.includes(selectedJob.status)
                }
                className="rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {validating ? "Validating..." : "Run Validation"}
              </button>
            </div>

            {!TERMINAL_STATUSES.includes(selectedJob.status) && (
              <p className="mt-4 text-sm text-amber-700">
                Validation becomes available after the migration finishes.
              </p>
            )}

            {validation && (
              <div className="mt-5 rounded-lg border border-slate-200 p-5">
                <div className="flex items-center gap-2">
                  {validation.status === "passed" ? (
                    <CheckCircle2 className="text-emerald-600" size={22} />
                  ) : (
                    <XCircle className="text-red-600" size={22} />
                  )}

                  <h4 className="font-semibold capitalize text-slate-900">
                    Validation {validation.status}
                  </h4>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <p className="text-xs text-slate-500">
                      Source Records
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {validation.sourceRecordCount}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Target Records
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {validation.targetRecordCount}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs text-slate-500">
                      Success Rate
                    </p>
                    <p className="mt-1 text-xl font-bold">
                      {validation.successRate}%
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-xs text-slate-400">
                  Validated at: {formatDate(validation.validatedAt)}
                </p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
