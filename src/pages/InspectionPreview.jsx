// src/components/comform/InspectionPreview.jsx
import React, { useState, useRef, useEffect } from "react";
import { Eye, CheckCircle, XCircle, FileCheck } from "lucide-react";
import signatureImg from '../assets/OperatorSign.png';
import axios from "axios";
import EmailNotificationModal from '../components/comform/EmailNotificationModal';

// Helper: Preload a single image
const preloadImage = (url) => {
  if (!url) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve();
    img.onerror = () => {
      console.warn('Failed to load image:', url);
      resolve(); // Don't fail PDF generation if image missing
    };
    img.src = url;
  });
};

// Helper: Preload all images in a DOM element
const waitForImagesInElement = async (element) => {
  const images = Array.from(element.querySelectorAll('img'));
  const urls = images.map(img => img.src).filter(src => src);
  const uniqueUrls = [...new Set(urls)];
  await Promise.all(uniqueUrls.map(preloadImage));
};

// POE Inspection Rows (20 parameters)
const POE_INSPECTION_ROWS = [
  { sn: 1, parameter: "Visual Defects (Including Roll Symmetry)", frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)", method: "Visual", spec: "No Foreign matters, color, texture & No Undulation on Roll dia CD spread" },
  { sn: 2, parameter: "Thickness", frequency: "", method: "QAD/TMD/003", spec: "As Per W.O ±10 %, -5% (μ)" },
  { sn: 3, parameter: "Roll Width", frequency: "", method: "QAD/TMD/006", spec: "As Per W.O ±1.0 / 0 (mm)" },
  { sn: 4, parameter: "Thermal Shrinkage", frequency: "", method: "QAD/TMD/004", spec: "MD ≤2%, TD ≤1%" },
  { sn: 5, parameter: "DSC", frequency: "Initial start 1st to 2nd roll & 1st shift – BE01, BE04 & BE07\n2nd shift – BE02 & BE05\n3rd shift – BE03 & BE06", method: "QAD/TMD/001", spec: "10-20 J/gm" },
  { sn: 6, parameter: "Gel Content (Soxhlet)", frequency: "For regular, 1 roll / night shift or For Job change over (Recipe) Irrespective of shift for OK roll", method: "QAD/TMD/002", spec: "50-80%" },
  { sn: 7, parameter: "Adhesion (Peel bond) with Glass", frequency: "Mixed roll & 1st to 2nd roll of start and 1 rolls per shift(At the start of shift)", method: "QAD/TMD/007", spec: "270 N/cm" },
  { sn: 8, parameter: "Adhesion (Peel bond) with Back sheet", frequency: "01 sample / day", method: "QAD/TMD/007", spec: "270 N/cm" },
  { sn: 9, parameter: "UV cut-off wavelength", frequency: "", method: "QAD/TMD/005", spec: "360±30nm(For E360) & 230±30nm(For EUVT)" },
  { sn: 10, parameter: "Optical Transmittance", frequency: "", method: "QAD/TMD/005", spec: "≥91%" },
  { sn: 11, parameter: "Yellowness Index YI (Before PCT)", frequency: "", method: "QAD/TMD/005", spec: "≤1.0" },
  { sn: 12, parameter: "YI (After PCT)", frequency: "01 sample / day", method: "QAD/TMD/005", spec: "≤3.0" },
  { sn: 13, parameter: "Volume Resistivity", frequency: "01 roll / shift", method: "RND/SOP/008", spec: "≥1x10¹⁴ Ω.cm" },
  { sn: 14, parameter: "Tensile Strength", frequency: "One roll/day (at start of Night shift)", method: "RND/SOP/003", spec: "15Mpa±4" },
  { sn: 15, parameter: "Elongation at Break", frequency: "", method: "RND/SOP/003", spec: "≥600%" },
  { sn: 16, parameter: "Shore Hardness", frequency: "", method: "RND/SOP/007", spec: "65±5(Shore \"A\")" },
  { sn: 17, parameter: "COF", frequency: "01 roll / shift", method: "QAD/TMD/028", spec: "≤0.9" },
  { sn: 18, parameter: "Tearing Strength", frequency: "01 roll / shift", method: "-", spec: "≥11 Mpa" },
  { sn: 19, parameter: "Fitness - Packing Material", frequency: "01 roll / shift", method: "-", spec: "Fitment Height should be Ok with C-Box, No Box deformation, Proper Pallet as per approved design" },
  { sn: 20, parameter: "Hot Spot Test & Backsheet Peel off testing", frequency: "One roll/day (at start of First shift)", method: "RND/SOP/011", spec: "Scotch tape - No Delamination on Backsheet" },
];

