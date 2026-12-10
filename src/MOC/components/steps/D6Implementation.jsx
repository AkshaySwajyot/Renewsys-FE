// src/components/steps/D6Implementation.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { CalendarDays, Info } from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D6Implementation({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;

  // Default date/time in YYYY-MM-DDTHH:MM
  const defaultDateTime = new Date().toISOString().slice(0, 16);

  const [formData, setFormData] = useState({
    implementationDate: defaultDateTime,
    communicatedToStakeholders: "Yes",
    notes: "",
  });

  const [jsonId, setJsonId] = useState(null);

  // ---------------- Load existing D6 data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d6Data = eventData.content?.d6?.[0] || {};
            setFormData((prev) => ({ ...prev, ...d6Data }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem("d6-new-event");
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D6 data:", err);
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

  const handleSave = async () => {
    try {
      const payload = {
        id: jsonId,
        content: { d6: [formData] },
      };

      let res;
      if (jsonId) {
        res = await axios.put(`${API_URL}/${jsonId}`, payload);
      } else {
        res = await axios.post(API_URL, payload);
      }

      if (res.data.success) {
        setJsonId(res.data.data.id);
        localStorage.removeItem("d6-new-event");
        alert("✅ D6 Implementation & Communication saved successfully!");
      }
    } catch (err) {
      console.error("Error saving D6 form:", err);
      alert("Failed to save D6 form. Check console for details.");
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto">

      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <CalendarDays className="w-7 h-7 text-white" />
          D6 – Implementation & Communication
        </h2>
      </div>

      {/* Form Fields */}
      <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">

        {/* Implementation Date & Time */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Implementation Date & Time
            <Tippy content="Select the exact date and time when corrective actions were implemented">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <input
            type="datetime-local"
            name="implementationDate"
            value={formData.implementationDate}
            onChange={handleChange}
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Communicated to Stakeholders */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Communicated to all stakeholders?
          </label>
          <div className="mt-2 flex items-center gap-6">
            {["Yes", "No"].map((option) => (
              <label key={option} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="communicatedToStakeholders"
                  value={option}
                  checked={formData.communicatedToStakeholders === option}
                  onChange={handleChange}
                  className="accent-indigo-600"
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Notes / Comments
            <Tippy content="Any additional remarks or observations">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleChange}
            rows="3"
            placeholder="Add any relevant notes..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D6
        </button>
      </div>
    </div>
  );
}
