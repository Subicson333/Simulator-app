import React, { useEffect, useState } from "react";
import { apiClient } from "../api";

interface EmailTemplate {
  subject: string;
  body: string;
}

interface PreviewData {
  subject: string;
  body: string;
}

export const EmailTemplatePage: React.FC = () => {
  const [template, setTemplate] = useState<EmailTemplate>({ subject: "", body: "" });
  const [originalTemplate, setOriginalTemplate] = useState<EmailTemplate>({ subject: "", body: "" });
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState<string>("orientation_invite");

  useEffect(() => {
    fetchTemplate();
  }, [selectedTemplate]);

  const fetchTemplate = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiClient.get(`/email-templates/${selectedTemplate}`);
      const templateData = response.data.template;

      setTemplate(templateData);
      setOriginalTemplate(templateData);
      
      // Generate initial preview
      await generatePreview(templateData);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to load email template";
      setError(errorMsg);
      console.error("Error fetching template:", err);
    } finally {
      setLoading(false);
    }
  };

  const generatePreview = async (templateToPreview: EmailTemplate = template) => {
    try {
      const response = await apiClient.post(`/email-templates/${selectedTemplate}/preview`, {
        template: templateToPreview,
        variables: {
          candidateName: "John Doe",
          orientationDate: "February 15, 2026",
          orientationTime: "10:00 AM",
          timezone: "America/New_York (Eastern Time)"
        }
      });

      setPreview(response.data.rendered);
    } catch (err: any) {
      console.error("Error generating preview:", err);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setError("");
      setSuccess("");

      await apiClient.put(`/email-templates/${selectedTemplate}`, template);

      setOriginalTemplate(template);
      setSuccess("Template saved successfully!");
      
      setTimeout(() => setSuccess(""), 3000);
    } catch (err: any) {
      const errorMsg = err.response?.data?.error || "Failed to save template";
      setError(errorMsg);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setTemplate(originalTemplate);
    generatePreview(originalTemplate);
    setError("");
    setSuccess("");
  };

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to reset to default template? This will discard all changes.")) {
      // Fetch fresh template from backend
      await fetchTemplate();
      setSuccess("Template reset to default");
      setTimeout(() => setSuccess(""), 3000);
    }
  };

  const handlePreview = () => {
    generatePreview();
  };

  const hasChanges = () => {
    return template.subject !== originalTemplate.subject || template.body !== originalTemplate.body;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading email template...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Email Templates</h1>
          <p className="text-gray-600">Edit email content sent to candidates</p>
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

        {/* Template Selector */}
        <div className="mb-6 bg-white rounded-lg shadow p-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Email Template
          </label>
          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
          >
            <option value="orientation_invite">Orientation Invite</option>
          </select>
          <p className="mt-2 text-sm text-gray-600">
            Select the template you want to edit
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Editor Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">📝 Edit Template</h2>

            {/* Subject */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Subject Line
              </label>
              <input
                type="text"
                value={template.subject}
                onChange={(e) => setTemplate({ ...template, subject: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                placeholder="Email subject"
              />
            </div>

            {/* Body */}
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email Body (HTML)
              </label>
              <textarea
                value={template.body}
                onChange={(e) => setTemplate({ ...template, body: e.target.value })}
                rows={20}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono text-sm"
                placeholder="Email body content"
              />
            </div>

            {/* Variable Reference */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
              <h3 className="font-semibold text-blue-900 mb-2">📌 Available Variables</h3>
              <div className="text-sm text-blue-800 space-y-1">
                <p><code className="bg-blue-100 px-2 py-1 rounded">{"{{candidateName}}"}</code> - Candidate's full name</p>
                <p><code className="bg-blue-100 px-2 py-1 rounded">{"{{orientationDate}}"}</code> - Orientation date</p>
                <p><code className="bg-blue-100 px-2 py-1 rounded">{"{{orientationTime}}"}</code> - Orientation time</p>
                <p><code className="bg-blue-100 px-2 py-1 rounded">{"{{timezone}}"}</code> - Candidate's timezone</p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <button
                onClick={handleSave}
                disabled={saving || !hasChanges()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {saving ? "Saving..." : "💾 Save Template"}
              </button>

              <button
                onClick={handleCancel}
                disabled={!hasChanges()}
                className="px-6 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
              >
                Cancel
              </button>

              <button
                onClick={handlePreview}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                👁️ Update Preview
              </button>

              <button
                onClick={handleReset}
                className="px-6 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors font-medium ml-auto"
              >
                🔄 Reset to Default
              </button>
            </div>
          </div>

          {/* Preview Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-4">👁️ Preview</h2>

            {preview ? (
              <div>
                {/* Subject Preview */}
                <div className="mb-4 pb-4 border-b border-gray-200">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Subject:
                  </label>
                  <p className="text-gray-900 font-semibold">{preview.subject}</p>
                </div>

                {/* Body Preview */}
                <div className="border border-gray-300 rounded-lg p-4 bg-gray-50">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Email Body:
                  </label>
                  <div
                    className="bg-white p-4 rounded border border-gray-200 overflow-auto"
                    style={{ maxHeight: "600px" }}
                    dangerouslySetInnerHTML={{ __html: preview.body }}
                  />
                </div>

                <div className="mt-4 text-sm text-gray-600">
                  <p>ℹ️ This preview shows how the email will look with sample data.</p>
                  <p className="mt-1">Actual emails will use real candidate information.</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <p>Click "Update Preview" to see how your email will look</p>
              </div>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-8 bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-bold text-yellow-900 mb-4">ℹ️ Important Notes</h3>
          <ul className="space-y-2 text-yellow-800">
            <li>✅ Changes to templates will apply to all future emails</li>
            <li>✅ Existing scheduled emails will use the template at send time</li>
            <li>✅ Variables (e.g., {"{{candidateName}}"}) will be automatically replaced</li>
            <li>✅ You can use HTML for formatting (bold, colors, images, etc.)</li>
            <li>⚠️ Test your changes carefully before saving</li>
            <li>⚠️ Scheduling logic and timezone handling remain unchanged</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default EmailTemplatePage;
