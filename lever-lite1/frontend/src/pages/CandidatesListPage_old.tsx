import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { candidatesAPI } from "../api";
import { Candidate } from "../types";
import { AddCandidateModal } from "../components/AddCandidateModal";

type TabType = "all" | "leads" | "applicants" | "interview";
type MainTabType = "Lead" | "Applicant" | "Interview";
type InterviewSubStageType = "All Interview" | "Recruiter Screen" | "HM Screen" | "On-site Interview" | "Panel Interview" | "Reference Check" | "Offer" | "Background Check" | "Hired";

interface JobCategory {
  name: string;
  count: number;
  expanded: boolean;
  jobs?: { name: string; count: number; selected: boolean }[];
}

export const CandidatesListPage: React.FC = () => {
  const navigate = useNavigate();
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeTab, setActiveTab] = useState<TabType>("all");
  const [selectedCandidates, setSelectedCandidates] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchCandidates();
  }, []);

  const fetchCandidates = async () => {
    try {
      setLoading(true);
      const response = await candidatesAPI.getAll();
      setCandidates(response.data);
      setError("");
    } catch (err: any) {
      setError("Failed to load candidates");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddCandidate = async (
    candidateData: Omit<Candidate, "id" | "status">
  ) => {
    try {
      setIsSubmitting(true);
      setError("");
      const response = await candidatesAPI.create(candidateData);
      setCandidates([...candidates, response.data.candidate]);
      setIsAddModalOpen(false);
    } catch (err: any) {
      setError("Failed to create candidate");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMoveCandidate = async (
    candidateId: string,
    newStatus: "Applicant" | "Interview" | "Hired"
  ) => {
    try {
      setError("");
      const response = await candidatesAPI.update(candidateId, { status: newStatus });
      // Update candidate status
      setCandidates(
        candidates.map((c) =>
          c.id === candidateId ? response.data.candidate : c
        )
      );
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to update candidate";
      setError(errorMsg);
      console.error(err);
    }
  };

  const handleMarkAsHired = async (candidateId: string) => {
    try {
      setError("");
      const response = await candidatesAPI.markAsHired(candidateId);
      // Update candidate status
      setCandidates(
        candidates.map((c) =>
          c.id === candidateId ? response.data.candidate : c
        )
      );
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        "Failed to mark candidate as hired";
      setError(errorMsg);
      console.error(err);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("username");
    window.location.href = "/";
  };

  const handleSelectCandidate = (candidateId: string) => {
    const newSelected = new Set(selectedCandidates);
    if (newSelected.has(candidateId)) {
      newSelected.delete(candidateId);
    } else {
      newSelected.add(candidateId);
    }
    setSelectedCandidates(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedCandidates.size === filteredCandidates.length) {
      setSelectedCandidates(new Set());
    } else {
      setSelectedCandidates(new Set(filteredCandidates.map((c) => c.id)));
    }
  };

  const leads = candidates.filter((c) => c.status === "Draft");
  const applicants = candidates.filter((c) => c.status === "Applicant");
  const interview = candidates.filter((c) => c.status === "Interview");
  const offer = candidates.filter((c) => c.status === "Offer");
  const referenceCheck = candidates.filter((c) => c.status === "ReferenceCheck");
  const backgroundCheck = candidates.filter((c) => c.status === "BackgroundCheck");
  const hired = candidates.filter((c) => c.status === "Hired");
  const rejected = candidates.filter((c) => c.status === "Rejected");

  // Get filtered candidates based on active tab
  const getFilteredCandidates = () => {
    switch (activeTab) {
      case "leads":
        return leads;
      case "applicants":
        return applicants;
      case "interview":
        return interview;
      case "all":
      default:
        return candidates;
    }
  };

  const filteredCandidates = getFilteredCandidates();

  // Get action button for each candidate
  const getActionButton = (candidate: Candidate) => {
    if (candidate.status === "Draft") {
      return (
        <button
          onClick={() => handleMoveCandidate(candidate.id, "Applicant")}
          className="text-xs bg-blue-600 text-white px-3 py-1 rounded hover:bg-blue-700 transition-colors font-medium"
        >
          Move to Applicants
        </button>
      );
    } else if (candidate.status === "Applicant") {
      return (
        <button
          onClick={() => handleMoveCandidate(candidate.id, "Interview")}
          className="text-xs bg-purple-600 text-white px-3 py-1 rounded hover:bg-purple-700 transition-colors font-medium"
        >
          Move to Interview
        </button>
      );
    } else if (candidate.status === "Interview") {
      return (
        <button
          onClick={() => handleMarkAsHired(candidate.id)}
          className="text-xs bg-green-600 text-white px-3 py-1 rounded hover:bg-green-700 transition-colors font-medium"
        >
          Mark as Hired
        </button>
      );
    } else if (candidate.status === "Hired") {
      return (
        <span className="text-xs text-green-600 font-medium">✓ Hired</span>
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 p-8 flex items-center justify-center">
        <p className="text-lg text-gray-600">Loading candidates...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Left Sidebar */}
      <aside className="w-80 bg-white border-r border-gray-200 overflow-y-auto">
        <div className="p-6">
          <div className="mb-6">
            <div className="flex items-center gap-2 mb-4">
              <input
                type="text"
                placeholder="Search jobs"
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button className="text-gray-400 hover:text-gray-600">⇅</button>
            </div>
          </div>

          {/* My open jobs section */}
          <div className="mb-6">
            <button className="flex items-center justify-between w-full mb-4">
              <span className="text-sm font-semibold text-gray-900">My open jobs</span>
              <span className="text-gray-400">▼</span>
            </button>

            {/* Job Categories */}
            <div className="space-y-4">
              {/* General opportunities */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">General opportunities</span>
                  <span className="text-xs text-gray-500">0</span>
                </button>
              </div>

              {/* Account Executive */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">Account Executive</span>
                  <span className="text-xs text-gray-400">▼</span>
                </button>
              </div>

              {/* Account Management */}
              <div>
                <button className="flex items-center justify-between w-full text-sm mb-2">
                  <span className="text-gray-700">Account Management</span>
                  <span className="text-xs text-gray-400">▲</span>
                </button>
                <button className="w-full text-left text-blue-600 hover:text-blue-700 text-xs mb-2">
                  Select all
                </button>
                <div className="space-y-2 ml-4 mb-4">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="account-manager" className="w-4 h-4" />
                    <label htmlFor="account-manager" className="text-sm text-gray-700">
                      Account Manager
                    </label>
                    <span className="text-xs text-gray-500 ml-auto">9</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="senior-account" className="w-4 h-4" />
                    <label htmlFor="senior-account" className="text-sm text-gray-700">
                      Senior Account Manager
                    </label>
                    <span className="text-xs text-gray-500 ml-auto">16</span>
                  </div>
                </div>
              </div>

              {/* Accounting */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">Accounting</span>
                  <span className="text-xs text-gray-400">▼</span>
                </button>
              </div>

              {/* Customer Education */}
              <div>
                <button className="flex items-center justify-between w-full text-sm mb-2">
                  <span className="text-gray-700">Customer Education</span>
                  <span className="text-xs text-gray-400">▲</span>
                </button>
                <button className="w-full text-left text-blue-600 hover:text-blue-700 text-xs mb-2">
                  Select all
                </button>
                <div className="space-y-2 ml-4 mb-4">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="instructional" className="w-4 h-4" />
                    <label htmlFor="instructional" className="text-sm text-gray-700">
                      Instructional Designer
                    </label>
                    <span className="text-xs text-gray-500 ml-auto">5</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" id="learning" className="w-4 h-4" />
                    <label htmlFor="learning" className="text-sm text-gray-700">
                      Learning Experience Designer
                    </label>
                    <span className="text-xs text-gray-500 ml-auto">3</span>
                  </div>
                </div>
              </div>

              {/* Product Marketing */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">Product Marketing</span>
                  <span className="text-xs text-gray-400">▼</span>
                </button>
              </div>

              {/* Professional Services */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">Professional Services</span>
                  <span className="text-xs text-gray-400">▼</span>
                </button>
              </div>

              {/* Project Management */}
              <div>
                <button className="flex items-center justify-between w-full text-sm">
                  <span className="text-gray-700">Project Management</span>
                  <span className="text-xs text-gray-400">▼</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow border-b border-gray-200">
          <div className="px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-4">
              <h1 className="text-2xl font-bold text-gray-900">Candidates</h1>
              <nav className="flex gap-6 border-l border-gray-200 pl-6">
                <a
                  href="#"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Jobs
                </a>
                <a
                  href="#"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Interviews
                </a>
                <a
                  href="#"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Referrals
                </a>
                <a
                  href="#"
                  className="text-sm font-medium text-gray-600 hover:text-gray-900"
                >
                  Visual Insights
                </a>
              </nav>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={() => setIsAddModalOpen(true)}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                + ADD CANDIDATE
              </button>
              <button
                onClick={handleLogout}
                className="text-gray-600 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 px-6 py-8 overflow-y-auto">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
              {error}
            </div>
          )}

          {/* Candidates Container */}
          <div className="bg-white rounded-lg shadow mb-8">
            {/* All Candidates Header with Dropdown */}
            <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-bold text-gray-900">All candidates</h2>
                <button className="text-gray-400 hover:text-gray-600">▼</button>
              </div>
              <div className="flex items-center gap-2">
                <button className="text-gray-600 hover:text-gray-900 text-sm">📌 Archive</button>
                <button className="text-gray-600 hover:text-gray-900 text-sm">📋 Recommendations</button>
              </div>
            </div>

            {/* Pipeline Stages Row */}
            <div className="border-b border-gray-200">
              <div className="grid grid-cols-8 divide-x divide-gray-200">
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{leads.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Lead</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{applicants.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Applicant</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{interview.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Interview</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{offer.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Offer</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{referenceCheck.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Reference Check</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{backgroundCheck.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Background Check</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-900">{hired.length}</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1 uppercase">Hired</div>
                </div>
                <div className="p-4 text-center">
                  <div className="text-2xl font-bold text-gray-400">{rejected.length}</div>
                  <div className="text-xs font-semibold text-gray-400 mt-1 uppercase">Rejected</div>
                </div>
              </div>
            </div>

            {/* Detailed Pipeline Stages with Sub-stages */}
            <div className="border-b border-gray-200">
              <div className="grid grid-cols-8 divide-x divide-gray-200">
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">32</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">RECRUITER SCREEN</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">47</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">HM SCREEN</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">81</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">ON-SITE INTERVIEW</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">11</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">PANEL INTERVIEW</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">58</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">REFERENCE CHECK</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">76</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">OFFER</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-900">32</div>
                  <div className="text-xs font-semibold text-gray-600 mt-1">BACKGROUND CHECK</div>
                </div>
                <div className="p-4 text-center border-b border-gray-200">
                  <div className="text-2xl font-bold text-gray-400">51</div>
                  <div className="text-xs font-semibold text-gray-400 mt-1">HIRED</div>
                </div>
              </div>
            </div>

            {/* Bulk Action Toolbar */}
            <div className="border-b border-gray-200 px-6 py-3 flex items-center gap-4 bg-gray-50">
              <input
                type="checkbox"
                checked={selectedCandidates.size === filteredCandidates.length && filteredCandidates.length > 0}
                onChange={handleSelectAll}
                className="w-5 h-5 cursor-pointer"
              />
              <button className="text-gray-600 hover:text-gray-900">▼</button>
              <span className="text-sm font-medium text-gray-700">
                {selectedCandidates.size} selected
              </span>
              <div className="flex-1 flex items-center gap-3 ml-4">
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>📊</span> STAGE
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>📦</span> ARCHIVE
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>🏷️</span> TAG
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>📤</span> SHARE
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>✉️</span> EMAIL
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>🔀</span> MERGE
                </button>
                <button className="flex items-center gap-2 px-3 py-1 text-sm font-medium text-gray-700 hover:bg-gray-200 rounded transition-colors">
                  <span>😴</span> SNOOZE
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-gray-200 px-6">
              <button
                onClick={() => setActiveTab("all")}
                className={`px-4 py-3 text-sm font-semibold transition-colors ${
                  activeTab === "all"
                    ? "text-gray-900 border-b-2 border-blue-600"
                    : "text-gray-600 hover:text-gray-900 border-b-2 border-transparent"
                }`}
              >
                All candidates
              </button>
              <button
                onClick={() => setActiveTab("leads")}
                className={`px-4 py-3 text-sm font-semibold transition-colors ${
                  activeTab === "leads"
                    ? "text-gray-900 border-b-2 border-blue-600"
                    : "text-gray-600 hover:text-gray-900 border-b-2 border-transparent"
                }`}
              >
                Leads
              </button>
              <button
                onClick={() => setActiveTab("applicants")}
                className={`px-4 py-3 text-sm font-semibold transition-colors ${
                  activeTab === "applicants"
                    ? "text-gray-900 border-b-2 border-blue-600"
                    : "text-gray-600 hover:text-gray-900 border-b-2 border-transparent"
                }`}
              >
                Applicants
              </button>
              <button
                onClick={() => setActiveTab("interview")}
                className={`px-4 py-3 text-sm font-semibold transition-colors ${
                  activeTab === "interview"
                    ? "text-gray-900 border-b-2 border-blue-600"
                    : "text-gray-600 hover:text-gray-900 border-b-2 border-transparent"
                }`}
              >
                Interview
              </button>
            </div>

            {/* Candidates Table View */}
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      <input
                        type="checkbox"
                        checked={selectedCandidates.size === filteredCandidates.length && filteredCandidates.length > 0}
                        onChange={handleSelectAll}
                        className="w-4 h-4 cursor-pointer"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Job Title
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Location
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Stage
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredCandidates.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8 text-center">
                        <p className="text-gray-600">
                          {activeTab === "all"
                            ? "No candidates available"
                            : `No ${activeTab} available`}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredCandidates.map((candidate) => (
                      <tr key={candidate.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <input
                            type="checkbox"
                            checked={selectedCandidates.has(candidate.id)}
                            onChange={() => handleSelectCandidate(candidate.id)}
                            className="w-4 h-4 cursor-pointer"
                          />
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-medium text-gray-900">
                            {candidate.firstName} {candidate.lastName}
                          </div>
                          <div className="text-sm text-gray-600">
                            {candidate.workEmail}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900">
                          {candidate.jobTitle}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">
                          {candidate.location}
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              candidate.status === "Hired"
                                ? "bg-green-100 text-green-800"
                                : candidate.status === "Rejected"
                                ? "bg-red-100 text-red-800"
                                : candidate.status === "Interview"
                                ? "bg-blue-100 text-blue-800"
                                : candidate.status === "Applicant"
                                ? "bg-yellow-100 text-yellow-800"
                                : "bg-gray-100 text-gray-800"
                            }`}
                          >
                            {candidate.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">{getActionButton(candidate)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>

      {/* Add Candidate Modal */}
      <AddCandidateModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onSubmit={handleAddCandidate}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};
