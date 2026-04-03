// src/components/comform/MaterialInspectionForm.jsx
import React, { useEffect, useState, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import signatureImg from "../../assets/OperatorSign.png";
import logoUrl from '../../assets/RenewsysLogo.png';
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
  Factory
} from "lucide-react";

// 📊 EXACT SAME TEST PARAMETERS AS InspectionPreview.jsx
const TEST_PARAMETERS = [
  {
    id: 1,
    title: "Visual Defects & Slippery Check on Glass",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "Visual",
    spec: "No Foreign matters, color, texture & No Undulance on Roll dia CD spread σ should be ≤ 20. No edge humps.\nNo Slippery",
  },
  {
    id: 2,
    title: "Thickness",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/003",
    spec: "As Per W.O +10 %, -5% (µ)",
  },
  {
    id: 3,
    title: "Roll Width",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/006",
    spec: "As Per W.O +1.0/-0 (mm)",
  },
  {
    id: 4,
    title: "Thermal Shrinkage",
    frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)",
    method: "QAD/TMD/004",
    spec: "MD ≤2%\nTD ≤1%",
  },
  {
    id: 5,
    title: "DSC",
    frequency: "Initial start 1st to 3rd roll &\n1 roll per shift i.e. At the start of shift or For Job change over (Recipe)",
    method: "QAD/TMD/001",
    spec: "10-20 J/gm",
  },
  {
    id: 6,
    title: "Gel Content (Soxhlet)",
    frequency: "For regular, 1 roll / night shift or For Job change over (Recipe) irrespective of shift for OK roll",
    method: "QAD/TMD/002",
    spec: "≥70%",
  },
  {
    id: 7,
    title: "Adhesion (Peel bond) with Glass",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)",
    method: "QAD/TMD/007",
    spec: "≥100 N/cm",
  },
  {
    id: 8,
    title: "Adhesion (Peel bond) with Back sheet",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)",
    method: "QAD/TMD/007",
    spec: "≥100 N/cm",
  },
  {
    id: 9,
    title: "UV cut-off wavelength",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)",
    method: "QAD/TMD/005",
    spec: "360±30nm (For E360)\n230±30nm (For EUVT)",
  },
  {
    id: 10,
    title: "Optical Transmittance",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)",
    method: "QAD/TMD/005",
    spec: "≥91%",
  },
  {
    id: 11,
    title: "Yellowness Index-YI (Before PCT)",
    frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)",
    method: "QAD/TMD/005",
    spec: "<1.0",
  },
  {
    id: 12,
    title: "YI (After PCT)",
    frequency: "01 sample / WO",
    method: "QAD/TMD/005",
    spec: "<3.0",
  },
  {
    id: 13,
    title: "Volume Resistivity",
    frequency: "01 roll / shift",
    method: "RND/SOP/008",
    spec: "≥1×10¹⁵ Ω·cm",
  },
  {
    id: 14,
    title: "Tensile Strength",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/003",
    spec: "15 MPa ±4",
  },
  {
    id: 15,
    title: "Elongation at Break",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/003",
    spec: "≥600%",
  },
  {
    id: 16,
    title: "Shore Hardness",
    frequency: "One roll/day (at start of Night shift)",
    method: "RND/SOP/007",
    spec: "65±5 [Shore \"A\"]",
  },
  {
    id: 17,
    title: "COF",
    frequency: "One roll/day (at start of Night shift)",
    method: "QAD/TMD/028",
    spec: "≥0.9",
  },
  {
    id: 18,
    title: "Tearing Strength",
    frequency: "01 roll / shift",
    method: "-",
    spec: "≥11 MPa",
  },
  {
    id: 19,
    title: "Fitness - Packing Material",
    frequency: "01 roll / shift",
    method: "-",
    spec: "Fitment Height should be Ok with C-Box, No Box deformation, Proper Pallet as per approved design\nNo visual Defect",
  },
  {
    id: 20,
    title: "Hot Spot Test & Backsheet Peel off testing",
    frequency: "One roll/day (at start of First shift)",
    method: "RND/SOP/011",
    spec: "Scotch tape - No Delamination on Backsheet",
  },
  {
    id: 21,
    title: "Surface Resistivity",
    frequency: "01 roll / week",
    method: "RND/SOP/008",
    spec: "≥1×10¹⁴ Ω/sq",
  },
  {
    id: 22,
    title: "Crosslinking Degree (by Swelling Test)",
    frequency: "01 roll / batch",
    method: "QAD/TMD/009",
    spec: "≥75%",
  },
];

