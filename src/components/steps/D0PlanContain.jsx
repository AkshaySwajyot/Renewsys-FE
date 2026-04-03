// src/components/steps/D0PlanContain.jsx
import React, { useState, useEffect, useMemo } from "react";
import {
  Hash,
  Factory,
  Package,
  Barcode,
  AlertCircle,
  CalendarDays,
  User,
  Info,
  X,
  FileText,
  Users,
  Video,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  Mail,
  Eye,
  CheckCircle,
  XCircle,
} from "lucide-react";
import Tippy from "@tippyjs/react";
import "tippy.js/dist/tippy.css";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import Drawer from "../Drawer";
import axios from "axios";
import { createForumGroup } from "../forum/Api/forumapi";
import FinalPreview from "./FinalPreview";

// import { useAuth } from "../context/AuthContext"; // 👈 Adjust path as needed
import { useAuth } from "../../components/context/AuthContext";

const companies = [
  { name: "TTK Prestige", logo: "/logos/ttk-prestige.png" },
  { name: "Boeing", logo: "/logos/boeing.png" },
  { name: "Feather Light Furniture", logo: "/logos/feather-light.png" },
];

function InputField({ label, name, value, onChange, type = "text", required = false, error }) {
  return (
    <div>
      <label className="text-sm font-medium text-gray-600 flex items-center">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>
      <input
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500 ${
          error ? "border-red-500" : "border-gray-300"
        }`}
      />
      {error && <p className="mt-1 text-xs sm:text-sm text-red-600">{error}</p>}
    </div>
  );
}

export default function D0PlanContain({ eventId = null, updateParent }) {
  const { user, isInitiator, isHOD } = useAuth(); // 👈 GET USER & ROLES
  
  const [formData, setFormData] = useState({
    eventNo: eventId || "",
    plantLine: "",
    partName: "",
    lotSerial: "",
    defectCode: "",
    dateDiscovered: "",
    reportedBy: "",
    personName: "",
    department: "",
    companyName: "",
    companyLogo: "",
    contactPerson: "",
    phone: "",
    email: "",
    additionalEmails: [],
    countryCode: "+91",
    pictures: [],
    reports: [],
    videos: [],
    status: "draft",      // 👈 ADD STATUS
    currentStep: "d0",    // 👈 ADD CURRENT STEP
  });
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const API_BASE_URL = "https://qsutrarmsclm.hub.swajyot.co.in:8472";
  const API_URL_JSON = `${API_BASE_URL}/api/eightd/data`;

  // Fetch existing data
  useEffect(() => {
    const fetchData = async () => {
      if (!eventId) return;
      setLoading(true);
      try {
        const res = await axios.get(`${API_URL_JSON}/${eventId}`);
        if (res.data.success && res.data.data) {
          const backendData = res.data.data.content?.d0?.[0];
          if (backendData) {
            let additionalEmails = [];
            if (Array.isArray(backendData.additionalEmails)) {
              additionalEmails = backendData.additionalEmails.filter(e => e);
            } else if (typeof backendData.additionalEmails === 'string' && backendData.additionalEmails.trim()) {
              additionalEmails = backendData.additionalEmails
                .split(',')
                .map(e => e.trim())
                .filter(e => e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
            }
            setFormData({
              ...backendData,
              status: res.data.data.status || "draft",       // 👈 LOAD STATUS
              currentStep: res.data.data.currentStep || "d0", // 👈 LOAD CURRENT STEP
              additionalEmails,
              pictures: backendData.pictures || [],
              reports: backendData.reports || [],
              videos: backendData.videos || [],
            });
          }
        }
      } catch (err) {
        console.error("⚠️ Error fetching D0 ", err);
        alert(`Failed to load D0 data for event ${eventId}.`);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [eventId]);

  // ✅ ALL HANDLERS DEFINED BEFORE RETURN
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleAdditionalEmailChange = (index, value) => {
    const newEmails = [...formData.additionalEmails];
    newEmails[index] = value;
    setFormData(prev => ({ ...prev, additionalEmails: newEmails }));
    if (errors[`email_${index}`]) {
      setErrors(prev => {
        const updated = { ...prev };
        delete updated[`email_${index}`];
        return updated;
      });
    }
  };

  const addEmailField = () => {
    setFormData(prev => ({
      ...prev,
      additionalEmails: [...prev.additionalEmails, ""]
    }));
  };

  const removeEmailField = (index) => {
    const newEmails = formData.additionalEmails.filter((_, i) => i !== index);
    setFormData(prev => ({ ...prev, additionalEmails: newEmails }));
    if (errors[`email_${index}`]) {
      setErrors(prev => {
        const updated = { ...prev };
        delete updated[`email_${index}`];
        return updated;
      });
    }
  };

  const handleFileUpload = (e, type = "image") => {
    const files = Array.from(e.target.files || []);
    const filtered = files.filter((file) => {
      if (type === "image") return /\.(jpe?g|png|gif|webp)$/i.test(file.name);
      if (type === "pdf") return /\.pdf$/i.test(file.name);
      if (type === "video") return /\.(mp4|webm|mov|avi)$/i.test(file.name);
      return false;
    });
    if (filtered.length !== files.length) {
      alert(`Some files were ignored. Only valid ${type} files allowed.`);
    }
    const newFiles = filtered.map((file) => ({
      id: null,
      name: file.name,
      type: file.type,
      size: file.size,
      title: file.name,
      description: "",
      file: file,
      url: URL.createObjectURL(file),
    }));
    const key = type === "image" ? "pictures" : type === "pdf" ? "reports" : "videos";
    setFormData((prev) => ({
      ...prev,
      [key]: [...prev[key], ...newFiles],
    }));
  };

  const removeFile = (index, type = "image") => {
    const key = type === "image" ? "pictures" : type === "pdf" ? "reports" : "videos";
    setFormData((prev) => {
      const updatedFiles = [...prev[key]];
      const removedFile = updatedFiles.splice(index, 1)[0];
      if (removedFile?.url) URL.revokeObjectURL(removedFile.url);
      return { ...prev, [key]: updatedFiles };
    });
  };

  const validateEmails = () => {
    const newErrors = { ...errors };
    Object.keys(newErrors).forEach(key => {
      if (key.startsWith('email_')) delete newErrors[key];
    });
    let isValid = true;
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      newErrors.email = "Invalid email format";
      isValid = false;
    }
    formData.additionalEmails.forEach((email, idx) => {
      const trimmed = email.trim();
      if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        newErrors[`email_${idx}`] = "Invalid email format";
        isValid = false;
      }
    });
    setErrors(newErrors);
    return isValid;
  };

  const validateForm = () => {
    const newErrors = {};
    const requiredFields = ["eventNo", "plantLine", "partName", "defectCode"];
    requiredFields.forEach(field => {
      if (!formData[field]?.toString().trim()) {
        newErrors[field] = `${field.charAt(0).toUpperCase() + field.slice(1)} is required`;
      }
    });
    if (formData.pictures.length === 0) {
      newErrors.pictures = "At least one picture is required.";
    }
    const emailsValid = validateEmails();
    if (!emailsValid) Object.assign(newErrors, errors);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 👇 NEW: HOD APPROVAL HANDLERS
  const handleApprove = async () => {
    if (!eventId) return;
    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE_URL}/api/eightd/approve/${eventId}`, {
        userEmail: user.email
      });
      if (res.data.success) {
        setFormData(prev => ({
          ...prev,
          status: "in progress",
          currentStep: "d1"
        }));
        alert("✅ Document approved! Proceeding to D1.");
        if (updateParent) {
          updateParent([
            {
              ...formData,
              status: "in progress",
              currentStep: "d1"
            }
          ]);
        }
      }
    } catch (err) {
      alert("Approval failed: " + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!eventId) return;
    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE_URL}/api/eightd/reject/${eventId}`, {
        userEmail: user.email
      });
      if (res.data.success) {
        setFormData(prev => ({
          ...prev,
          status: "rejected",
          currentStep: "d0"
        }));
        alert("❌ Document rejected. Cannot proceed further.");
        if (updateParent) {
          updateParent([
            {
              ...formData,
              status: "rejected",
              currentStep: "d0"
            }
          ]);
        }
      }
    } catch (err) {
      alert("Rejection failed: " + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!isInitiator) {
      alert("Only initiators can submit D0 forms.");
      return;
    }
    if (!validateForm()) {
      alert("Please fix the errors before submitting.");
      return;
    }
    setSubmitted(true);
    setLoading(true);
    try {
      const formDataToSend = new FormData();
      
      // 👇 INCLUDE STATUS AND USER INFO
      const jsonPayload = {
        status: "approval pending",
        currentStep: "d0",
        submittedBy: user.email,
        submittedAt: new Date().toISOString(),
        d0: [{
          eventNo: formData.eventNo,
          plantLine: formData.plantLine,
          partName: formData.partName,
          lotSerial: formData.lotSerial,
          defectCode: formData.defectCode,
          dateDiscovered: formData.dateDiscovered,
          reportedBy: formData.reportedBy,
          personName: formData.personName,
          department: formData.department,
          companyName: formData.companyName,
          companyLogo: formData.companyLogo,
          contactPerson: formData.contactPerson,
          phone: formData.phone,
          email: formData.email,
          additionalEmails: formData.additionalEmails.filter(e => e.trim()),
          countryCode: formData.countryCode,
        }]
      };
      formDataToSend.append('jsonContent', JSON.stringify(jsonPayload));
      const allFiles = [...formData.pictures, ...formData.reports, ...formData.videos];
      allFiles.forEach((fileObj) => {
        if (fileObj.file instanceof File) {
          formDataToSend.append('files', fileObj.file);
        }
      });

      let res;
      if (eventId) {
        res = await axios.put(`${API_URL_JSON}/${eventId}`, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      } else {
        res = await axios.post(API_URL_JSON, formDataToSend, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      }

      if (res?.data?.success) {
        const returnedEventNo = res.data.data?.id;
        alert("✅ D0 form submitted successfully!");

        const primaryEmail = formData.email?.trim();
        const additionalEmails = formData.additionalEmails
          .map(e => e.trim())
          .filter(e => e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
        const allMembers = [...new Set([primaryEmail, ...additionalEmails].filter(Boolean))];
// ✅ FIX: Always use the CURRENT LOGGED-IN USER's email as creator
// ✅ FIXED: 8D Forum Group Creation (REPLACE THIS PART)
if (allMembers.length > 0 && (user?.role === "MASTER" || user?.role === "ADMIN" || user?.role === "INITIATOR")) {
  const creator = user.email;
  
  const eightDGroupData = {
    groupId: formData.eventNo, // "EVT-17" format
    groupName: `8D Event: ${formData.eventNo}`,
    description: `Defect: ${formData.defectCode} | Part: ${formData.partName}`,
    createdBy: creator,
    members: allMembers
  };
  
  try {
    console.log('🎯 Creating 8D forum group for event:', formData.eventNo);
    
    // DIRECT CALL to 8D forum backend
    const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/forum/8d/groups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eightDGroupData)
    });
    
    if (response.ok) {
      console.log('✅ 8D Forum group created successfully');
    } else {
      console.log('ℹ️ Group might already exist, continuing...');
    }
  } catch (error) {
    console.log('⚠️ Group creation note:', error.message);
  }
}
        // 👇 UPDATE LOCAL STATE & PARENT WITH STATUS
        setFormData(prev => ({
          ...prev,
          status: "approval pending",
          currentStep: "d0"
        }));
        if (updateParent) {
          updateParent([
            {
              ...formData,
              id: returnedEventNo || eventId,
              status: "approval pending",
              currentStep: "d0"
            }
          ]);
        }
      } else {
        throw new Error(res.data.error || "Unexpected response");
      }
    } catch (err) {
      console.error("❌ D0 Submit Error:", err);
      if (err.response?.data?.error) {
        alert(`Server Error: ${err.response.data.error}`);
      } else if (err.code === 'ERR_NETWORK') {
        alert("Network Error: Backend server not reachable.");
      } else {
        alert("Failed to save form. Check console for details.");
      }
    } finally {
      setLoading(false);
      setSubmitted(false);
    }
  };

  if (loading && !submitted) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
        <span className="ml-2 text-gray-600">Loading D0 data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 w-full max-w-6xl mx-auto px-2 sm:px-4">
      {/* Header - Responsive */}
      <div className="relative bg-[#2242a1]/80 text-white px-4 py-3 sm:px-6 sm:py-4 rounded-t-2xl border-t-4 sm:border-t-[10px] border-[#ee161f]/80 shadow">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <h2 className="text-base sm:text-lg md:text-xl font-semibold flex items-center gap-2">
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-white/90" />
            D0 – Plan & Contain
            {eventId && (
              <span className="text-xs sm:text-sm font-normal bg-white/20 px-2 py-0.5 rounded-full">
                {eventId}
              </span>
            )}
            {/* 👇 SHOW STATUS BADGE */}
            {formData.status !== "draft" && (
              <span className={`text-xs sm:text-sm font-normal px-2 py-0.5 rounded-full ${
                formData.status === "approval pending" ? "bg-yellow-200 text-yellow-800" :
                formData.status === "in progress" ? "bg-green-200 text-green-800" :
                "bg-red-200 text-red-800"
              }`}>
                {formData.status}
              </span>
            )}
          </h2>
          <button
            onClick={() => setIsPreviewOpen(true)}
            className="flex items-center gap-1 sm:gap-2 bg-white/10 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg hover:bg-white/20 transition text-xs sm:text-sm"
          >
            <Eye className="w-3 h-3 sm:w-4 sm:h-4" />
            Preview Full Report
          </button>
        </div>
      </div>

      {/* Form - Responsive Grid */}
      <div className="bg-white p-4 sm:p-6 rounded-b-2xl shadow-lg border border-gray-100">
        <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-x-8 gap-y-6">
          {/* LEFT COLUMN */}
          <div className="space-y-4">
            {/* ... (all your existing form fields remain unchanged) ... */}
            {/* Event No */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <Hash className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Event No.
                <Tippy content="Unique identifier for the event">
                  <Info className="w-3 h-3 sm:w-4 sm:h-4 text-gray-400 cursor-pointer" />
                </Tippy>
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="eventNo"
                value={formData.eventNo}
                onChange={handleChange}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500 ${
                  errors.eventNo ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.eventNo && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.eventNo}</p>}
            </div>
            {/* Plant / Line */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <Factory className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Plant / Line
                <span className="text-red-500">*</span>
              </label>
              <select
                name="plantLine"
                value={formData.plantLine}
                onChange={handleChange}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500 ${
                  errors.plantLine ? "border-red-500" : "border-gray-300"
                }`}
              >
                <option value="">Select Plant Line</option>
                <option value="Pune Plant – Threading Line 1">Pune Plant – Threading Line 1</option>
                <option value="Pune Plant – Threading Line 2">Pune Plant – Threading Line 2</option>
              </select>
              {errors.plantLine && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.plantLine}</p>}
            </div>
            {/* Part No. / Name */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <Package className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Part No. / Name
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="partName"
                value={formData.partName}
                onChange={handleChange}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500 ${
                  errors.partName ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.partName && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.partName}</p>}
            </div>
            {/* Lot / Serial(s) */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <Barcode className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Lot / Serial(s)
              </label>
              <textarea
                name="lotSerial"
                rows="2"
                value={formData.lotSerial}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {/* Defect Code / Type */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-500" />
                Defect Code / Type
                <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="defectCode"
                value={formData.defectCode}
                onChange={handleChange}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500 ${
                  errors.defectCode ? "border-red-500" : "border-gray-300"
                }`}
              />
              {errors.defectCode && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.defectCode}</p>}
            </div>
            {/* Date Discovered */}
            <div>
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 text-sm sm:text-base">
                <CalendarDays className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Date Discovered
              </label>
              <input
                type="date"
                name="dateDiscovered"
                value={formData.dateDiscovered}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            {/* Reported By Section */}
            <div className="bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200">
              <label className="flex items-center gap-1 sm:gap-2 font-semibold text-gray-800 mb-2 text-sm sm:text-base">
                <User className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-600" />
                Reported By
                <span className="text-red-500">*</span>
              </label>
              <select
                name="reportedBy"
                value={formData.reportedBy}
                onChange={handleChange}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500"
              >
                <option value="">-- Select Source --</option>
                <option value="customer">Customer Complaint</option>
                <option value="self">Self Inspection</option>
              </select>
              {formData.reportedBy === "self" && (
                <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                  <InputField label="Person Name" name="personName" value={formData.personName} onChange={handleChange} />
                  <InputField label="Department" name="department" value={formData.department} onChange={handleChange} />
                </div>
              )}
              {formData.reportedBy === "customer" && (
                <div className="mt-3 sm:mt-4 space-y-3 sm:space-y-4">
                  <div className="flex flex-col space-y-2">
                    <label className="text-sm font-medium text-gray-600">Company</label>
                    <div className="flex items-center gap-2 sm:gap-3 p-2 border rounded shadow-sm">
                      {formData.companyLogo && (
                        <img
                          src={formData.companyLogo}
                          alt={formData.companyName}
                          className="w-10 h-10 sm:w-12 sm:h-12 object-contain rounded border"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/48?text=Logo'; }}
                        />
                      )}
                      <select
                        name="companyName"
                        value={formData.companyName}
                        onChange={(e) => {
                          const selected = companies.find(c => c.name === e.target.value);
                          setFormData(prev => ({
                            ...prev,
                            companyName: e.target.value,
                            companyLogo: selected?.logo || "",
                          }));
                        }}
                        className="flex-1 rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-sm sm:text-base shadow-sm focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">Select a Company</option>
                        {companies.map((c) => (
                          <option key={c.name} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <InputField label="Contact Person" name="contactPerson" value={formData.contactPerson} onChange={handleChange} />
                </div>
              )}
              {(formData.reportedBy === "self" || formData.reportedBy === "customer") && (
                <div className="space-y-3 sm:space-y-4 mt-3 sm:mt-4 pt-3 sm:pt-4 border-t border-slate-300">
                  <div>
                    <label className="text-sm font-medium text-gray-600">Phone Number</label>
                    <PhoneInput
                      country={"in"}
                      value={formData.phone}
                      onChange={(phone) => setFormData((prev) => ({ ...prev, phone }))}
                      inputClass="w-full mt-1 rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-xs sm:text-sm shadow-sm focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <InputField
                    label="Primary Email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleChange}
                    error={errors.email}
                  />
                  <div>
                    <label className="text-sm font-medium text-gray-600 flex items-center gap-1 sm:gap-2">
                      <Mail className="w-3 h-3 sm:w-4 sm:h-4" />
                      Additional Team Members
                      <button
                        type="button"
                        onClick={addEmailField}
                        className="text-xs bg-indigo-600 text-white px-2 py-1 rounded hover:bg-indigo-700 transition flex items-center gap-1"
                      >
                        <Plus size={12} /> Add
                      </button>
                    </label>
                    <div className="mt-2 space-y-2">
                      {formData.additionalEmails.map((email, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => handleAdditionalEmailChange(idx, e.target.value)}
                            className={`flex-1 rounded-lg border px-2 py-1 sm:px-3 sm:py-2 text-xs sm:text-sm shadow-sm ${
                              errors[`email_${idx}`] ? "border-red-500" : "border-gray-300"
                            }`}
                            placeholder={`Team member ${idx + 1} email`}
                          />
                          <button
                            type="button"
                            onClick={() => removeEmailField(idx)}
                            className="p-1 text-red-500 hover:bg-red-100 rounded-full transition"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN - Uploads */}
          <div className="space-y-4">
            {/* Pictures */}
            <div>
              <label className="text-sm font-medium text-gray-600 flex items-center">
                Pictures (mandatory)
                <span className="text-red-500 ml-1">*</span>
              </label>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={(e) => handleFileUpload(e, "image")}
                className="mt-1 w-full text-xs sm:text-sm"
              />
              {errors.pictures && <p className="mt-1 text-xs sm:text-sm text-red-600">{errors.pictures}</p>}
              <div className="flex flex-wrap gap-2 sm:gap-4 mt-2 max-h-80 overflow-auto p-2 border rounded">
                {formData.pictures.map((pic, idx) => (
                  <div key={`pic-${pic.id || pic.name || idx}`} className="relative w-32 sm:w-40 border rounded p-2">
                    <img
                      src={pic.url || 'https://via.placeholder.com/112?text=Img'}
                      alt={pic.title || `pic-${idx}`}
                      className="w-full h-24 sm:h-28 object-cover rounded cursor-pointer"
                      onError={(e) => { e.target.src = 'https://via.placeholder.com/112?text=Img'; }}
                    />
                    <input
                      type="text"
                      placeholder="Title"
                      value={pic.title}
                      onChange={(e) => {
                        const newPics = [...formData.pictures];
                        newPics[idx].title = e.target.value;
                        setFormData((prev) => ({ ...prev, pictures: newPics }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={pic.description}
                      onChange={(e) => {
                        const newPics = [...formData.pictures];
                        newPics[idx].description = e.target.value;
                        setFormData((prev) => ({ ...prev, pictures: newPics }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx, "image")}
                      className="absolute top-1 right-1 bg-red-500 rounded-full p-0.5 text-white hover:bg-red-700"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            {/* Reports */}
            <div>
              <label className="text-sm font-medium text-gray-600">Reports (PDFs)</label>
              <input
                type="file"
                multiple
                accept=".pdf"
                onChange={(e) => handleFileUpload(e, "pdf")}
                className="mt-1 w-full text-xs sm:text-sm"
              />
              <div className="flex flex-wrap gap-2 sm:gap-4 mt-2 max-h-80 overflow-auto p-2 border rounded">
                {formData.reports.map((rep, idx) => (
                  <div key={`rep-${rep.id || rep.name || idx}`} className="relative w-32 sm:w-40 border rounded p-2 flex flex-col items-center">
                    <div className="bg-indigo-100 text-indigo-800 w-full h-24 sm:h-28 flex flex-col items-center justify-center rounded cursor-pointer border border-indigo-300 hover:bg-indigo-200">
                      <FileText className="w-6 h-6 sm:w-8 sm:h-8 mb-1" />
                      <span className="text-[10px] sm:text-xs text-center px-1 truncate w-full">{rep.title || rep.name || `Report ${idx + 1}`}</span>
                    </div>
                    <input
                      type="text"
                      placeholder="Title"
                      value={rep.title}
                      onChange={(e) => {
                        const newReports = [...formData.reports];
                        newReports[idx].title = e.target.value;
                        setFormData((prev) => ({ ...prev, reports: newReports }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={rep.description}
                      onChange={(e) => {
                        const newReports = [...formData.reports];
                        newReports[idx].description = e.target.value;
                        setFormData((prev) => ({ ...prev, reports: newReports }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx, "pdf")}
                      className="absolute top-1 right-1 bg-red-500 rounded-full p-0.5 text-white hover:bg-red-700"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            {/* Videos */}
            <div>
              <label className="text-sm font-medium text-gray-600">Videos</label>
              <input
                type="file"
                multiple
                accept="video/*"
                onChange={(e) => handleFileUpload(e, "video")}
                className="mt-1 w-full text-xs sm:text-sm"
              />
              <div className="flex flex-wrap gap-2 sm:gap-4 mt-2 max-h-80 overflow-auto p-2 border rounded">
                {formData.videos.map((vid, idx) => (
                  <div key={`vid-${vid.id || vid.name || idx}`} className="relative w-32 sm:w-40 border rounded p-2 flex flex-col items-center">
                    <div className="bg-green-100 text-green-800 w-full h-24 sm:h-28 flex flex-col items-center justify-center rounded cursor-pointer border border-green-300 hover:bg-green-200">
                      <Video className="w-6 h-6 sm:w-8 sm:h-8 mb-1" />
                      <span className="text-[10px] sm:text-xs text-center px-1 truncate w-full">{vid.title || vid.name || `Video ${idx + 1}`}</span>
                    </div>
                    <input
                      type="text"
                      placeholder="Title"
                      value={vid.title}
                      onChange={(e) => {
                        const newVideos = [...formData.videos];
                        newVideos[idx].title = e.target.value;
                        setFormData((prev) => ({ ...prev, videos: newVideos }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Description"
                      value={vid.description}
                      onChange={(e) => {
                        const newVideos = [...formData.videos];
                        newVideos[idx].description = e.target.value;
                        setFormData((prev) => ({ ...prev, videos: newVideos }));
                      }}
                      className="mt-1 w-full rounded border px-1 py-0.5 text-xs sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeFile(idx, "video")}
                      className="absolute top-1 right-1 bg-red-500 rounded-full p-0.5 text-white hover:bg-red-700"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            
            {/* 👇 HOD APPROVAL SECTION */}
            {isHOD && formData.status === "approval pending" && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h3 className="font-semibold text-yellow-800 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  HOD Approval Required
                </h3>
                <div className="flex gap-3">
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 transition disabled:opacity-70"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Approve & Move to D1
                  </button>
                  <button
                    onClick={handleReject}
                    disabled={loading}
                    className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 transition disabled:opacity-70"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject
                  </button>
                </div>
              </div>
            )}

            {/* Submit Button */}
            <div className="flex justify-end">
              {isInitiator && formData.status === "draft" && (
                <button
                  onClick={handleSubmit}
                  disabled={submitted || loading}
                  className={`px-4 py-2 sm:px-6 sm:py-2 rounded-xl font-medium text-white transition text-sm sm:text-base ${
                    submitted || loading
                      ? "bg-green-600 cursor-not-allowed"
                      : "bg-cyan-600 hover:bg-cyan-700"
                  }`}
                >
                  {loading && <Loader2 className="w-3 h-3 sm:w-4 sm:h-4 mr-1 sm:mr-2 animate-spin inline" />}
                  {loading ? "Submitting..." : (submitted ? "Submitted ✅" : "Submit for Approval")}
                </button>
              )}
              
              {/* Show status message for non-initiators */}
              {!isInitiator && formData.status === "draft" && (
                <p className="text-sm text-gray-500 italic">Only initiators can submit D0 forms.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ✅ DRAWER PREVIEW */}
      <Drawer
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title="Full 8D Report Preview"
        children={<FinalPreview eventId={eventId || formData.eventNo} />}
      />
    </div>
  );
}