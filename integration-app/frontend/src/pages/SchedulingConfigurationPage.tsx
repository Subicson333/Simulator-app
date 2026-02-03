import React, { useEffect, useState } from "react";
import { apiClient } from "../api";

interface SchedulingConfigurationPageProps {
  token?: string;
}

interface ScheduleConfig {
  offsetDays: number;
  baseHour: number;
  autoSend: boolean;
}

interface SchedulerStats {
  total: number;
  pending: number;
  sent: number;
  failed: number;
}

interface Schedule {
  id: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateLocation: string;
  startDate: string;
  orientationDate: string;
  orientationTime: string;
  timezone: string;
  status: "pending" | "sent" | "failed";
  scheduledAt: string;
  sentAt?: string;
  error?: string;
}

export const SchedulingConfigurationPage: React.FC<SchedulingConfigurationPageProps> = () => {
  const [config, setConfig] = useState<ScheduleConfig | null>(null);
  const [formData, setFormData] = useState<ScheduleConfig>({
    offsetDays: 7,
    baseHour: 10,
    autoSend: true,
  });
  const [stats, setStats] = useState<SchedulerStats | null>(null);
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    fetchData();
    
    // Set up polling for real-time updates every 5 seconds
    const pollInterval = setInterval(() => {
      fetchStatsOnly();
    }, 5000);

    // Clean up interval on component unmount
    return () => clearInterval(pollInterval);
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      setError("");

      const [configResponse, statsResponse, schedulesResponse] = await Promise.all([
        apiClient.get("/scheduler/config"),
        apiClient.get("/scheduler/stats"),
        apiClient.get("/scheduler/schedules"),
      ]);

      setConfig(configResponse.data.config);
      setFormData(configResponse.data.config);
      setStats(statsResponse.data.stats);
      setSchedules(schedulesResponse.data.schedules || []);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to load configuration";
      setError(errorMsg);
      console.error("Error loading configuration:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatsOnly = async () => {
    try {
      const [statsResponse, schedulesResponse] = await Promise.all([
        apiClient.get("/scheduler/stats"),
        apiClient.get("/scheduler/schedules"),
      ]);

      console.log("[Polling] Scheduler stats updated:", statsResponse.data.stats);
      setStats(statsResponse.data.stats);
      setSchedules(schedulesResponse.data.schedules || []);
    } catch (err: any) {
      // Silently fail for background polling - don't show errors
      console.error("Error polling stats:", err);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? (e.target as HTMLInputElement).checked : parseInt(value, 10),
    }));
  };

  const handleSaveConfig = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const response = await apiClient.put("/scheduler/config", formData);

      setConfig(response.data.config);
      setSuccess("Configuration saved successfully!");

      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to save configuration";
      setError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleProcessDue = async () => {
    try {
      setProcessing(true);
      setError("");
      setSuccess("");

      const response = await apiClient.post("/scheduler/process-due", {});

      setSuccess(
        `Processed ${response.data.result.sent} sent, ${response.data.result.failed} failed`
      );

      // Refresh data
      await fetchData();

      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to process orientations";
      setError(errorMsg);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "sent":
        return "bg-green-100 text-green-800";
      case "failed":
        return "bg-red-100 text-red-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Orientation Scheduling</h1>
          <p className="text-gray-600">Configure automatic orientation scheduling and email delivery</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">❌ {error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">✅ {success}</p>
          </div>
        )}

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-gray-600 text-sm font-medium">Total Schedules</div>
              <div className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-yellow-600 text-sm font-medium">⏳ Pending</div>
              <div className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-green-600 text-sm font-medium">✅ Sent</div>
              <div className="text-3xl font-bold text-green-600 mt-2">{stats.sent}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-red-600 text-sm font-medium">❌ Failed</div>
              <div className="text-3xl font-bold text-red-600 mt-2">{stats.failed}</div>
            </div>
          </div>
        )}

        {/* Configuration Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6">⚙️ Scheduler Configuration</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            {/* Offset Days */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                📅 Days Before Start Date (Offset)
              </label>
              <input
                type="number"
                name="offsetDays"
                min="1"
                max="30"
                value={formData.offsetDays}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-2 text-sm text-gray-600">
                Orientation will be scheduled {formData.offsetDays} day
                {formData.offsetDays !== 1 ? "s" : ""} before start date
              </p>
            </div>

            {/* Base Hour */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                🕐 Base Hour (24-hour format)
              </label>
              <input
                type="number"
                name="baseHour"
                min="0"
                max="23"
                value={formData.baseHour}
                onChange={handleInputChange}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <p className="mt-2 text-sm text-gray-600">
                Orientation scheduled at {formData.baseHour}:00 (local timezone)
              </p>
            </div>
          </div>

          {/* Auto Send */}
          <div className="mb-6">
            <label className="flex items-center gap-3">
              <input
                type="checkbox"
                name="autoSend"
                checked={formData.autoSend}
                onChange={handleInputChange}
                className="w-4 h-4 border border-gray-300 rounded"
              />
              <span className="text-sm font-medium text-gray-700">
                🚀 Auto-send emails when orientation time is reached
              </span>
            </label>
            <p className="mt-2 text-sm text-gray-600">
              If disabled, emails will need to be manually triggered
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-4">
            <button
              onClick={handleSaveConfig}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors font-medium"
            >
              {saving ? "Saving..." : "💾 Save Configuration"}
            </button>

            <button
              onClick={handleProcessDue}
              disabled={processing || stats?.pending === 0}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors font-medium"
            >
              {processing ? "Processing..." : "⚡ Process Due Orientations"}
            </button>
          </div>
        </div>

        {/* Schedules Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-6">
             All Orientation Schedules ({schedules.length})
          </h2>

          {schedules.length === 0 ? (
            <div className="text-center p-8 text-gray-500">
              <p className="text-lg">No orientations scheduled yet</p>
              <p className="text-sm mt-2">
                Orientations will be scheduled when candidates are marked as hired
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Candidate</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Start Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Orientation Date</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Time</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Timezone</th>
                    <th className="px-4 py-3 text-left font-medium text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {schedules.map((schedule) => (
                    <tr key={schedule.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-gray-900">{schedule.candidateName}</div>
                        <div className="text-xs text-gray-600">{schedule.candidateEmail}</div>
                      </td>
                      <td className="px-4 py-3 text-gray-600">{schedule.startDate}</td>
                      <td className="px-4 py-3 text-gray-600">{schedule.orientationDate}</td>
                      <td className="px-4 py-3 text-gray-600">{schedule.orientationTime}</td>
                      <td className="px-4 py-3 text-gray-600">{schedule.timezone}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            schedule.status
                          )}`}
                        >
                          {schedule.status.charAt(0).toUpperCase() + schedule.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="text-lg font-bold text-blue-900 mb-4">ℹ️ How It Works</h3>
          <ul className="space-y-2 text-blue-800">
            <li>✅ When a candidate is marked as hired, an orientation is automatically scheduled</li>
            <li>📅 Orientation is scheduled {config?.offsetDays || 7} days before the start date</li>
            <li>🕐 Emails will be sent at {config?.baseHour || 10}:00 AM in the candidate's local timezone</li>
            <li>📧 Hiring manager receives a notification of the scheduled orientation</li>
            <li>📎 Calendar invite is automatically included in the email</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default SchedulingConfigurationPage;
