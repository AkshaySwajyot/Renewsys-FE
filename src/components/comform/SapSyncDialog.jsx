import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Database, CheckCircle, AlertCircle, X, RefreshCw } from 'lucide-react';

const SapSyncDialog = ({ 
  isOpen, 
  onClose, 
  productionOrder, 
  productionId, 
  formData, 
  distributionLines,
  lineContributions 
}) => {
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle', 'syncing', 'success', 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [syncError, setSyncError] = useState('');

  const handleSyncToSap = async () => {
    if (!productionOrder) {
      setSyncError('Production Order is required for SAP sync');
      setSyncStatus('error');
      return;
    }

    try {
      setSyncStatus('syncing');
      setSyncMessage('Synchronizing with SAP system...');
      setSyncError('');

      // Prepare SAP sync payload
      const sapPayload = {
        productionOrder: productionOrder,
        productionId: productionId,
        customer: formData?.rows?.["1"] || '',
        itemCode: formData?.rows?.["4"] || '',
        materialDescription: formData?.rows?.["7"] || '',
        plannedQty: parseInt(formData?.rows?.["5"] || "0"),
        completedQty: lineContributions?.reduce((sum, lc) => sum + (parseInt(lc.completedQty) || 0), 0) || 0,
        status: formData?.rows?.status || 'UPCOMING',
        lineContributions: lineContributions?.map(lc => ({
          line: lc.line,
          completedQty: lc.completedQty || 0,
          status: lc.status || 'UPCOMING'
        })) || [],
        lastSynced: new Date().toISOString()
      };

      console.log('🔄 Sending to SAP:', sapPayload);

      // Make API call to sync with SAP
      const response = await fetch('https://qsutrarmsclm.hub.swajyot.co.in:8472/api/sap/sync-production', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(sapPayload)
      });

      const data = await response.json();

      if (data.success) {
        setSyncStatus('success');
        setSyncMessage(`Successfully synchronized ${productionOrder} to SAP`);
        
        // Auto-close after success
        setTimeout(() => {
          onClose();
          setSyncStatus('idle');
          setSyncMessage('');
        }, 2000);
      } else {
        throw new Error(data.message || 'SAP sync failed');
      }

    } catch (error) {
      console.error('❌ SAP sync error:', error);
      setSyncStatus('error');
      setSyncError(error.message || 'Failed to sync with SAP. Please try again.');
    }
  };

  const handleRetry = () => {
    setSyncStatus('idle');
    setSyncError('');
    handleSyncToSap();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-md"
      >
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Database className="h-6 w-6 text-blue-600" />
            <div>
              <h2 className="text-xl font-bold text-gray-900">Sync to SAP</h2>
              <p className="text-sm text-gray-600">
                Production Order: <span className="font-semibold">{productionOrder || 'N/A'}</span>
              </p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-full"
            disabled={syncStatus === 'syncing'}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          {syncStatus === 'idle' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-800 mb-2">What will be synchronized?</h4>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                    Production Order details
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                    Planned vs Completed quantities
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                    Line-wise production progress
                  </li>
                  <li className="flex items-start">
                    <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                    Current production status
                  </li>
                </ul>
              </div>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-semibold text-yellow-800 mb-2 flex items-center">
                  <AlertCircle className="h-4 w-4 mr-2" />
                  Important
                </h4>
                <p className="text-sm text-yellow-700">
                  This will update the SAP system with the latest production progress.
                  Make sure all changes are saved before syncing.
                </p>
              </div>
            </div>
          )}

          {syncStatus === 'syncing' && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Syncing with SAP</h3>
              <p className="text-gray-600">{syncMessage}</p>
              <p className="text-sm text-gray-500 mt-4">Please wait while data is being synchronized...</p>
            </div>
          )}

          {syncStatus === 'success' && (
            <div className="text-center py-8">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Sync Successful!</h3>
              <p className="text-gray-600">{syncMessage}</p>
              <p className="text-sm text-gray-500 mt-4">Data synchronized to SAP successfully.</p>
            </div>
          )}

          {syncStatus === 'error' && (
            <div className="text-center py-8">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Sync Failed</h3>
              <p className="text-red-600 mb-4">{syncError}</p>
              <div className="space-y-3">
                <button
                  onClick={handleRetry}
                  className="w-full bg-blue-600 text-white py-2 px-4 rounded-lg hover:bg-blue-700 flex items-center justify-center"
                >
                  <RefreshCw className="h-4 w-4 mr-2" /> Try Again
                </button>
                <button
                  onClick={onClose}
                  className="w-full border border-gray-300 text-gray-700 py-2 px-4 rounded-lg hover:bg-gray-50"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {syncStatus === 'idle' && (
          <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-xl">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSyncToSap}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
            >
              <Database className="h-4 w-4" />
              Sync to SAP Now
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default SapSyncDialog;