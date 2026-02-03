import React, { useEffect, useState } from "react";
import { apiClient } from "../api.ts";

interface EmailHistoryPageProps {
  token?: string;
}

interface EmailRecord {
  id: string;
  recipientName: string;
  recipientEmail: string;
  purpose: string;
  sentAt: string;
  status: "sent" | "failed" | "pending";
  error?: string;
  candidateName?: string;
  orientation_date?: string;
  orientation_time?: string;
  subject: string;
}

interface EmailStats {
  total: number;
  sent: number;
  failed: number;
  pending: number;
}

export const EmailHistoryPage: React.FC<EmailHistoryPageProps> = () => {
  const [emails, setEmails] = useState<EmailRecord[]>([]);
  const [stats, setStats] = useState<EmailStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "sent" | "failed" | "pending">("all");

  useEffect(() => {
    fetchEmailHistory();
    
    // Set up polling for real-time updates every 5 seconds
    const pollInterval = setInterval(() => {
      fetchStatsOnly();
    }, 5000);

    // Clean up interval on component unmount
    return () => clearInterval(pollInterval);
  }, []);

  const fetchEmailHistory = async () => {
    try {
      setLoading(true);
      setError("");

      // Fetch emails and stats in parallel
      const [emailsResponse, statsResponse] = await Promise.all([
        apiClient.get("/emails/history"),
        apiClient.get("/emails/stats"),
      ]);

      setEmails(emailsResponse.data.emails || []);
      setStats(statsResponse.data.stats);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to load email history";
      setError(errorMsg);
      console.error("Error fetching email history:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatsOnly = async () => {
    try {
      const [emailsResponse, statsResponse] = await Promise.all([
        apiClient.get("/emails/history"),
        apiClient.get("/emails/stats"),
      ]);

      console.log("[Polling] Email stats updated:", statsResponse.data.stats);
      setEmails(emailsResponse.data.emails || []);
      setStats(statsResponse.data.stats);
    } catch (err: any) {
      // Silently fail for background polling - don't show errors
      console.error("Error polling stats:", err);
    }
  };

  const filteredEmails =
    filter === "all" ? emails : emails.filter((e) => e.status === filter);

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

  const getPurposeLabel = (purpose: string) => {
    const labels: Record<string, string> = {
      orientation_invite: "🎯 Orientation Invite",
      onboarding_info: "📋 Onboarding Info",
      notification: "🔔 Notification",
      reminder: "⏰ Reminder",
      other: "📧 Other",
    };
    return labels[purpose] || purpose;
  };

  const formatDateTime = (isoString: string) => {
    const date = new Date(isoString);
    return date.toLocaleString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading email history...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Email History</h1>
          <p className="text-gray-600">Track all sent emails and their delivery status</p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800">❌ {error}</p>
          </div>
        )}

        {/* Statistics Cards */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-gray-600 text-sm font-medium">Total Emails</div>
              <div className="text-3xl font-bold text-gray-900 mt-2">{stats.total}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-green-600 text-sm font-medium">✅ Sent</div>
              <div className="text-3xl font-bold text-green-600 mt-2">{stats.sent}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-red-600 text-sm font-medium">❌ Failed</div>
              <div className="text-3xl font-bold text-red-600 mt-2">{stats.failed}</div>
            </div>
            <div className="bg-white p-6 rounded-lg shadow">
              <div className="text-yellow-600 text-sm font-medium">⏳ Pending</div>
              <div className="text-3xl font-bold text-yellow-600 mt-2">{stats.pending}</div>
            </div>
          </div>
        )}

        {/* Filter Buttons */}
        <div className="mb-6 flex gap-2">
          {(["all", "sent", "failed", "pending"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === f
                  ? "bg-blue-600 text-white"
                  : "bg-white text-gray-700 border border-gray-300 hover:border-blue-600"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)} ({f === "all" ? emails.length : emails.filter((e) => e.status === f).length})
            </button>
          ))}
        </div>

        {/* Email History Table */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          {filteredEmails.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p className="text-lg">No emails found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Recipient
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Time Sent
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-600 uppercase tracking-wider">
                      Details
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredEmails.map((email) => (
                    <tr key={email.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">{email.recipientName}</div>
                        {email.candidateName && (
                          <div className="text-xs text-gray-500">{email.candidateName}</div>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600">{email.recipientEmail}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-700">{getPurposeLabel(email.purpose)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-600">{formatDateTime(email.sentAt)}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            email.status
                          )}`}
                        >
                          {email.status.charAt(0).toUpperCase() + email.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {email.orientation_date && (
                          <div className="text-xs">
                            <div>📅 {email.orientation_date}</div>
                            <div>🕐 {email.orientation_time}</div>
                          </div>
                        )}
                        {email.error && (
                          <div className="text-xs text-red-600 mt-1">
                            ❌ {email.error}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EmailHistoryPage;
