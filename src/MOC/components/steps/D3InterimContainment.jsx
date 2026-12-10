// src/components/steps/D3InterimContainment.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  ShieldCheck,
  ClipboardList,
  HelpCircle,
  Star,
  PlusCircle,
  Trash2,
  Edit3,
  Check,
  X,
  ListChecks,
} from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";

export default function D3InterimContainment({ eventId = null, updateParent }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;
  const LOCAL_STORAGE_KEY = eventId ? `d3-event-${eventId}` : "d3-new-event";

  const [formData, setFormData] = useState({
    caseId: "",
    problemStatement: "",
    hasContainment: "No",
    actions: [],
    effectiveness: 5,
  });

  const [newAction, setNewAction] = useState("");
  const [editingIndex, setEditingIndex] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [hoverValue, setHoverValue] = useState(null);
  const [jsonId, setJsonId] = useState(null);
  const [submitted, setSubmitted] = useState(false);

  // ---------------- Load existing data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const eventData = res.data.data;
            const d3Data = eventData.content?.d3?.[0] || formData;
            setFormData((prev) => ({
              ...prev,
              ...d3Data,
              caseId: eventData.content?.d0?.[0]?.eventNo || "",
              problemStatement: eventData.content?.d2?.[0]?.problemStatement || "",
            }));
            setJsonId(eventData.id);
          }
        } else {
          const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D3 data:", err);
      }
    };
    fetchData();
  }, [eventId]);

  // ---------------- Save to localStorage ----------------
  useEffect(() => {
    if (!submitted) localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(formData));
  }, [formData]);

  // ---------------- Handlers ----------------
  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const addAction = () => {
    if (newAction.trim() !== "") {
      setFormData((prev) => ({
        ...prev,
        actions: [...prev.actions, newAction.trim()],
      }));
      setNewAction("");
    }
  };

  const deleteAction = (index) => {
    setFormData((prev) => ({
      ...prev,
      actions: prev.actions.filter((_, i) => i !== index),
    }));
  };

  const startEdit = (index) => {
    setEditingIndex(index);
    setEditValue(formData.actions[index]);
  };

  const saveEdit = (index) => {
    const updated = [...formData.actions];
    updated[index] = editValue.trim();
    setFormData((prev) => ({ ...prev, actions: updated }));
    setEditingIndex(null);
    setEditValue("");
  };

  // ---------------- Star Rating ----------------
  const StarRating = ({ value, onChange }) => {
    const getColor = (i) => {
      const val = hoverValue !== null ? hoverValue : value;
      if (i <= val) {
        if (val <= 3) return "text-red-500";
        if (val <= 7) return "text-amber-400";
        return "text-green-500";
      }
      return "text-gray-300 hover:text-yellow-400";
    };

    const getLabel = (val) => {
      if (val <= 3) return "Low";
      if (val <= 7) return "Medium";
      return "High";
    };

    return (
      <div className="flex items-center gap-3">
        {Array.from({ length: 11 }, (_, i) => (
          <button
            key={i}
            onClick={() => onChange(i)}
            onMouseEnter={() => setHoverValue(i)}
            onMouseLeave={() => setHoverValue(null)}
            className="p-1 transition-transform transform hover:scale-110"
          >
            <Star
              size={28}
              className={getColor(i)}
              fill={i <= (hoverValue !== null ? hoverValue : value) ? "currentColor" : "none"}
            />
          </button>
        ))}
        <span className="ml-2 font-semibold text-gray-800">
          {getLabel(hoverValue !== null ? hoverValue : value)}
        </span>
      </div>
    );
  };

  // ---------------- Submit to backend ----------------
  const handleSave = async () => {
    try {
      const payload = {
        id: jsonId,
        content: { d3: [formData] },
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
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        alert("✅ D3 form saved successfully!");
        if (updateParent) updateParent([formData]); // update parent preview
      }
    } catch (err) {
      console.error("Error saving D3 form:", err);
      alert("Failed to save D3 form. Check console for details.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden mt-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white px-6 py-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ShieldCheck className="text-yellow-300" size={22} /> D3 – Interim Containment Actions
        </h2>
        <p className="text-sm text-gray-200 mt-1">
          Protect the customer while root cause investigation is ongoing.
        </p>
      </div>

      {/* Form Content */}
      <div className="p-6 space-y-6">
        {/* Case ID */}
        <div>
          <label className="block text-gray-800 font-medium mb-1">Case / Event ID</label>
          <input
            type="text"
            value={formData.caseId}
            readOnly
            className="w-full border rounded-lg px-3 py-2 bg-gray-100 text-gray-700"
          />
        </div>

        {/* Problem Statement */}
        <div>
          <label className="flex items-center gap-2 text-gray-800 font-medium mb-1">
            <Tippy content="Reference the problem statement with 5W2H">
              <HelpCircle className="text-gray-500 cursor-help" />
            </Tippy>
            Problem Statement
          </label>
          <textarea
            rows={3}
            value={formData.problemStatement || ""}
            readOnly
            className="w-full border rounded-lg px-3 py-2 bg-gray-50 text-gray-800"
          />
        </div>

        {/* Yes / No Question */}
        <div>
          <label className="flex items-center gap-2 text-gray-800 font-medium mb-1">
            <ClipboardList className="text-indigo-500" /> Are there interim containment actions?
          </label>
          <select
            value={formData.hasContainment}
            onChange={(e) => handleChange("hasContainment", e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-400"
          >
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
        </div>

        {/* Actions List */}
        {formData.hasContainment === "Yes" && (
          <div>
            <div className="flex gap-2 mb-4">
              <input
                type="text"
                value={newAction}
                onChange={(e) => setNewAction(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && addAction()}
                placeholder="Enter an action and press Add..."
                className="flex-1 border rounded-lg px-3 py-2 focus:ring-2 focus:ring-green-400"
              />
              <button
                type="button"
                onClick={addAction}
                className="flex items-center gap-1 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition"
              >
                <PlusCircle size={18} /> Add
              </button>
            </div>

            <div className="space-y-3">
              {formData.actions.map((action, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between bg-white px-4 py-3 rounded-lg border shadow-sm hover:shadow-md transition"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <span className="flex items-center justify-center w-6 h-6 rounded-full bg-green-600 text-white text-sm font-bold">{i + 1}</span>
                    {editingIndex === i ? (
                      <input
                        type="text"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        className="flex-1 border rounded-lg px-2 py-1"
                      />
                    ) : (
                      <span className="text-gray-700 flex-1">
                        <ListChecks className="inline mr-2 text-green-600" />
                        {action}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    {editingIndex === i ? (
                      <>
                        <button onClick={() => saveEdit(i)} className="text-green-600 hover:text-green-800">
                          <Check size={18} />
                        </button>
                        <button onClick={() => setEditingIndex(null)} className="text-red-500 hover:text-red-700">
                          <X size={18} />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEdit(i)} className="text-blue-500 hover:text-blue-700">
                          <Edit3 size={18} />
                        </button>
                        <button onClick={() => deleteAction(i)} className="text-red-500 hover:text-red-700">
                          <Trash2 size={18} />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Star Rating */}
        {formData.hasContainment === "Yes" && (
          <div>
            <label className="flex items-center gap-2 text-gray-800 font-medium mb-2">
              <Star className="text-yellow-500" /> Rate Effectiveness
            </label>
            <StarRating
              value={formData.effectiveness}
              onChange={(val) => handleChange("effectiveness", val)}
            />
            <p className="mt-2 text-sm text-gray-600">
              Current rating: <span className="font-semibold text-gray-800">{formData.effectiveness}</span>/10
            </p>
          </div>
        )}

        {/* Save Button */}
        <button
          onClick={handleSave}
          className="mt-4 px-6 py-2 bg-indigo-600 text-white rounded-lg shadow hover:bg-indigo-700"
        >
          Save D3
        </button>
      </div>
    </div>
  );
}