// EPE Inspection Rows (22 parameters)
const EPE_INSPECTION_ROWS = [
  { sn: 1, parameter: "Visual Defects & Slippery Check on Glass", frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)", method: "Visual", spec: "No Foreign matters, color, texture & No Undulance on Roll dia CD spread σ should be ≤ 20. No edge humps.\nNo Slippery" },
  { sn: 2, parameter: "Thickness", frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)", method: "QAD/TMD/003", spec: "As Per W.O +10 %, -5% (µ)" },
  { sn: 3, parameter: "Roll Width", frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)", method: "QAD/TMD/006", spec: "As Per W.O +1.0/-0 (mm)" },
  { sn: 4, parameter: "Thermal Shrinkage", frequency: "Initial start 1st to 4th roll & 1 roll per shift i.e. At the start of shift or For Job change over (Recipe, thickness, width)", method: "QAD/TMD/004", spec: "MD ≤2%\nTD ≤1%" },
  { sn: 5, parameter: "DSC", frequency: "Initial start 1st to 3rd roll &\n1 roll per shift i.e. At the start of shift or For Job change over (Recipe)", method: "QAD/TMD/001", spec: "10-20 J/gm" },
  { sn: 6, parameter: "Gel Content (Soxhlet)", frequency: "For regular, 1 roll / night shift or For Job change over (Recipe) irrespective of shift for OK roll", method: "QAD/TMD/002", spec: "≥70%" },
  { sn: 7, parameter: "Adhesion (Peel bond) with Glass", frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)", method: "QAD/TMD/007", spec: "≥100 N/cm" },
  { sn: 8, parameter: "Adhesion (Peel bond) with Back sheet", frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)", method: "QAD/TMD/007", spec: "≥100 N/cm" },
  { sn: 9, parameter: "UV cut-off wavelength", frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)", method: "QAD/TMD/005", spec: "360±30nm (For E360)\n230±30nm (For EUVT)" },
  { sn: 10, parameter: "Optical Transmittance", frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)", method: "QAD/TMD/005", spec: "≥91%" },
  { sn: 11, parameter: "Yellowness Index-YI (Before PCT)", frequency: "Mixed roll & 1st to 2nd roll of start and 1 roll per shift (At the start of shift)", method: "QAD/TMD/005", spec: "<1.0" },
  { sn: 12, parameter: "YI (After PCT)", frequency: "01 sample / WO", method: "QAD/TMD/005", spec: "<3.0" },
  { sn: 13, parameter: "Volume Resistivity", frequency: "01 roll / shift", method: "RND/SOP/008", spec: "≥1×10¹⁵ Ω·cm" },
  { sn: 14, parameter: "Tensile Strength", frequency: "One roll/day (at start of Night shift)", method: "RND/SOP/003", spec: "15 MPa ±4" },
  { sn: 15, parameter: "Elongation at Break", frequency: "One roll/day (at start of Night shift)", method: "RND/SOP/003", spec: "≥600%" },
  { sn: 16, parameter: "Shore Hardness", frequency: "One roll/day (at start of Night shift)", method: "RND/SOP/007", spec: "65±5 [Shore \"A\"]" },
  { sn: 17, parameter: "COF", frequency: "One roll/day (at start of Night shift)", method: "QAD/TMD/028", spec: "≥0.9" },
  { sn: 18, parameter: "Tearing Strength", frequency: "01 roll / shift", method: "-", spec: "≥11 MPa" },
  { sn: 19, parameter: "Fitness - Packing Material", frequency: "01 roll / shift", method: "-", spec: "Fitment Height should be Ok with C-Box, No Box deformation, Proper Pallet as per approved design\nNo visual Defect" },
  { sn: 20, parameter: "Hot Spot Test & Backsheet Peel off testing", frequency: "One roll/day (at start of First shift)", method: "RND/SOP/011", spec: "Scotch tape - No Delamination on Backsheet" },
  { sn: 21, parameter: "Surface Resistivity", frequency: "01 roll / week", method: "RND/SOP/008", spec: "≥1×10¹⁴ Ω/sq" },
  { sn: 22, parameter: "Crosslinking Degree (by Swelling Test)", frequency: "01 roll / batch", method: "QAD/TMD/009", spec: "≥75%" }
];

