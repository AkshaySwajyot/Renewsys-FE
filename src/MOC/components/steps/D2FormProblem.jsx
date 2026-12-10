// src/components/steps/D2FormProblem.jsx
import { API_ORIGIN } from '../../../config/apiConfig';
import React, { useState, useEffect } from "react";
import {
  FileText,
  MapPin,
  User,
  Clock,
  DollarSign,
  HelpCircle,
  CheckCircle,
} from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";
import axios from "axios";

export default function D2FormProblem({ eventId }) {
  const API_URL = `${API_ORIGIN}/api/public/json-data`;
  const LOCAL_STORAGE_KEY = eventId ? `d2-event-${eventId}` : "d2-new-event";

  const [formData, setFormData] = useState({
    caseId: "",
    problemStatement: "",
    what: "",
    why: "",
    where: "",
    otherWhere: "",
    when: "",
    who: "",
    how: "",
    howMuch: "",
  });

  const [jsonId, setJsonId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const workAreas = [
    "Assembly Line",
    "Packaging Area",
    "Testing Lab",
    "Warehouse",
    "Quality Control",
    "Maintenance Workshop",
    "Other",
  ];

  // ---------------- Load existing data ----------------
  useEffect(() => {
    const fetchData = async () => {
      try {
        if (eventId) {
          const res = await axios.get(`${API_URL}/${eventId}`);
          if (res.data.success && res.data.data) {
            const backendData = res.data.data.content?.d2?.[0];
            if (backendData) {
              setFormData(backendData);
              setJsonId(res.data.data.id);
            } else {
              // Fallback to localStorage if backend has no D2
              const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
              if (saved) setFormData(JSON.parse(saved));
            }
          }
        } else {
          const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (saved) setFormData(JSON.parse(saved));
        }
      } catch (err) {
        console.error("Error fetching D2 data:", err);
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved) setFormData(JSON.parse(saved));
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [eventId]);

  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // ---------------- Save / Submit ----------------
  const handleSave = async () => {
    const finalFormData = {
      ...formData,
      where:
        formData.where === "Other" && formData.otherWhere
          ? formData.otherWhere
          : formData.where,
    };

    try {
      const payload = {
        id: jsonId || eventId,
        content: { d2: [finalFormData] },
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
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(finalFormData));
        alert("✅ D2 problem description saved to backend!");
      }
    } catch (err) {
      console.error("Error saving D2 form:", err);
      alert("Failed to save D2. Data saved locally.");
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(finalFormData));
    }
  };

  if (loading) return <p className="text-center mt-6">Loading D2 data...</p>;

  return (
    <div className="max-w-4xl mx-auto bg-white rounded-2xl shadow-lg overflow-hidden mt-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-indigo-600 to-purple-700 text-white px-6 py-4">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <FileText size={22} /> D2 – Describe the Problem
        </h2>
        <p className="text-sm text-gray-200 mt-1">
          Provide a clear and measurable definition of the problem using 5W2H.
        </p>
      </div>

      {/* Form Content */}
      <div className="p-6 space-y-6">
        {/* Case ID */}
        <div>
          <label className="block text-gray-800 font-medium mb-1">
            Case / Event ID
          </label>
          <input
            type="text"
            value={formData.caseId}
            readOnly
            className="w-full border rounded-lg px-3 py-2 bg-gray-100 text-gray-600"
          />
        </div>

        {/* Problem Statement */}
        <div>
          <label className="block text-gray-800 font-medium mb-1 flex items-center gap-2">
            <Tippy
              content="Enter a short, clear statement that defines the issue (who, what, where, when, how many)."
              placement="top"
              arrow={true}
            >
              <span className="flex items-center gap-1 cursor-help">
                <FileText className="text-indigo-500" /> 
              </span>
            </Tippy>
            Briefly Describe the Problem
          </label>
          <textarea
            rows={4}
            value={formData.problemStatement}
            onChange={(e) => handleChange("problemStatement", e.target.value)}
            className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-400"
            placeholder="e.g. Product X shows cracks after 2 hours of operation..."
          />
        </div>

        {/* 5W2H Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <RichInput
            icon={<HelpCircle className="text-indigo-500" />}
            label="What will be done?"
            tooltip="Action steps / description"
            value={formData.what}
            onChange={(e) => handleChange("what", e.target.value)}
          />
          <RichInput
            icon={<CheckCircle className="text-green-500" />}
            label="Why will it be done?"
            tooltip="Justification / reason"
            value={formData.why}
            onChange={(e) => handleChange("why", e.target.value)}
          />

          {/* Location */}
          <div className="space-y-1">
            <label className="block text-gray-800 font-medium flex items-center gap-2">
              <Tippy content="Location / area" placement="top" arrow={true}>
                <span className="flex items-center gap-1 cursor-help">
                  <MapPin className="text-red-500" />
                </span>
              </Tippy>
              Where will it be done?
            </label>
            <select
              value={formData.where}
              onChange={(e) => handleChange("where", e.target.value)}
              className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-400"
            >
              <option value="">Select location...</option>
              {workAreas.map((area, idx) => (
                <option key={idx} value={area}>
                  {area}
                </option>
              ))}
            </select>
            {formData.where === "Other" && (
              <input
                type="text"
                value={formData.otherWhere}
                onChange={(e) => handleChange("otherWhere", e.target.value)}
                placeholder="Enter other location..."
                className="mt-2 w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-400"
              />
            )}
          </div>

          <RichInput
            icon={<Clock className="text-orange-500" />}
            label="When will it be done?"
            tooltip="Timeline / dates / deadlines"
            type="datetime-local"
            value={formData.when}
            onChange={(e) => handleChange("when", e.target.value)}
          />
          <RichInput
            icon={<User className="text-blue-500" />}
            label="Who will do it?"
            tooltip="Responsible person / team"
            value={formData.who}
            onChange={(e) => handleChange("who", e.target.value)}
          />
          <RichInput
            icon={<FileText className="text-purple-500" />}
            label="How will it be done?"
            tooltip="Method / process"
            value={formData.how}
            onChange={(e) => handleChange("how", e.target.value)}
          />
          <RichInput
            icon={<DollarSign className="text-teal-500" />}
            label="How much will it cost?"
            tooltip="Estimated cost to implement"
            type="number"
            value={formData.howMuch}
            onChange={(e) => handleChange("howMuch", e.target.value)}
          />
        </div>

        {/* Save Button */}
        <button
          onClick={handleSave}
          disabled={submitted}
          className={`mt-4 px-6 py-2 rounded-lg text-white shadow ${
            submitted ? "bg-green-600 cursor-not-allowed" : "bg-indigo-600 hover:bg-indigo-700"
          }`}
        >
          {submitted ? "Saved ✅" : "Save Problem"}
        </button>
      </div>
    </div>
  );
}

function RichInput({ icon, label, tooltip, value, onChange, type = "text" }) {
  return (
    <div className="space-y-1">
      <label className="block text-gray-800 font-medium flex items-center gap-2">
        <Tippy content={tooltip} placement="top" arrow={true}>
          <span className="flex items-center gap-1 cursor-help">{icon}</span>
        </Tippy>
        {label}
      </label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        className="w-full border rounded-lg px-3 py-2 focus:ring-2 focus:ring-indigo-400"
        placeholder={`Enter ${label.toLowerCase()}...`}
      />
    </div>
  );
}
