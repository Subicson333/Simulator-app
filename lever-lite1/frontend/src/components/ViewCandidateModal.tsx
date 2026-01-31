import React, { useState, useEffect } from "react";
import { Candidate } from "../types";

interface ViewCandidateModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidate: Candidate | null;
  onUpdate: (updatedCandidate: Candidate) => void;
}

export const ViewCandidateModal: React.FC<ViewCandidateModalProps> = ({
  isOpen,
  onClose,
  candidate,
  onUpdate,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<Candidate | null>(null);

  useEffect(() => {
    if (candidate) {
      setFormData({ ...candidate });
    }
    setIsEditing(false);
  }, [candidate]);

  if (!isOpen || !candidate || !formData) return null;

  const handleChange = (
    field: keyof Candidate,
    value: string | boolean | string[]
  ) => {
    if (!formData) return;
    setFormData({ ...formData, [field]: value });
  };

  const handleAccessProfileChange = (profile: string) => {
    if (!formData) return;
    const currentProfiles = formData.accessProfile || [];
    const newProfiles = currentProfiles.includes(profile)
      ? currentProfiles.filter((p) => p !== profile)
      : [...currentProfiles, profile];
    setFormData({ ...formData, accessProfile: newProfiles });
  };

  const handleSubmit = () => {
    if (formData) {
      onUpdate(formData);
      setIsEditing(false);
      onClose();
    }
  };

  const accessOptions = ["M365", "VPN", "GitHub", "Jira"];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">
            {formData.firstName} {formData.lastName}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 text-2xl font-semibold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-6">
          {/* Candidate Information */}
          <div className="bg-gray-50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Candidate Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  First Name
                </label>
                <input
                  type="text"
                  value={formData.firstName}
                  onChange={(e) => handleChange("firstName", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Last Name
                </label>
                <input
                  type="text"
                  value={formData.lastName}
                  onChange={(e) => handleChange("lastName", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Work Email
                </label>
                <input
                  type="email"
                  value={formData.workEmail}
                  onChange={(e) => handleChange("workEmail", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Personal Email
                </label>
                <input
                  type="email"
                  value={formData.personalEmail}
                  onChange={(e) => handleChange("personalEmail", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Location
                </label>
                <input
                  type="text"
                  value={formData.location}
                  onChange={(e) => handleChange("location", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => handleChange("startDate", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
            </div>
          </div>

          {/* Job Information */}
          <div className="bg-gray-50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Job Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Job Title
                </label>
                <input
                  type="text"
                  value={formData.jobTitle}
                  onChange={(e) => handleChange("jobTitle", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hiring Manager Email
                </label>
                <input
                  type="email"
                  value={formData.hiringManagerEmail}
                  onChange={(e) => handleChange("hiringManagerEmail", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cost Center
                </label>
                <input
                  type="text"
                  value={formData.costCenter}
                  onChange={(e) => handleChange("costCenter", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Hiring Team Email
                </label>
                <input
                  type="email"
                  value={formData.hiringTeamContact}
                  onChange={(e) => handleChange("hiringTeamContact", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                />
              </div>
            </div>
          </div>

          {/* IT Provisioning */}
          <div className="bg-gray-50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">IT Provisioning</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Laptop Needs
                </label>
                <select
                  value={formData.laptopNeeds}
                  onChange={(e) => handleChange("laptopNeeds", e.target.value)}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                >
                  <option value="">Select...</option>
                  <option value="Standard">Standard</option>
                  <option value="High Performance">High Performance</option>
                  <option value="None">None</option>
                </select>
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Access Profile
                </label>
                <div className="flex flex-wrap gap-2">
                  {accessOptions.map((option) => (
                    <label
                      key={option}
                      className={`inline-flex items-center px-3 py-1.5 rounded-md border text-sm font-medium transition-colors ${
                        isEditing
                          ? "cursor-pointer hover:bg-gray-100"
                          : "cursor-not-allowed opacity-75"
                      } ${
                        formData.accessProfile.includes(option)
                          ? "bg-blue-50 border-blue-500 text-blue-700"
                          : "bg-white border-gray-300 text-gray-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={formData.accessProfile.includes(option)}
                        onChange={() => handleAccessProfileChange(option)}
                        disabled={!isEditing}
                        className="sr-only"
                      />
                      {option}
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Compliance Information */}
          <div className="bg-gray-50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Citizenship Flag
                </label>
                <select
                  value={formData.citizenshipFlag}
                  onChange={(e) => handleChange("citizenshipFlag", e.target.value as "US" | "FN")}
                  disabled={!isEditing}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-600"
                >
                  <option value="US">US Citizen</option>
                  <option value="FN">Foreign National</option>
                </select>
              </div>
              <div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.itarRequired}
                    onChange={(e) => handleChange("itarRequired", e.target.checked)}
                    disabled={!isEditing}
                    className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500 disabled:opacity-50"
                  />
                  <span className="text-sm font-medium text-gray-700">ITAR Required</span>
                </label>
              </div>
            </div>
          </div>

          {/* Status Information */}
          <div className="bg-gray-50 rounded-lg p-5">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Status</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Status
                </label>
                <div className="px-3 py-2 bg-white border border-gray-300 rounded-md">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      formData.status === "Draft"
                        ? "bg-gray-100 text-gray-800"
                        : formData.status === "Applicant"
                        ? "bg-yellow-100 text-yellow-800"
                        : formData.status === "Interview"
                        ? "bg-blue-100 text-blue-800"
                        : formData.status === "Hired"
                        ? "bg-green-100 text-green-800"
                        : "bg-gray-100 text-gray-800"
                    }`}
                  >
                    {formData.status === "Draft" ? "Lead" : formData.status}
                  </span>
                </div>
              </div>
              {formData.stage && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Interview Stage
                  </label>
                  <div className="px-3 py-2 bg-white border border-gray-300 rounded-md">
                    <span className="text-sm text-gray-900">{formData.stage}</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          {!isEditing ? (
            <>
              <button
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Close
              </button>
              <button
                onClick={() => setIsEditing(true)}
                disabled={candidate?.status === "Hired"}
                className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                  candidate?.status === "Hired"
                    ? "text-gray-400 bg-gray-300 cursor-not-allowed"
                    : "text-white bg-blue-600 hover:bg-blue-700"
                }`}
              >
                Edit
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => {
                  setFormData({ ...candidate });
                  setIsEditing(false);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                className="px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-md hover:bg-green-700 transition-colors"
              >
                Submit
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