export default function InspectionPreview({
  formData,
  inspectionId,
  status: propStatus,
  approvedBy: propApprovedBy,
  approvedAt: propApprovedAt,
  approvalComment: propApprovalComment,
  rejectedBy: propRejectedBy,
  rejectedAt: propRejectedAt,
  rejectionComment: propRejectionComment,
  onClose
}) {
  const [comment, setComment] = useState("");
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [showApprovalModal, setShowApprovalModal] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailMode, setEmailMode] = useState("approve");
  const [dynamicLogo, setDynamicLogo] = useState(null);

  const user = JSON.parse(localStorage.getItem('user'));
  const userEmail = user?.email;
  const userName = user?.name || userEmail;
  const userRole = user?.role;
  
  const isHOD = userRole === "HOD";
  const printRef = useRef();

  // Material type detection
  const detectMaterialType = () => {
    // Method 1: Check formName
    if (formData?.formName?.includes("EPE")) return "EPE";
    if (formData?.formName?.includes("POE")) return "POE";
    
    // Method 2: Check product name
    if (formData?.product?.includes("EPE") || formData?.product?.includes("CONSERV E2P")) return "EPE";
    if (formData?.product?.includes("POE")) return "POE";
    
    // Method 3: Count rows in formData
    const rowCount = Object.keys(formData?.rows || {}).length;
    if (rowCount === 22) return "EPE";
    if (rowCount === 20) return "POE";
    
    // Default to POE for backward compatibility
    return "POE";
  };

  const materialType = detectMaterialType();
  const inspectionRows = materialType === "EPE" ? EPE_INSPECTION_ROWS : POE_INSPECTION_ROWS;

  const formatDate = (isoDate) => {
    if (!isoDate) return "—";
    const d = new Date(isoDate);
    return `${d.getDate().toString().padStart(2, '0')}/${(d.getMonth() + 1).toString().padStart(2, '0')}/${d.getFullYear()}`;
  };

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

  const formatNo = formData?.formatNo || "QAD/F/131E";
  const revisionNo = formData?.revisionNo || "10";
  const date = formData?.date || "2025-10-10";
  const line = formData?.line || "3E1";
  const shift = formData?.shift || "C";
  const workOrder = formData?.workOrder || "1017866";
  const product = formData?.product || (materialType === "EPE" ? "CONSERV E2P 360/CONSERV E2P UVT" : "POE Encapsulant");
  const checkedBy = formData?.checkedBy || "";
  const checkedDate = formData?.checkedDate || "";
  const checkedTime = formData?.checkedTime || "";

  const status = (propStatus || "SUBMITTED").toUpperCase();
  const approvedBy = propApprovedBy;
  const approvalCommentFromDB = propApprovalComment;
  const rejectedBy = propRejectedBy;
  const rejectionCommentFromDB = propRejectionComment;
  const approvedAt = propApprovedAt;
  const rejectedAt = propRejectedAt;

  // Get title based on material type
  const getReportTitle = () => {
    if (materialType === "EPE") {
      return "In Process and Final Inspection Report for EPE Encapsulant CONSERV E2P 360 CONSERV E2P UVT";
    }
    return "In Process and Final Inspection Report For POE Encapsulant";
  };

  useEffect(() => {
    const fetchLogo = async () => {
      try {
        const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo');
        if (response.ok) {
          const blob = await response.blob();
          const logoUrl = URL.createObjectURL(blob);
          setDynamicLogo(logoUrl);
        }
      } catch (err) {
        console.warn('Failed to load dynamic logo in preview:', err);
      }
    };

    fetchLogo();

    // Cleanup
    return () => {
      if (dynamicLogo) {
        URL.revokeObjectURL(dynamicLogo);
      }
    };
  }, []);

  // Preload static assets on mount
  useEffect(() => {
    preloadImage(signatureImg);
  }, []);

  const handleApproveWithEmail = async () => {
    if (!isHOD || comment.trim().length < 10) return;
    setEmailMode("approve");
    setShowEmailModal(true);
  };

  const handleRejectWithEmail = async () => {
    if (!isHOD || comment.trim().length < 10) return;
    setEmailMode("reject");
    setShowEmailModal(true);
  };

  const handleFinalAction = async () => {
    try {
      const storedUser = localStorage.getItem('user');
      let hodId = null;
      if (storedUser) {
        const userObj = JSON.parse(storedUser);
        hodId = userObj.id;
      }
      const hodSignatureUrl = hodId
        ? `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/users/${hodId}/signature`
        : null;

      if (emailMode === "approve") {
        const fetchRes = await axios.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}`);
        if (!fetchRes.data.success) throw new Error("Failed to fetch inspection data");
        const existingJsonContent = JSON.parse(fetchRes.data.data.jsonContent);
        existingJsonContent.hodSignature = hodSignatureUrl;

        await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/inspection/approve/${inspectionId}`, {
          approvedBy: userName,
          comment: comment.trim(),
          jsonContent: JSON.stringify(existingJsonContent),
          hodSignature: hodSignatureUrl
        });
        alert("✅ Approved!");
      } else if (emailMode === "reject") {
        await axios.post(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/inspection/reject/${inspectionId}`, {
          rejectedBy: userName,
          comment: comment.trim(),
          hodSignature: hodSignatureUrl,
        });
        alert("❌ Rejected!");
      }

      setShowApprovalModal(false);
      onClose();
    } catch (err) {
      console.error("Action error:", err);
      alert("Operation failed: " + (err.response?.data?.message || err.message));
    }
  };

  const handleDownloadPdf = async () => {
    if (!inspectionId) {
      alert("Inspection ID is missing.");
      return;
    }

    try {
      // Use different endpoints based on material type
      const endpoint = materialType === "EPE" 
        ? `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection/epe/pdf/${inspectionId}`
        : `https://qsutrarmsclm.hub.swajyot.co.in:8472/api/inspection/pdf/${inspectionId}`;

      const response = await axios.get(endpoint, { responseType: 'blob' });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${materialType}_Inspection_Report_${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF download failed:", error);
      alert("Failed to generate PDF: " + (error.response?.data?.message || error.message || "Unknown error"));
    }
  };

  return (
    <div className="px-4 pb-8 mt-10 bg-white min-h-screen">
      <div
        ref={printRef}
        className={`rounded-lg p-3 space-y-5 bg-white ${
          isGeneratingPdf
            ? 'pdf-crisp-mode border-0 p-0 m-0 min-h-[1400px]'
            : 'border-4 border-gray-800'
        }`}
        style={{ backgroundColor: '#ffffff' }}
      >
        {/* Report Header */}
        <div className={`border border-gray-800 ${isGeneratingPdf ? 'mb-6' : ''}`}>
          <div className="grid grid-cols-[1fr_2.5fr_1.2fr] divide-x divide-gray-800 items-stretch">
            <div className="flex items-center justify-center">
              <div className="flex items-center justify-center">
                <img
                  src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
                  alt="Company Logo"
                  className="h-20 w-auto"
                  crossOrigin="anonymous"
                  onError={(e) => {
                    e.target.src = ''; // or fallback to static if you move it to public/
                  }}
                />
              </div>
            </div>
            <div className="flex items-center justify-center px-3 text-center">
              <p className="text-xl font-semibold text-gray-800">
                {getReportTitle()}
              </p>
            </div>
            <table className="w-full border-l border-gray-800 text-xs">
              <tbody>
                <tr>
                  <td className="border border-gray-800 px-2 py-0.5 font-bold bg-gray-100">
                    {isGeneratingPdf ? <div className="h-6">Format No.</div> : "Format No."}
                  </td>
                  <td className="border border-gray-800 px-2 py-0.5">
                    {isGeneratingPdf ? <div className="h-6">{formatNo}</div> : formatNo}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-800 px-2 py-0.5 font-bold bg-gray-100">
                    {isGeneratingPdf ? <div className="h-6">Revision No.</div> : "Revision No."}
                  </td>
                  <td className="border border-gray-800 px-2 py-0.5">
                    {isGeneratingPdf ? <div className="h-6">{revisionNo}</div> : revisionNo}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-800 px-2 py-0.5 font-bold bg-gray-100 text-sm">
                    {isGeneratingPdf ? <div className="h-6">Date</div> : "Date"}
                  </td>
                  <td className="border border-gray-800 px-2 py-0.5 text-sm">
                    {isGeneratingPdf ? <div className="h-6">{formatDate(date)}</div> : formatDate(date)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-gray-800 px-2 py-0.5 font-bold bg-gray-100 text-sm">
                    {isGeneratingPdf ? <div className="h-6">Page</div> : "Page"}
                  </td>
                  <td className="border border-gray-800 px-2 py-0.5">
                    {isGeneratingPdf ? <div className="h-6">1 of 1</div> : "1 of 1"}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1 border-b pb-3 mb-3 text-xl">
          <p className="h-6"><strong>Product:</strong> {product}</p>
          <p><strong>Line:</strong> {line}</p>
          <p><strong>Date:</strong> {formatDate(date)}</p>
          <p><strong>Shift:</strong> {shift}</p>
          <p><strong>Work Order #:</strong> {workOrder}</p>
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
                <th className="border border-black px-1 py-1 w-32 text-lg w-6 pb-3">Frequency / Sampling plan</th>
                <th className="border border-black px-1 py-1 w-14 text-lg w-6 pb-3">Test Method</th>
                <th className="border border-black px-1 py-1 w-36 text-lg w-6 pb-3">Specification</th>
                <th className="border border-black px-1 py-1 w-12 text-center">{formData.rollNo || "—"}</th>
                <th className="border border-black px-1 py-1 w-12 text-center">—</th>
                <th className="border border-black px-1 py-1 w-12 text-center">—</th>
                <th className="border border-black px-1 py-1 w-12 text-center">—</th>
                <th className="border border-black px-1 py-1 w-12 text-center">—</th>
                <th className="border border-black px-1 py-1 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {inspectionRows.map((row) => {
                const isRow1 = row.sn === 1;
                const isRow2to4 = row.sn >= 2 && row.sn <= 4;
                const isRow7 = row.sn === 7;
                const isRow8to11 = row.sn >= 8 && row.sn <= 11;
                const isRow14 = row.sn === 14;
                const isRow15to16 = materialType === "POE" ? (row.sn >= 15 && row.sn <= 16) : (row.sn >= 15 && row.sn <= 17);

                return (
                  <tr key={row.sn} className="break-words">
                    <td className="border border-black px-1 py-1 text-center w-6 text-sm">
                      {row.sn}
                      {row.sn === 6 ? "**" : row.sn === 7 || row.sn === 8 ? "**" : row.sn === 12 ? "***" : ""}
                    </td>
                    <td className="border border-black px-1 py-1 w-36 text-sm">{row.parameter}</td>
                   
                    {isRow1 && (
                      <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={4}>
                        {row.frequency}
                      </td>
                    )}
                    {isRow7 && (
                      <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={materialType === "EPE" ? 5 : 5}>
                        {row.frequency}
                      </td>
                    )}
                    {isRow14 && (
                      <td className="border border-black px-1 py-1 align-top w-32 text-sm" rowSpan={materialType === "EPE" ? 4 : 3}>
                        {row.frequency}
                      </td>
                    )}
                    {!isRow1 && !isRow2to4 && !isRow7 && !isRow8to11 && !isRow14 && !isRow15to16 && (
                      <td className="border border-black px-1 py-1 w-32 pb-3 text-sm">
                        {row.frequency || "—"}
                      </td>
                    )}

                    <td className="border border-black px-1 py-1 w-14 text-center align-middle pb-3 text-sm">
                      {row.method || "—"}
                    </td>
                    <td className="border border-black px-1 py-1 w-36 pb-2 text-sm">{row.spec || "—"}</td>
                    <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                      {getFieldValue(row.sn, "actual1")}
                    </td>
                    <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                      {getFieldValue(row.sn, "actual2")}
                    </td>
                    <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                      {getFieldValue(row.sn, "actual3")}
                    </td>
                    <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                      {getFieldValue(row.sn, "actual4")}
                    </td>
                    <td className="border border-black px-1 py-1 w-12 text-center text-sm">
                      {getFieldValue(row.sn, "actual5")}
                    </td>
                    <td className="border border-black px-1 py-1 w-24 text-sm">{getFieldValue(row.sn, "remarks")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="text-[9px] mt-1 border-t border-gray-800 pt-1 text-sm">
          <p className="italic">
            Note: * indicates Major, ** indicates Critical & *** indicates test only for Renewsys, HYD customer
          </p>
        </div>

        {/* SIGNATURE SECTION */}
        <div className="mt-4">
          <table className="w-full border border-gray-800 text-xs">
            <tbody>
              <tr>
                <td className="w-1/4 border border-gray-800 px-2 py-1 align-top">
                  <p><strong>Checked by:</strong> {checkedBy || "—"}</p>
                  <p><strong>Date:</strong> {formatDate(checkedDate) || "—"} &nbsp; | &nbsp; <strong>Time:</strong> {checkedTime || "—"}</p>
                </td>
                <td className="w-1/4 border border-gray-800 px-2 py-1 align-top text-center">
                  {formData?.initiatorSignature ? (
                    <img
                      src={formData.initiatorSignature}
                      alt="Initiator Signature"
                      className="h-10 object-contain border rounded mx-auto"
                      crossOrigin="anonymous"
                      onError={(e) => (e.target.style.display = 'none')}
                    />
                  ) : (
                    <div className="h-10 flex items-center justify-center border rounded opacity-50 mx-auto text-gray-500">
                      No Signature
                    </div>
                  )}
                </td>
                <td className="w-1/4 border border-gray-800 px-2 py-1 align-top">
                  {status === "APPROVED" ? (
                    <>
                      <p><strong>Approved by:</strong> {approvedBy || "—"}</p>
                      <p><strong>Reason:</strong> {approvalCommentFromDB || "No comment provided."}</p>
                      <p><strong>Approved on:</strong> {approvedAt ? new Date(approvedAt).toLocaleString() : "—"}</p>
                    </>
                  ) : status === "REJECTED" ? (
                    <>
                      <p><strong>Rejected by:</strong> {rejectedBy || "—"}</p>
                      <p><strong>Reason:</strong> {rejectionCommentFromDB || "No rejection reason provided."}</p>
                      <p><strong>Rejected on:</strong> {rejectedAt ? new Date(rejectedAt).toLocaleString() : "—"}</p>
                    </>
                  ) : (
                    <p className="italic text-gray-600">No approval or rejection yet.</p>
                  )}
                </td>
                <td className="w-1/4 border border-gray-800 px-2 py-1 align-top text-center">
                  {(status === "APPROVED" || status === "REJECTED") ? (
                    formData?.hodSignature ? (
                      <img
                        src={formData.hodSignature}
                        alt="HOD Signature"
                        className="h-10 object-contain border rounded mx-auto"
                        crossOrigin="anonymous"
                        onError={(e) => (e.target.style.display = 'none')}
                      />
                    ) : (
                      <img
                        src={signatureImg}
                        alt="Default Signature"
                        className="h-10 object-contain border rounded opacity-50 mx-auto"
                        crossOrigin="anonymous"
                      />
                    )
                  ) : (
                    <div className="h-10 flex items-center justify-center border rounded opacity-50 mx-auto text-gray-500">
                      No Signature
                    </div>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* HOD Review Button */}
        {isHOD && status === "SUBMITTED" && (
          <div className="mt-4 flex justify-end">
            <button
              onClick={() => setShowApprovalModal(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded hover:bg-yellow-700 transition"
            >
              <FileCheck className="inline mr-2" size={16} />
              Review
            </button>
          </div>
        )}
      </div>

      {/* ACTION BUTTONS */}
      <div className="mt-4 flex justify-end space-x-2 inspection-action-buttons">
        {status === "APPROVED" && (
          <button
            onClick={handleDownloadPdf}
            className="px-3 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700 inspection-download-btn"
          >
            Download PDF (A4 Landscape) - {materialType}
          </button>
        )}
        <button
          className="px-3 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
          onClick={onClose}
        >
          Close
        </button>
      </div>

      {/* Approval Modal */}
      {showApprovalModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-yellow-800 flex items-center gap-2">
                <Eye className="w-5 h-5" />
                HOD Approval Required
              </h3>
              <button
                onClick={() => setShowApprovalModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                ✕
              </button>
            </div>
            <p className="text-sm text-yellow-700 mb-4">
              Please provide a reason before approving or rejecting.
            </p>
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Comment *
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Enter your comment (min. 10 characters)..."
                className="w-full p-2 border border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500"
                rows="3"
              />
              <p className="text-xs text-gray-500 mt-1">
                {comment.length}/10 characters
              </p>
              {comment.trim().length > 0 && comment.trim().length < 10 && (
                <p className="text-xs text-red-500 mt-1">Comment must be at least 10 characters.</p>
              )}
            </div>
            <div className="flex gap-3">
             <button
                onClick={handleApproveWithEmail}
                disabled={approving || comment.trim().length < 10}
                className={`flex items-center gap-2 px-4 py-2 rounded transition ${
                  comment.trim().length >= 10
                    ? 'bg-green-600 text-white hover:bg-green-700'
                    : 'bg-gray-400 text-white cursor-not-allowed'
                }`}
              >
                <CheckCircle className="w-4 h-4" />
                Approve & Notify
              </button>
              <button
                onClick={handleRejectWithEmail}
                disabled={rejecting || comment.trim().length < 10}
                className={`flex items-center gap-2 px-4 py-2 rounded transition ${
                  comment.trim().length >= 10
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-gray-400 text-white cursor-not-allowed'
                }`}
              >
                <XCircle className="w-4 h-4" />
                Reject & Notify
              </button>
            </div>
          </div>
        </div>
      )}
      {showEmailModal && (
        <EmailNotificationModal
          isOpen={true}
          onClose={() => setShowEmailModal(false)}
          inspectionId={inspectionId}
          mode={emailMode}
          approvalComment={comment}
          onProceed={handleFinalAction}
        />
      )}

      <style>{`
        .pdf-crisp-mode *,
        .pdf-crisp-mode *::before,
        .pdf-crisp-mode *::after {
          color: #000000 !important;
          opacity: 1 !important;
          text-shadow: none !important;
          -webkit-text-stroke: 0 !important;
        }
        .pdf-crisp-mode [class*="border"] {
          border-color: #000000 !important;
        }
        .pdf-crisp-mode table td,
        .pdf-crisp-mode table th {
          color: #000000 !important;
          font-weight: 600 !important;
          font-size: 10pt !important;
          padding: 4px !important;
        }
        .pdf-crisp-mode {
          background-color: #ffffff !important;
        }
        .pdf-crisp-mode .overflow-x-auto {
          overflow-x: visible !important;
          width: 100% !important;
        }
        .pdf-crisp-mode table {
          width: 100% !important;
          table-layout: fixed !important;
        }
      `}</style>
    </div>
  );
}