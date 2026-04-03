// components/comform/EVAEncapsulant.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Save,
  ChevronLeft,      // Changed from ArrowBack
  Check,
  Printer,          // Changed from Print
  History,
  Edit,
  Eye,             // Changed from Visibility
  PlusCircle,
  Trash2,          // Changed from Delete
  AlertTriangle,   // Changed from Warning
  CheckCircle,
  AlertCircle,     // Changed from ErrorOutline
  ChevronDown,     // Using ChevronDown instead of ExpandMore
  Circle,
} from 'lucide-react';

// Predefined supervisor names (hardcoded)
const SUPERVISOR_NAMES = [
  'John Smith',
  'Michael Johnson',
  'Robert Williams',
  'David Brown',
  'James Davis',
  'William Miller',
  'Richard Wilson',
  'Charles Moore',
  'Thomas Taylor',
  'Daniel Anderson'
];

// All materials list
const ALL_MATERIALS = [
  { name: 'ACTIVE-3', code: '11000057' },
  { name: 'AFFINITY', code: '11000051/52/137' },
  { name: 'SUPPORT', code: '11000054' },
  { name: 'PEROXIDE', code: '11000056/58/141' },
  { name: 'TMPTMA', code: '11000326' },
  { name: 'EVA', code: '11000048' },
  { name: 'TMB', code: 'TMB' },
  { name: 'CMB', code: 'CMB EVA' },
  { name: 'PID', code: '11000061' },
  { name: 'SILANE', code: '11000065' },
  { name: 'ANTIOXIDANT', code: '11000070' },
  { name: 'UV STABILIZER', code: '11000075' }
];

// Product Recipe Type options
const RECIPE_TYPES = ['Standard', 'High Flow', 'Low Temp', 'Custom'];

