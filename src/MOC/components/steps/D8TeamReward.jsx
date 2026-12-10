// src/components/steps/D8TeamReward.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { UserCheck, Camera, Info, X } from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D8TeamReward({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;

  const defaultDateTime = new Date().toISOString().slice(0, 16);

  const [formData, setFormData] = useState({
    rewardDescription: "",
    additionalRecommendations: "",
    teamLeaderName: "",
    signatureFile: null,
    signatureDate: defaultDateTime,
    attachments: [],
  });

  const [jsonId, setJsonId] = useState(null);

  // ---------------- Load existing D8 data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d8Data = eventData.content?.d8?.[0] || {};
            setFormData((prev) => ({ ...prev, ...d8Data }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem("d8-new-event");
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D8 data:", err);
      }
    };
    fetchData();
  }, [eventId]);

  // ---------------- Update parent preview ----------------
  useEffect(() => {
    updateParent && updateParent([formData]);
  }, [formData]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleFileUpload = (e, field) => {
    if (field === "signatureFile") {
      setFormData({ ...formData, signatureFile: e.target.files[0] });
    } else if (field === "attachments") {
      const files = Array.from(e.target.files).map((file) => ({
        name: file.name,
        url: URL.createObjectURL(file),
      }));
      setFormData({ ...formData, attachments: [...formData.attachments, ...files] });
    }
  };

  const removeAttachment = (index) => {
    const updated = [...formData.attachments];
    updated.splice(index, 1);
    setFormData({ ...formData, attachments: updated });
  };

  // ---------------- Save to backend ----------------
  const handleSave = async () => {
    try {
      const payload = {
        id: jsonId,
        content: { d8: [formData] },
      };

      let res;
      if (jsonId) {
        res = await axios.put(`${API_URL}/${jsonId}`, payload);
      } else {
        res = await axios.post(API_URL, payload);
      }

      if (res.data.success) {
        setJsonId(res.data.data.id);
        localStorage.removeItem("d8-new-event");
        alert("✅ D8 Team Reward saved successfully!");
      }
    } catch (err) {
      console.error("Error saving D8 form:", err);
      alert("Failed to save D8 form. Check console for details.");
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto">

      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <UserCheck className="w-7 h-7 text-white" />
          D8 – Team Reward & Completion
        </h2>
      </div>

      {/* Form Fields */}
      <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">

        {/* Reward Description */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Reward Description
            <Tippy content="Describe how the team can be rewarded">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <textarea
            name="rewardDescription"
            value={formData.rewardDescription}
            onChange={handleChange}
            rows="3"
            placeholder="Enter reward description..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Additional Recommendations */}
        <div>
          <label className="font-semibold text-gray-800">Additional Recommendations</label>
          <textarea
            name="additionalRecommendations"
            value={formData.additionalRecommendations}
            onChange={handleChange}
            rows="3"
            placeholder="Enter any additional recommendations..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Attach Photos / Reports */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            Attach Photos / Reports
          </label>
          <input
            type="file"
            multiple
            onChange={(e) => handleFileUpload(e, "attachments")}
            className="mt-2"
          />
          {formData.attachments.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {formData.attachments.map((file, index) => (
                <div key={index} className="relative w-24 h-24 rounded-lg overflow-hidden shadow border flex items-center justify-center bg-gray-50">
                  {file.url.match(/\.(jpeg|jpg|png|gif)$/) ? (
                    <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-sm text-gray-600 text-center">{file.name}</span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeAttachment(index)}
                    className="absolute top-1 right-1 bg-white rounded-full p-1 shadow hover:bg-red-100"
                  >
                    <X size={16} className="text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Team Leader Name */}
        <div>
          <label className="font-semibold text-gray-800">Full Name of 8D Team Leader</label>
          <input
            type="text"
            name="teamLeaderName"
            value={formData.teamLeaderName}
            onChange={handleChange}
            placeholder="Enter team leader name..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Signature */}
        <div>
          <label className="font-semibold text-gray-800">Signature</label>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => handleFileUpload(e, "signatureFile")}
            className="mt-2"
          />
          {formData.signatureFile && (
            <img
              src={URL.createObjectURL(formData.signatureFile)}
              alt="signature"
              className="mt-2 border rounded w-48 h-24 object-contain"
            />
          )}
        </div>

        {/* Signature Date */}
        <div>
          <label className="font-semibold text-gray-800">Date & Time</label>
          <input
            type="datetime-local"
            name="signatureDate"
            value={formData.signatureDate}
            onChange={handleChange}
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D8
        </button>

      </div>
    </div>
  );
}
