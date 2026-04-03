// src/components/comform/FAIForm.jsx
import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { 
  Save,
  Send,
  ArrowLeft,
  User,
  Factory,
  Calendar,
  FileText,
  Plus,
  Trash2,
  CheckCircle,
  XCircle,
  CheckSquare,
  Package,
  Ruler,
  ChevronRight,
  ChevronLeft,
  Camera,
  AlertCircle,
  Layers,
  Eye
} from "lucide-react";
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router-dom';

const FAIForm = () => {
  // Dropdown options
  const beLines = ['BE1', 'BE2', 'BE3'];
  
  const [formData, setFormData] = useState({
    customerName: '',
    customerOrderNo: '',
    customerPN: '',
    stratosPN: '',
    revision: '',
    rmLot: '',
    mm: '',
    rl: '',
    line: '',
    buildConfig: '',
    toolNo: '',
    date: new Date().toISOString().split('T')[0],
    inspector: '',
    time: new Date().toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    checkedBy: '',
    checkedDate: new Date().toISOString().split('T')[0],
    checkedTime: new Date().toLocaleTimeString('en-GB', { hour12: false, hour: '2-digit', minute: '2-digit' }),
    numberOfCavities: 20, // Fixed to 20
    dimensionalMeasurements: [
      {
        faiNo: '1',
        standardDim: '23',
        tolerance: '1.5',
        unit: 'mm',
        cavityResults: Array(20).fill(''),
        passFail: '',
        method: 'OMM',
        remarks: 'Nil',
        cavityStatus: Array(20).fill(''),
        lockedCavities: Array(20).fill(false)
      }
    ],
    materialNameCheck: '',
    releaseCheck: 'Found Ok',
    adhesiveSideCheck: 'Found Ok',
    cosmeticChecks: [
      { check: 'Oozing/Material shift', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Burr', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'PSA Bubble', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Green Tape close to Main Material', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Warpage', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Slugs in Hole', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Symmetry with Liner', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Dust/Foreign particles', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Parts release Condition from shipping liner', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Peel Force with SUS /suitable substrates', result: 'Ok', method: 'Visual', remarks: 'Nil' },
      { check: 'Others', result: 'Ok', method: 'Visual', remarks: 'Nil' }
    ],
    defectPhotos: [],
    status: 'OPEN',
    formName: 'First Article Inspection Report'
  });

  const [loading, setLoading] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [inspectionId, setInspectionId] = useState(null);
  const [activeForm, setActiveForm] = useState(1); // 1, 2, or 3
  const [formErrors, setFormErrors] = useState({});
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      try {
        const user = JSON.parse(storedUser);
        setFormData(prev => ({
          ...prev,
          checkedBy: user.name || user.username || "",
          inspector: user.name || user.username || ""
        }));
      } catch (error) {
        console.warn("Invalid user data in localStorage");
      }
    }

    const id = searchParams.get('id');
    const edit = searchParams.get('edit');
    
    if (id) {
      setInspectionId(id);
      setIsEdit(edit === 'true');
      loadExistingInspection(id);
    }
  }, [searchParams]);

  const loadExistingInspection = async (id) => {
    try {
      setLoading(true);
      const response = await axios.get(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${id}`);
      
      if (response.data.success) {
        const serverData = response.data.data;
        
        if (serverData.jsonContent) {
          try {
            const parsedData = JSON.parse(serverData.jsonContent);
            
            // Ensure cavity arrays have exactly 20 elements
            const formattedDimensionalMeasurements = (parsedData.dimensionalMeasurements || [{
              faiNo: '1',
              standardDim: '23',
              tolerance: '1.5',
              unit: 'mm',
              cavityResults: Array(20).fill(''),
              passFail: '',
              method: 'OMM',
              remarks: 'Nil',
              cavityStatus: Array(20).fill(''),
              lockedCavities: Array(20).fill(false)
            }]).map(measurement => ({
              ...measurement,
              cavityResults: [...Array(20)].map((_, i) => measurement.cavityResults?.[i] || ''),
              cavityStatus: [...Array(20)].map((_, i) => measurement.cavityStatus?.[i] || ''),
              lockedCavities: [...Array(20)].map((_, i) => measurement.lockedCavities?.[i] || false)
            }));
            
            const safeFormData = {
              ...parsedData,
              dimensionalMeasurements: formattedDimensionalMeasurements,
              cosmeticChecks: parsedData.cosmeticChecks || [
                { check: 'Oozing/Material shift', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Burr', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'PSA Bubble', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Green Tape close to Main Material', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Warpage', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Slugs in Hole', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Symmetry with Liner', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Dust/Foreign particles', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Parts release Condition from shipping liner', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Peel Force with SUS /suitable substrates', result: 'Ok', method: 'Visual', remarks: 'Nil' },
                { check: 'Others', result: 'Ok', method: 'Visual', remarks: 'Nil' }
              ],
              numberOfCavities: 20, // Always 20
              defectPhotos: parsedData.defectPhotos || []
            };
            
            setFormData(safeFormData);
          } catch (parseError) {
            console.error('Error parsing jsonContent:', parseError);
            alert('Error loading form data: Invalid JSON format');
          }
        }
      }
    } catch (error) {
      console.error("Error loading inspection:", error);
      alert("Failed to load inspection data: " + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Function to limit decimal places to 3 while allowing decimal input
  const limitDecimalPlaces = (value) => {
    if (!value) return value;
    
    const stringValue = value.toString();
    
    // Allow only numbers and decimal point
    const cleanedValue = stringValue.replace(/[^\d.]/g, '');
    
    // Remove extra decimal points
    const parts = cleanedValue.split('.');
    if (parts.length > 2) {
      return parts[0] + '.' + parts.slice(1).join('');
    }
    
    // Limit to 3 decimal places
    if (parts.length === 2) {
      const integerPart = parts[0];
      const decimalPart = parts[1].substring(0, 3);
      return decimalPart ? `${integerPart}.${decimalPart}` : integerPart;
    }
    
    return cleanedValue;
  };

  // Function to validate input (only allow numbers and one decimal point)
 // Function to validate numeric input with decimal point and limit to 3 decimal places
const validateNumericInput = (value) => {
  if (!value) return value;
  
  // Allow numbers, decimal point, and backspace
  const regex = /^\d*\.?\d*$/;
  
  // Check if input matches the pattern
  if (regex.test(value)) {
    // If it has a decimal point, limit to 3 decimal places
    if (value.includes('.')) {
      const parts = value.split('.');
      if (parts[1].length > 3) {
        return parts[0] + '.' + parts[1].substring(0, 3);
      }
    }
    return value;
  }
  
  // If doesn't match, return only numbers and decimal point from current value
  return value.replace(/[^\d.]/g, '');
};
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

  const calculateOverallStatus = (cavityStatuses, numberOfCavities, measurement) => {
    // Check if any cavity has a value
    const hasCavityValues = measurement.cavityResults
      .slice(0, numberOfCavities)
      .some(value => value && value.trim() !== '');
    
    if (!hasCavityValues) {
      return ''; // Empty if no cavities have values
    }
    
    const filledCavities = cavityStatuses
      .slice(0, numberOfCavities)
      .filter(status => status !== '');
    
    if (filledCavities.length === 0) {
      return ''; // Empty if no status calculated
    }
    
    return filledCavities.every(status => status === 'pass') ? 'Pass' : 'Fail';
  };

  const isAnyCavityLocked = (measurement) => {
    return measurement.lockedCavities.some((locked, index) => 
      locked && index < formData.numberOfCavities
    );
  };

  const validateForm1 = () => {
    const errors = {};
    if (!formData.customerPN) errors.customerPN = 'Customer P/N is required';
    if (!formData.stratosPN) errors.stratosPN = 'Stratos P/N is required';
    if (!formData.line) errors.line = 'Line is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const validateForm2 = () => {
    return true; // Add validation logic for form 2 if needed
  };

  const validateForm3 = () => {
    return true; // Add validation logic for form 3 if needed
  };

  const nextForm = () => {
    let isValid = true;
    
    if (activeForm === 1) {
      isValid = validateForm1();
    } else if (activeForm === 2) {
      isValid = validateForm2();
    }
    
    if (isValid && activeForm < 3) {
      setActiveForm(activeForm + 1);
      window.scrollTo(0, 0);
    }
  };

  const prevForm = () => {
    if (activeForm > 1) {
      setActiveForm(activeForm - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleInputChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    // Clear error when field is filled
    if (formErrors[field]) {
      setFormErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  const handleMeasurementChange = (index, field, value) => {
    // Validate and limit decimal places for numeric fields
    if (field === 'standardDim' || field === 'tolerance') {
      value = validateNumericInput(value);
    }
    
    const updatedMeasurements = [...formData.dimensionalMeasurements];
    updatedMeasurements[index] = {
      ...updatedMeasurements[index],
      [field]: value
    };
    
    if (field === 'standardDim' || field === 'tolerance') {
      const measurement = updatedMeasurements[index];
      const newCavityStatus = [...measurement.cavityStatus];
      const newLockedCavities = [...measurement.lockedCavities];
      
      for (let i = 0; i < formData.numberOfCavities; i++) {
        if (measurement.lockedCavities[i] && measurement.cavityResults[i]) {
          newCavityStatus[i] = calculateCavityStatus(
            measurement.standardDim,
            measurement.tolerance,
            measurement.cavityResults[i]
          );
        }
      }
      
      updatedMeasurements[index].cavityStatus = newCavityStatus;
      updatedMeasurements[index].passFail = calculateOverallStatus(
        newCavityStatus, 
        formData.numberOfCavities,
        measurement
      );
    }
    
    setFormData(prev => ({ ...prev, dimensionalMeasurements: updatedMeasurements }));
  };

  const handleCavityResultChange = (measurementIndex, cavityIndex, value) => {
    // Validate and limit decimal places to 3
    value = validateNumericInput(value);
    
    const updatedMeasurements = [...formData.dimensionalMeasurements];
    const updatedCavityResults = [...updatedMeasurements[measurementIndex].cavityResults];
    updatedCavityResults[cavityIndex] = value;
    updatedMeasurements[measurementIndex].cavityResults = updatedCavityResults;
    setFormData(prev => ({ ...prev, dimensionalMeasurements: updatedMeasurements }));
  };

  const handleCavityBlur = (measurementIndex, cavityIndex) => {
    const measurement = formData.dimensionalMeasurements[measurementIndex];
    const cavityValue = measurement.cavityResults[cavityIndex];
    
    if (cavityValue && measurement.standardDim && measurement.tolerance) {
      const updatedMeasurements = [...formData.dimensionalMeasurements];
      const updatedCavityStatus = [...measurement.cavityStatus];
      const updatedLockedCavities = [...measurement.lockedCavities];
      
      updatedCavityStatus[cavityIndex] = calculateCavityStatus(
        measurement.standardDim,
        measurement.tolerance,
        cavityValue
      );
      updatedLockedCavities[cavityIndex] = true;
      
      updatedMeasurements[measurementIndex].cavityStatus = updatedCavityStatus;
      updatedMeasurements[measurementIndex].lockedCavities = updatedLockedCavities;
      updatedMeasurements[measurementIndex].passFail = calculateOverallStatus(
        updatedCavityStatus, 
        formData.numberOfCavities,
        measurement
      );      
      setFormData(prev => ({ ...prev, dimensionalMeasurements: updatedMeasurements }));
    }
  };

  const addMeasurementRow = () => {
    setFormData(prev => ({
      ...prev,
      dimensionalMeasurements: [
        ...prev.dimensionalMeasurements,
        {
          faiNo: (prev.dimensionalMeasurements.length + 1).toString(),
          standardDim: '23',
          tolerance: '1.5',
          unit: 'mm',
          cavityResults: Array(20).fill(''),
          passFail: '',
          method: 'OMM',
          remarks: 'Nil',
          cavityStatus: Array(20).fill(''),
          lockedCavities: Array(20).fill(false)
        }
      ]
    }));
  };

  const removeMeasurementRow = (index) => {
    if (formData.dimensionalMeasurements.length > 1) {
      const updatedMeasurements = formData.dimensionalMeasurements.filter((_, i) => i !== index);
      setFormData(prev => ({ ...prev, dimensionalMeasurements: updatedMeasurements }));
    }
  };

  const handleCosmeticCheckChange = (index, field, value) => {
    const updatedChecks = [...formData.cosmeticChecks];
    updatedChecks[index] = {
      ...updatedChecks[index],
      [field]: value
    };
    setFormData(prev => ({ ...prev, cosmeticChecks: updatedChecks }));
  };

  const handleSaveReport = async (status = 'OPEN') => {
    try {
      if (!validateForm1()) {
        setActiveForm(1);
        alert('Please complete all required fields in Form 1 before saving.');
        return;
      }

      setLoading(true);
      
      const formPayload = {
        customerName: formData.customerName,
        customerOrderNo: formData.customerOrderNo,
        customerPN: formData.customerPN,
        stratosPN: formData.stratosPN,
        revision: formData.revision,
        rmLot: formData.rmLot,
        mm: formData.mm,
        rl: formData.rl,
        line: formData.line,
        buildConfig: formData.buildConfig,
        toolNo: formData.toolNo,
        date: formData.date,
        inspector: formData.inspector,
        time: formData.time,
        checkedBy: formData.checkedBy,
        checkedDate: formData.checkedDate,
        checkedTime: formData.checkedTime,
        numberOfCavities: 20, // Always 20
        dimensionalMeasurements: formData.dimensionalMeasurements,
        materialNameCheck: formData.materialNameCheck,
        releaseCheck: formData.releaseCheck,
        adhesiveSideCheck: formData.adhesiveSideCheck,
        cosmeticChecks: formData.cosmeticChecks,
        defectPhotos: formData.defectPhotos,
        status: status,
        formName: 'First Article Inspection Report'
      };

      const reportPayload = {
        formName: 'First Article Inspection Report',
        jsonContent: JSON.stringify(formPayload),
        status: status
      };

      let response;
      if (isEdit && inspectionId) {
        response = await axios.put(`https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data/${inspectionId}`, reportPayload);
      } else {
        response = await axios.post('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/public/json-data', reportPayload);
      }
      
      if (response.data.success) {
        const action = status === 'SUBMITTED' ? 'submitted' : 'saved';
        alert(`✅ FAI Report ${action} successfully!`);
        
        setTimeout(() => {
          navigate('/faidash');
        }, 1000);
      } else {
        throw new Error(response.data.message || 'Save failed');
      }
    } catch (error) {
      console.error('Error saving FAI report:', error);
      const errorMessage = error.response?.data?.message || error.message;
      alert('Error saving report: ' + errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = () => {
    if (window.confirm('Are you sure you want to submit this report? Once submitted, it cannot be edited.')) {
      handleSaveReport('SUBMITTED');
    }
  };

  const handleBack = () => {
    navigate('/faidash');
  };

  // FORM 1: Part Number Accountability
  const renderForm1 = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-blue-700">
        <Package size={20} />
        Form 1 – Part Number Accountability
      </h2>
      
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <p className="text-sm text-blue-800">
          <strong>Purpose:</strong> Record part identification, customer details, and production information
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Customer Details Section */}
        <div className="lg:col-span-3">
          <h3 className="text-lg font-semibold mb-3 text-gray-700 border-b pb-2">
            Customer Details
          </h3>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Customer Name *
          </label>
          <input
            type="text"
            value={formData.customerName || ''}
            onChange={(e) => handleInputChange('customerName', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-1 focus:ring-blue-500"
            placeholder="Customer name"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Customer Order No *
          </label>
          <input
            type="text"
            value={formData.customerOrderNo || ''}
            onChange={(e) => handleInputChange('customerOrderNo', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:ring-1 focus:ring-blue-500"
            placeholder="Customer order number"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Customer P/N *
          </label>
          <input
            type="text"
            value={formData.customerPN}
            onChange={(e) => handleInputChange('customerPN', e.target.value)}
            className={`w-full border rounded px-3 py-2 focus:ring-1 focus:ring-blue-500 ${
              formErrors.customerPN ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Customer part number"
            required
          />
          {formErrors.customerPN && (
            <p className="text-red-500 text-xs mt-1">{formErrors.customerPN}</p>
          )}
        </div>

        {/* Stratos Details Section */}
        <div className="lg:col-span-3 mt-4">
          <h3 className="text-lg font-semibold mb-3 text-gray-700 border-b pb-2">
            Renewsys Details
          </h3>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Renewsys P/N *
          </label>
          <input
            type="text"
            value={formData.stratosPN}
            onChange={(e) => handleInputChange('stratosPN', e.target.value)}
            className={`w-full border rounded px-3 py-2 focus:ring-1 focus:ring-blue-500 ${
              formErrors.stratosPN ? 'border-red-500' : 'border-gray-300'
            }`}
            placeholder="Renewsys part number"
            required
          />
          {formErrors.stratosPN && (
            <p className="text-red-500 text-xs mt-1">{formErrors.stratosPN}</p>
          )}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Revision
          </label>
          <input
            type="text"
            value={formData.revision}
            onChange={(e) => handleInputChange('revision', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Revision"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
            <Factory size={14} />
            Line *
          </label>
          <select
            value={formData.line}
            onChange={(e) => handleInputChange('line', e.target.value)}
            className={`w-full border rounded px-3 py-2 focus:ring-1 focus:ring-blue-500 ${
              formErrors.line ? 'border-red-500' : 'border-gray-300'
            }`}
            required
          >
            <option value="">Select Line</option>
            {beLines.map(line => (
              <option key={line} value={line}>{line}</option>
            ))}
          </select>
          {formErrors.line && (
            <p className="text-red-500 text-xs mt-1">{formErrors.line}</p>
          )}
        </div>

        {/* Production Details */}
        <div className="lg:col-span-3 mt-4">
          <h3 className="text-lg font-semibold mb-3 text-gray-700 border-b pb-2">
            Production Details
          </h3>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">RM Lot</label>
          <input
            type="text"
            value={formData.rmLot}
            onChange={(e) => handleInputChange('rmLot', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="RM lot"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">MM</label>
          <input
            type="text"
            value={formData.mm}
            onChange={(e) => handleInputChange('mm', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="MM"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">RL</label>
          <input
            type="text"
            value={formData.rl}
            onChange={(e) => handleInputChange('rl', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="RL"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Build Config</label>
          <input
            type="text"
            value={formData.buildConfig}
            onChange={(e) => handleInputChange('buildConfig', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Build configuration"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Tool No</label>
          <input
            type="text"
            value={formData.toolNo}
            onChange={(e) => handleInputChange('toolNo', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Tool number"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
            <Calendar size={14} />
            Date
          </label>
          <input
            type="date"
            value={formData.date}
            onChange={(e) => handleInputChange('date', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
          />
        </div>

        {/* Inspector Details */}
        <div className="lg:col-span-3 mt-4">
          <h3 className="text-lg font-semibold mb-3 text-gray-700 border-b pb-2">
            Inspector Details
          </h3>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1 flex items-center gap-1">
            <User size={14} />
            Inspector
          </label>
          <input
            type="text"
            value={formData.inspector}
            onChange={(e) => handleInputChange('inspector', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Inspector name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Time</label>
          <input
            type="text"
            value={formData.time}
            onChange={(e) => handleInputChange('time', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="HH:MM"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Checked By</label>
          <input
            type="text"
            value={formData.checkedBy}
            onChange={(e) => handleInputChange('checkedBy', e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2"
            placeholder="Checked by"
          />
        </div>

        {/* Cavity Configuration - Fixed to 20 */}
        <div className="lg:col-span-3 mt-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="font-medium text-blue-800 mb-1">Cavity Configuration</h4>
              <p className="text-sm text-blue-600">
                Fixed to <span className="font-bold">20 cavities</span> (C1 to C20)
              </p>
              <p className="text-xs text-blue-500 mt-1">
                All dimensional measurements will be recorded for all 20 cavities
              </p>
            </div>
            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded-lg font-bold">
              20 CAVITIES
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  // FORM 2: Characteristic Accountability (Dimensional Measurements)
  const renderForm2 = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-purple-700">
        <Ruler size={20} />
        Form 2 – Material, Process & Functional Testing
      </h2>
      
      <div className="mb-6 p-4 bg-purple-50 rounded-lg border border-purple-200">
        <p className="text-sm text-purple-800">
          <strong>Purpose:</strong> Record dimensional measurements and characteristic verification
        </p>
        <p className="text-xs text-purple-600 mt-1">
          <strong>Note:</strong> All numeric inputs accept decimal values (max 3 decimal places)
        </p>
      </div>

      {/* Fixed Cavities Info */}
      <div className="mb-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-blue-700">
              Fixed configuration: <span className="font-bold">20 cavities</span> (C1 to C20)
            </p>
            <p className="text-xs text-blue-600 mt-1">
              All 20 cavities must be measured and recorded
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="bg-blue-100 text-blue-800 px-3 py-1 rounded text-sm font-bold">
              C1-C20
            </div>
          </div>
        </div>
      </div>

      {/* Dimensional Measurements Table */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-700">
            Dimensional Measurements
          </h3>
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={addMeasurementRow}
            className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center gap-2"
          >
            <Plus size={16} />
            Add Row
          </motion.button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="border border-gray-300 px-3 py-2">FAI No</th>
                <th className="border border-gray-300 px-3 py-2">Std Dim</th>
                <th className="border border-gray-300 px-3 py-2">Tol +/-</th>
                <th className="border border-gray-300 px-3 py-2 min-w-[80px]">Unit</th>
                {Array.from({ length: 20 }, (_, i) => (
                  <th key={i} className="border border-gray-300 px-2 py-2 text-center min-w-[70px]">C{i + 1}</th>
                ))}
                <th className="border border-gray-300 px-3 py-2">P/F</th>
                <th className="border border-gray-300 px-3 py-2">Method</th>
                <th className="border border-gray-300 px-3 py-2">Remarks</th>
                <th className="border border-gray-300 px-3 py-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {formData.dimensionalMeasurements.map((measurement, index) => (
                <tr key={index}>
                  <td className="border border-gray-300 px-3 py-2">
                    <input
                      type="text"
                      value={measurement.faiNo}
                      onChange={(e) => handleMeasurementChange(index, 'faiNo', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent text-center"
                    />
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <input
                      type="text"
                      value={measurement.standardDim}
                      onChange={(e) => handleMeasurementChange(index, 'standardDim', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent"
                      placeholder="e.g., 23.000"
                      title="Enter numeric value (max 3 decimal places)"
                    />
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <input
                      type="text"
                      value={measurement.tolerance}
                      onChange={(e) => handleMeasurementChange(index, 'tolerance', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent"
                      placeholder="e.g., 1.500"
                      title="Enter numeric value (max 3 decimal places)"
                    />
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <select
                      value={measurement.unit}
                      onChange={(e) => handleMeasurementChange(index, 'unit', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent"
                    >
                      <option value="mm">mm</option>
                      <option value="cm">cm</option>
                      <option value="inch">inch</option>
                    </select>
                  </td>
                  {Array.from({ length: 20 }, (_, cavityIndex) => (
                    <td key={cavityIndex} className="border border-gray-300 px-2 py-2">
                      <input
                        type="text"
                        value={measurement.cavityResults[cavityIndex] || ''}
                        onChange={(e) => handleCavityResultChange(index, cavityIndex, e.target.value)}
                        onBlur={() => handleCavityBlur(index, cavityIndex)}
                        readOnly={measurement.lockedCavities[cavityIndex]}
                        className={`w-full border-none focus:ring-0 text-center ${
                          measurement.lockedCavities[cavityIndex] 
                            ? measurement.cavityStatus[cavityIndex] === 'pass'
                              ? 'bg-green-300 text-black'
                              : measurement.cavityStatus[cavityIndex] === 'fail'
                              ? 'bg-red-300 text-black'
                              : 'bg-gray-100'
                            : 'bg-white'
                        }`}
                        placeholder="-"
                        title="Enter numeric value (max 3 decimal places)"
                      />
                    </td>
                  ))}
                  <td className="border border-gray-300 px-3 py-2">
                    <div className={`flex items-center justify-center gap-1 ${
                      measurement.passFail === 'Pass' ? 'text-green-600' : 
                      measurement.passFail === 'Fail' ? 'text-red-600' : 'text-gray-400'
                    }`}>
                      {measurement.passFail === 'Pass' ? (
                        <CheckCircle size={16} />
                      ) : measurement.passFail === 'Fail' ? (
                        <XCircle size={16} />
                      ) : null}
                      <span className="font-medium">
                        {measurement.passFail || '-'}
                      </span>
                    </div>
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <input
                      type="text"
                      value={measurement.method}
                      onChange={(e) => handleMeasurementChange(index, 'method', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent"
                    />
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <input
                      type="text"
                      value={measurement.remarks}
                      onChange={(e) => handleMeasurementChange(index, 'remarks', e.target.value)}
                      className="w-full border-none focus:ring-0 bg-transparent"
                    />
                  </td>
                  <td className="border border-gray-300 px-3 py-2">
                    <button
                      type="button"
                      onClick={() => removeMeasurementRow(index)}
                      className={`flex items-center gap-1 ${
                        formData.dimensionalMeasurements.length === 1 || isAnyCavityLocked(measurement)
                          ? 'text-gray-400 cursor-not-allowed'
                          : 'text-red-600 hover:text-red-800'
                      }`}
                      disabled={formData.dimensionalMeasurements.length === 1 || isAnyCavityLocked(measurement)}
                    >
                      <Trash2 size={14} />
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <h4 className="font-medium text-gray-700 mb-2">Color Legend:</h4>
        <div className="flex flex-wrap gap-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-300 rounded"></div>
            <span className="text-sm">Pass</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-300 rounded"></div>
            <span className="text-sm">Fail</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-gray-100 rounded border"></div>
            <span className="text-sm">Locked (auto-calculated)</span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t">
          <p className="text-xs text-gray-500">
            <strong>Note:</strong> All numeric inputs (Standard Dimension, Tolerance, Cavity Measurements) 
            accept decimal values and are automatically limited to 3 decimal places.
          </p>
        </div>
      </div>
    </div>
  );

  // FORM 3: Material, Process & Functional Testing
  const renderForm3 = () => (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2 text-green-700">
        <Layers size={20} />
        Form 3 – Characteristic Accountability
      </h2>
      
      <div className="mb-6 p-4 bg-green-50 rounded-lg border border-green-200">
        <p className="text-sm text-green-800">
          <strong>Purpose:</strong> Verify material correctness, process adherence, functional requirements, and visual inspections
        </p>
      </div>

      {/* Material Verification */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-gray-700 border-b pb-2 flex items-center gap-2">
          <CheckSquare size={18} />
          Material Verification
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Material Name Check
            </label>
            <input
              type="text"
              value={formData.materialNameCheck}
              onChange={(e) => handleInputChange('materialNameCheck', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              placeholder="Material check result"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Release Check
            </label>
            <input
              type="text"
              value={formData.releaseCheck}
              onChange={(e) => handleInputChange('releaseCheck', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              placeholder="Release check result"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Adhesive Side Check
            </label>
            <input
              type="text"
              value={formData.adhesiveSideCheck}
              onChange={(e) => handleInputChange('adhesiveSideCheck', e.target.value)}
              className="w-full border border-gray-300 rounded px-3 py-2"
              placeholder="Adhesive check result"
            />
          </div>
        </div>
      </div>

      {/* Cosmetic and Visual Checks */}
      <div className="mb-8">
        <h3 className="text-lg font-semibold mb-4 text-gray-700 border-b pb-2 flex items-center gap-2">
          <Eye size={18} />
          Cosmetic and Visual Checks
        </h3>
        <div className="overflow-x-auto">
          <table className="min-w-full border border-gray-300">
            <thead className="bg-gray-50">
              <tr>
                <th className="border border-gray-300 px-4 py-2 text-left font-medium">Check Item</th>
                <th className="border border-gray-300 px-4 py-2 text-left font-medium">Result</th>
                <th className="border border-gray-300 px-4 py-2 text-left font-medium">Method</th>
                <th className="border border-gray-300 px-4 py-2 text-left font-medium">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {formData.cosmeticChecks.map((check, index) => (
                <tr key={index}>
                  <td className="border border-gray-300 px-4 py-2 font-medium">
                    {check.check}
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    <select
                      value={check.result}
                      onChange={(e) => handleCosmeticCheckChange(index, 'result', e.target.value)}
                      className="w-full border border-gray-300 rounded px-2 py-1"
                    >
                      <option value="Ok">Ok</option>
                      <option value="Not Ok">Not Ok</option>
                    </select>
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    <input
                      type="text"
                      value={check.method}
                      onChange={(e) => handleCosmeticCheckChange(index, 'method', e.target.value)}
                      className="w-full border border-gray-300 rounded px-2 py-1"
                    />
                  </td>
                  <td className="border border-gray-300 px-4 py-2">
                    <input
                      type="text"
                      value={check.remarks}
                      onChange={(e) => handleCosmeticCheckChange(index, 'remarks', e.target.value)}
                      className="w-full border border-gray-300 rounded px-2 py-1"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Defect Documentation */}
      <div>
        <h3 className="text-lg font-semibold mb-4 text-gray-700 border-b pb-2 flex items-center gap-2">
          <Camera size={18} />
          Defect Documentation
        </h3>
        <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center">
          <Camera size={40} className="mx-auto text-gray-400 mb-2" />
          <p className="text-gray-500">Upload defect photos here</p>
          <p className="text-gray-400 text-sm mb-4">Supports JPG, PNG, GIF up to 5MB each</p>
          <input
            type="file"
            multiple
            accept="image/*"
            className="mt-2 text-sm mx-auto"
            onChange={(e) => {
              // Handle file upload logic here
            }}
          />
        </div>
      </div>
    </div>
  );

  if (loading && isEdit) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading FAI Report...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-start justify-between mb-4 mt-4">
            <div className="flex-1">
              <button
                onClick={handleBack}
                className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-3 px-4 py-2 border border-blue-600 rounded-lg hover:bg-blue-50"
              >
                <ArrowLeft size={18} />
                Back to Dashboard
              </button>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">
                  {isEdit ? 'Edit FAI Report' : 'New FAI Report'}
                </h1>
                {inspectionId && (
                  <span className="bg-gray-100 text-gray-600 px-3 py-1 rounded text-sm">
                    ID: {inspectionId}
                  </span>
                )}
              </div>
              <p className="text-gray-600">First Article Inspection Report</p>
            </div>
          </div>

          {/* Form Navigation Tabs */}
          <div className="mb-6">
            <div className="flex flex-wrap gap-2 mb-4">
              <button
                onClick={() => setActiveForm(1)}
                className={`px-5 py-3 rounded-lg font-medium flex items-center gap-2 transition-all ${
                  activeForm === 1 
                    ? 'bg-blue-600 text-white shadow-md' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border'
                }`}
              >
                <Package size={18} />
                Form 1: P N A
              </button>
              <button
                onClick={() => setActiveForm(2)}
                className={`px-5 py-3 rounded-lg font-medium flex items-center gap-2 transition-all ${
                  activeForm === 2 
                    ? 'bg-purple-600 text-white shadow-md' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border'
                }`}
              >
                <Ruler size={18} />
                Form 2: M P & F T
              </button>
              <button
                onClick={() => setActiveForm(3)}
                className={`px-5 py-3 rounded-lg font-medium flex items-center gap-2 transition-all ${
                  activeForm === 3 
                    ? 'bg-green-600 text-white shadow-md' 
                    : 'bg-white text-gray-700 hover:bg-gray-100 border'
                }`}
              >
                <Layers size={18} />
                Form 3:C A
              </button>
            </div>

            {/* Progress Indicator */}
            <div className="bg-white rounded-lg p-4 mb-4 shadow">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">
                  Progress: Form {activeForm} of 3
                </span>
                <span className="text-sm text-gray-500">
                  {activeForm === 1 && 'Part Number Accountability'}
                  {activeForm === 2 && 'Material, Process & Functional Testing'}
                  {activeForm === 3 && 'Characteristic Accountability'}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${(activeForm / 3) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Active Form Content */}
        {activeForm === 1 && renderForm1()}
        {activeForm === 2 && renderForm2()}
        {activeForm === 3 && renderForm3()}

        {/* Navigation Buttons */}
        <div className="mt-8 bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              {activeForm > 1 && (
                <button
                  onClick={prevForm}
                  className="px-5 py-2.5 border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center gap-2 text-gray-700"
                >
                  <ChevronLeft size={18} />
                  Previous Form
                </button>
              )}
            </div>
            
            <div className="flex items-center gap-3">
              {activeForm < 3 && (
                <button
                  onClick={nextForm}
                  className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  Next Form
                  <ChevronRight size={18} />
                </button>
              )}
              
              {activeForm === 3 && (
                <>
                  <button
                    onClick={() => handleSaveReport('OPEN')}
                    disabled={loading}
                    className="px-5 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Save size={18} />
                    {loading ? 'Saving...' : 'Save Draft'}
                  </button>
                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="px-5 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
                  >
                    <Send size={18} />
                    {loading ? 'Submitting...' : 'Submit Report'}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Status Info */}
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <AlertCircle size={20} className="text-yellow-600 mt-0.5" />
              <div>
                <p className="text-sm text-yellow-800">
                  <strong>Important:</strong> All forms must be completed before submitting.
                  You can save as draft at any time and return later.
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  • Required fields are marked with *<br/>
                  • All 20 cavities must be measured in Form 2<br/>
                  • Numeric inputs accept decimals (max 3 decimal places)
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FAIForm;