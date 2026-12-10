// src/components/steps/D5CorrectiveActions.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import { ClipboardCheck, Camera, FileText, Info, X, PlusCircle } from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D5CorrectiveActions({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;

  const predefinedActions = [
    "Hiring additional staff to reduce workload and improve safety and quality standards.",
    "Introducing read-do and do-confirm pre-surgery checklists to ensure safety protocols are followed.",
    "Imposing stricter penalties to staff committing documentation errors.",
    "Assigning staff to monitor IV line errors and conduct monthly huddles for vigilance."
  ];

  const [formData, setFormData] = useState({
    actions: [],
    customActionInput: "",
    photosReports: [],
  });

  const [jsonId, setJsonId] = useState(null);

  // ---------------- Load existing D5 data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d5Data = eventData.content?.d5?.[0] || {};
            setFormData((prev) => ({ ...prev, ...d5Data }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem("d5-new-event");
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D5 data:", err);
      }
    };
    fetchData();
  }, [eventId]);

  // ---------------- Update parent preview ----------------
  useEffect(() => {
    updateParent && updateParent([formData]);
  }, [formData]);

  // ---------------- Handlers ----------------
  const toggleAction = (action) => {
    const exists = formData.actions.includes(action);
    setFormData({
      ...formData,
      actions: exists
        ? formData.actions.filter((a) => a !== action)
        : [...formData.actions, action],
    });
  };

  const addCustomAction = () => {
    const action = formData.customActionInput.trim();
    if (!action) return;
    if (!formData.actions.includes(action)) {
      setFormData({
        ...formData,
        actions: [...formData.actions, action],
        customActionInput: "",
      });
    }
  };

  const removeAction = (action) => {
    setFormData({
      ...formData,
      actions: formData.actions.filter((a) => a !== action),
    });
  };

  const handleFileUpload = (e) => {
    const files = Array.from(e.target.files);
    const newFiles = files.map((file) => ({
      name: file.name,
      url: URL.createObjectURL(file),
      type: file.type,
    }));
    setFormData({ ...formData, photosReports: [...formData.photosReports, ...newFiles] });
  };

  const removeFile = (index) => {
    const updatedFiles = [...formData.photosReports];
    updatedFiles.splice(index, 1);
    setFormData({ ...formData, photosReports: updatedFiles });
  };

  const handleSave = async () => {
    try {
      const payload = {
        id: jsonId,
        content: { d5: [formData] },
      };

      let res;
      if (jsonId) {
        res = await axios.put(`${API_URL}/${jsonId}`, payload);
      } else {
        res = await axios.post(API_URL, payload);
      }

      if (res.data.success) {
        setJsonId(res.data.data.id);
        localStorage.removeItem("d5-new-event");
        alert("✅ D5 Corrective Actions saved successfully!");
      }
    } catch (err) {
      console.error("Error saving D5 form:", err);
      alert("Failed to save D5 form. Check console for details.");
    }
  };

  return (
    <div className="space-y-6 w-full max-w-5xl mx-auto">

      {/* Header */}
      <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-purple-500 rounded-t-2xl shadow-md">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <ClipboardCheck className="w-7 h-7 text-white" />
          D5 – Permanent Corrective Actions
        </h2>
      </div>

      <div className="bg-white p-6 rounded-b-2xl shadow-lg border border-gray-100 space-y-6">

        {/* Corrective Actions */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            Corrective Actions
            <Tippy content="Select predefined actions or add custom ones">
              <Info className="w-4 h-4 text-gray-400 cursor-pointer" />
            </Tippy>
          </label>

          {/* Predefined Actions */}
          <div className="mt-2 space-y-2">
            {predefinedActions.map((action, idx) => (
              <label key={idx} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={formData.actions.includes(action)}
                  onChange={() => toggleAction(action)}
                  className="w-4 h-4 text-indigo-600 border-gray-300 rounded focus:ring-indigo-500"
                />
                <span className="text-gray-700">{action}</span>
              </label>
            ))}
          </div>

          {/* Add Custom Action */}
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={formData.customActionInput}
              onChange={(e) => setFormData({ ...formData, customActionInput: e.target.value })}
              placeholder="Type custom corrective action"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 shadow-sm focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="button"
              onClick={addCustomAction}
              className="flex items-center gap-1 px-3 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
            >
              <PlusCircle size={18} /> Add
            </button>
          </div>

          {/* Display Added Actions as Cards */}
          {formData.actions.length > 0 && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {formData.actions.map((action, idx) => (
                <div
                  key={idx}
                  className="relative bg-gray-50 border border-gray-200 rounded-lg p-3 shadow-sm flex items-start justify-between"
                >
                  <span className="text-gray-800 text-sm">{action}</span>
                  <button
                    type="button"
                    onClick={() => removeAction(action)}
                    className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                  >
                    <X size={16} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Attach Photos / Reports */}
        <div>
          <label className="font-semibold text-gray-800 flex items-center gap-2">
            <Camera className="w-5 h-5 text-indigo-600" />
            Attach Photos or Reports
          </label>
          <input
            type="file"
            multiple
            accept="image/*,application/pdf"
            onChange={handleFileUpload}
            className="mt-2"
          />
          {formData.photosReports.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-3">
              {formData.photosReports.map((file, index) => (
                <div
                  key={index}
                  className="relative w-24 h-24 rounded-lg overflow-hidden shadow border flex items-center justify-center bg-gray-50"
                >
                  {file.type.startsWith("image") ? (
                    <img src={file.url} alt={file.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="flex flex-col items-center justify-center text-gray-600 text-xs p-1 text-center">
                      <FileText size={24} />
                      {file.name}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    className="absolute top-1 right-1 bg-white rounded-full p-1 shadow hover:bg-red-100"
                  >
                    <X size={16} className="text-red-500" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D5
        </button>
      </div>
    </div>
  );
}