const EVAEncapsulant = () => {
  const navigate = useNavigate();
  const [activeStep, setActiveStep] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [editMode, setEditMode] = useState(true);

  const [currentUser, setCurrentUser] = useState({
    name: '',
    role: '',
    department: '',
    employeeId: ''
  });

  useEffect(() => {
    const storedUser = localStorage.getItem('currentUser');
    if (storedUser) {
      setCurrentUser(JSON.parse(storedUser));
    } else {
      const defaultUser = {
        name: 'Sarah Johnson',
        role: 'QUALITY_ANALYST',
        department: 'Quality Control',
        employeeId: 'QA001'
      };
      setCurrentUser(defaultUser);
      localStorage.setItem('currentUser', JSON.stringify(defaultUser));
    }
  }, []);

  const [formData, setFormData] = useState({
    productDescription: 'EVA ENCAPSULANT - MIXING LOG',
    productionLine: '',
    date: new Date(),
    shift: '',
    supervisorName: '',
    productRecipeType: '',
    mixingBatchNo: '',
    materials: [
      {
        name: 'ACTIVE-3',
        supplier: '',
        materialCode: '11000057',
        recipeLotNo: '',
        quantity: '',
        stirrerOnTime: null,
        stirrerOffTime: null,
        taicRoomTemp: '',
        _filled: false
      },
      {
        name: 'AFFINITY',
        supplier: '',
        materialCode: '11000051/52/137',
        recipeLotNo: '',
        quantity: '',
        stirrerOnTime: null,
        stirrerOffTime: null,
        taicRoomTemp: '',
        _filled: false
      },
      {
        name: 'SUPPORT',
        supplier: '',
        materialCode: '11000054',
        recipeLotNo: '',
        quantity: '',
        stirrerOnTime: null,
        stirrerOffTime: null,
        taicRoomTemp: '',
        _filled: false
      },
      {
        name: 'PEROXIDE',
        supplier: '',
        materialCode: '11000056/58/141',
        recipeLotNo: '',
        quantity: '',
        stirrerOnTime: null,
        stirrerOffTime: null,
        taicRoomTemp: '',
        _filled: false
      },
      {
        name: 'TMPTMA',
        supplier: '',
        materialCode: '11000326',
        recipeLotNo: '',
        quantity: '',
        stirrerOnTime: null,
        stirrerOffTime: null,
        taicRoomTemp: '',
        _filled: false
      }
    ],
    masterbatchDetails: {
      shift: '',
      supervisor: '',
      productDescription: '',
      materials: [
        { name: 'EVA', supplier: '', materialCode: '11000048', recipeLotNo: '', quantity: '' },
        { name: 'TMB', supplier: '', materialCode: 'TMB', recipeLotNo: '', quantity: '' },
        { name: 'CMB', supplier: '', materialCode: 'CMB EVA', recipeLotNo: '', quantity: '' },
        { name: 'PID', supplier: '', materialCode: '11000061', recipeLotNo: '', quantity: '' }
      ],
      conicalMixingStartTime: null,
      conicalMixingEndTime: null,
      batchStartedTime: null,
      workOrder: '',
      remarks: '',
      mixingSupervisorSign: ''
    },
    mixerParameters: {
      rotationVelocity: '',
      revolutionSpeed: '',
      mixingTime: '',
      tankATime: '',
      tankBTime: '',
      sprayTime: '',
      conicalMixerTemp: '',
      rmLoadingStartTime: null,
      rmLoadingEndTime: null,
      batchWeight: '',
      jacketTempSet: '',
      jacketTempActual: '',
      rmTempSet: '',
      rmTempActual: ''
    },
    mixingSupervisorSign: '',
    qualityAnalystSign: '',
    productionSupervisorSign: '',
    status: 'draft',
    batchType: 'EVA',
    remarks: ''
  });

  // Auto-generate batch number
  useEffect(() => {
    if (!formData.mixingBatchNo) {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      const randomNum = Math.floor(Math.random() * 100).toString().padStart(2, '0');
      setFormData(prev => ({
        ...prev,
        mixingBatchNo: `EVA-${year}${month}${day}-${randomNum}`
      }));
    }
  }, []);

  useEffect(() => {
    if (currentUser.name && !formData.qualityAnalystSign) {
      setFormData(prev => ({
        ...prev,
        qualityAnalystSign: currentUser.name
      }));
    }
  }, [currentUser.name, formData.qualityAnalystSign]);

  useEffect(() => {
    if (formData.supervisorName) {
      setFormData(prev => ({
        ...prev,
        masterbatchDetails: {
          ...prev.masterbatchDetails,
          supervisor: formData.supervisorName
        },
        productionSupervisorSign: formData.supervisorName
      }));
    }
  }, [formData.supervisorName]);

  const steps = [
    'Production Details',
    'Raw Materials Used',
    'Masterbatch Mixing',
    'Mixer Parameters',
    'Quality Verification',
    'Final Approval'
  ];

  const productionLines = [
    'BE 1', 'BE 2', 'BE 3', 'BE 4', 'BE 5', 
    'BE 6', 'BE 7', 'BE 8', 'BE 9', 'BE 10', 'BE 11'
  ];

  const getRemainingMaterials = () => {
    const usedMaterials = formData.materials.map(m => m.name).filter(name => name);
    return ALL_MATERIALS.filter(material => !usedMaterials.includes(material.name));
  };

  const handleAddMaterialRow = () => {
    const remainingMaterials = getRemainingMaterials();
    if (remainingMaterials.length === 0) {
      setSnackbar({ open: true, message: 'All materials have been added', severity: 'warning' });
      return;
    }
    const newMaterial = {
      name: '',
      supplier: '',
      materialCode: '',
      recipeLotNo: '',
      quantity: '',
      stirrerOnTime: null,
      stirrerOffTime: null,
      taicRoomTemp: '',
      _filled: false
    };
    setFormData({
      ...formData,
      materials: [...formData.materials, newMaterial]
    });
  };

  const handleRemoveMaterialRow = (index) => {
    if (formData.materials.length <= 1) {
      setSnackbar({ open: true, message: 'At least one material must remain', severity: 'warning' });
      return;
    }
    const newMaterials = [...formData.materials];
    newMaterials.splice(index, 1);
    setFormData({ ...formData, materials: newMaterials });
  };

  const handleMaterialSelection = (index, selectedMaterialName) => {
    const selectedMaterial = ALL_MATERIALS.find(m => m.name === selectedMaterialName);
    if (!selectedMaterial) return;
    const newMaterials = [...formData.materials];
    newMaterials[index] = {
      ...newMaterials[index],
      name: selectedMaterialName,
      materialCode: selectedMaterial.code,
      _filled: true
    };
    setFormData({ ...formData, materials: newMaterials });
  };

  const updateRowFilledStatus = (section, index, field, value) => {
    if (section === 'materials') {
      const newMaterials = [...formData.materials];
      const row = newMaterials[index];
      const isFilled = Object.entries({ ...row, [field]: value })
        .some(([key, val]) => key !== '_filled' && val && val !== '');
      newMaterials[index] = { ...row, [field]: value, _filled: isFilled };
      setFormData({ ...formData, materials: newMaterials });
    }
  };

  const handleNumericInput = (section, field, value, index = null, maxDigits, decimalPlaces) => {
    let sanitizedValue = value.replace(/[^0-9.]/g, '');
    const decimalParts = sanitizedValue.split('.');
    if (decimalParts.length > 2) {
      sanitizedValue = decimalParts[0] + '.' + decimalParts.slice(1).join('');
    }
    const totalDigits = sanitizedValue.replace('.', '').length;
    if (totalDigits > maxDigits) return;
    if (decimalParts.length === 2 && decimalParts[1].length > decimalPlaces) {
      sanitizedValue = decimalParts[0] + '.' + decimalParts[1].slice(0, decimalPlaces);
    }
    if (section === 'materials' && index !== null) {
      updateRowFilledStatus('materials', index, field, sanitizedValue);
    } else if (section === 'masterbatchDetails' && index !== null) {
      const newMaterials = [...formData.masterbatchDetails.materials];
      newMaterials[index] = { ...newMaterials[index], [field]: sanitizedValue };
      setFormData({
        ...formData,
        masterbatchDetails: { ...formData.masterbatchDetails, materials: newMaterials }
      });
    } else if (section === 'mixerParameters') {
      setFormData({
        ...formData,
        mixerParameters: { ...formData.mixerParameters, [field]: sanitizedValue }
      });
    }
  };

  const handleNumberBlur = (section, field, value, index = null) => {
    if (!value) return;
    const num = parseFloat(value);
    if (isNaN(num)) return;
    const formatted = num.toFixed(2);
    if (section === 'materials' && index !== null) {
      updateRowFilledStatus('materials', index, field, formatted);
    } else if (section === 'mixerParameters') {
      setFormData({
        ...formData,
        mixerParameters: { ...formData.mixerParameters, [field]: formatted }
      });
    }
  };

  const handleNext = () => {
    if (activeStep === 0) {
      if (!formData.productionLine || !formData.shift || !formData.supervisorName || !formData.productRecipeType) {
        setSnackbar({ open: true, message: 'Please fill all required fields', severity: 'warning' });
        return;
      }
    }
    setActiveStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSubmit = () => {
    console.log('Submitting EVA Form:', formData);
    setSnackbar({
      open: true,
      message: 'EVA Encapsulant Mixing Log submitted successfully!',
      severity: 'success'
    });
    setTimeout(() => navigate('/conical-mixing/dashboard'), 2000);
  };

  const calculateMissingFields = () => {
    const missingFields = [];
    if (!formData.productionLine) missingFields.push('Production Line');
    if (!formData.shift) missingFields.push('Shift');
    if (!formData.supervisorName) missingFields.push('Supervisor Name');
    if (!formData.productRecipeType) missingFields.push('Product Recipe Type');

    formData.materials.forEach((material, index) => {
      if (!material.recipeLotNo) missingFields.push(`Material ${index + 1} Recipe Lot No`);
      if (!material.quantity) missingFields.push(`Material ${index + 1} Quantity`);
      if (!material.stirrerOnTime) missingFields.push(`Material ${index + 1} Stirrer On Time`);
      if (!material.stirrerOffTime) missingFields.push(`Material ${index + 1} Stirrer Off Time`);
    });

    if (!formData.masterbatchDetails.conicalMixingStartTime) missingFields.push('Conical Mixing Start Time');
    if (!formData.masterbatchDetails.conicalMixingEndTime) missingFields.push('Conical Mixing End Time');
    if (!formData.masterbatchDetails.batchStartedTime) missingFields.push('Batch Started Time');
    if (!formData.masterbatchDetails.workOrder) missingFields.push('Work Order');

    if (!formData.mixerParameters.rotationVelocity) missingFields.push('Rotation Velocity');
    if (!formData.mixerParameters.revolutionSpeed) missingFields.push('Revolution Speed');
    if (!formData.mixerParameters.mixingTime) missingFields.push('Mixing Time');

    return missingFields;
  };

  const calculateMixingTime = () => {
    if (formData.masterbatchDetails.conicalMixingStartTime && formData.masterbatchDetails.conicalMixingEndTime) {
      const start = new Date(formData.masterbatchDetails.conicalMixingStartTime);
      const end = new Date(formData.masterbatchDetails.conicalMixingEndTime);
      const diff = (end - start) / (1000 * 60);
      return Math.round(diff);
    }
    return '';
  };

  const renderStepContent = (step) => {
    const formatTime = (date) => {
      if (!date) return null;
      try {
        return format(date, 'hh:mm a');
      } catch (error) {
        console.error('Error formatting time:', error);
        return null;
      }
    };

    switch (step) {
      case 0:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-center text-blue-600 mb-2">
                CONICAL MIXING LOG SHEET
              </h2>
              <h3 className="text-xl font-semibold text-center text-blue-600">
                EVA ENCAPSULANT
              </h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Description</label>
                <input
                  type="text"
                  value={formData.productDescription}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Production Line *</label>
                <select
                  value={formData.productionLine}
                  onChange={(e) => setFormData({ ...formData, productionLine: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Line</option>
                  {productionLines.map((line) => (
                    <option key={line} value={line}>{line}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date</label>
                <input
                  type="date"
                  value={format(formData.date, 'yyyy-MM-dd')}
                  onChange={(e) => setFormData({ ...formData, date: new Date(e.target.value) })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift *</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Shift</option>
                  <option value="A">Shift A (06:00 - 14:00)</option>
                  <option value="B">Shift B (14:00 - 22:00)</option>
                  <option value="C">Shift C (22:00 - 06:00)</option>
                  <option value="General">General Shift</option>
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Name of Supervisor *</label>
                <select
                  value={formData.supervisorName}
                  onChange={(e) => setFormData({ ...formData, supervisorName: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Supervisor</option>
                  {SUPERVISOR_NAMES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Recipe Type *</label>
                <select
                  value={formData.productRecipeType}
                  onChange={(e) => setFormData({ ...formData, productRecipeType: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">Select Recipe Type</option>
                  {RECIPE_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Mixing Batch No</label>
                <input
                  type="text"
                  value={formData.mixingBatchNo}
                  onChange={(e) => setFormData({ ...formData, mixingBatchNo: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="EVA-YYYYMMDD-XX"
                />
                <p className="text-xs text-gray-500 mt-1">Format: EVA-YYYYMMDD-XX</p>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h3 className="text-xl font-semibold text-blue-600 mb-4">
              LIST OF MATERIALS USED - EVA SPECIFIC
            </h3>
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-4">
              <p>Additives & Raw Materials used in EVA mixing process. Can be edited by Supervisor, R&D or Quality.</p>
            </div>
            <div className="flex justify-end mb-4">
              <button
                onClick={handleAddMaterialRow}
                disabled={!editMode || getRemainingMaterials().length === 0}
                className="flex items-center gap-2 px-4 py-2 border border-blue-500 text-blue-600 rounded-md hover:bg-blue-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <PlusCircle size={20} />
                Add Material Row
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-blue-600">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Material</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider min-w-[120px]">Supplier</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Material Code</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Recipe Lot No</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Quantity (Kg)</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider w-[60px]">Stirrer On</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider w-[60px]">Stirrer Off</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">TAIC Room Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider w-[60px]">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {formData.materials.map((material, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        {material.name ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                            {material.name}
                          </span>
                        ) : (
                          <select
                            value={material.name}
                            onChange={(e) => handleMaterialSelection(index, e.target.value)}
                            disabled={!editMode}
                            className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                          >
                            <option value="">Select Material</option>
                            {getRemainingMaterials().map((mat) => (
                              <option key={mat.name} value={mat.name}>{mat.name}</option>
                            ))}
                          </select>
                        )}
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={material.supplier}
                          onChange={(e) => updateRowFilledStatus('materials', index, 'supplier', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <span className="text-sm">{material.materialCode}</span>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="text"
                          value={material.recipeLotNo}
                          onChange={(e) => updateRowFilledStatus('materials', index, 'recipeLotNo', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <div>
                          <input
                            type="text"
                            value={material.quantity}
                            onChange={(e) => handleNumericInput('materials', 'quantity', e.target.value, index, 5, 2)}
                            onBlur={(e) => handleNumberBlur('materials', 'quantity', e.target.value, index)}
                            disabled={!editMode}
                            className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                          />
                          <p className="text-xs text-gray-500 mt-1">Max: 999.99</p>
                        </div>
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="time"
                          value={material.stirrerOnTime ? format(material.stirrerOnTime, 'HH:mm') : ''}
                          onChange={(e) => {
                            const time = e.target.value;
                            if (time) {
                              const [hours, minutes] = time.split(':');
                              const date = new Date();
                              date.setHours(parseInt(hours), parseInt(minutes));
                              updateRowFilledStatus('materials', index, 'stirrerOnTime', date);
                            }
                          }}
                          disabled={!editMode}
                          className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input
                          type="time"
                          value={material.stirrerOffTime ? format(material.stirrerOffTime, 'HH:mm') : ''}
                          onChange={(e) => {
                            const time = e.target.value;
                            if (time) {
                              const [hours, minutes] = time.split(':');
                              const date = new Date();
                              date.setHours(parseInt(hours), parseInt(minutes));
                              updateRowFilledStatus('materials', index, 'stirrerOffTime', date);
                            }
                          }}
                          disabled={!editMode}
                          className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <div className="relative">
                          <input
                            type="text"
                            value={material.taicRoomTemp}
                            onChange={(e) => handleNumericInput('materials', 'taicRoomTemp', e.target.value, index, 4, 2)}
                            onBlur={(e) => handleNumberBlur('materials', 'taicRoomTemp', e.target.value, index)}
                            disabled={!editMode}
                            className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm pr-8"
                          />
                          <span className="absolute right-3 top-1/2 transform -translate-y-1/2 text-xs text-gray-500">°C</span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">Max: 99.99°C</p>
                      </td>
                      <td className="px-4 py-2">
                        {index >= 5 && (
                          <button
                            onClick={() => handleRemoveMaterialRow(index)}
                            disabled={!editMode || material._filled}
                            className="text-red-600 hover:text-red-800 disabled:opacity-50 disabled:cursor-not-allowed"
                            title={material._filled ? "Cannot delete filled row" : "Delete row"}
                          >
                            <Trash2 size={18} /> {/* Changed from Delete */}
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-4 p-3 bg-gray-50 rounded">
              <p className="text-sm font-medium">
                Total Materials Weight: {formData.materials.reduce((sum, m) => sum + (parseFloat(m.quantity) || 0), 0).toFixed(2)} Kg
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h3 className="text-xl font-semibold text-blue-600 mb-4">
              RM & MASTERBATCH MIXING DETAILS
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift</label>
                <select
                  value={formData.masterbatchDetails.shift}
                  onChange={(e) => setFormData({
                    ...formData,
                    masterbatchDetails: { ...formData.masterbatchDetails, shift: e.target.value }
                  })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Shift</option>
                  <option value="A">Shift A</option>
                  <option value="B">Shift B</option>
                  <option value="C">Shift C</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name of Supervisor</label>
                <input
                  type="text"
                  value={formData.masterbatchDetails.supervisor}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md"
                />
                <p className="text-xs text-gray-500 mt-1">Auto-filled from main supervisor</p>
              </div>
            </div>
            
            <div className="mt-6">
              <h4 className="text-lg font-medium mb-3">Masterbatch Materials</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {formData.masterbatchDetails.materials.map((material, index) => (
                  <div key={index} className="border border-gray-200 rounded-lg p-4">
                    <h5 className="font-semibold text-sm">{material.name}</h5>
                    <p className="text-xs text-gray-500 mb-2">Code: {material.materialCode}</p>
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">Quantity (Kg)</label>
                      <input
                        type="text"
                        value={material.quantity}
                        onChange={(e) => handleNumericInput('masterbatchDetails', 'quantity', e.target.value, index, 5, 2)}
                        onBlur={(e) => {
                          if (e.target.value) {
                            const num = parseFloat(e.target.value);
                            if (!isNaN(num)) {
                              const formatted = num.toFixed(2);
                              const newMaterials = [...formData.masterbatchDetails.materials];
                              newMaterials[index] = { ...newMaterials[index], quantity: formatted };
                              setFormData({
                                ...formData,
                                masterbatchDetails: { ...formData.masterbatchDetails, materials: newMaterials }
                              });
                            }
                          }
                        }}
                        disabled={!editMode}
                        className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
                        placeholder="Max: 999.99"
                      />
                      <p className="text-xs text-gray-500 mt-1">Max: 999.99</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Conical Mixing Start Time</label>
                <input
                  type="time"
                  value={formData.masterbatchDetails.conicalMixingStartTime ? format(formData.masterbatchDetails.conicalMixingStartTime, 'HH:mm') : ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    if (time) {
                      const [hours, minutes] = time.split(':');
                      const date = new Date();
                      date.setHours(parseInt(hours), parseInt(minutes));
                      setFormData({
                        ...formData,
                        masterbatchDetails: { ...formData.masterbatchDetails, conicalMixingStartTime: date }
                      });
                    }
                  }}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Conical Mixing End Time</label>
                <input
                  type="time"
                  value={formData.masterbatchDetails.conicalMixingEndTime ? format(formData.masterbatchDetails.conicalMixingEndTime, 'HH:mm') : ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    if (time) {
                      const [hours, minutes] = time.split(':');
                      const date = new Date();
                      date.setHours(parseInt(hours), parseInt(minutes));
                      setFormData({
                        ...formData,
                        masterbatchDetails: { ...formData.masterbatchDetails, conicalMixingEndTime: date }
                      });
                    }
                  }}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Batch Started Time</label>
                <input
                  type="time"
                  value={formData.masterbatchDetails.batchStartedTime ? format(formData.masterbatchDetails.batchStartedTime, 'HH:mm') : ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    if (time) {
                      const [hours, minutes] = time.split(':');
                      const date = new Date();
                      date.setHours(parseInt(hours), parseInt(minutes));
                      setFormData({
                        ...formData,
                        masterbatchDetails: { ...formData.masterbatchDetails, batchStartedTime: date }
                      });
                    }
                  }}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Work Order</label>
                <input
                  type="text"
                  value={formData.masterbatchDetails.workOrder}
                  onChange={(e) => setFormData({
                    ...formData,
                    masterbatchDetails: { ...formData.masterbatchDetails, workOrder: e.target.value }
                  })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Assigned by PPC for production line"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Mixing Supervisor Sign</label>
                <input
                  type="text"
                  value={formData.masterbatchDetails.mixingSupervisorSign}
                  onChange={(e) => setFormData({
                    ...formData,
                    masterbatchDetails: { ...formData.masterbatchDetails, mixingSupervisorSign: e.target.value }
                  })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Remarks</label>
              <textarea
                value={formData.masterbatchDetails.remarks}
                onChange={(e) => setFormData({
                  ...formData,
                  masterbatchDetails: { ...formData.masterbatchDetails, remarks: e.target.value }
                })}
                disabled={!editMode}
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none"
                placeholder="Work order changes or other notes"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h3 className="text-xl font-semibold text-blue-600 mb-4">
              CONICAL MIXER PARAMETERS
            </h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Speed & Time Parameters */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-medium mb-4">Speed & Time Parameters</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Rotation Velocity (%)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.rotationVelocity}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, rotationVelocity: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Revolution Speed (%)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.revolutionSpeed}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, revolutionSpeed: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Mixing Time (min)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.mixingTime || calculateMixingTime()}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, mixingTime: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                    <p className="text-xs text-gray-500 mt-1">Calculated from start/end times</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Spray Time (min)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.sprayTime}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, sprayTime: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tank A Time (s)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.tankATime}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, tankATime: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Tank B Time (s)</label>
                    <input
                      type="text"
                      value={formData.mixerParameters.tankBTime}
                      onChange={(e) => setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, tankBTime: e.target.value }
                      })}
                      disabled={!editMode}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    />
                  </div>
                </div>
              </div>

              {/* Temperature Parameters */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-medium mb-4">Temperature Parameters</h4>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Conical Mixer Temp (°C)</label>
                      <input
                        type="text"
                        value={formData.mixerParameters.conicalMixerTemp}
                        onChange={(e) => handleNumericInput('mixerParameters', 'conicalMixerTemp', e.target.value, null, 4, 2)}
                        onBlur={(e) => handleNumberBlur('mixerParameters', 'conicalMixerTemp', e.target.value)}
                        disabled={!editMode}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Batch Weight (Kg)</label>
                      <input
                        type="text"
                        value={formData.mixerParameters.batchWeight}
                        onChange={(e) => handleNumericInput('mixerParameters', 'batchWeight', e.target.value, null, 6, 2)}
                        onBlur={(e) => handleNumberBlur('mixerParameters', 'batchWeight', e.target.value)}
                        disabled={!editMode}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md"
                      />
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h5 className="text-sm font-medium text-gray-600 mb-3">Jacket Temperature (°C)</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Set Temperature</label>
                        <input
                          type="text"
                          value={formData.mixerParameters.jacketTempSet}
                          onChange={(e) => handleNumericInput('mixerParameters', 'jacketTempSet', e.target.value, null, 4, 2)}
                          onBlur={(e) => handleNumberBlur('mixerParameters', 'jacketTempSet', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Actual Temperature</label>
                        <input
                          type="text"
                          value={formData.mixerParameters.jacketTempActual}
                          onChange={(e) => handleNumericInput('mixerParameters', 'jacketTempActual', e.target.value, null, 4, 2)}
                          onBlur={(e) => handleNumberBlur('mixerParameters', 'jacketTempActual', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t pt-4">
                    <h5 className="text-sm font-medium text-gray-600 mb-3">RM Temperature (°C)</h5>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Set Temperature</label>
                        <input
                          type="text"
                          value={formData.mixerParameters.rmTempSet}
                          onChange={(e) => handleNumericInput('mixerParameters', 'rmTempSet', e.target.value, null, 4, 2)}
                          onBlur={(e) => handleNumberBlur('mixerParameters', 'rmTempSet', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Actual Temperature</label>
                        <input
                          type="text"
                          value={formData.mixerParameters.rmTempActual}
                          onChange={(e) => handleNumericInput('mixerParameters', 'rmTempActual', e.target.value, null, 4, 2)}
                          onBlur={(e) => handleNumberBlur('mixerParameters', 'rmTempActual', e.target.value)}
                          disabled={!editMode}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RM Loading Start Time</label>
                <input
                  type="time"
                  value={formData.mixerParameters.rmLoadingStartTime ? format(formData.mixerParameters.rmLoadingStartTime, 'HH:mm') : ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    if (time) {
                      const [hours, minutes] = time.split(':');
                      const date = new Date();
                      date.setHours(parseInt(hours), parseInt(minutes));
                      setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, rmLoadingStartTime: date }
                      });
                    }
                  }}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">RM Loading End Time</label>
                <input
                  type="time"
                  value={formData.mixerParameters.rmLoadingEndTime ? format(formData.mixerParameters.rmLoadingEndTime, 'HH:mm') : ''}
                  onChange={(e) => {
                    const time = e.target.value;
                    if (time) {
                      const [hours, minutes] = time.split(':');
                      const date = new Date();
                      date.setHours(parseInt(hours), parseInt(minutes));
                      setFormData({
                        ...formData,
                        mixerParameters: { ...formData.mixerParameters, rmLoadingEndTime: date }
                      });
                    }
                  }}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6">
            <h3 className="text-xl font-semibold text-blue-600 mb-4">
              QUALITY VERIFICATION
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quality Analyst Name</label>
                <input
                  type="text"
                  value={formData.qualityAnalystSign}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md"
                />
                <p className="text-xs text-gray-500 mt-1">Current logged-in user</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Production Supervisor Name</label>
                <input
                  type="text"
                  value={formData.productionSupervisorSign}
                  readOnly
                  className="w-full px-3 py-2 bg-gray-100 border border-gray-300 rounded-md"
                />
                <p className="text-xs text-gray-500 mt-1">Auto-filled from supervisor selection</p>
              </div>
            </div>
            <div className="mt-6">
              <label className="block text-sm font-medium text-gray-700 mb-1">Quality Remarks</label>
              <textarea
                value={formData.remarks}
                onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                disabled={!editMode}
                rows={5}
                className="w-full px-3 py-2 border border-gray-300 rounded-md resize-none"
                placeholder="Quantity & batch number details of reprocessed/re-grinded materials"
              />
            </div>
            <div className="mt-4 bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded">
              <p>All data entered manually and stored locally. SCADA system measures quantity used for mixing.</p>
            </div>
          </div>
        );

      case 5:
        const missingFields = calculateMissingFields();
        const completionPercentage = Math.max(0, ((1 - missingFields.length / 30) * 100).toFixed(0));

        // Format time safely
        const formatTime = (date) => {
          if (!date) return null;
          try {
            return format(date, 'hh:mm a');
          } catch (error) {
            console.error('Error formatting time:', error);
            return null;
          }
        };

        // Helper to check if a field is missing (for UI)
        const isMissing = (value) => !value || value === 'Not selected' || value === 'N/A';

        return (
          <div className="bg-white p-6 rounded-lg shadow-lg mb-6 border-l-4 border-blue-600">
            {/* Header */}
            <div className="text-center mb-8 pb-6 border-b-2 border-blue-200 relative">
              <h2 className="text-3xl font-bold text-blue-600 mb-2">
                FINAL REVIEW & SUBMISSION - EVA
              </h2>
              <p className="text-gray-600">EVA Encapsulant Mixing Log - Quality Control Preview</p>

              {/* Status Badges */}
              <div className="absolute top-0 right-0 flex flex-col items-end gap-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-300">
                  Batch: {formData.mixingBatchNo}
                </span>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border ${
                    missingFields.length > 0
                      ? 'border-yellow-400 text-yellow-800 bg-yellow-100'
                      : 'border-green-400 text-green-800 bg-green-100'
                  }`}
                >
                  {missingFields.length > 0 ? 'Incomplete' : 'Ready to Submit'}
                </span>
              </div>
            </div>

            {/* Completion Status */}
            <div className="mb-8">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-lg font-semibold">Form Completion Status</h3>
                <span className="text-2xl font-bold text-blue-600">{completionPercentage}%</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    missingFields.length > 0 ? 'bg-yellow-500' : 'bg-green-500'
                  }`}
                  style={{ width: `${completionPercentage}%` }}
                />
              </div>
              <p className="text-sm text-gray-500 mt-1">
                {missingFields.length > 0
                  ? `${missingFields.length} required field${missingFields.length > 1 ? 's' : ''} remaining`
                  : 'All requirements completed ✓'}
              </p>
            </div>

            {/* Review Sections */}
            <div className="space-y-6">

              {/* Batch & Product Details */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                  <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">1</span>
                  Batch & Product Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { label: 'Product Description', value: formData.productDescription },
                    { label: 'Batch Number', value: formData.mixingBatchNo },
                    { label: 'Product Type', value: 'EVA ENCAPSULANT' },
                    { label: 'Production Line', value: formData.productionLine || 'Not selected', required: true },
                    { label: 'Date', value: format(formData.date, 'dd/MM/yyyy') },
                    { label: 'Shift', value: formData.shift || 'Not selected', required: true },
                    { label: 'Supervisor', value: formData.supervisorName || 'Not selected', required: true },
                    { label: 'Product Recipe Type', value: formData.productRecipeType || 'Not selected', required: true },
                  ].map((field, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded border ${
                        field.required && isMissing(field.value)
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.required && <span className="text-red-500">*</span>}
                        {field.required && isMissing(field.value) && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div
                        className={`font-semibold ${
                          field.required && isMissing(field.value) ? 'text-red-600' : 'text-gray-900'
                        }`}
                      >
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personnel & Weight */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                  <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">2</span>
                  Personnel & Weight
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Quality Analyst', value: formData.qualityAnalystSign, required: true },
                    { label: 'Total Materials', value: `${formData.materials.length} items` },
                    { label: 'Batch Weight', value: formData.mixerParameters.batchWeight ? `${formData.mixerParameters.batchWeight} Kg` : 'N/A' },
                    { label: 'Work Order', value: formData.masterbatchDetails.workOrder || 'N/A', required: true }
                  ].map((field, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded border ${
                        field.required && isMissing(field.value)
                          ? 'border-red-300 bg-red-50'
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.required && <span className="text-red-500">*</span>}
                        {field.required && isMissing(field.value) && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div
                        className={`font-semibold ${
                          field.required && isMissing(field.value) ? 'text-red-600' : 'text-gray-900'
                        }`}
                      >
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timing Schedule */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                  <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">3</span>
                  Timing Schedule
                </h4>
                <div className="space-y-3">
                  {[
                    { label: 'Mixing Start Time', value: formatTime(formData.masterbatchDetails.conicalMixingStartTime), required: true },
                    { label: 'Mixing End Time', value: formatTime(formData.masterbatchDetails.conicalMixingEndTime), required: true },
                    { label: 'Batch Started Time', value: formatTime(formData.masterbatchDetails.batchStartedTime), required: true },
                    { label: 'RM Loading Start Time', value: formatTime(formData.mixerParameters.rmLoadingStartTime) },
                    { label: 'RM Loading End Time', value: formatTime(formData.mixerParameters.rmLoadingEndTime) },
                    { label: 'Total Mixing Time', value: formData.mixerParameters.mixingTime ? `${formData.mixerParameters.mixingTime} minutes` : `${calculateMixingTime()} minutes` }
                  ].map((field, idx) => (
                    <div
                      key={idx}
                      className={`p-3 rounded border ${
                        field.required && !field.value ? 'border-red-300 bg-red-50' : 'border-gray-200'
                      }`}
                    >
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.required && <span className="text-red-500">*</span>}
                        {field.required && !field.value && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div
                        className={`font-semibold ${
                          field.required && !field.value ? 'text-red-600' : 'text-gray-900'
                        }`}
                      >
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Materials Summary */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                  <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">4</span>
                  EVA Materials Used
                </h4>
                <div className="max-h-48 overflow-y-auto border border-gray-100 rounded p-2 bg-gray-50">
                  {formData.materials.length === 0 ? (
                    <p className="text-gray-500 italic text-sm">No materials added</p>
                  ) : (
                    <div className="space-y-2">
                      {formData.materials.map((mat, i) => (
                        <div key={i} className="flex justify-between text-sm font-medium">
                          <span>{mat.name || '—'}</span>
                          <span>{mat.quantity} Kg | Lot: {mat.recipeLotNo || '—'}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quality Remarks */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-semibold text-blue-600 mb-4 flex items-center gap-2">
                  <span className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">5</span>
                  Quality Remarks
                </h4>
                <div className="p-3 bg-gray-50 rounded min-h-[60px]">
                  <p className="whitespace-pre-wrap">
                    {formData.remarks || <span className="text-gray-400 italic">No remarks provided</span>}
                  </p>
                </div>
              </div>

              {/* Missing Fields Warning */}
              {missingFields.length > 0 && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="text-yellow-600 mt-0.5" size={20} />
                    <div>
                      <h4 className="font-semibold text-yellow-800 mb-2">Action Required: Complete Missing Fields</h4>
                      <p className="text-yellow-700 mb-3">
                        The following {missingFields.length} required field{missingFields.length > 1 ? 's' : ''} must be completed before submission:
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {missingFields.map((field, index) => (
                          <span
                            key={index}
                            className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-300 rounded"
                          >
                            {field}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-4 justify-center pt-6 border-t border-gray-200">
                <button
                  onClick={() => setActiveStep(0)}
                  className="flex items-center gap-2 px-6 py-3 border border-blue-500 text-blue-600 rounded-lg hover:bg-blue-50"
                >
                  <Edit size={20} />
                  Edit Form
                </button>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 px-6 py-3 border border-blue-500 text-blue-600 rounded-lg hover:bg-blue-50"
                >
                  <Printer size={20} /> {/* Changed from Print */}
                  Print Preview
                </button>
                <button
                  onClick={handleSubmit}
                  disabled={missingFields.length > 0}
                  className={`flex items-center gap-2 px-8 py-3 rounded-lg font-semibold ${
                    missingFields.length > 0
                      ? 'bg-yellow-100 text-yellow-800 border border-yellow-300 hover:bg-yellow-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg'
                  }`}
                >
                  {missingFields.length > 0 ? (
                    <AlertTriangle size={20} />
                  ) : (
                    <Check size={20} />
                  )}
                  {missingFields.length > 0
                    ? `Complete ${missingFields.length} Missing Field${missingFields.length > 1 ? 's' : ''}`
                    : '✓ Approve & Submit EVA Log'}
                </button>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <button
          onClick={() => navigate('/conical-mixing/dashboard')}
          className="flex items-center gap-2 text-blue-600 hover:text-blue-800 mb-4"
        >
          <ChevronLeft size={20} /> {/* Changed from ArrowBack */}
          Back to Dashboard
        </button>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-blue-600 mb-2">
              EVA ENCAPSULANT MIXING DEPARTMENT
            </h1>
            <p className="text-gray-600 mb-3">
              Complete mixing log for EVA (Ethylene Vinyl Acetate) production
            </p>
            {currentUser.name && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                Logged in as: {currentUser.name} ({currentUser.role})
              </span>
            )}
          </div>
          <div className="flex flex-col items-end gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
              Batch: {formData.mixingBatchNo}
            </span>
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium border border-gray-300 text-gray-700">
              {editMode ? 'Edit Mode' : 'View Mode'}
            </span>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((label, index) => (
            <div key={index} className="flex items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                index === activeStep ? 'bg-blue-600 text-white' :
                index < activeStep ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {index < activeStep ? <Check size={16} /> : index + 1}
              </div>
              <span className={`ml-2 text-sm font-medium ${
                index === activeStep ? 'text-blue-600' :
                index < activeStep ? 'text-green-600' : 'text-gray-500'
              }`}>
                {label}
              </span>
              {index < steps.length - 1 && (
                <div className={`w-16 h-0.5 mx-2 ${
                  index < activeStep ? 'bg-green-500' : 'bg-gray-300'
                }`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step Content */}
      {renderStepContent(activeStep)}

      {/* Navigation Buttons */}
      <div className="flex justify-between mt-8">
        <button
          disabled={activeStep === 0}
          onClick={handleBack}
          className={`flex items-center gap-2 px-4 py-2 rounded ${
            activeStep === 0 
              ? 'text-gray-400 cursor-not-allowed' 
              : 'text-blue-600 hover:bg-blue-50'
          }`}
        >
          <ChevronLeft size={20} /> {/* Changed from ArrowBack */}
          Back
        </button>
        <div className="flex gap-4">
          {activeStep < steps.length - 1 ? (
            <button
              onClick={handleNext}
              className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
            >
              Next Step
            </button>
          ) : null}
          <button
            onClick={() => {
              setSnackbar({
                open: true,
                message: 'EVA mixing log draft saved successfully',
                severity: 'info'
              });
            }}
            className="flex items-center gap-2 px-4 py-2 border border-blue-500 text-blue-600 rounded hover:bg-blue-50"
          >
            <Save size={20} />
            Save Draft
          </button>
        </div>
      </div>

      {/* Snackbar */}
      {snackbar.open && (
        <div className={`fixed bottom-4 right-4 px-4 py-3 rounded shadow-lg ${
          snackbar.severity === 'success' ? 'bg-green-100 border-green-400 text-green-700' :
          snackbar.severity === 'warning' ? 'bg-yellow-100 border-yellow-400 text-yellow-700' :
          'bg-blue-100 border-blue-400 text-blue-700'
        }`}>
          {snackbar.message}
        </div>
      )}
    </div>
  );
};

export default EVAEncapsulant;