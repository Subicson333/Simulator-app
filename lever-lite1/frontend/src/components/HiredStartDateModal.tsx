// Lever Lite Frontend - Real-Time Start Date Modal
// File: frontend/src/components/HiredStartDateModal.tsx

import React, { useState } from "react";

interface HiredStartDateModalProps {
  isOpen: boolean;
  candidateName: string;
  onConfirm: (startDate: string) => void;
  onCancel: () => void;
}

export const HiredStartDateModal: React.FC<HiredStartDateModalProps> = ({
  isOpen,
  candidateName,
  onConfirm,
  onCancel,
}) => {
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [error, setError] = useState<string>("");

  // Generate minimum date (today + 1 day)
  const getMinDate = (): string => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const date = e.target.value;
    setSelectedDate(date);
    setError("");
  };

  const handleDoneClick = () => {
    if (!selectedDate) {
      setError("Please select a start date");
      return;
    }

    const selected = new Date(selectedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (selected <= today) {
      setError("Start date must be in the future");
      return;
    }

    // Show confirmation dialog
    setShowConfirmation(true);
  };

  const handleConfirmation = (confirmed: boolean) => {
    if (confirmed) {
      onConfirm(selectedDate);
      setSelectedDate("");
      setShowConfirmation(false);
    } else {
      setShowConfirmation(false);
    }
  };

  if (!isOpen) return null;

  if (showConfirmation) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-lg shadow-xl p-6 w-96">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            Confirm Start Date
          </h2>
          <div className="mb-6 p-3 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Candidate</p>
            <p className="text-base font-semibold text-gray-900">{candidateName}</p>
            <p className="text-sm text-gray-600 mt-3 mb-1">Start Date</p>
            <p className="text-base font-semibold text-blue-600">{new Date(selectedDate).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          </div>
          <div className="flex gap-3 justify-end">
            <button
              onClick={() => handleConfirmation(false)}
              className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300 transition text-sm font-medium"
            >
              Cancel
            </button>
            <button
              onClick={() => handleConfirmation(true)}
              className="px-4 py-2 text-white bg-green-600 rounded hover:bg-green-700 transition text-sm font-medium"
            >
              Confirm
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl p-6 w-96">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            Joining Date
          </h2>
          <button
            onClick={onCancel}
            className="text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        </div>

        <div className="mb-4">
          <p className="text-sm text-gray-600 mb-4">
            Select <strong>{candidateName}</strong>'s joining date
          </p>
          
          <input
            type="date"
            min={getMinDate()}
            value={selectedDate}
            onChange={handleDateChange}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
          />
          {error && (
            <p className="text-sm text-red-600 mt-2">
              {error}
            </p>
          )}
        </div>

        <div className="flex gap-3 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-gray-700 bg-gray-200 rounded hover:bg-gray-300 transition text-sm font-medium"
          >
            Cancel
          </button>
          <button
            onClick={handleDoneClick}
            disabled={!selectedDate}
            className="px-4 py-2 text-white bg-green-600 rounded hover:bg-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
};
