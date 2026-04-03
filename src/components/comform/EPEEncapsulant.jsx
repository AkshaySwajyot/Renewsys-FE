// components/comform/EPEEncapsulant.jsx
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import {
  Save,
  ChevronLeft,
  Check,
  Printer,
  Edit,
  PlusCircle,
  Trash2,
  AlertCircle,
  CheckCircle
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

// EPE-specific materials list (Combines EVA and POE materials)
const ALL_EPE_MATERIALS = [
  { name: 'ACTIVE-3', code: '11000057' },
  { name: 'AFFINITY', code: '11000051/52/137' },
  { name: 'SUPPORT', code: '11000054' },
  { name: 'PEROXIDE', code: '11000056/58/141' },
  { name: 'TMPTMA', code: '11000326' },
  { name: 'EVA', code: '11000048' },
  { name: 'POE', code: '11000183/196' },
  { name: 'POE (Type 2)', code: '11000171/236' },
  { name: 'TMB', code: 'TMB' },
  { name: 'CMB', code: 'CMB EVA' },
  { name: 'TMB POE', code: 'TMB POE' },
  { name: 'CMB POE', code: 'CMB POE' },
  { name: 'PID', code: '11000061' },
  { name: 'SILANE', code: '11000065' }
];

// Product Recipe Type options for EPE
const RECIPE_TYPES = ['CONSERV E 360', 'EPE Standard', 'EPE High Density', 'EPE Custom Blend'];

// Cell Structure options
const CELL_STRUCTURE_TYPES = ['Uniform', 'Fine', 'Coarse', 'Mixed', 'Closed Cell', 'Open Cell'];

const EPEEncapsulant = () => {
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
    productDescription: '',
    productionLine: '',
    date: new Date(),
    shift: '',
    supervisorName: '',
    productRecipeType: '',
    mixingBatchNo: '',
    
    // EPE DIMENSIONS (Special fields for EPE)
    thickness: '500µ',
    width: '1128MM',
    expansionRatio: '',
    cellStructure: 'Uniform',
    density: '',
    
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
    batchType: 'EPE',
    remarks: ''
  });

  // Auto-generate EPE batch number
  useEffect(() => {
    if (!formData.mixingBatchNo) {
      const today = new Date();
      const year = today.getFullYear();
      const month = String(today.getMonth() + 1).padStart(2, '0');
      const day = String(today.getDate()).padStart(2, '0');
      const randomNum = Math.floor(Math.random() * 100).toString().padStart(2, '0');
      setFormData(prev => ({
        ...prev,
        mixingBatchNo: `EPE-${year}${month}${day}-${randomNum}`,
        productDescription: 'CONSERV E 360 1128MM X 500µ'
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
    'EPE Product Details',
    'EPE Raw Materials',
    'Masterbatch Mixing',
    'Expansion Parameters',
    'Mixer Settings',
    'Final Approval'
  ];

  const productionLines = [
    'BE 1', 'BE 2', 'BE 3', 'BE 4', 'BE 5', 
    'BE 6', 'BE 7', 'BE 8', 'BE 9', 'BE 10', 'BE 11'
  ];

  const getRemainingMaterials = () => {
    const usedMaterials = formData.materials.map(m => m.name).filter(name => name);
    return ALL_EPE_MATERIALS.filter(material => !usedMaterials.includes(material.name));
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
    const selectedMaterial = ALL_EPE_MATERIALS.find(m => m.name === selectedMaterialName);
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
      setSnackbar({ 
        open: true, 
        message: 'Please fill all required fields', 
        severity: 'warning' 
      });
      
      // Auto-close after 3 seconds
      setTimeout(() => {
        setSnackbar(prev => ({ ...prev, open: false }));
      }, 2000);
      
      return;
    }
  }
  setActiveStep((prev) => prev + 1);
};

  const handleBack = () => {
    setActiveStep((prev) => prev - 1);
  };

  const handleSubmit = () => {
    console.log('Submitting EPE Form:', formData);
    setSnackbar({
      open: true,
      message: 'EPE Encapsulant Mixing Log submitted successfully!',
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
    if (!formData.thickness) missingFields.push('Thickness');
    if (!formData.width) missingFields.push('Width');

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
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <div className="mb-6 text-center">
              <h2 className="text-2xl font-bold text-orange-600 mb-2">
                CONICAL MIXING LOG SHEET
              </h2>
              <h3 className="text-xl font-semibold text-orange-600">
                EPE ENCAPSULANT (EXPANDED POLYETHYLENE)
              </h3>
            </div>
            
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-4">
              <p className="font-semibold">EPE SPECIFIC:</p>
              <p>Expanded Polyethylene involves both EVA & POE materials in single product.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Description *</label>
                <input
                  type="text"
                  value={formData.productDescription}
                  onChange={(e) => setFormData({ ...formData, productDescription: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., CONSERV E 360 1128MM X 500µ"
                />
                <p className="text-xs text-gray-500 mt-1">e.g., CONSERV E 360 1128MM X 500µ</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Thickness *</label>
                <input
                  type="text"
                  value={formData.thickness}
                  onChange={(e) => setFormData({ ...formData, thickness: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., 500µ"
                />
                <p className="text-xs text-gray-500 mt-1">e.g., 500µ</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Width *</label>
                <input
                  type="text"
                  value={formData.width}
                  onChange={(e) => setFormData({ ...formData, width: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., 1128MM"
                />
                <p className="text-xs text-gray-500 mt-1">e.g., 1128MM</p>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Production Line *</label>
                <select
                  value={formData.productionLine}
                  onChange={(e) => setFormData({ ...formData, productionLine: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Shift *</label>
                <select
                  value={formData.shift}
                  onChange={(e) => setFormData({ ...formData, shift: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Shift</option>
                  <option value="A">Shift A (06:00 - 14:00)</option>
                  <option value="B">Shift B (14:00 - 22:00)</option>
                  <option value="C">Shift C (22:00 - 06:00)</option>
                  <option value="General">General Shift</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Name of Supervisor *</label>
                <select
                  value={formData.supervisorName}
                  onChange={(e) => setFormData({ ...formData, supervisorName: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="">Select Supervisor</option>
                  {SUPERVISOR_NAMES.map((name) => (
                    <option key={name} value={name}>{name}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Product Recipe Type *</label>
                <select
                  value={formData.productRecipeType}
                  onChange={(e) => setFormData({ ...formData, productRecipeType: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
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
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="EPE-YYYYMMDD-XX"
                />
                <p className="text-xs text-gray-500 mt-1">Format: EPE-YYYYMMDD-XX</p>
              </div>
              
              <div className="lg:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Expansion Ratio</label>
                <input
                  type="text"
                  value={formData.expansionRatio}
                  onChange={(e) => setFormData({ ...formData, expansionRatio: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., 1:20, 1:30"
                />
                <p className="text-xs text-gray-500 mt-1">e.g., 1:20, 1:30</p>
              </div>
            </div>
          </div>
        );

      case 1:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <h3 className="text-xl font-semibold text-orange-600 mb-4">
              LIST OF MATERIALS USED - EPE
            </h3>
            
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-4">
              <p className="font-semibold">EPE Materials:</p>
              <p>Uses same materials as EVA (ACTIVE-3, AFFINITY, SUPPORT, PEROXIDE, TMPTMA)</p>
            </div>
            
            <div className="flex justify-end mb-4">
              <button
                onClick={handleAddMaterialRow}
                disabled={!editMode || getRemainingMaterials().length === 0}
                className="flex items-center gap-2 px-4 py-2 border border-orange-500 text-orange-600 rounded-md hover:bg-orange-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <PlusCircle size={20} />
                Add Material Row
              </button>
            </div>
            
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-orange-600">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">EPE Material</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Supplier</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Material Code</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Recipe Lot No</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Quantity (Kg)</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Stirrer On</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Stirrer Off</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">TAIC Room Temp</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-white uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {formData.materials.map((material, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-2">
                        {material.name ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800">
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
                            className="w-full px-2 py-1 border border-gray-300 rounded-md text-sm pr-10"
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
                            title={material._filled ? "Cannot Trash2 filled row" : "Trash2 row"}
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            
            <div className="mt-4 p-3 bg-orange-50 rounded">
              <p className="text-sm font-medium">
                Total EPE Materials Weight: {formData.materials.reduce((sum, m) => sum + (parseFloat(m.quantity) || 0), 0).toFixed(2)} Kg
              </p>
            </div>
          </div>
        );

      case 2:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <h3 className="text-xl font-semibold text-orange-600 mb-4">
              EPE MASTERBATCH MIXING DETAILS
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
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
            
            <div className="mb-6">
              <h4 className="text-lg font-medium mb-3">EPE Masterbatch Materials</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {formData.masterbatchDetails.materials.map((material, index) => (
                  <div key={index} className="border border-orange-200 rounded-lg p-4">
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
                      />
                      <p className="text-xs text-gray-500 mt-1">Max: 999.99</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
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
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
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
                  placeholder="PPC assigned work order"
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
            
            <div>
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
                placeholder="EPE specific mixing notes"
              />
            </div>
          </div>
        );

      case 3:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <h3 className="text-xl font-semibold text-orange-600 mb-4">
              EPE EXPANSION PARAMETERS
            </h3>
            
            <div className="bg-blue-50 border border-blue-200 text-blue-700 px-4 py-3 rounded mb-6">
              <p>EPE Specific Parameters: Expansion characteristics are critical for final product quality</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cell Structure</label>
                <select
                  value={formData.cellStructure}
                  onChange={(e) => setFormData({ ...formData, cellStructure: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  {CELL_STRUCTURE_TYPES.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Density (kg/m³)</label>
                <input
                  type="text"
                  value={formData.density}
                  onChange={(e) => setFormData({ ...formData, density: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="Target density for EPE foam"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expansion Ratio</label>
                <input
                  type="text"
                  value={formData.expansionRatio}
                  onChange={(e) => setFormData({ ...formData, expansionRatio: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., 1:20, 1:30"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Target Thickness</label>
                <input
                  type="text"
                  value={formData.thickness}
                  onChange={(e) => setFormData({ ...formData, thickness: e.target.value })}
                  disabled={!editMode}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="e.g., 500µ, 750µ"
                />
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <h3 className="text-xl font-semibold text-orange-600 mb-4">
              CONICAL MIXER PARAMETERS - EPE
            </h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Speed & Time Parameters */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h4 className="text-lg font-medium mb-4">EPE Speed & Time Parameters</h4>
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
                <h4 className="text-lg font-medium mb-4">EPE Temperature Parameters</h4>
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

      case 5:
        const missingFields = calculateMissingFields();
        const completionPercentage = Math.max(0, ((1 - missingFields.length / 30) * 100).toFixed(0));
        const isFieldMissing = (fieldName) => missingFields.includes(fieldName);

        return (
          <div className="bg-white p-6 rounded-lg shadow-md mb-6 border-l-4 border-orange-500">
            <h2 className="text-xl font-bold text-orange-600 mb-4">
              FINAL REVIEW & SUBMISSION - EPE
            </h2>

            {/* Status Alert */}
            {missingFields.length > 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-4 py-3 rounded mb-6">
                <div className="flex items-start">
                  <AlertCircle className="text-yellow-600 mt-0.5 mr-3 flex-shrink-0" />
                  <div>
                    <p className="font-semibold mb-1">
                      ⚠️ {missingFields.length} required field{missingFields.length > 1 ? 's' : ''} missing:
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {missingFields.map((field, idx) => (
                        <span key={idx} className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 border border-yellow-300 rounded">
                          {field}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-6">
                <div className="flex items-center">
                  <CheckCircle className="text-green-600 mr-3" />
                  <p className="font-semibold">✅ All fields complete — ready for approval!</p>
                </div>
              </div>
            )}

            {/* Review Card */}
            <div className="border border-orange-200 rounded-lg p-4 mb-6">
              {/* Batch & Product Details */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    ✓
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">Batch & Product Details</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[
                    { label: 'Product Description', value: formData.productDescription },
                    { label: 'Batch Number', value: formData.mixingBatchNo },
                    { label: 'Product Type', value: 'EPE ENCAPSULANT' }
                  ].map((field, idx) => (
                    <div key={idx} className="p-3 rounded border border-gray-200">
                      <div className="text-sm text-gray-500">{field.label}</div>
                      <div className="font-semibold text-gray-900">{field.value || '—'}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Production Information */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    2
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">Production Information</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Production Line', value: formData.productionLine, missing: isFieldMissing('Production Line') },
                    { label: 'Date', value: format(formData.date, 'dd/MM/yyyy') },
                    { label: 'Shift', value: formData.shift, missing: isFieldMissing('Shift') },
                    { label: 'Supervisor', value: formData.supervisorName, missing: isFieldMissing('Supervisor Name') },
                    { label: 'Product Recipe Type', value: formData.productRecipeType, missing: isFieldMissing('Product Recipe Type') }
                  ].map((field, idx) => (
                    <div key={idx} className={`p-3 rounded border ${field.missing ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.missing && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div className={`font-semibold ${field.missing ? 'text-red-600' : 'text-gray-900'}`}>
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* EPE Physical Parameters */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    3
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">EPE Physical Parameters</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {[
                    { label: 'Thickness', value: formData.thickness, missing: isFieldMissing('Thickness') },
                    { label: 'Width', value: formData.width, missing: isFieldMissing('Width') },
                    { label: 'Cell Structure', value: formData.cellStructure },
                    { label: 'Expansion Ratio', value: formData.expansionRatio },
                    { label: 'Density', value: formData.density ? `${formData.density} kg/m³` : 'N/A' }
                  ].map((field, idx) => (
                    <div key={idx} className={`p-3 rounded border ${field.missing ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.missing && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div className={`font-semibold ${field.missing ? 'text-red-600' : 'text-gray-900'}`}>
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personnel & Weight */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    4
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">Personnel & Weight</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[
                    { label: 'Quality Analyst', value: formData.qualityAnalystSign },
                    { label: 'Total Materials', value: `${formData.materials.length} items` },
                    { label: 'Batch Weight', value: `${formData.mixerParameters.batchWeight || '—'} Kg` },
                    { label: 'Work Order', value: formData.masterbatchDetails.workOrder, missing: isFieldMissing('Work Order') }
                  ].map((field, idx) => (
                    <div key={idx} className={`p-3 rounded border ${field.missing ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.missing && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div className={`font-semibold ${field.missing ? 'text-red-600' : 'text-gray-900'}`}>
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Timing Summary */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    5
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">Timing Summary</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {[
                    { label: 'Mixing Start Time', value: formatTime(formData.masterbatchDetails.conicalMixingStartTime), missing: isFieldMissing('Conical Mixing Start Time') },
                    { label: 'Mixing End Time', value: formatTime(formData.masterbatchDetails.conicalMixingEndTime), missing: isFieldMissing('Conical Mixing End Time') },
                    { label: 'Batch Started Time', value: formatTime(formData.masterbatchDetails.batchStartedTime), missing: isFieldMissing('Batch Started Time') },
                    { label: 'RM Loading Start', value: formatTime(formData.mixerParameters.rmLoadingStartTime) },
                    { label: 'RM Loading End', value: formatTime(formData.mixerParameters.rmLoadingEndTime) }
                  ].map((field, idx) => (
                    <div key={idx} className={`p-3 rounded border ${field.missing ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}>
                      <div className="text-sm text-gray-500 flex items-center gap-1">
                        {field.label}
                        {field.missing && (
                          <span className="text-xs px-1 py-0.5 border border-red-300 text-red-600 rounded">MISSING</span>
                        )}
                      </div>
                      <div className={`font-semibold ${field.missing ? 'text-red-600' : 'text-gray-900'}`}>
                        {field.value || <span className="text-gray-400 italic">Not provided</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* EPE Materials Used */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    6
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">EPE Materials Used</h3>
                </div>
                <div className="max-h-48 overflow-y-auto p-2 bg-orange-50 rounded border border-orange-200">
                  {formData.materials.length === 0 ? (
                    <p className="text-gray-500 italic">No materials added</p>
                  ) : (
                    <div className="space-y-2">
                      {formData.materials.map((mat, i) => (
                        <div key={i} className="flex justify-between items-center py-2 px-3 bg-white rounded border border-orange-100">
                          <span className="font-medium">{mat.name || '—'}</span>
                          <div className="text-sm text-gray-600">
                            {mat.quantity} Kg | Lot: {mat.recipeLotNo || '—'}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Quality Remarks */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-4 pb-2 border-b border-orange-200">
                  <div className="w-6 h-6 bg-orange-500 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    7
                  </div>
                  <h3 className="text-lg font-semibold text-orange-600">Quality Remarks</h3>
                </div>
                <div className="p-4 bg-orange-50 rounded border border-orange-200 min-h-20">
                  {formData.remarks ? (
                    <p className="text-gray-800">{formData.remarks}</p>
                  ) : (
                    <p className="text-gray-500 italic">No remarks provided</p>
                  )}
                </div>
              </div>

              {/* Completion Status */}
              <div className="p-4 bg-orange-50 rounded border border-orange-200">
                <div className="flex justify-between items-center mb-2">
                  <h4 className="font-semibold">Completion Status</h4>
                  <span className="text-xl font-bold text-orange-600">{completionPercentage}%</span>
                </div>
                <div className="h-2 bg-orange-200 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-300 ${
                      missingFields.length > 0 ? 'bg-yellow-500' : 'bg-green-500'
                    }`}
                    style={{ width: `${completionPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-4 justify-center">
              <button
                onClick={handleSubmit}
                disabled={missingFields.length > 0}
                className={`flex items-center gap-2 px-8 py-3 rounded-lg font-semibold ${
                  missingFields.length > 0
                    ? 'bg-yellow-100 text-yellow-800 border border-yellow-300 hover:bg-yellow-200'
                    : 'bg-orange-600 text-white hover:bg-orange-700'
                }`}
              >
                {missingFields.length > 0 ? <AlertCircle size={20} /> : <Check size={20} />}
                {missingFields.length > 0
                  ? `Complete ${missingFields.length} Missing Field${missingFields.length > 1 ? 's' : ''}`
                  : '✓ Approve & Submit EPE Log'}
              </button>

              <button
                onClick={() => window.Printer()}
                className="flex items-center gap-2 px-6 py-3 border border-orange-500 text-orange-600 rounded-lg hover:bg-orange-50"
              >
                <Printer size={20} />
                Printer EPE Copy
              </button>

              <button
                onClick={() => setActiveStep(0)}
                className="flex items-center gap-2 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                <Edit size={20} />
                Edit Form
              </button>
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
          className="flex items-center gap-2 text-orange-600 hover:text-orange-800 mb-4"
        >
          <ChevronLeft size={20} />
          Back to Dashboard
        </button>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-orange-600 mb-2">
              EPE ENCAPSULANT MIXING DEPARTMENT
            </h1>
            <p className="text-gray-600 mb-3">
              Expanded Polyethylene Encapsulant Production Log
            </p>
            {currentUser.name && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
                Logged in as: {currentUser.name} ({currentUser.role})
              </span>
            )}
          </div>
          
          <div className="flex flex-col items-end gap-2">
            <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800">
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
                index === activeStep ? 'bg-orange-600 text-white' :
                index < activeStep ? 'bg-green-500 text-white' : 'bg-gray-200 text-gray-600'
              }`}>
                {index < activeStep ? <Check size={16} /> : index + 1}
              </div>
              <span className={`ml-2 text-sm font-medium ${
                index === activeStep ? 'text-orange-600' :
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
              : 'text-orange-600 hover:bg-orange-50'
          }`}
        >
          <ChevronLeft size={20} />
          Back
        </button>
        
        <div className="flex gap-4">
          {activeStep < steps.length - 1 ? (
            <button
              onClick={handleNext}
              className="px-6 py-2 bg-orange-600 text-white rounded hover:bg-orange-700"
            >
              Next Step
            </button>
          ) : null}
          
          <button
            onClick={() => {
              setSnackbar({
                open: true,
                message: 'EPE mixing log draft saved successfully',
                severity: 'info'
              });
            }}
            className="flex items-center gap-2 px-4 py-2 border border-orange-500 text-orange-600 rounded hover:bg-orange-50"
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

export default EPEEncapsulant;