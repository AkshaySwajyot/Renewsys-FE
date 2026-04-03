// src/components/comform/FAIPreview.jsx
import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { 
  Download,
  ArrowLeft,
  Mail,
  CheckCircle,
  XCircle
} from "lucide-react";
import { useNavigate, useSearchParams } from 'react-router-dom';

const FAIPreview = () => {
  const [formData, setFormData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [emailData, setEmailData] = useState({
    toEmail: '',
    subject: 'First Article Inspection Report',
    message: 'Please find attached the First Article Inspection Report.'
  });
  const pdfRef = useRef();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [dynamicLogo, setDynamicLogo] = useState(null);

  // Load form data
  // Load form data
React.useEffect(() => {
  const loadFormData = async () => {
    try {
      const id = searchParams.get('id');
      if (id) {
        const response = await fetch(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`);
        const result = await response.json();
        
        if (result.success && result.data) {
          // Store the complete data including orderId
          setFormData({
            ...JSON.parse(result.data.jsonContent),
            orderId: result.data.orderId // Add the orderId from database
          });
        }
      }
    } catch (error) {
      console.error('Error loading form data:', error);
    } finally {
      setLoading(false);
    }
  };

  loadFormData();
}, [searchParams]);

  // Update email template when formData is loaded
  React.useEffect(() => {
    if (formData) {
      setEmailData(prev => ({
        ...prev,
        subject: `FAI Report - ${formData.customerPN || 'Unknown'} - ${formData.docDate || formData.date || new Date().toISOString().split('T')[0]}`,
        message: `Dear Recipient,

Please find attached the First Article Inspection Report for your reference.

Report Details:
• Customer P/N: ${formData.customerPN || '—'}
• Stratos P/N: ${formData.stratosPN || '—'}
• Part Description: ${formData.partDescription || '—'}
• Inspector: ${formData.inspector || '—'}
• Date: ${formData.docDate || formData.date || '—'}

This report includes dimensional measurements, material checks, and cosmetic inspections as per the quality standards.

Should you have any questions or require further clarification, please don't hesitate to contact us.

Best regards,
Quality Team`
      }));
    }
  }, [formData]);

  // Calculate pass/fail for a cavity (same logic as in FAIForm)
  const calculateCavityStatus = (standardDim, tolerance, cavityValue) => {
    if (!cavityValue || !standardDim || !tolerance) return '';
    
    const std = parseFloat(standardDim);
    const tol = parseFloat(tolerance);
    const value = parseFloat(cavityValue);
    
    if (isNaN(std) || isNaN(tol) || isNaN(value)) return '';
    
    const lowerLimit = std - tol;
    const upperLimit = std + tol;
    
    return value >= lowerLimit && value <= upperLimit ? 'pass' : 'fail';
  };

  // Download PDF
 const downloadPDF = async () => {
  try {
    // Get the ID from URL to fetch the complete data with orderId
    const id = searchParams.get('id');
    
    if (!id) {
      alert('No report ID found');
      return;
    }

    // First fetch the complete data to get orderId
    const dataResponse = await fetch(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`);
    const dataResult = await dataResponse.json();
    
    if (!dataResult.success) {
      throw new Error('Failed to fetch report data');
    }

    const completeData = dataResult.data;
    const orderId = completeData.orderId; // This is the actual orderId from database

    // Now send the request with orderId
    const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/fai/generate-pdf', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        orderId: orderId, // Send the orderId
        formData: formData // Your existing form data
      }),
    });

    if (response.ok) {
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = `FAI_Report_${orderId || formData.customerPN || 'Unknown'}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
    } else {
      const errorText = await response.text();
      throw new Error(errorText);
    }
  } catch (error) {
    console.error('Error downloading PDF:', error);
    alert('Error downloading PDF: ' + error.message);
  }
};

  // Send Email
  const sendEmail = async () => {
  if (!emailData.toEmail) {
    alert('Please enter recipient email address');
    return;
  }

  setSendingEmail(true);
  try {
    // Get the ID from URL to fetch the complete data with orderId
    const id = searchParams.get('id');
    
    if (!id) {
      alert('No report ID found');
      return;
    }

    // First fetch the complete data to get orderId
    const dataResponse = await fetch(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`);
    const dataResult = await dataResponse.json();
    
    if (!dataResult.success) {
      throw new Error('Failed to fetch report data');
    }

    const completeData = dataResult.data;
    const orderId = completeData.orderId; // This is the actual orderId from database

    const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/fai/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        orderId: orderId, // Send the orderId
        formData: formData, // Your existing form data
        toEmail: emailData.toEmail,
        subject: emailData.subject,
        message: emailData.message
      }),
    });

    const result = await response.json();
    
    if (result.success) {
      alert('FAI Report sent successfully via email!');
      setShowEmailModal(false);
      setEmailData(prev => ({
        ...prev,
        toEmail: ''
      }));
    } else {
      alert('Failed to send email: ' + result.message);
    }
  } catch (error) {
    console.error('Error sending email:', error);
    alert('Error sending email: ' + error.message);
  } finally {
    setSendingEmail(false);
  }
};

  const handleBack = () => {
    navigate('/faidash');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading FAI Report...</p>
        </div>
      </div>
    );
  }

  if (!formData) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <XCircle className="mx-auto text-red-500 mb-4" size={48} />
          <p className="text-gray-600">Report not found</p>
          <button
            onClick={handleBack}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Action Bar */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={handleBack}
              className="flex items-center gap-2 text-blue-600 hover:text-blue-800 px-4 py-2 border border-blue-600 rounded-lg hover:bg-blue-50"
            >
              <ArrowLeft size={20} />
              Back to Dashboard
            </button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">FAI Report Preview</h1>
              <p className="text-gray-600">First Article Inspection Report</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setShowEmailModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Mail size={16} />
              Send Email
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={downloadPDF}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
            >
              <Download size={16} />
              Download PDF
            </motion.button>
          </div>
        </div>
      </div>

      {/* PDF Content */}
      <div ref={pdfRef} className="bg-white p-8 max-w-7xl mx-auto shadow-lg">
        {/* Header Section */}
        <div className="border-2 border-gray-800 mb-6">
          {/* Top row with logo space on left */}
          <div className="flex border-b-2 border-gray-800">
            {/* Left side - Logo */}
            <div className="w-1/4 border-r-2 border-gray-800 flex items-center justify-center h-14 p-0">
              <img
                src={dynamicLogo || 'https://qsutrarmsclm.hub.swajyot.co.in:8472/api/logo'}
                alt="Company Logo"
                className="h-14 w-auto"
                crossOrigin="anonymous"
                onError={(e) => {
                  e.target.src = '';
                }}
              />
            </div>

            {/* Center - Title */}
            <div className="flex-1 flex items-center justify-center border-r-2 border-gray-800 p-0">
              <h1 className="text-sm font-bold">First Article Inspection Report</h1>
            </div>

            {/* Right side - Doc info */}
            <div className="w-1/4 p-0">
              <div className="grid grid-rows-3 gap-0 border-l border-gray-800">
                <div className="grid grid-cols-2 gap-0 border-b border-gray-800">
                  <div className="border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">Doc No:</div>
                  <div className="px-0.5 py-0.5 flex items-center text-xs">{formData.docNo || formData.stratosPN || '—'}</div>
                </div>
                <div className="grid grid-cols-2 gap-0 border-b border-gray-800">
                  <div className="border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">Rev:</div>
                  <div className="px-0.5 py-0.5 flex items-center text-xs">{formData.rev || formData.revision || '—'}</div>
                </div>
                <div className="grid grid-cols-2 gap-0">
                  <div className="border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">Date:</div>
                  <div className="px-0.5 py-0.5 flex items-center text-xs">{formData.docDate || formData.date || '—'}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Main content */}
          <div className="border-2 border-gray-800">
  {/* First Row: Customer Name + Customer Order No + FAI No */}
  <div className="grid grid-cols-12 border-b-2 border-gray-800">
    {/* Customer Name - takes 4 columns */}
    <div className="col-span-4 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 pr-5 font-medium flex items-center text-xs">
          Customer Name:
        </div>
        <div className=" px-0.5 py-0.5 flex items-center text-xs">
          {formData.customerName  || '—'}
        </div>
      </div>
    </div>

    {/* Customer Order No - takes 4 columns */}
    <div className="col-span-4 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Customer Order No:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.customerOrderNo || 'knjbhv' || '—'}
        </div>
      </div>
    </div>

    {/* FAI No - takes 4 columns */}
    <div className="col-span-4 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          FAI No:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.faiNo || 'ORD18' || '—'}
        </div>
      </div>
    </div>
  </div>

  {/* Second Row: Stratos P/N + Revision + RM Lot + Line + Date */}
  <div className="grid grid-cols-12 border-b-2 border-gray-800">
    {/* Stratos P/N - takes 3 columns */}
    <div className="col-span-3 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Renewsys P/N:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.stratosPN || 'nbvgc' || '—'}
        </div>
      </div>
    </div>

    {/* Revision - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Revision:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.revision || 'nbvg' || '—'}
        </div>
      </div>
    </div>

    {/* RM Lot - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          RM Lot:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.rmLot || 'njbhvg' || '—'}
        </div>
      </div>
    </div>

    {/* Line - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Line:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.line || 'BE1' || '—'}
        </div>
      </div>
    </div>

    {/* Date - takes 3 columns */}
    <div className="col-span-3 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Date:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.docDate || formData.date || '2025-11-30' || '—'}
        </div>
      </div>
    </div>
  </div>

  {/* Third Row: Part Description + Cavity + RL + Build + Inspector + Config + Time */}
  <div className="grid grid-cols-12">
    {/* Part Description - takes 3 columns */}
    <div className="col-span-3 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Part Description:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.partDescription || '—' || '—'}
        </div>
      </div>
    </div>

    {/* Cavity - takes 1 column */}
    <div className="col-span-1 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-2 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Cavity:
        </div>
        <div className="col-span-1 px-0.5 py-0.5 flex items-center justify-center text-xs">
          {formData.numberOfCavities || formData.cavity || '—'}
        </div>
      </div>
    </div>

    {/* RL - takes 1 column */}
    <div className="col-span-1 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-2 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          RL:
        </div>
        <div className="col-span-1 px-0.5 py-0.5 flex items-center justify-center text-xs">
          {formData.rl || 'nbvg' || '—'}
        </div>
      </div>
    </div>

    {/* Build - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Build:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.buildConfig || 'nbv' || '—'}
        </div>
      </div>
    </div>

    {/* Inspector - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Inspector:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.inspector || 'Raj Gopal' || '—'}
        </div>
      </div>
    </div>

    {/* Config - takes 2 columns */}
    <div className="col-span-2 border-r-2 border-gray-800 p-0">
      <div className="grid grid-cols-3 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Config:
        </div>
        <div className="col-span-2 px-0.5 py-0.5 flex items-center text-xs">
          {formData.buildConfig || 'nbv' || '—'}
        </div>
      </div>
    </div>

    {/* Time - takes 1 column */}
    <div className="col-span-1 p-0">
      <div className="grid grid-cols-2 h-full">
        <div className="col-span-1 border-r border-gray-800 px-0.5 py-0.5 font-medium flex items-center text-xs">
          Time:
        </div>
        <div className="col-span-1 px-0.5 py-0.5 flex items-center justify-center text-xs">
          {formData.time || '19:50' || '—'}
        </div>
      </div>
    </div>
  </div>
