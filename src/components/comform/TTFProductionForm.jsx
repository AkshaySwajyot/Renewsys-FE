import { API_ORIGIN } from '../../config/apiConfig';
import React, { useState, useEffect } from "react";
import { Delete } from "@mui/icons-material";
import TTFProductionPreview from "./TTFProductionPreview";
import { useNavigate } from "react-router-dom";

const TTFProductionForm = () => {
  const navigate = useNavigate();
  const [groups, setGroups] = useState(
    Array.from({ length: 11 }, (_, i) => ({
      name: `F${i + 1}`,
      rows: [
        {
          size1: "",
          size2: "",
          size3: "",
          firstTemp: "",
          firstTime: "",
          shockingTime1: "",
          secondTemp: "",
          finalTime: "",
          shockingTime2: "",
          totalTime: "",
          weight: "",
        },
      ],
    }))
  );

  const [activeGroup, setActiveGroup] = useState(null);
  const [shift, setShift] = useState("DAY");
  const [showPreview, setShowPreview] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const savedData = localStorage.getItem("ttfFormData");
    if (savedData) {
      // keep local storage data for reference but groups stay as template
      JSON.parse(savedData);
    }
  }, []);

  const validateGroup = (group) => {
    let newErrors = {};
    group.rows.forEach((row, rIdx) => {
      Object.keys(row).forEach((field) => {
        if (!row[field] && field !== "totalTime") {
          newErrors[`${group.name}-row${rIdx}-${field}`] = "Required";
        }
      });
    });
    return newErrors;
  };

  const addRow = (groupIndex) => {
    const newGroups = [...groups];
    newGroups[groupIndex].rows.push({
      size1: "",
      size2: "",
      size3: "",
      firstTemp: "",
      firstTime: "",
      shockingTime1: "",
      secondTemp: "",
      finalTime: "",
      shockingTime2: "",
      totalTime: "",
      weight: "",
    });
    setGroups(newGroups);
  };

  const deleteRow = (groupIndex, rowIndex) => {
    const newGroups = [...groups];
    newGroups[groupIndex].rows.splice(rowIndex, 1);
    setGroups(newGroups);
  };

  const handleInputChange = (groupIndex, rowIndex, field, value) => {
    const newGroups = [...groups];
    newGroups[groupIndex].rows[rowIndex][field] = value;

    const weight = parseFloat(newGroups[groupIndex].rows[rowIndex].weight) || 0;
    newGroups[groupIndex].rows[rowIndex].totalWeight = weight;

    const { firstTime, finalTime } = newGroups[groupIndex].rows[rowIndex];
    if (firstTime && finalTime) {
      newGroups[groupIndex].rows[rowIndex].totalTime = calculateTimeDifference(
        firstTime,
        finalTime
      );
    }

    setGroups(newGroups);
  };

  const calculateTimeDifference = (start, end) => {
    if (!start || !end) return "";
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);

    const startMinutes = sh * 60 + sm;
    const endMinutes = eh * 60 + em;

    let diff = endMinutes - startMinutes;
    if (diff < 0) diff += 24 * 60;

    const hours = Math.floor(diff / 60);
    const minutes = diff % 60;

    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}`;
  };

  const handleSaveGroup = async (groupIndex) => {
    const validationErrors = validateGroup(groups[groupIndex]);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      alert("❌ Please fill all required fields before saving.");
      return;
    }

    setErrors({});

    const confirmSave = window.confirm(
      `Are you sure you want to save ${groups[groupIndex].name}?`
    );
    if (!confirmSave) return;

    const today = new Date().toISOString().split("T")[0];

    const savedGroups = JSON.parse(localStorage.getItem("ttfFormData")) || [];
    const newRecord = {
      ...groups[groupIndex],
      date: today,
      shift: shift,
    };

    // append instead of overwrite
    savedGroups.push(newRecord);
    localStorage.setItem("ttfFormData", JSON.stringify(savedGroups));

    const payload = {
      shift,
      date: new Date().toISOString(),
      group: newRecord,
    };

    try {
      const response = await fetch(`${API_ORIGIN}/api/public/json-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await response.json();
      if (result.success) {
        alert(`${groups[groupIndex].name} saved successfully!`);
        setActiveGroup(null);
      } else {
        alert("❌ Failed: " + result.message);
      }
    } catch (error) {
      console.error(error);
      alert("❌ Something went wrong while saving this group");
    }
  };

  return (
    <div className="flex justify-center p-6 min-h-screen bg-gradient-to-br from-indigo-50 via-white to-indigo-100">
  <div className="bg-white/90 backdrop-blur-md shadow-2xl rounded-3xl w-full max-w-[200mm] p-0 overflow-hidden text-sm border border-gray-100">
    
    {/* Gray Navbar Header */}

<div className="relative bg-[#2242a1]/60 text-white px-4 py-3 rounded-t-2xl border-t-[10px] border-[#ee161f]/90 shadow-md">
  <div className="text-center">
    <h1 className="text-2xl tracking-wide flex items-center justify-center gap-2 drop-shadow-sm">
      <span className="text-xl">📋</span>
      TTF Production Form
    </h1>
  </div>
</div>

    <div className="p-8 space-y-6">
      {/* Header Info */}
     <div className="flex justify-between items-center bg-white p-4 rounded-2xl shadow-md border border-black">
  {/* Date */}
  <div className="text-[#2242a1] font-medium text-sm sm:text-base">
    <span className="font-semibold text-black">Date:</span>{" "}
    {currentTime.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "2-digit",
    })}
  </div>

  {/* Shift Selector */}
  <div className="flex items-center space-x-2">
    <span className="font-semibold text-black text-sm sm:text-base">
      Shift:
    </span>
    <select
      value={shift}
      onChange={(e) => setShift(e.target.value)}
      className="rounded-xl px-4 py-2 text-sm bg-white/90
                 border border-[#2242a1] shadow-sm text-[#2242a1]
                 focus:outline-none focus:ring-2 focus:ring-black
                 hover:border-[#2242a1] transition duration-200"
    >
      <option value="DAY">DAY</option>
      <option value="NIGHT">NIGHT</option>
    </select>
  </div>
</div>



      {/* Dropdown */}
     <div className="flex items-center space-x-4 bg-white p-4 rounded-2xl shadow-lg border border-black">
  <label className="font-semibold text-black whitespace-nowrap">
    TTF No:
  </label>
  <select
    value={activeGroup ?? ""}
    onChange={(e) => setActiveGroup(e.target.value)}
    className="flex-1 border border-[#2242a1] rounded-xl px-4 py-2 text-sm text-[#2242a1] focus:outline-none focus:ring-2 focus:border-[#2242a1] bg-white shadow-sm transition-all"
  >
    <option value="">Select TTF No</option>
    {groups.map((g, idx) => (
      <option key={idx} value={idx}>
        {g.name}
      </option>
    ))}
  </select>
</div>


      {/* Actions */}
      <div className="flex justify-center gap-6 mt-6">
        <button
          type="button"
          onClick={() => setShowPreview(true)}
          className="px-6 py-2 bg-[#2242a1] text-white font-semibold rounded-2xl shadow-md hover:bg-[#005797] hover:shadow-lg transition transform hover:-translate-y-0.5"
        >
          Preview
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="px-6 py-2 bg-gray-400 text-black font-semibold rounded-2xl shadow-md hover:bg-gray-500 hover:shadow-lg transition transform hover:-translate-y-0.5"
        >
          Cancel
        </button>
      </div>
    </div>
  </div>

 
{/* Group Form Popup */}
{activeGroup !== null && (
  <div className="fixed inset-0 bg-black/60 flex justify-center items-start z-50 pt-8">
    <div className="bg-white w-[95%] max-w-6xl p-0 rounded-2xl shadow-2xl overflow-auto max-h-[90vh] border border-gray-200">
      
      {/* Gray Navbar Header */}
      {/* Styled Header like Screenshot */}
<div className="relative bg-[#2242a1]/90 text-white px-6 py-4 rounded-t-2xl border-t-4 border-t-[10px] border-[#ee161f]/90 shadow">
  <div className="flex justify-between items-center">
    <h2 className="text-lg md:text-xl font-semibold flex items-center gap-2">
      <span role="img" aria-label="icon">📋</span>TTF Production Process Form
    </h2>
    <button
      onClick={() => setActiveGroup(null)}
      className="text-white text-xl font-bold hover:text-yellow-300 transition"
      title="Close"
    >
      ✖
    </button>
  </div>
</div>


      <div className="p-6">
        <div className="overflow-x-auto">
          <div className="flex relative">
            {/* Group Name Label */}
            <div className="absolute left-0 top-1/2 transform -translate-y-1/2 h-full flex items-center justify-center px-4 text-lg font-bold text-red-700 bg-red-100 rounded-r-xl shadow">
              {groups[activeGroup].name}
            </div>

            {/* Left placeholder boxes */}
            <div className="flex flex-col ml-16 space-y-4">
              {groups[activeGroup].rows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="h-[110px] border bg-yellow-50 rounded-lg"
                ></div>
              ))}
            </div>

            {/* Form Fields */}
            <div className="flex-1 ml-4 space-y-5">
              {groups[activeGroup].rows.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="border rounded-2xl p-5 bg-white shadow-md hover:shadow-lg transition space-y-4"
                >
                  <div className="flex justify-end mb-1">
                    <button
                      onClick={() => deleteRow(activeGroup, rIdx)}
                      className="text-red-700 hover:text-red-800 flex items-center text-xs"
                    >
                      <Delete fontSize="small" /> Remove
                    </button>
                  </div>

                  {/* Size Fields */}
                  <div className="grid grid-cols-3 gap-4 mb-4">
                    {["size1", "size2", "size3"].map((field, i) => {
                      const errorKey = `${groups[activeGroup].name}-row${rIdx}-${field}`;
                      return (
                        <div key={i}>
                          <label className="text-xs font-semibold text-gray-700">
                            Size {i + 1}
                          </label>
                          <input
                            type="text"
                            value={row[field]}
                            onChange={(e) =>
                              handleInputChange(activeGroup, rIdx, field, e.target.value)
                            }
                            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none shadow-sm ${
                              errors[errorKey] ? "border-red-500" : "border-gray-300"
                            }`}
                          />
                          {errors[errorKey] && (
                            <p className="text-xs text-red-500 mt-1">{errors[errorKey]}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Next 5 fields */}
                  <div className="grid grid-cols-5 gap-4 mb-4">
                    {[
                      ["firstTemp", "1st Temp (°C)", "number"],
                      ["firstTime", "1st Time", "time"],
                      ["shockingTime1", "Shocking Time 1", "number"],
                      ["secondTemp", "2nd Temp (°C)", "number"],
                      ["finalTime", "Final Time", "time"],
                    ].map(([field, label, type]) => {
                      const errorKey = `${groups[activeGroup].name}-row${rIdx}-${field}`;
                      return (
                        <div key={field}>
                          <label className="text-xs font-semibold text-gray-700">
                            {label}
                          </label>
                          <input
                            type={type}
                            value={row[field]}
                            onChange={(e) =>
                              handleInputChange(activeGroup, rIdx, field, e.target.value)
                            }
                            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none shadow-sm ${
                              errors[errorKey] ? "border-red-500" : "border-gray-300"
                            }`}
                          />
                          {errors[errorKey] && (
                            <p className="text-xs text-red-500 mt-1">{errors[errorKey]}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Next 3 fields */}
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      ["shockingTime2", "Shocking Time 2", "number"],
                      ["totalTime", "Total Time", "text"],
                      ["weight", "Weight (Kg)", "number"],
                    ].map(([field, label, type]) => {
                      const errorKey = `${groups[activeGroup].name}-row${rIdx}-${field}`;
                      return (
                        <div key={field}>
                          <label className="text-xs font-semibold text-gray-700">
                            {label}
                          </label>
                          <input
                            type={type}
                            value={row[field]}
                            onChange={(e) =>
                              handleInputChange(activeGroup, rIdx, field, e.target.value)
                            }
                            className={`w-full px-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-yellow-400 focus:outline-none shadow-sm ${
                              errors[errorKey] ? "border-red-500" : "border-gray-300"
                            }`}
                          />
                          {errors[errorKey] && (
                            <p className="text-xs text-red-500 mt-1">{errors[errorKey]}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}

              {/* Buttons */}
              <div className="flex justify-between mt-4 overflow-hidden">
                <button
                  onClick={() => addRow(activeGroup)}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm shadow-md transition transform"
                >
                  + Add Row
                </button>
                <button
                  onClick={() => handleSaveGroup(activeGroup)}
                  className="px-4 py-2 bg-[#2242a1] text-white rounded-lg hover:bg-[#005797] text-sm shadow-md transition transform"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
)}

      {showPreview && (
        <TTFProductionPreview
          groups={groups}
          shift={shift}
          onClose={() => setShowPreview(false)}
        />
      )}
    </div>
  );
};

export default TTFProductionForm;