const inspectionRowsData = TEST_PARAMETERS.map(item => ({
  sn: String(item.id),
  parameter: item.title,
  frequency: item.frequency,
  method: item.method,
  spec: item.spec
}));

export default function MaterialInspectionForm({ onClose, editInspectionId }) {
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(0);
  const [inspectionId, setInspectionId] = useState(editInspectionId || null);
  const [savedRows, setSavedRows] = useState({});
  const [showPreviewDrawer, setShowPreviewDrawer] = useState(false);
  const [viewType, setViewType] = useState("normal");
  const [isLoading, setIsLoading] = useState(false);
  const [dynamicLogo, setDynamicLogo] = useState(null);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const navigate = useNavigate();
  const workOrderInputRef = useRef(null);

  const initialRows = inspectionRowsData.reduce((acc, row) => {
    acc[row.sn] = { actual: "", remarks: "" };
    return acc;
  }, {});

  const [formData, setFormData] = useState({
    product: "",
    line: "",
    date: new Date().toISOString().split('T')[0],
    shift: "",
    workOrder: "",
    rollNo: "",
    rows: initialRows,
    checkedBy: "",
    role: "",
    checkedDate: new Date().toISOString().split('T')[0],
    checkedTime: new Date().toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    startTime: null,
  });

  // Fetch dynamic logo
  useEffect(() => {
    const fetchLogo = async () => {
      try {
        const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo');
        if (response.ok) {
          const blob = await response.blob();
          setDynamicLogo(URL.createObjectURL(blob));
        }
      } catch (err) {
        console.warn('Failed to load dynamic logo:', err);
      }
    };
    fetchLogo();
    return () => {
      if (dynamicLogo) URL.revokeObjectURL(dynamicLogo);
    };
  }, []);

  // Load user & existing inspection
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

  // LIVE countdown for Row 6
  const currentTime = Date.now();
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
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `Remaining: ${minutes}m ${seconds}s`;
  }, [formData.startTime, currentTime]);

  // ✅ START INSPECTION — creates DB record
  const handleStart = async () => {
    const { product, line, date, shift, workOrder, rollNo } = formData;
    if (!product || !line || !date || !shift || !workOrder || !rollNo) {
      alert("Please fill all basic information fields");
      return;
    }
    const storedUser = localStorage.getItem('user');
    let userObj = storedUser ? JSON.parse(storedUser) : null;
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
      formName: "Material Inspection Report For EPE Encapsulant",
      initiatorSignature: userObj?.id
        ? `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/${userObj.id}/signature`
        : null,
      status: "OPEN"
    };
    try {
      setIsLoading(true);
      const res = await axios.post("https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data", payload);
      if (res.data.success) {
        const id = res.data.data.id;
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

  // Save row
  const handleSaveRow = async () => {
    if (!inspectionId) {
      alert("No inspection ID found. Please start the inspection first.");
      return;
    }
    const sn = inspectionRowsData[step - 1].sn;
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
        alert("✅ Row saved successfully!");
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

  // ✅ FINAL SUBMIT — enforce Row 6 & open email modal
  const handleSubmit = () => {
    if (!inspectionId) {
      alert("Please start the inspection first by filling basic info and clicking 'Start Inspection'.");
      return;
    }
    const row6Filled = formData.rows["6"]?.actual?.trim() !== "";
    if (!row6Filled) {
      alert("Row 6 (Gel Content) must be filled before submission.");
      return;
    }
    setShowEmailModal(true);
  };

  const handleProceedAfterEmail = async () => {
    try {
      setIsLoading(true);
      const response = await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}/rows`, {
        status: "SUBMITTED"
      });
      if (response.data.success) {
        alert("✅ Inspection submitted successfully!");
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
      setShowEmailModal(false);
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
    if (status === "pending") return "bg-indigo-200 text-black border-yellow-500";
    return "bg-white text-gray-800 border-gray-400";
  };

  const variants = {
    enter: (dir) => ({ x: dir > 0 ? 300 : -300, opacity: 0 }),
    center: { x: 0, opacity: 1, transition: { duration: 0.4 } },
    exit: (dir) => ({ x: dir > 0 ? -300 : 300, opacity: 0, transition: { duration: 0.4 } }),
  };

  const isRowSaved = step > 0 && savedRows[inspectionRowsData[step - 1].sn];
  const isRow6 = step === 6;

  // ✅ Prevent navigation beyond step 0 without starting
  const canNavigateBeyondHome = inspectionId || editInspectionId;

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

  // Helper to get field value (only actual1 used)
  const getFieldValue = (sn, field) => {
    const row = formData?.rows?.[sn];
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

  // Material type detection
  const materialType = formData?.formName?.includes("EPE") ? "EPE" : "POE";

  return (
    <div className="max-w-6xl mx-auto p-6 relative">
      {/* Persistent Header */}
      <div className="flex justify-between items-center mb-4 border-b pb-2">
        <button
          className="px-4 py-2 text-blue-600 font-semibold flex items-center gap-4"
          onClick={() => {
            if (onClose) onClose();
            else navigate('/dashboard');
          }}
        >
          ← Back to Dashboard
        </button>
        <h1 className="text-3xl capitalize text-gray-900 text-center">
         In  process  and Final   Inspection  Report  for  EPE  Encapsulant
CONSERV E2P 360     CONSERV E2P UVT
        </h1>
        <div className="w-24"></div>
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
              if (!canNavigateBeyondHome && parseInt(row.sn) > 0) {
                alert("Please start the inspection first.");
                return;
              }
              setDirection(parseInt(row.sn) > step ? 1 : -1);
              setStep(parseInt(row.sn));
            }}
            disabled={!canNavigateBeyondHome && parseInt(row.sn) > 0}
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
            {/* ✅ Exact same accent bar as RenewSys.jsx */}
            <div className="h-3 bg-[linear-gradient(90deg,#4BB662,#F7931E,#4BB662_100%)]"></div>
            <div className="bg-[linear-gradient(#0096D6,#003B82_0%,#0096D6_40%,#0096D6_100%)] text-center py-5 flex justify-center items-center gap-4 border-b border-gray-300 rounded-t-2xl relative">
              <img
                src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
                alt="Company Logo"
                onError={(e) => (e.target.src = '')}
                className="absolute left-6 top-1/2 transform -translate-y-1/2 h-16 w-auto"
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
                    <Factory size={18} className="text-gray-600" /> Line
                  </label>
                  <select
                    value={formData.line}
                    onChange={(e) => handleChange("line", e.target.value)}
                    className="border border-gray-300 p-3 rounded-lg w-full text-base focus:ring-2 focus:ring-yellow-400 focus:outline-none appearance-none bg-white pr-10"
                  >
                    <option value="">Select Line</option>
                    <option value="BE-1">BE-1</option>
                    <option value="BE-2">BE-2</option>
                    <option value="BE-3">BE-3</option>
                    <option value="BE-4">BE-4</option>
                    <option value="BE-5">BE-5</option>
                    <option value="BE-6">BE-6</option>
                    <option value="BE-7">BE-7</option>
                  </select>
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
                {/* BASIC INFO SUMMARY — with DD/MM/YYYY */}
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-300 divide-y divide-gray-300 text-sm">
                    <thead className="bg-blue-100">
                      <tr>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <Tag size={14} className="text-gray-600" /> Product
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <Factory size={14} className="text-gray-600" /> Line
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <Calendar size={14} className="text-gray-600" /> Date
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <CheckSquare size={14} className="text-gray-600" /> Shift
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <ClipboardList size={14} className="text-gray-600" /> Work Order NO
                        </th>
                        <th className="px-2 py-1.5 font-medium text-gray-700 border border-gray-300 text-center">
                          <FileText size={14} className="text-gray-600" /> Roll No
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
                <div>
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
                      onClick={() => {
                        if (!canNavigateBeyondHome) {
                          alert("Please start the inspection first.");
                          return;
                        }
                        setDirection(1); setStep(step + 1);
                      }}
                      disabled={isLoading || !canNavigateBeyondHome}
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
        animate={{ opacity: 0.5}}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black z-40"
        onClick={() => setShowPreviewDrawer(false)}
      />
      <motion.div
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "tween", duration: 0.8 }}
        className="fixed top-0 right-0 w-full md:w-[90%] lg:w-[80%] h-screen bg-white z-50 overflow-y-auto"
      >
        <div className="p-6 h-full">
          <div className="flex justify-end mb-4 gap-2">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`flex items-center gap-2 px-4 py-1 rounded ${viewType === "normal" ? "bg-blue-600 text-white shadow-md" : "bg-gray-200 text-gray-700"}`}
              onClick={() => setViewType("normal")}
            >
              <Eye size={16} /> Normal
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className={`flex items-center gap-2 px-4 py-1 rounded ${viewType === "report" ? "bg-blue-600 text-white shadow-md" : "bg-gray-200 text-gray-700"}`}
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

{/* NORMAL VIEW — EXACT MATCH TO IMAGE */}
{viewType === "normal" && (
  <div className="border-8 border-black p-3 bg-orange-100 max-w-6xl mx-auto">
    {/* Header — Solid Dark Blue */}
     {/* Header */}
              <div className="border border-black bg-indigo-100 text-black">
                <div className="grid grid-cols-[1fr_2.5fr_1.2fr] divide-x divide-black">
                  <div className="p-1 flex justify-center">
                    <img
                      src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
                      alt="Logo"
                      className="h-16 object-contain"
                      onError={(e) => (e.target.src = '')}
                    />
                  </div>
                  <div className="px-2 py-0.5 text-center">
                    <p className="text-2xl  font-bold leading-tight">
                      In Process and Final Inspection Report for EPE Encapsulant CONSERV E2P 360 CONSERV E2P UVT
                    </p>
                  </div>
                  <div className="p-0.5">
                    <table className="w-full text-[11px] border-l border-black bg-indigo-100">
                      <tbody>
                        {[
                          ["Format No.", "QAD/F/131E"],
                          ["Revision No.", "10"],
                          ["Date", formData.date?.split('-').reverse().join('/') || "25/02/2025"],
                          ["Page", "1 of 1"]
                        ].map(([label, value], i) => (
                          <tr key={i} className="h-4">
                            <td className="border border-black px-1 py-0 font-bold bg-indigo-100 whitespace-nowrap">{label}</td>
                            <td className="border border-black px-1 py-0 whitespace-nowrap">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
                     {/* Product Info */}
              <div className="border border-black mt-1">
                <div className="grid grid-cols-6 gap-0 text-[10px]">
                  <div className="border-r border-black p-0.5"><strong>Product:</strong> {formData.product || "CONSERV E2P 360/CONSERV E2P UVT"}</div>
                  <div className="border-r border-black p-0.5"><strong>EVA LINE:</strong> {formData.line || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Date:</strong> {formData.checkedDate?.split('-').reverse().join('/') || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Shift:</strong> {formData.shift || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Work Order #:</strong> {formData.workOrder || "—"}</div>
                  <div className="p-0.5"></div>
                </div>
              </div>



    {/* Main Inspection Table — Exact Match to Image */}
    <div className="overflow-x-auto">
      <table className="w-full text-[10px] border border-black border-collapse table-fixed break-words">
        <thead>
          <tr>
            <th className="border border-black px-1 py-1 w-6">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-32">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-14">&nbsp;</th>
            <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
            <th colSpan="5" className="border border-black px-1 py-1 w-60 text-center">Actuals & Roll #</th>
            <th className="border border-black px-1 py-1 w-24">Remarks</th>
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

    {/* Signature Block */}
    <div className="mt-2">
      <table className="w-full border border-gray-800 text-xs">
        <tbody>
          <tr>
            <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
              <p><strong>Checked by:</strong> {formData.checkedBy || "—"}</p>
              <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
              <p><strong>Time:</strong> {formData.checkedTime || "—"}</p>
            </td>
            <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
              <p><strong>Approved by:</strong> {"—"}</p>
               <div className="h-10 flex items-center justify-center border rounded text-gray-400 text-xs w-24">
      No signature
    </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
)}
{/* REPORT VIEW — NO COLORS, PRINT-READY */}
          {viewType === "report" && (
            <div className="border-2 border-black p-3 bg-white">
              {/* Header */}
              <div className="border border-black">
                <div className="grid grid-cols-[1fr_2.5fr_1.2fr] divide-x divide-black">
                  <div className="p-1 flex justify-center">
                    <img
                      src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
                      alt="Logo"
                      className="h-16 object-contain"
                      onError={(e) => (e.target.src = '')}
                    />
                  </div>
                  <div className="px-2 py-0.5 text-center">
                    <p className="text-[18px] font-bold leading-tight">
                     In Process and Final Inspection Report for EPE Encapsulant CONSERV E2P 360 CONSERV E2P UVT
                    </p>
                  </div>
                  <div className="p-0.5">
                    <table className="w-full text-[9px] border-l border-black">
                      <tbody>
                        {[
                          ["Format No.", "QAD/F/131E"],
                          ["Revision No.", "10"],
                          ["Date", formData.date?.split('-').reverse().join('/') || "25/02/2025"],
                          ["Page", "1 of 1"]
                        ].map(([label, value], i) => (
                          <tr key={i} className="h-4">
                            <td className="border border-black px-1 py-0 font-bold bg-gray-100 whitespace-nowrap">{label}</td>
                            <td className="border border-black px-1 py-0 whitespace-nowrap">{value}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Product Info */}
              <div className="border border-black mt-1">
                <div className="grid grid-cols-6 gap-0 text-[12px]">
                  <div className="border-r border-black p-0.5"><strong>Product:</strong> {formData.product || "CONSERV E2P 360/CONSERV E2P UVT"}</div>
                  <div className="border-r border-black p-0.5"><strong>EVA LINE:</strong> {formData.line || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Date:</strong> {formData.checkedDate?.split('-').reverse().join('/') || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Shift:</strong> {formData.shift || "—"}</div>
                  <div className="border-r border-black p-0.5"><strong>Work Order #:</strong> {formData.workOrder || "—"}</div>
                  <div className="p-0.5"></div>
                </div>
              </div>

              {/* Inspection Table */}
              <div className="overflow-x-auto mt-2">
                <table className="w-full text-[14px] border border-black border-collapse table-fixed break-words">
                  <thead>
                    <tr>
                      <th className="border border-black px-1 py-1 w-6">&nbsp;</th>
                      <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
                      <th className="border border-black px-1 py-1 w-32">&nbsp;</th>
                      <th className="border border-black px-1 py-1 w-14">&nbsp;</th>
                      <th className="border border-black px-1 py-1 w-36">&nbsp;</th>
                      <th colSpan="5" className="border border-black px-1 py-1 w-60 text-center">Actuals & Roll #</th>
                      <th className="border border-black px-1 py-1 w-24">Remarks</th>
                    </tr>
                    <tr>
                      <th className="border border-black px-1 py-1 text-[14px] w-6">SN</th>
                      <th className="border border-black px-1 py-1 text-[14px] w-36">Test Parameter</th>
                      <th className="border border-black px-1 py-1 w-32 text-[14px]">Frequency / Sampling plan</th>
                      <th className="border border-black px-1 py-1 w-14 text-[14px]">Test Method</th>
                      <th className="border border-black px-1 py-1 w-36 text-[14px]">Specification</th>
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
                      const sn = parseInt(row.sn);
                      const isRow1 = sn === 1;
                      const isRow2to4 = sn >= 2 && sn <= 4;
                      const isRow7 = sn === 7;
                      const isRow8to11 = sn >= 8 && sn <= 11;
                      const isRow14 = sn === 14;
                      const isRow15to17 = sn >= 15 && sn <= 17;
                      return (
                        <tr key={row.sn} className="break-words">
                          <td className="border border-black px-1 py-1 text-center w-6 text-[12px]">
                            {row.sn}
                            {sn === 6 ? "**" : sn === 12 ? "***" : ""}
                          </td>
                          <td className="border border-black px-1 py-1 w-36 text-[12px]">{row.parameter}</td>
                          {isRow1 && (
                            <td className="border border-black px-1 py-1 align-top w-32 text-[12px]" rowSpan={4}>
                              {row.frequency}
                            </td>
                          )}
                          {isRow7 && (
                            <td className="border border-black px-1 py-1 align-top w-32 text-[12px]" rowSpan={5}>
                              {row.frequency}
                            </td>
                          )}
                          {isRow14 && (
                            <td className="border border-black px-1 py-1 align-top w-32 text-[12px]" rowSpan={4}>
                              {row.frequency}
                            </td>
                          )}
                          {!isRow1 && !isRow2to4 && !isRow7 && !isRow8to11 && !isRow14 && !isRow15to17 && (
                            <td className="border border-black px-1 py-1 w-32 text-[12px]">
                              {row.frequency || "—"}
                            </td>
                          )}
                          <td className="border border-black px-1 py-1 w-14 text-center align-middle text-[12px]">
                            {row.method || "—"}
                          </td>
                          <td className="border border-black px-1 py-1 w-36 text-[12px] whitespace-pre-line">{row.spec || "—"}</td>
                          <td className="border border-black px-1 py-1 w-12 text-center text-[12px]">
                            {getFieldValue(row.sn, "actual1")}
                          </td>
                          <td className="border border-black px-1 py-1 w-12 text-center text-[12px]">—</td>
                          <td className="border border-black px-1 py-1 w-12 text-center text-[12px]">—</td>
                          <td className="border border-black px-1 py-1 w-12 text-center text-[12px]">—</td>
                          <td className="border border-black px-1 py-1 w-12 text-center text-[12px]">—</td>
                          <td className="border border-black px-1 py-1 w-24 text-[12px]">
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

              {/* Signature Block */}
              <div className="mt-2">
                <table className="w-full border border-gray-800 text-[10px]">
                  <tbody>
                    <tr>
                      <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
                        <p><strong>Checked by:</strong> {formData.checkedBy || "—"}</p>
                        <p><strong>Date:</strong> {formData.checkedDate ? new Date(formData.checkedDate).toLocaleDateString('en-GB') : "—"}</p>
                        <p><strong>Time:</strong> {formData.checkedTime || "—"}</p>
                      </td>
                      <td className="w-1/2 border border-gray-800 px-2 py-1 align-top">
                        <p><strong>Approved by:</strong> {"—"}</p>
                         <div className="h-10 flex items-center justify-center border rounded text-gray-400 text-xs w-24">
      No signature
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

      {/* EMAIL NOTIFICATION MODAL */}
      {showEmailModal && (
        <EmailNotificationModal
          isOpen={true}
          onClose={() => setShowEmailModal(false)}
          inspectionId={inspectionId}
          onProceed={handleProceedAfterEmail}
        />
      )}
    </div>
  );
}