</div>
        </div>

        {/* Dimensional Measurements Table */}
        <div className="mb-6">
          <div className="flex justify-between items-center mb-2">
            <h2 className="text-lg font-bold">Drawing Dimension Spec</h2>
            <span className="text-sm">Number of Cavities: {formData.numberOfCavities || 1}</span>
          </div>
          
          <table className="w-full border border-gray-800 text-xs">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-800 px-2 py-1 text-left">FAI No</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Standard Dim</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Tol +/-</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Unit</th>
                {Array.from({ length: formData.numberOfCavities || 1 }, (_, i) => (
                  <th key={i} className="border border-gray-800 px-1 py-1 text-center">Cav{i + 1}</th>
                ))}
                <th className="border border-gray-800 px-2 py-1 text-left">Pass/Fail</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Method</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {(formData.dimensionalMeasurements || []).map((measurement, index) => (
                <tr key={index}>
                  <td className="border border-gray-800 px-2 py-1">{measurement.faiNo}</td>
                  <td className="border border-gray-800 px-2 py-1">{measurement.standardDim}</td>
                  <td className="border border-gray-800 px-2 py-1">{measurement.tolerance}</td>
                  <td className="border border-gray-800 px-2 py-1">{measurement.unit}</td>
                  {Array.from({ length: formData.numberOfCavities || 1 }, (_, cavityIndex) => {
                    const cavityValue = measurement.cavityResults?.[cavityIndex] || '';
                    const cavityStatus = cavityValue ? calculateCavityStatus(
                      measurement.standardDim,
                      measurement.tolerance,
                      cavityValue
                    ) : '';
                    
                    return (
                      <td 
                        key={cavityIndex} 
                        className={`border border-gray-800 px-1 py-1 text-center ${
                          cavityStatus === 'pass' 
                            ? 'bg-green-300' 
                            : cavityStatus === 'fail' 
                            ? 'bg-red-300' 
                            : ''
                        }`}
                      >
                        {cavityValue}
                      </td>
                    );
                  })}
                  <td className="border border-gray-800 px-2 py-1">
                    <span className={`inline-flex items-center gap-1 ${
                      measurement.passFail === 'Pass' ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {measurement.passFail === 'Pass' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                      {measurement.passFail}
                    </span>
                  </td>
                  <td className="border border-gray-800 px-2 py-1">{measurement.method}</td>
                  <td className="border border-gray-800 px-2 py-1">{measurement.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Material Checks */}
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-2">Material Checks</h2>
          <div className="grid grid-cols-3 gap-4 text-sm">
            <div>
              <span className="font-medium">Material Name and type check:</span>
              <span className="ml-2">{formData.materialNameCheck || '—'}</span>
            </div>
            <div>
              <span className="font-medium">Release check:</span>
              <span className="ml-2">{formData.releaseCheck || '—'}</span>
            </div>
            <div>
              <span className="font-medium">Adhesive side check:</span>
              <span className="ml-2">{formData.adhesiveSideCheck || '—'}</span>
            </div>
          </div>
        </div>

        {/* Cosmetic Checks */}
        <div className="mb-6">
          <h2 className="text-lg font-bold mb-2">Cosmetic and others</h2>
          <table className="w-full border border-gray-800 text-xs">
            <thead>
              <tr className="bg-gray-100">
                <th className="border border-gray-800 px-2 py-1 text-left">Check Item</th>
                {Array.from({ length: formData.numberOfCavities || 1 }, (_, i) => (
                  <th key={i} className="border border-gray-800 px-1 py-1 text-center">Cav{i + 1}</th>
                ))}
                <th className="border border-gray-800 px-2 py-1 text-left">Method</th>
                <th className="border border-gray-800 px-2 py-1 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {(formData.cosmeticChecks || []).map((check, index) => (
                <tr key={index}>
                  <td className="border border-gray-800 px-2 py-1 font-medium">{check.check}</td>
                  {Array.from({ length: formData.numberOfCavities || 1 }, (_, cavityIndex) => (
                    <td key={cavityIndex} className="border border-gray-800 px-1 py-1 text-center">
                      <span className={`inline-flex items-center gap-1 ${
                        check.result === 'Ok' ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {check.result === 'Ok' ? <CheckCircle size={12} /> : <XCircle size={12} />}
                        {check.result}
                      </span>
                    </td>
                  ))}
                  <td className="border border-gray-800 px-2 py-1">{check.method}</td>
                  <td className="border border-gray-800 px-2 py-1">{check.remarks}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer Section */}
        <div className="border-t-2 border-gray-800 pt-4 text-sm">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="flex">
                <span className="font-medium w-32">Checked By:</span>
                <span>{formData.checkedBy || '—'}</span>
              </div>
              <div className="flex mt-1">
                <span className="font-medium w-32">Checked Date:</span>
                <span>{formData.checkedDate || '—'}</span>
                <span className="font-medium ml-4 w-20">Time:</span>
                <span>{formData.checkedTime || '—'}</span>
              </div>
            </div>
            <div className="text-right">
              <div className="flex justify-end items-center gap-2">
                <span className="font-medium">Status:</span>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  formData.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                  formData.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                  formData.status === 'SUBMITTED' ? 'bg-blue-100 text-blue-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {formData.status || 'OPEN'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Defect Photos Section */}
        {(formData.defectPhotos && formData.defectPhotos.length > 0) && (
          <div className="mt-6">
            <h2 className="text-lg font-bold mb-2">Defect Photos</h2>
            <div className="grid grid-cols-2 gap-4">
              {formData.defectPhotos.map((photo, index) => (
                <div key={index} className="border border-gray-300 p-2">
                  <img 
                    src={photo.url || photo} 
                    alt={`Defect ${index + 1}`}
                    className="w-full h-32 object-cover"
                  />
                  <p className="text-xs text-center mt-1">Defect Photo {index + 1}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Email Modal */}
      {showEmailModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-96 max-w-md">
            <h3 className="text-lg font-bold mb-4">Send FAI Report via Email</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Recipient Email *
                </label>
                <input
                  type="email"
                  value={emailData.toEmail}
                  onChange={(e) => setEmailData({...emailData, toEmail: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter email address"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={emailData.subject}
                  onChange={(e) => setEmailData({...emailData, subject: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message
                </label>
                <textarea
                  value={emailData.message}
                  onChange={(e) => setEmailData({...emailData, message: e.target.value})}
                  rows="8"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 whitespace-pre-wrap"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowEmailModal(false)}
                className="px-4 py-2 text-gray-600 border border-gray-300 rounded-md hover:bg-gray-50"
                disabled={sendingEmail}
              >
                Cancel
              </button>
              <button
                onClick={sendEmail}
                disabled={sendingEmail || !emailData.toEmail}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-blue-300 flex items-center gap-2"
              >
                {sendingEmail ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Sending...
                  </>
                ) : (
                  <>
                    <Mail size={16} />
                    Send Email
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FAIPreview;