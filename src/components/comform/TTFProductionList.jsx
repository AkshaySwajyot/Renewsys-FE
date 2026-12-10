// src/pages/TTFProductionList.jsx
import { API_ORIGIN } from '../../config/apiConfig';
import React, { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";

export default function TTFProductionList() {
  const [records, setRecords] = useState([]);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchRecords = async () => {
      try {
        const res = await axios.get(
          `${API_ORIGIN}/api/public/json-data/all`
        );
        if (res.data && res.data.success) {
          setRecords(res.data.data);
        }
      } catch (err) {
        console.error("Error fetching TTF records:", err);
      }
    };

    fetchRecords();
  }, []);

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">T.T.F Production Records</h1>

      <button
        onClick={() => navigate("/dashboard/ttf/create")}
        className="mb-4 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded"
      >
        Create Report
      </button>

      {records.length > 0 ? (
        <ul className="border rounded p-2 space-y-2 max-h-[60vh] overflow-y-auto">
          {records.map((rec) => (
            <li
              key={rec.id}
              className="p-2 border-b last:border-b-0 cursor-pointer hover:bg-gray-100"
              onClick={() => navigate(`/dashboard/ttf/${rec.id}`)}
            >
              {rec.name || `TTF #${rec.id}`} — {rec.shift} —{" "}
              {new Date(rec.date).toLocaleDateString()}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-gray-500">No T.T.F records found.</p>
      )}
    </div>
  );
}
