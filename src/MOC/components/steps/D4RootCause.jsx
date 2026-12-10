// src/components/steps/D4RootCause.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { FileText, Camera, CheckCircle, Info, X } from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D4RootCause({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;

  const [formData, setFormData] = useState({
    rootCauseSummary: "",
    photos: [],
    businessProcessFlaws: "Yes",
    whyNotDetected: "",
  });
  const [jsonId, setJsonId] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  // ---------------- Load existing D4 data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d4Data = eventData.content?.d4?.[0] || {};
            setFormData((prev) => ({
              ...prev,
              ...d4Data,
              // optional: preserve caseId from D0 if needed
            }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem("d4-new-event");
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D4 data:", err);
      }
    };
    fetchData();
  }, [eventId]);

  // ---------------- Update parent preview ----------------
  useEffect(() => {
    updateParent && updateParent([formData]);
  }, [formData]);

  // ---------------- Handlers ----------------
  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files);
    const newPhotos = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setFormData({ ...formData, photos: [...formData.photos, ...newPhotos] });
  };

  const removePhoto = (index) => {
    const updatedPhotos = [...formData.photos];
    updatedPhotos.splice(index, 1);
    setFormData({ ...formData, photos: updatedPhotos });
  };

  // ---------------- Save to backend ----------------
  const handleSave = async () => {
    try {
      const payload = {
        id: jsonId,
        content: { d4: [formData] },
      };

      let res;
      if (jsonId) {
        res = await axios.put(`${API_URL}/${jsonId}`, payload);
      } else {
        res = await axios.post(API_URL, payload);
      }

      if (res.data.success) {
        setJsonId(res.data.data.id);
        setSubmitted(true);
        localStorage.removeItem("d4-new-event");
        alert("✅ D4 Root Cause saved successfully!");
      }
    } catch (err) {
      console.error("Error saving D4 form:", err);
      alert("Failed to save D4 form. Check console for details.");
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto">
      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <FileText className="w-7 h-7" />
          D4 – Root Cause Analysis
        </h2>
      </div>

      {/* Form Fields */}
      <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">
        {/* Root Cause Summary */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Root Cause Summary
            <Tippy content="Identify the main reason the problem occurred">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <textarea
            name="rootCauseSummary"
            value={formData.rootCauseSummary}
            onChange={handleChange}
            rows="3"
            placeholder="Describe the root cause..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Attach Photos */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            Attach Photos
          </label>
          <input
            type="file"
            multiple
            accept="image/*"
            onChange={handlePhotoUpload}
            className="mt-2"
          />
          {formData.photos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {formData.photos.map((photo, index) => (
                <div
                  key={index}
                  className="relative w-24 h-24 rounded-lg overflow-hidden shadow border"
                >
                  <img
                    src={photo.url}
                    alt={photo.name}
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    className="absolute top-1 right-1 bg-white rounded-full p-1 shadow hover:bg-red-100"
                  >
                    <X size={16} className="text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Business Process Flaws */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            <CheckCircle className="w-5 h-5 text-indigo-600" />
            Does the root cause reveal flaws in business processes?
          </label>
          <div className="mt-2 flex items-center gap-6">
            {["Yes", "No"].map((option) => (
              <label key={option} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="businessProcessFlaws"
                  value={option}
                  checked={formData.businessProcessFlaws === option}
                  onChange={handleChange}
                  className="accent-indigo-600"
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Why not detected */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Reason problem was not detected/resolved
          </label>
          <textarea
            name="whyNotDetected"
            value={formData.whyNotDetected}
            onChange={handleChange}
            rows="3"
            placeholder="Explain why the issue was not detected..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D4
        </button>
      </div>
    </div>
  );
}
