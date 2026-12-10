// src/components/steps/D7LessonsLearned.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { Lightbulb, Info } from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D7LessonsLearned({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;

  const [formData, setFormData] = useState({
    additionalMeasuresNeeded: "No",
    lessonsLearned: "",
    proceduresUpdated: "Yes",
  });

  const [jsonId, setJsonId] = useState(null);

  // ---------------- Load existing D7 data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d7Data = eventData.content?.d7?.[0] || {};
            setFormData((prev) => ({ ...prev, ...d7Data }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem("d7-new-event");
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D7 data:", err);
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
        content: { d7: [formData] },
      };

      let res;
      if (jsonId) {
        res = await axios.put(`${API_URL}/${jsonId}`, payload);
      } else {
        res = await axios.post(API_URL, payload);
      }

      if (res.data.success) {
        setJsonId(res.data.data.id);
        localStorage.removeItem("d7-new-event");
        alert("✅ D7 Lessons Learned saved successfully!");
      }
    } catch (err) {
      console.error("Error saving D7 form:", err);
      alert("Failed to save D7 form. Check console for details.");
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto">

      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <Lightbulb className="w-7 h-7 text-white" />
          D7 – Lessons Learned & Continuous Improvement
        </h2>
      </div>

      {/* Form Fields */}
      <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">

        {/* Additional Measures Needed */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Are additional measures needed to prevent similar problems?
            <Tippy content="Select Yes if further actions are needed, otherwise No">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <div className="mt-2 flex items-center gap-6">
            {["Yes", "No"].map((option) => (
              <label key={option} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="additionalMeasuresNeeded"
                  value={option}
                  checked={formData.additionalMeasuresNeeded === option}
                  onChange={handleChange}
                  className="accent-indigo-600"
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Lessons Learned */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Lessons Learned
            <Tippy content="Describe insights gained and improvements for future processes">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <textarea
            name="lessonsLearned"
            value={formData.lessonsLearned}
            onChange={handleChange}
            rows="4"
            placeholder="Sometimes simple protocols and SOPs are taken for granted..."
            className="mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Procedures Updated */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Were procedures and work instructions updated?
            <Tippy content="Select Yes if SOPs or procedures were revised">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>
          <div className="mt-2 flex items-center gap-6">
            {["Yes", "No"].map((option) => (
              <label key={option} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="proceduresUpdated"
                  value={option}
                  checked={formData.proceduresUpdated === option}
                  onChange={handleChange}
                  className="accent-indigo-600"
                />
                {option}
              </label>
            ))}
          </div>
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D7
        </button>
      </div>
    </div>
  );
}
