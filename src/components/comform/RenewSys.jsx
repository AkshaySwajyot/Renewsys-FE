// src/components/comform/RenewSys.jsx
import React, { useEffect, useState, useCallback, useMemo,useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import Logo from '../../assets/RenewsysLogo.png';
import signatureImg from "../../assets/OperatorSign.png";
import { addGelContentReminder, updateGelContentReminder } from '../services/api.jsx'; // ← ADD THIS
// import { NotificationControl } from "../components/NotificationControl.jsx";

import EmailNotificationModal from './EmailNotificationModal';
import {
  ClipboardList,
  FileText,
  Calendar,
  Layers,
  CheckSquare,
  Tag,
  ClipboardCheck,
  Save,
  Ruler,
  Repeat,
  Eye,
  Factory // ✅ Factory icon retained
} from "lucide-react";
import { fetchLineGroups } from "../forum/Api/forumapi";
// 📊 INSPECTION ROWS DATA (PRE-FILLED)

const inspectionRowsData = [
  {
    sn: "1",
    parameter: "Visual Defects (including Roll Symmetry)",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "Visual",
    spec: "No Foreign matters, color, texture & No Undulance on Roll dia CD spread\nG should be ≤ 20, No edge humps"
  },
  {
    sn: "2",
    parameter: "Thickness",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/003",
    spec: "As Per W.O +10 %, -5% (µ)"
  },
  {
    sn: "3",
    parameter: "Roll Width",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/006",
    spec: "As Per W.O ±1.0/-0 (mm)"
  },
  {
    sn: "4",
    parameter: "Thermal Shrinkage",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/004",
    spec: "MD ≤2%\nTD≤1%"
  },
  {
    sn: "5",
    parameter: "DSC",
    frequency: "Initial start 1st to 2nd roll &\n1st shift – BE01, BE04 & BE07\n2nd shift – BE02 & BE05\n3rd shift – BE03 & BE06",
    method: "QAD/TMD/001",
    spec: "10-20 J/gm"
  },
  {
    sn: "6",
    parameter: "Gel Content (Soxhlet)",
    frequency: "For regular, 1 roll / night shift or For Job change over (Recipe) Irrespective of shift for OK roll",
    method: "QAD/TMD/002",
    spec: "50-80%"
  },
  {
    sn: "7",
    parameter: "Adhesion (Peel bond) with Glass",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift(At the start of shift)",
    method: "QAD/TMD/007",
    spec: "≥70 N/cm"
  },
  {
    sn: "8",
    parameter: "Adhesion (Peel bond) with Back sheet",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift(At the start of shift)",
    method: "QAD/TMD/007",
    spec: "≥70 N/cm"
  },
  {
    sn: "9",
    parameter: "UV cut-off wavelength",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift(At the start of shift)",
    method: "QAD/TMD/005",
    spec: "360±30nm(For E360) &\n230±30nm(For EUVT)"
  },
  {
    sn: "10",
    parameter: "Optical Transmittance",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift(At the start of shift)",
    method: "QAD/TMD/005",
    spec: "≥91%"
  },
  {
    sn: "11",
    parameter: "Yellowness Index-YI ( Before PCT)",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift(At the start of shift)",
    method: "QAD/TMD/005",
    spec: "≤1.0"
  },
  {
    sn: "12",
    parameter: "YI ( After PCT)",
    frequency: "01 sample / day",
    method: "QAD/TMD/005",
    spec: "≤3.0"
  },
  {
    sn: "13",
    parameter: "Volume Resistivity",
    frequency: "01 roll / shift",
    method: "RND/SOP/008",
    spec: "≥1x10¹⁵ Ω.cm"
  },
  {
    sn: "14",
    parameter: "Tensile Strength",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/003",
    spec: "15Mpa±4"
  },
  {
    sn: "15",
    parameter: "Elongation at Break",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/003",
    spec: "≥600%"
  },
  {
    sn: "16",
    parameter: "Shore Hardness",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/007",
    spec: "65±5[Shore \"A\"]"
  },
  {
    sn: "17",
    parameter: "COF",
    frequency: "One roll/day (at start of Night shift)",
    method: "QAD/TMD/028",
    spec: "≥ 0.9"
  },
  {
    sn: "18",
    parameter: "Taring Strength",
    frequency: "01 roll / shift",
    method: "-",
    spec: "≥11 Mpa"
  },
  {
    sn: "19",
    parameter: "Fitness - Packing Material",
    frequency: "01 roll / shift",
    method: "-",
    spec: "Fitment Height should be Ok with C-Box , No Box deformation, Proper Pallet as per approved design\nNo visual Defect"
  },
  {
    sn: "20",
    parameter: "Hot Spot Test & Backsheet Peel off testing",
    frequency: "One roll/day (at start of First shift)",
    method: "RND/SOP/011",
    spec: "Scotch tape -No Delamination on Backsheet"
  }
];
// Static rows for report view
const staticRows = inspectionRowsData.map(row => ({
  ...row,
  sn: parseInt(row.sn)
}));
export default function InspectionForm({ onClose, editInspectionId }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [inspectionId, setInspectionId] = useState(editInspectionId || null);
  const [savedRows, setSavedRows] = useState({});
  const [showPreviewDrawer, setShowPreviewDrawer] = useState(false);
  const [viewType, setViewType] = useState("normal");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  // 🔁 Live time for countdown
const workOrderInputRef = useRef(null);

const materialType = "POE";

  const [dynamicLogo, setDynamicLogo] = useState(null);

  const [currentTime, setCurrentTime] = useState(Date.now());

  const [showEmailModal, setShowEmailModal] = useState(false);

  // Helper to get field value (only actual1 used)
const getFieldValue = (sn, field) => {
  const row = formData?.rows?.[String(sn)];
  if (!row) return "—";
  if (field === 'actual1') {
    const value = row['actual'];
    return value === null || value === undefined || value === "" ? "—" : value;
  }
  if (field.startsWith('actual') && field !== 'actual1') {
    return "—";
  }
  const value = row[field];
  return value === null || value === undefined || value === "" ? "—" : value;
};

  useEffect(() => {
    const timerId = setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);
    return () => clearInterval(timerId);
  }, []);
  const initialRows = inspectionRowsData.reduce((acc, row) => {
    acc[row.sn] = { actual: "", remarks: "" };
    return acc;
  }, {});
  const [formData, setFormData] = useState({
    product: "",
    line: "",
    lineGroupId: null,
    lineGroupName: "",
    date: new Date().toISOString().split('T')[0],
    shift: "",
    workOrder: "",
    rollNo: "",
    rows: initialRows,
    checkedBy: "",
    role: "",
    checkedDate: new Date().toISOString().split('T')[0],
    checkedTime: new Date().toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    startTime: null, // ✅ Added startTime
  });
  const [lineGroups, setLineGroups] = useState([]);
  const [lineGroupsLoading, setLineGroupsLoading] = useState(false);
  const [lineGroupsError, setLineGroupsError] = useState(null);

  useEffect(() => {
    const loadLineGroups = async () => {
      setLineGroupsLoading(true);
      try {
        const groups = await fetchLineGroups();
        setLineGroups(Array.isArray(groups) ? groups : []);
        setLineGroupsError(null);
      } catch (err) {
        console.error("Failed to load line groups", err);
        setLineGroupsError("Unable to load line configurations. Please contact Master.");
      } finally {
        setLineGroupsLoading(false);
      }
    };
    loadLineGroups();
  }, []);

  const lineOptions = useMemo(
    () =>
      lineGroups
        .filter((group) => group?.lineCode)
        .map((group) => ({
          code: group.lineCode,
          label: group.lineName || group.groupName || group.lineCode,
          groupId: group.groupId,
        })),
    [lineGroups]
  );

  const handleLineSelect = (value) => {
    const selected = lineOptions.find((opt) => opt.code === value);
    setFormData((prev) => ({
      ...prev,
      line: value,
      lineGroupId: selected?.groupId || null,
      lineGroupName: selected?.label || "",
    }));
  };
  // Load user and existing inspection
  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setFormData(prev => ({
          ...prev,
          checkedBy: user.name || user.username || "",
          role: user.role || ""
        }));
      } catch (error) {
        console.warn("Invalid user data in localStorage");
      }
    }
    if (editInspectionId) {
      loadExistingInspection(editInspectionId);
    }
  }, [editInspectionId]);
  const loadExistingInspection = async (id) => {
    try {
      setIsLoading(true);
      const response = await axios.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`);
      if (response.data.success) {
        const existingData = JSON.parse(response.data.data.jsonContent);
       setFormData(prev => ({
  ...prev,
  product: existingData.product || "",
  line: existingData.line || "",
  lineGroupId: existingData.lineGroupId || null,
  lineGroupName: existingData.lineGroupName || existingData.line || "",
  date: existingData.date || "",
  shift: existingData.shift || "",
  workOrder: existingData.workOrder || "",
  rollNo: existingData.rollNo || "",
  rows: existingData.rows || initialRows,
  checkedBy: existingData.checkedBy || prev.checkedBy,
  role: existingData.role || prev.role,
  checkedDate: existingData.checkedDate || prev.checkedDate,
  checkedTime: existingData.checkedTime || prev.checkedTime,
  startTime: existingData.startTime || null,
  // ✅ ADD THIS LINE:
  initiatorSignature: existingData.initiatorSignature || null,
}));
        const saved = {};
        if (existingData.rows) {
          Object.keys(existingData.rows).forEach(sn => {
            if (existingData.rows[sn].actual?.trim()) {
              saved[sn] = true;
            }
          });
        }
        setSavedRows(saved);
        const nextStep = getNextPendingStep(existingData.rows);
        setStep(nextStep);
      }
    } catch (error) {
      console.error("Error loading inspection:", error);
      alert("Failed to load inspection data.");
    } finally {
      setIsLoading(false);
    }
  };
  const getNextPendingStep = (rows = formData.rows) => {
    for (let i = 1; i <= inspectionRowsData.length; i++) {
      const sn = inspectionRowsData[i - 1].sn;
      if (!rows[sn]?.actual?.trim()) return i;
    }
    return 1;
  };

useEffect(() => {
  const fetchLogo = async () => {
    try {
      const response = await fetch('h/api/logo');
      if (response.ok) {
        const blob = await response.blob();
        const logoUrl = URL.createObjectURL(blob);
        setDynamicLogo(logoUrl);
      }
      // If fetch fails, it will stay null → fallback handled below
    } catch (err) {
      console.warn('Failed to load dynamic logo:', err);
    }
  };

  fetchLogo();

  // Cleanup URL object on unmount
  return () => {
    if (dynamicLogo) {
      URL.revokeObjectURL(dynamicLogo);
    }
  };
}, []);


  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
      if (e.key === 'ArrowLeft' && step > 0) {
        e.preventDefault();
        setDirection(-1);
        setStep(prev => prev - 1);
      } else if (e.key === 'ArrowRight' && step < inspectionRowsData.length) {
        e.preventDefault();
        setDirection(1);
        setStep(prev => prev + 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [step]);
  const handleChange = (field, value) => {
    setFormData({ ...formData, [field]: value });
  };
  const handleRowChange = (sn, field, value) => {
    setFormData(prev => ({
      ...prev,
      rows: {
        ...prev.rows,
        [sn]: { ...prev.rows[sn], [field]: value }
      }
    }));
  };
  // 🔥 LIVE COUNTDOWN LOGIC for Row 6
  const row6Fillable = useMemo(() => {
    if (!formData.startTime) return false;
    const start = new Date(formData.startTime).getTime();
    return (currentTime - start) >= 3 * 60 * 1000;
  }, [formData.startTime, currentTime]);
  const row6Placeholder = useMemo(() => {
    if (!formData.startTime) return "Fillable after inspection start";
    const start = new Date(formData.startTime).getTime();
    const diffMs = 3 * 60 * 1000 - (currentTime - start);
    if (diffMs <= 0) return "";
    const totalSeconds = Math.floor(diffMs / 1000);
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `Remaining time to fill this form: ${hours}h ${minutes}m ${seconds}s`;
  }, [formData.startTime, currentTime]);
  // Start new inspection (status: "OPEN")
  const handleStart = async () => {
    const { product, line, date, shift, workOrder, rollNo } = formData;
    if (!product || !line || !date || !shift || !workOrder || !rollNo) {
      alert("Please fill all basic information fields");
      return;
    }
    if (!formData.lineGroupId) {
      alert("Please select a configured production line before starting the inspection.");
      return;
    }
    const storedUser = localStorage.getItem('user');
    let userObj = null;
    if (storedUser) userObj = JSON.parse(storedUser);
    const fullRows = {};
    inspectionRowsData.forEach(row => {
      fullRows[row.sn] = {
        parameter: row.parameter,
        frequency: row.frequency,
        method: row.method,
        spec: row.spec,
        actual: "",
        remarks: ""
      };
    });
    const now = new Date();
    const payload = {
      product: formData.product,
      line: formData.line,
      date: formData.date,
      shift: formData.shift,
      workOrder: formData.workOrder,
      rollNo: formData.rollNo,
      rows: fullRows,
      checkedBy: userObj?.name || userObj?.username || "",
      role: userObj?.role || "INITIATOR",
      checkedDate: now.toISOString().split('T')[0],
      checkedTime: now.toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      startTime: now.toISOString(),
      formName: "InProcess & Final Inspection Report For POE Encapsulant",
      lineGroupId: formData.lineGroupId,
      lineGroupName: formData.lineGroupName,
      initiatorSignature: userObj?.id
        ? `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/${userObj.id}/signature`
        : null,
      status: "OPEN"
    };
    try {
      setIsLoading(true);
      const res = await axios.post("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data", payload); // ✅ res is defined here
      if (res.data.success) {
        const id = res.data.data.id;
        // ✅ NOW it's safe to use `res`
        addGelContentReminder(id, now.toISOString());
        setInspectionId(id);
        setStep(1);
        setDirection(1);
        setFormData(prev => ({ ...prev, startTime: now.toISOString() }));
        alert("✅ Inspection started! You can now fill the parameters.");
      } else {
        alert("Failed to start inspection: " + res.data.message);
      }
    } catch (err) {
      console.error("Start error:", err);
      alert("Failed to start. Check console.");
    } finally {
      setIsLoading(false);
    }
  };
  // Save individual row + verify
  // Save individual row + verify
  const handleSaveRow = async () => {
    if (!inspectionId) {
      alert("No inspection ID found. Please start the inspection first.");
      return;
    }
    const sn = inspectionRowsData[step - 1].sn; // ✅ Define sn HERE
    const { actual, remarks } = formData.rows[sn];
    if (!actual?.trim()) {
      alert("Please enter actual value before saving");
      return;
    }
    try {
      setIsLoading(true);
      const response = await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}/rows`, {
        rows: { [sn]: { actual: actual.trim(), remarks: remarks.trim() } }
      });
      if (response.data.success) {
        setSavedRows(prev => ({ ...prev, [sn]: true }));
        // ✅ UPDATE GEL REMINDER HERE (after successful save)
        if (sn === "6") {
          updateGelContentReminder(inspectionId, { row6Filled: true, status: "OPEN" });
        }
        alert("✅ Row saved successfully!");
        await verifySave();
        const nextStep = getNextPendingStep();
        if (nextStep !== step) {
          setDirection(1);
          setStep(nextStep);
        }
      } else {
        throw new Error(response.data.message || "Save failed");
      }
    } catch (err) {
      console.error("Save error:", err);
      alert("Save failed: " + (err.response?.data?.message || err.message));
    } finally {
      setIsLoading(false);
    }
  };
  // ✅ Verify saved data matches server
  const verifySave = async () => {
    if (!inspectionId) return;
    try {
      const response = await axios.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}`);
      if (response.data.success) {
        const serverData = JSON.parse(response.data.data.jsonContent);
        setFormData(prev => ({
          ...prev,
          rows: serverData.rows || prev.rows
        }));
      }
    } catch (error) {
      console.error("Error verifying save:", error);
    }
  };
  // Final submit with Row 6 enforcement
const handleSubmit = () => {
  if (!inspectionId) return;

  // Enforce Row 6
  const row6Filled = formData.rows["6"]?.actual?.trim() !== "";
  if (!row6Filled) {
    alert("Row 6 (Gel Content) must be filled before submission.");
    return;
  }

  // ✅ Just open modal — no confirmation for other rows
  setShowEmailModal(true);
};

// This runs AFTER email is sent
const handleProceedAfterEmail = async () => {
  try {
    setIsLoading(true);
    const response = await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}/rows`, {
      status: "SUBMITTED"
    });
    if (response.data.success) {
      alert("✅ Inspection submitted successfully!");
      updateGelContentReminder(inspectionId, { row6Filled: true, status: "SUBMITTED" });
      if (onClose) onClose();
      else navigate('/dashboard');
    } else {
      throw new Error(response.data.message || "Submission failed");
    }
  } catch (err) {
    console.error("Submit error:", err);
    alert("Submission failed: " + (err.response?.data?.message || err.message));
  } finally {
    setIsLoading(false);
  }
};



  const handlePreview = () => {
    if (!inspectionId && step === 0) {
      alert("Please start the inspection first.");
      return;
    }
    setShowPreviewDrawer(true);
  };
  const handleContinue = () => {
    const nextStep = getNextPendingStep();
    setStep(nextStep);
    setDirection(1);
  };
  const getStepStatus = (index) => {
    if (index === 0) {
      const { product, line, date, shift, workOrder, rollNo } = formData;
      if (!product && !line && !date && !shift && !workOrder && !rollNo) return "empty";
      if (product && line && date && shift && workOrder && rollNo) return "complete";
      return "pending";
    } else {
      const sn = inspectionRowsData[index - 1].sn;
      const rowData = formData.rows[sn];
      if (!rowData?.actual?.trim()) return "pending";
      return "complete";
    }
  };
  const getStepClasses = (index) => {
    const status = getStepStatus(index);
    if (step === index) return "bg-blue-600 text-white border-blue-600";
    if (status === "complete") return "bg-green-500 text-white border-green-500";
    if (status === "pending") return "bg-gray-200 text-black border-yellow-500";
    return "bg-white text-gray-800 border-gray-400";
  };
  const variants = {
    enter: (dir) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1, transition: { duration: 0.4 } },
    exit: (dir) => ({ x: dir > 0 ? -300 : 300, opacity: 0, transition: { duration: 0.4 } }),
  };
  const isRowSaved = step > 0 && savedRows[inspectionRowsData[step - 1].sn];
  const isRow6 = step === 6;
  if (isLoading) {
    return (
      <div className="max-w-6xl mx-auto p-6 relative mt-20 flex justify-center items-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }
  return (
    <div className="max-w-6xl mx-auto p-6 relative">


      {/* Persistent Header with Back Button */}
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <div>
          <button
            className="px-4 py-2 text-blue-600 font-semibold flex items-center gap-2 bg-transparent border-none outline-none cursor-pointer" onClick={() => {
              if (onClose) onClose();
              else navigate('/dashboard');
            }}
          >
            ← Back to Dashboard
          </button>
        </div>
        <div className="text-center">
          <h1 className="text-4xl capitalize text-gray-900">
            InProcess & Final Inspection Report <br /> For POE Encapsulant
          </h1>
        </div>
        <div className="w-24"></div> {/* Spacer to center the title */}
      </div>
      {/* Step Toggle Buttons */}
      <div className="flex gap-1 overflow-x-auto justify-center mb-6">
        <button
          className={`w-8 h-8 flex items-center justify-center rounded-full border-2 text-sm font-bold flex-shrink-0 ${getStepClasses(0)}`}
          onClick={() => { setDirection(0); setStep(0); }}
        >
          H
        </button>
        {inspectionRowsData.map((row) => (
          <button
            key={row.sn}
            className={`w-8 h-8 flex items-center justify-center rounded-full border-2 text-sm font-bold flex-shrink-0 ${getStepClasses(parseInt(row.sn))}`}
            onClick={() => {
              setDirection(parseInt(row.sn) > step ? 1 : -1);
              setStep(parseInt(row.sn));
            }}
          >
            {row.sn}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" custom={direction}>
        <motion.div
          key={step}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-gray-200"
        >
          <div className="w-full bg-white rounded-full-3xl shadow-lg">
            <div className="h-3 bg-[linear-gradient(90deg,#4BB662,#F7931E,#4BB662_100%)]"></div>
            <div className="bg-[linear-gradient(#0096D6,#003B82_0%,#0096D6_40%,#0096D6_100%)] 
                            text-center py-5 flex justify-center items-center gap-4 
                            border-b border-gray-300 rounded-t-2xl relative">
              <img
  src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
  alt="Company Logo"
  onError={(e) => {
    e.target.onerror = null; // prevent infinite loop if fallback fails
    e.target.src = Logo;     // fallback to local logo
  }}
  className="absolute left-4 top-1/2 transform -translate-y-1/2 h-16 w-auto"
/>
              <ClipboardList size={28} className="text-white" />
              <h2 className="text-2xl md:text-3xl font-semibold capitalize text-white">
                {step === 0 ? "Basic Info" : inspectionRowsData[step - 1].parameter}
              </h2>
            </div>
          </div>
          <div className="p-8 text-lg space-y-6">
            {step === 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Product */}
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Product</label>
                  <div className="flex items-center gap-3">
                    <Tag size={22} className="text-gray-600 flex-shrink-0" />
                    <input
                      type="text"
  value={formData.product}
  onChange={(e) => handleChange("product", e.target.value)}
  className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none"
  placeholder="Enter product name"
  autoFocus
/>
                  </div>
                </div>
                {/* Line */}
                <div className="w-full">
                  <label className="block text-gray-700 font-medium mb-1 flex items-center gap-2">
                    <Factory size={18} className="text-gray-600" />
                    Line
                  </label>
                  <div className="relative w-full">
                    <select
                      value={formData.line}
                      onChange={(e) => handleLineSelect(e.target.value)}
                      disabled={lineGroupsLoading || lineOptions.length === 0}
                      className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none appearance-none bg-white pr-10 disabled:bg-gray-100 disabled:text-gray-500"
                    >
                      <option value="">
                        {lineGroupsLoading
                          ? "Loading lines..."
                          : lineOptions.length === 0
                          ? "No line groups configured"
                          : "Select Line"}
                      </option>
                      {lineOptions.map((opt) => (
                        <option key={opt.code} value={opt.code}>
                          {opt.label}
                        </option>
                      ))}
                      {!lineGroupsLoading &&
                        formData.line &&
                        !lineOptions.some((opt) => opt.code === formData.line) && (
                          <option value={formData.line}>
                            {formData.line} (legacy)
                          </option>
                        )}
                    </select>
                    <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center">
                      <svg className="w-4 h-4 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                      </svg>
                    </div>
                  </div>
                  {lineGroupsError && (
                    <p className="text-xs text-red-600 mt-1">{lineGroupsError}</p>
                  )}
                </div>
                {/* Date */}
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Date</label>
                  <div className="flex items-center gap-3">
                    <Calendar size={22} className="text-gray-600 flex-shrink-0" />
                    <input
                      type="date"
                      value={formData.date || new Date().toISOString().split("T")[0]}
                      onChange={(e) => handleChange("date", e.target.value)}
                      className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>
                {/* Shift */}
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Shift</label>
                  <div className="flex items-center gap-3">
                    <Layers size={22} className="text-gray-600 flex-shrink-0" />
                    <select
                      value={formData.shift}
                      onChange={(e) => handleChange("shift", e.target.value)}
                      className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    >
                      <option value="">Select Shift</option>
                      <option value="Morning">Morning</option>
                      <option value="Evening">Evening</option>
                      <option value="Night">Night</option>
                    </select>
                  </div>
                </div>
                {/* Work Order */}
                <div>
  <label className="block text-gray-700 font-medium mb-1">Work Order No</label>
  <div className="flex items-center gap-3">
    <FileText size={22} className="text-gray-600 flex-shrink-0" />
    <input
      ref={workOrderInputRef}
      type="text"
      value={formData.workOrder || "#"}
      onChange={(e) => handleChange("workOrder", e.target.value)}
      onFocus={(e) => moveCursorToEnd(e.target)}
      className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none"
    />
  </div>
</div>
                {/* Roll No */}
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Roll No</label>
                  <div className="flex items-center gap-3">
                    <FileText size={22} className="text-gray-600 flex-shrink-0" />
                    <input
                      type="text"
                      value={formData.rollNo || "#"}
                      onChange={(e) => handleChange("rollNo", e.target.value)}
                      className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6">
                {/* BASIC INFO SUMMARY */}
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-300 divide-y divide-gray-300 text-sm">
                    <thead className="bg-blue-100">
                      <tr>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <Tag size={14} className="text-gray-600" />
                            Product
                          </span>
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <Factory size={14} className="text-gray-600" />
                            Line
                          </span>
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <Calendar size={14} className="text-gray-600" />
                            Date
                          </span>
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <CheckSquare size={14} className="text-gray-600" />
                            Shift
                          </span>
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <ClipboardList size={14} className="text-gray-600" />
                            Work Order NO
                          </span>
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <span className="inline-flex items-center gap-1">
                            <FileText size={14} className="text-gray-600" />
                            Roll No
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-300">
                      <tr>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">{formData.product || "—"}</td>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">{formData.line || "—"}</td>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">
                          {formData?.date
                            ? (() => {
                              const parts = formData.date.split("-");
                              if (parts.length === 3) {
                                const [year, month, day] = parts;
                                if (year && month && day && !isNaN(new Date(year, month - 1, day).getTime())) {
                                  return `${day.padStart(2, "0")}/${month.padStart(2, "0")}/${year}`;
                                }
                              }
                              return formData.date;
                            })()
                            : "—"}
                        </td>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">{formData.shift || "—"}</td>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">{formData.workOrder || "—"}</td>
                        <td className="px-2 py-1.5 border border-gray-300 text-gray-800 text-center">{formData.rollNo || "—"}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* STATIC REFERENCE DATA */}
                <div className="p-0.1 border-gray-300 rounded-lg overflow-hidden">
                  <table className="w-full text-lg border-collapse">
                    <thead className="bg-blue-100">
                      <tr>
                        <th className="p-3 text-center border border-gray-300 font-medium">
                          <div className="flex items-center justify-center gap-2">
                            <Repeat size={20} />
                            <span>Frequency / Sampling Plan</span>
                          </div>
                        </th>
                        <th className="p-3 text-center border border-gray-300 font-medium">
                          <div className="flex items-center justify-center gap-2">
                            <FileText size={20} />
                            <span>Test Method</span>
                          </div>
                        </th>
                        <th className="p-3 text-center border border-gray-300 font-medium">
                          <div className="flex items-center justify-center gap-2">
                            <Ruler size={20} />
                            <span>Specification</span>
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="p-3 text-center border border-gray-300 align-middle whitespace-pre-line bg-white">
                          {inspectionRowsData[step - 1].frequency}
                        </td>
                        <td className="p-3 text-center border border-gray-300 align-middle bg-white">
                          {inspectionRowsData[step - 1].method || "—"}
                        </td>
                        <td className="p-3 text-center border border-gray-300 align-middle whitespace-pre-line bg-white">
                          {inspectionRowsData[step - 1].spec}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                {/* USER INPUTS */}
                <label className="block text-gray-700 font-medium mb-1">Actuals & Roll #</label>
                  <div className="flex items-center gap-3">
                    <ClipboardCheck size={22} className="text-gray-600 flex-shrink-0" />
                    <input
  type="text"
  value={formData.rows[inspectionRowsData[step - 1].sn]?.actual || ""}
  onChange={(e) => handleRowChange(inspectionRowsData[step - 1].sn, "actual", e.target.value)}
  disabled={isRowSaved || (isRow6 && !row6Fillable)}
  placeholder={isRow6 ? (row6Placeholder || "Enter actual value") : "e.g., 0.52mm, Roll# BE01-2024"}
  className={`border ${isRowSaved || (isRow6 && !row6Fillable) ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'} border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none`}
  autoFocus
/>
                 
                </div>
                <div>
                  <label className="block text-gray-700 font-medium mb-1">Remarks</label>
                  <div className="flex items-center gap-3">
                    <FileText size={22} className="text-gray-600 flex-shrink-0" />
                    <input
                      type="text"
                      value={formData.rows[inspectionRowsData[step - 1].sn]?.remarks || ""}
                      onChange={(e) => handleRowChange(inspectionRowsData[step - 1].sn, "remarks", e.target.value)}
                      disabled={isRowSaved || (isRow6 && !row6Fillable)}
                      placeholder={isRow6 && !row6Fillable ? row6Placeholder : "Optional remarks"}
                      className={`border ${isRowSaved || (isRow6 && !row6Fillable) ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'} border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none`}
                    />
                  </div>
                </div>
              </div>
            )}
            {/* Navigation Buttons */}
            <div className="flex justify-between mt-8 items-center relative">
              {step > 0 && (
                <button
                  className="px-6 py-2 bg-blue-600 rounded-lg text-white text-2xl font-bold hover:bg-blue-700 transition flex items-center justify-center disabled:bg-gray-400"
                  onClick={() => { setDirection(-1); setStep(step - 1); }}
                  disabled={isLoading}
                >
                  ←
                </button>
              )}
              {step === 0 && (
                <div className="flex-1 flex justify-center gap-4">
                  {/* ✅ BACK BUTTON ADDED HERE */}


                  {editInspectionId ? (
                    <button
                      className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition shadow-md disabled:bg-gray-400"
                      onClick={handleContinue}
                      disabled={isLoading}
                    >
                      Continue Editing
                    </button>
                  ) : (
                    <button
                      className="px-6 py-2 bg-yellow-500 text-white rounded-lg font-semibold hover:bg-yellow-600 transition shadow-md disabled:bg-gray-400"
                      onClick={handleStart}
                      disabled={isLoading}
                    >
                      {isLoading ? "Starting..." : "Start Inspection"}
                    </button>
                  )}
                </div>
              )}
              {step > 0 && (
                <div className="flex gap-4">
                  <button
                    className="px-4 py-2 bg-blue-600 text-white rounded flex items-center gap-1 hover:bg-blue-700 transition disabled:bg-gray-400"
                    onClick={handlePreview}
                    disabled={isLoading}
                  >
                    <Eye size={16} /> Preview
                  </button>
                  {step < inspectionRowsData.length && (
                    <button
                      className="px-4 py-2 bg-green-600 text-white rounded flex items-center gap-1 hover:bg-green-700 transition disabled:bg-gray-400"
                      onClick={handleSaveRow}
                      disabled={isRowSaved || (isRow6 && !row6Fillable) || isLoading}
                    >
                      <Save size={16} /> {isLoading ? "Saving..." : "Save"}
                    </button>
                  )}
                  {step < inspectionRowsData.length ? (
                    <button
                      className="px-6 py-2 bg-blue-600 text-white text-2xl font-bold rounded-lg hover:bg-blue-700 transition shadow-md flex items-center justify-center disabled:bg-gray-400"
                      onClick={() => { setDirection(1); setStep(step + 1); }}
                      disabled={isLoading}
                    >
                      →
                    </button>
                  ) : (
                    <button
                      className="px-6 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition shadow-md disabled:bg-gray-400"
                      onClick={handleSubmit}
                      disabled={isLoading || !formData.rows["6"]?.actual?.trim()}
                    >
                      {isLoading ? "Submitting..." : "Final Submit"}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
      {/* PREVIEW DRAWER */}
      <AnimatePresence>
        {showPreviewDrawer && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black z-40"
              onClick={() => setShowPreviewDrawer(false)}
            />
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.4 }}
              className="fixed top-0 right-0 w-full md:w-[90%] lg:w-[80%] h-screen bg-white z-50 overflow-y-auto"
            >
              <div className="p-6 h-full">
                <div className="flex justify-end mb-4 gap-2">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex items-center gap-2 px-4 py-1 rounded ${viewType === "normal"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-gray-200 text-gray-700"
                      }`}
                    onClick={() => setViewType("normal")}
                  >
                    <Eye size={16} /> Normal
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`flex items-center gap-2 px-4 py-1 rounded ${viewType === "report"
                      ? "bg-blue-500 text-white shadow-md"
                      : "bg-gray-200 text-gray-700"
                      }`}
                    onClick={() => setViewType("report")}
                  >
                    <FileText size={16} /> Report
                  </motion.button>
                  <button
                    className="px-3 py-1 bg-red-600 text-white rounded hover:bg-red-700"
                    onClick={() => setShowPreviewDrawer(false)}
                  >
                    Close
                  </button>
                </div>
                {/* NORMAL VIEW */}
                {/* NORMAL VIEW — Enhanced to match Report View layout */}
{viewType === "normal" && (
  <div className="max-w-6xl mx-auto p-6 bg-gradient-to-b from-blue-300 via-blue-600 to-blue-600 rounded-xl shadow-xl">
    <div className="bg-orange-100 rounded-2xl shadow-2xl overflow-hidden p-4 space-y-4">
      {/* Logo */}
      <div className="flex justify-center mb-4">
        <img
          src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
          alt="Company Logo"
          onError={(e) => (e.target.src = '')}
          className="h-20 object-contain"
        />
      </div>
      {/* Header */}
      <div className="w-full bg-blue-900 text-white p-2 flex justify-between items-center shadow-lg">
        <h2 className="text-2xl tracking-wide text-center w-full">
          In-Process First Inspection Report For POE Encapsulant
        </h2>
        <p className="text-lg">
          {formData.date
            ? (() => {
                const [year, month, day] = formData.date.split("-");
                return `${day}/${month}/${year}`;
              })()
            : "—"}
        </p>
      </div>
      {/* Basic Info */}
      <div className="grid grid-cols-5 gap-x-2 gap-y-1 border-b border-gray-300 pb-1 mb-3 text-sm">
        <p><strong>Product:</strong> {formData.product || "—"}</p>
        <p><strong>Line:</strong> {formData.line || "-"}</p>
        <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
        <p><strong>Shift:</strong> {formData.shift || "-"}</p>
        <p><strong>Work Order #:</strong> {formData.workOrder || "-"}</p>
      </div>
      {/* Inspection Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-[10px] border border-black border-collapse table-fixed break-words">
          <thead>
            <tr>
              <th className="border border-black px-1 py-1 w-6">&nbsp;</th>
              <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
              <th className="border border-black px-1 py-1 w-32">&nbsp;</th>
              <th className="border border-black px-1 py-1 w-14">&nbsp;</th>
              <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
              <th colSpan="5" className="border border-black px-1 py-1 w-60 text-center text-lg pb-2">Actuals & Roll #</th>
              <th className="border border-black px-1 py-1 w-24 text-lg pb-2">Remarks</th>
            </tr>
            <tr>
              <th className="border border-black px-1 py-1 text-lg w-6 pb-3">SN</th>
              <th className="border border-black px-1 py-1 text-lg w-36 pb-3">Test Parameter</th>
              <th className="border border-black px-1 py-1 w-32 text-lg pb-3">Frequency / Sampling plan</th>
              <th className="border border-black px-1 py-1 w-14 text-lg pb-3">Test Method</th>
              <th className="border border-black px-1 py-1 w-36 text-lg pb-3">Specification</th>
              <th className="border border-black px-1 py-1 w-12 text-center">{formData.rollNo || "—"}</th>
              <th className="border border-black px-1 py-1 w-12 text-center">—</th>
              <th className="border border-black px-1 py-1 w-12 text-center">—</th>
              <th className="border border-black px-1 py-1 w-12 text-center">—</th>
              <th className="border border-black px-1 py-1 w-12 text-center">—</th>
              <th className="border border-black px-1 py-1 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {inspectionRowsData.map((row) => {
              const snInt = parseInt(row.sn);
              const isRow1 = snInt === 1;
              const isRow2to4 = snInt >= 2 && snInt <= 4;
              const isRow7 = snInt === 7;
              const isRow8to11 = snInt >= 8 && snInt <= 11;
              const isRow14 = snInt === 14;
              const isRow15to17 = snInt >= 15 && snInt <= 17;

              return (
                <tr key={row.sn} className="break-words bg-white even:bg-gray-100">
                  <td className="border border-black px-1 py-1 text-center w-6 text-sm">
                    {row.sn}
                    {snInt === 6 ? "**" : snInt === 12 ? "***" : ""}
                  </td>
                  <td className="border border-black px-1 py-1 w-36 text-sm">{row.parameter}</td>
                  {isRow1 && (
                    <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={4}>
                      {row.frequency}
                    </td>
                  )}
                  {isRow7 && (
                    <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={5}>
                      {row.frequency}
                    </td>
                  )}
                  {isRow14 && (
                    <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={4}>
                      {row.frequency}
                    </td>
                  )}
                  {!isRow1 && !isRow2to4 && !isRow7 && !isRow8to11 && !isRow14 && !isRow15to17 && (
                    <td className="border border-black px-1 py-1 w-32 text-sm">
                      {row.frequency || "—"}
                    </td>
                  )}
                  <td className="border border-black px-1 py-1 w-14 text-center align-middle text-sm">
                    {row.method || "—"}
                  </td>
                  <td className="border border-black px-1 py-1 w-36 text-sm whitespace-pre-line">{row.spec || "—"}</td>
                  <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                    {getFieldValue(row.sn, "actual1")}
                  </td>
                  <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                  <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                  <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                  <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                  <td className="border border-black px-1 py-1 w-24 text-sm">
                    {getFieldValue(row.sn, "remarks")}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* Footer Note */}
      <div className="text-[9px] mt-1 border-t border-gray-800 pt-1">
        <p className="italic">
          Note: * indicates Major, ** indicates Critical & *** indicates test only for Renewsys, HYD customer
        </p>
      </div>
      {/* Signatures */}
      <div>
        <table className="w-full border border-gray-800 text-xs">
          <tbody>
            <tr>
              <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
                <p><strong>Checked by:</strong> {formData.checkedBy || "—"}</p>
                <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
                <p><strong>Time:</strong> {formData.checkedTime || "—"}</p>
              </td>
              <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
                <div className="mt-1 flex justify-center">
  {formData.initiatorSignature ? (
  <img
    src={formData.initiatorSignature}
    alt="Initiator Signature"
    className="h-10 object-contain border rounded"
    onError={(e) => {
      e.target.style.display = 'none';
      // Optional: show fallback in parent container
    }}
  />
) : (
  <div className="h-10 flex items-center justify-center border rounded text-gray-400 text-xs w-24">
    No signature
  </div>
)}
</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
)}
                {/* REPORT VIEW */}
                {/* REPORT VIEW — MATCHING MaterialInspectionForm.jsx LAYOUT & STYLING */}
{viewType === "report" && (
  <div className="border-4 border-gray-800 rounded-lg p-3 space-y-5 bg-white">
    {/* Report Header */}
    <div className="border border-gray-800">
      <div className="grid grid-cols-[1fr_2.5fr_1.2fr] divide-x divide-gray-800">
        <div className="flex items-center justify-center p-3">
          <img
            src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
            alt="Company Logo"
            className="h-20 object-contain"
            onError={(e) => (e.target.src = '')}
          />
        </div>
        <div className="flex items-center justify-center px-3 py-2 text-center">
          <p className="text-lg font-semibold text-gray-800 leading-tight">
            In Process and Final Inspection Report <br /> For POE Encapsulant
          </p>
        </div>
        <div className="p-1">
          <table className="w-full text-xs border-l border-gray-800">
            <tbody>
              {[
                ["Format No.", "QAD/F/131E"],
                ["Revision No.", "10"],
                ["Date", formData?.date ? formData.date.split('-').reverse().join('/') : "—"],
                ["Page", "1 of 1"]
              ].map(([label, value], i) => (
                <tr key={i} className="h-6">
                  <td className="border border-gray-800 px-2 py-0.5 font-bold bg-gray-100 whitespace-nowrap">{label}</td>
                  <td className="border border-gray-800 px-2 py-0.5 whitespace-nowrap">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
    <div className="grid grid-cols-5 gap-x-1 gap-y-1 border-b pb-1 mb-3 text-sm">
      <p><strong>Product:</strong> {formData.product || "—"}</p>
      <p><strong>Line:</strong> {formData.line || "-"}</p>
      <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
      <p><strong>Shift:</strong> {formData.shift || "-"}</p>
      <p><strong>Work Order #:</strong> {formData.workOrder || "-"}</p>
    </div>
    {/* Inspection Table */}
    <div className="overflow-x-auto">
      <table className="w-full text-[10px] border border-black border-collapse table-fixed break-words">
        <thead>
          <tr>
            <th className="border border-black px-1 py-1 w-6">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-32">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-14">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
            <th colSpan="5" className="border border-black px-1 py-1 w-60 text-center text-lg pb-2">Actuals & Roll #</th>
            <th className="border border-black px-1 py-1 w-24 text-lg pb-2">Remarks</th>
          </tr>
          <tr>
            <th className="border border-black px-1 py-1 text-lg w-6 pb-3">SN</th>
            <th className="border border-black px-1 py-1 text-lg w-36 pb-3">Test Parameter</th>
            <th className="border border-black px-1 py-1 w-32 text-lg pb-3">Frequency / Sampling plan</th>
            <th className="border border-black px-1 py-1 w-14 text-lg pb-3">Test Method</th>
            <th className="border border-black px-1 py-1 w-36 text-lg pb-3">Specification</th>
            <th className="border border-black px-1 py-1 w-12 text-center">{formData.rollNo || "—"}</th>
            <th className="border border-black px-1 py-1 w-12 text-center">—</th>
            <th className="border border-black px-1 py-1 w-12 text-center">—</th>
            <th className="border border-black px-1 py-1 w-12 text-center">—</th>
            <th className="border border-black px-1 py-1 w-12 text-center">—</th>
            <th className="border border-black px-1 py-1 w-24"></th>
          </tr>
        </thead>
        <tbody>
          {staticRows.map((row) => {
            const sn = row.sn;
            const snInt = parseInt(sn);
            const isRow1 = snInt === 1;
            const isRow2to4 = snInt >= 2 && snInt <= 4;
            const isRow7 = snInt === 7;
            const isRow8to11 = snInt >= 8 && snInt <= 11;
            const isRow14 = snInt === 14;
            const isRow15to17 = snInt >= 15 && snInt <= 17;

            return (
              <tr key={sn} className="break-words">
                <td className="border border-black px-1 py-1 text-center w-6 text-sm">
                  {sn}
                  {snInt === 6 ? "**" : snInt === 12 ? "***" : ""}
                </td>
                <td className="border border-black px-1 py-1 w-36 text-sm">{row.parameter}</td>
                {isRow1 && (
                  <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={4}>
                    {row.frequency}
                  </td>
                )}
                {isRow7 && (
                  <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={5}>
                    {row.frequency}
                  </td>
                )}
                {isRow14 && (
                  <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={4}>
                    {row.frequency}
                  </td>
                )}
                {!isRow1 && !isRow2to4 && !isRow7 && !isRow8to11 && !isRow14 && !isRow15to17 && (
                  <td className="border border-black px-1 py-1 w-32 text-sm">
                    {row.frequency || "—"}
                  </td>
                )}
                <td className="border border-black px-1 py-1 w-14 text-center align-middle text-sm">
                  {row.method || "—"}
                </td>
                <td className="border border-black px-1 py-1 w-36 text-sm whitespace-pre-line">{row.spec || "—"}</td>
                <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                  {getFieldValue(sn, "actual1")}
                </td>
                <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                <td className="border border-black px-1 py-1 w-12 text-center text-sm">—</td>
                <td className="border border-black px-1 py-1 w-24 text-sm">
                  {getFieldValue(sn, "remarks")}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    <div className="text-[9px] mt-1 border-t border-gray-800 pt-1">
      <p className="italic">
        Note: * indicates Major, ** indicates Critical & *** indicates test only for Renewsys, HYD customer
      </p>
    </div>
    <div>
      <table className="w-full border border-gray-800 text-xs">
        <tbody>
          <tr>
            <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
              <p><strong>Checked by:</strong> {formData.checkedBy || "—"}</p>
              <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
              <p><strong>Time:</strong> {formData.checkedTime || "—"}</p>
            </td>
            <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
              <div className="mt-1 flex justify-center">
  {formData.initiatorSignature ? (
    <img
      src={formData.initiatorSignature}
      alt="Initiator Signature"
      className="h-10 object-contain border rounded"
      onError={(e) => (e.target.style.display = 'none')}
    />
  ) : (
    <div className="h-10 flex items-center justify-center border rounded text-gray-400 text-xs w-24">
      No signature
    </div>
  )}
</div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
)}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
   {showEmailModal && (
 <EmailNotificationModal
  isOpen={true}
  onClose={() => setShowEmailModal(false)}
  inspectionId={inspectionId}
  onProceed={async () => { // ← renamed to "onProceed"
    try {
      setIsLoading(true);
      const response = await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}/rows`, {
        status: "SUBMITTED"
      });
      if (response.data.success) {
        alert("✅ Inspection submitted successfully!");
        updateGelContentReminder(inspectionId, { row6Filled: true, status: "SUBMITTED" });
        if (onClose) onClose();
        else navigate('/dashboard');
      }
    } catch (err) {
      alert("Submission failed: " + (err.response?.data?.message || err.message));
    } finally {
      setIsLoading(false);
    }
  }}
/>
)}
    </div>

    
  );
}