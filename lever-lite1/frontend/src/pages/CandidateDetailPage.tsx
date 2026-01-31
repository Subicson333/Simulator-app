import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { candidatesAPI } from "../api";
import { Candidate, EventDeliveryStatus } from "../types";
import { HiredStartDateModal } from "../components/HiredStartDateModal";

export const CandidateDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [candidate, setCandidate] = useState<Candidate | null>(null);
  const [eventStatus, setEventStatus] = useState<EventDeliveryStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState(false);
  const [error, setError] = useState("");
  const [showPayload, setShowPayload] = useState(false);
  const [showStartDateModal, setShowStartDateModal] = useState(false);
  const [syncStatus, setSyncStatus] = useState<any>(null);

  useEffect(() => {
    if (id) {
      fetchCandidate(id);
    }
  }, [id]);

  // 🆕 Poll for sync status updates after hired
  useEffect(() => {
    if (!candidate || candidate.status !== "Hired" || !id) return;

    // Initial fetch
    fetchSyncStatus(id);

    // Poll every 2 seconds while syncing is in progress
    const pollInterval = setInterval(async () => {
      try {
        const response = await candidatesAPI.getSyncStatus(id);
        setSyncStatus(response.data);
      } catch (err) {
        console.error("Error polling sync status:", err);
      }
    }, 2000);

    return () => clearInterval(pollInterval);
  }, [candidate?.status, id]);

  const fetchSyncStatus = async (candidateId: string) => {
    try {
      const response = await candidatesAPI.getSyncStatus(candidateId);
      console.log("✅ Sync status fetched:", response.data);
      setSyncStatus(response.data);
    } catch (err: any) {
      console.error("❌ Failed to fetch sync status:", err);
    }
  };

  const fetchCandidate = async (candidateId: string) => {
    try {
      setLoading(true);
      const response = await candidatesAPI.getById(candidateId);
      setCandidate(response.data);
      setError("");
    } catch (err: any) {
      setError("Failed to load candidate details");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchEventStatus = async (candidateId: string) => {
    try {
      const response = await candidatesAPI.getEventStatus(candidateId);
      setEventStatus(response.data);
    } catch (err: any) {
      console.error("Failed to fetch event status:", err);
    }
  };

  const handleMarkAsHired = () => {
    // Open the modal for start date selection
    setShowStartDateModal(true);
  };

  const handleConfirmStartDate = async (startDate: string) => {
    if (!id) return;

    try {
      setMarking(true);
      setError("");

      // First, confirm the start date
      await candidatesAPI.confirmStartDate(id, startDate);

      // Then mark as hired with the confirmed start date
      const response = await candidatesAPI.markAsHired(id);

      // Update candidate status
      setCandidate(response.data.candidate);
      setEventStatus(response.data.eventDelivery);

      // Fetch sync status after hiring
      await fetchSyncStatus(id);

      // Close the modal
      setShowStartDateModal(false);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to mark candidate as hired";
      setError(errorMsg);

      // Still update event status if available
      if (err.response?.data?.eventDelivery) {
        setEventStatus(err.response.data.eventDelivery);
      }

      if (id) {
        await fetchEventStatus(id);
      }
    } finally {
      setMarking(false);
    }
  };

  const handleRetry = async () => {
    try {
      setMarking(true);
      setError("");
      const response = await candidatesAPI.retryEvent();
      setEventStatus(response.data.eventDelivery);
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to retry event";
      setError(errorMsg);

      if (err.response?.data?.eventDelivery) {
        setEventStatus(err.response.data.eventDelivery);
      }
    } finally {
      setMarking(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-8 flex items-center justify-center">
        <p className="text-lg text-gray-600">Loading candidate details...</p>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="min-h-screen bg-gray-100 p-8">
        <div className="max-w-7xl mx-auto">
          <button
            onClick={() => navigate("/candidates")}
            className="mb-4 text-blue-600 hover:text-blue-700"
          >
            ← Back to Candidates
          </button>
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-gray-600">Candidate not found</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900">Lever Lite</h1>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <button
          onClick={() => navigate("/candidates")}
          className="mb-6 text-blue-600 hover:text-blue-700 font-medium"
        >
          ← Back to Candidates
        </button>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
            {error}
          </div>
        )}

        {/* Candidate Details Card */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-8">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-3xl font-bold text-gray-900 mb-1">
                  {candidate.firstName} {candidate.lastName}
                </h2>
                <p className="text-lg text-gray-600">{candidate.jobTitle}</p>
              </div>
              <span
                className={`px-4 py-2 rounded-full text-sm font-semibold ${
                  candidate.status === "Hired"
                    ? "bg-green-100 text-green-800"
                    : candidate.status === "Rejected"
                    ? "bg-red-100 text-red-800"
                    : "bg-yellow-100 text-yellow-800"
                }`}
              >
                {candidate.status.toUpperCase()}
              </span>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              {/* Contact Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Contact Information
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Work Email</p>
                    <p className="font-medium text-gray-900">
                      {candidate.workEmail}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Personal Email</p>
                    <p className="font-medium text-gray-900">
                      {candidate.personalEmail}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Hiring Manager Email</p>
                    <p className="font-medium text-gray-900">
                      {candidate.hiringManagerEmail}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">
                      Hiring Team Email
                    </p>
                    <p className="font-medium text-gray-900">
                      {candidate.hiringTeamContact}
                    </p>
                  </div>
                </div>
              </div>

              {/* Employment Details */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Employment Details
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Start Date</p>
                    <p className="font-medium text-gray-900">
                      {candidate.confirmedStartDate 
                        ? new Date(candidate.confirmedStartDate).toLocaleDateString()
                        : candidate.startDate 
                        ? new Date(candidate.startDate).toLocaleDateString()
                        : "Not set"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Location</p>
                    <p className="font-medium text-gray-900">
                      {candidate.location}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Cost Center</p>
                    <p className="font-medium text-gray-900">
                      {candidate.costCenter}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Laptop Needs</p>
                    <p className="font-medium text-gray-900">
                      {candidate.laptopNeeds}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 pt-8 border-t border-gray-200">
              {/* Security & Compliance */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Security & Compliance
                </h3>
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">Citizenship Flag</p>
                    <p className="font-medium text-gray-900">
                      {candidate.citizenshipFlag === "US"
                        ? "US Citizen"
                        : "Foreign National"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">ITAR Required</p>
                    <p className="font-medium text-gray-900">
                      {candidate.itarRequired ? "Yes" : "No"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Access Profile */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Access Profile
                </h3>
                <div className="flex flex-wrap gap-2">
                  {candidate.accessProfile.map((profile) => (
                    <span
                      key={profile}
                      className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-sm font-medium"
                    >
                      {profile}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Mark as Hired Button */}
            {candidate.status !== "Hired" && (
              <button
                onClick={handleMarkAsHired}
                disabled={marking}
                className="w-full bg-green-600 text-white font-semibold py-3 rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 text-lg"
              >
                {marking ? "Processing..." : "Mark as Hired"}
              </button>
            )}

            {/* Synced Indicator */}
            {candidate.status === "Hired" && syncStatus && (
              <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-3">
                  {syncStatus.syncStatus?.mappingAppSync?.synced &&
                  syncStatus.syncStatus?.jiraSync?.synced ? (
                    <>
                      <div className="w-4 h-4 bg-green-500 rounded-full"></div>
                      <span className="text-lg font-medium text-green-700">
                        Synced
                      </span>
                    </>
                  ) : (
                    <>
                      <div className="w-4 h-4 bg-yellow-500 rounded-full animate-pulse"></div>
                      <span className="text-lg font-medium text-yellow-700">
                        Syncing...
                      </span>
                    </>
                  )}
                </div>
                <p className="text-sm text-gray-600 mt-2">
                  {syncStatus.confirmedStartDate && (
                    <>Confirmed Start Date: {new Date(syncStatus.confirmedStartDate).toLocaleDateString()}</>
                  )}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Start Date Modal */}
        <HiredStartDateModal
          isOpen={showStartDateModal}
          candidateName={candidate ? `${candidate.firstName} ${candidate.lastName}` : ""}
          onConfirm={handleConfirmStartDate}
          onCancel={() => setShowStartDateModal(false)}
        />

        {/* Event Delivery Status */}
        {eventStatus && (
          <div className="bg-white rounded-lg shadow">
            <div className="p-8">
              <h3 className="text-2xl font-bold text-gray-900 mb-6">
                Event Delivery Status
              </h3>

              {/* Status Summary */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Last Attempt</p>
                    <p className="font-medium text-gray-900">
                      {eventStatus.lastAttemptTime
                        ? new Date(
                            eventStatus.lastAttemptTime
                          ).toLocaleString()
                        : "Never"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600 mb-1">Status</p>
                    <p
                      className={`font-medium ${
                        eventStatus.lastError
                          ? "text-red-600"
                          : "text-green-600"
                      }`}
                    >
                      {eventStatus.lastError ? "Failed" : "Success"}
                    </p>
                  </div>
                  {eventStatus.lastError && (
                    <div>
                      <button
                        onClick={handleRetry}
                        disabled={marking}
                        className="w-full bg-orange-600 text-white px-4 py-2 rounded hover:bg-orange-700 transition-colors disabled:opacity-50 font-medium"
                      >
                        {marking ? "Retrying..." : "Retry"}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Error Display */}
              {eventStatus.lastError && (
                <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                  <p className="font-semibold">Error:</p>
                  <p>{eventStatus.lastError}</p>
                </div>
              )}

              {/* Last Payload */}
              <div className="mb-6">
                <button
                  onClick={() => setShowPayload(!showPayload)}
                  className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2"
                >
                  <span>{showPayload ? "▼" : "▶"}</span>
                  Last Payload Sent
                </button>
                {showPayload && eventStatus.lastPayload && (
                  <pre className="bg-gray-100 p-4 rounded overflow-auto text-sm border border-gray-300">
                    {JSON.stringify(eventStatus.lastPayload, null, 2)}
                  </pre>
                )}
              </div>

              {/* Last Response */}
              {eventStatus.lastResponse && (
                <div>
                  <p className="text-lg font-semibold text-gray-900 mb-3">
                    Last Response
                  </p>
                  <pre className="bg-gray-100 p-4 rounded overflow-auto text-sm border border-gray-300">
                    {JSON.stringify(eventStatus.lastResponse, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
