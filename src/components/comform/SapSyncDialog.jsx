import { API_ORIGIN } from '../../config/apiConfig';
import React, { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Database, CheckCircle, AlertCircle, X, RefreshCw, ArrowUpRight, Layers } from 'lucide-react';

const OPERATIONS = [
  { code: '0010', label: '0010 — Conical Mixing & Blending' },
  { code: '0020', label: '0020 — Extrusion Line Production' },
  { code: '0030', label: '0030 — QC Lab (Gel / Peel / Shrinkage)' }
];

const VARIANCE_REASONS = [
  { code: '', label: 'None (Normal Production)' },
  { code: 'EDGE_TRIM_SCRAP', label: 'Edge Trim Waste' },
  { code: 'START_UP_WASTE', label: 'Line Startup Purging Waste' },
  { code: 'GEL_CONTENT_FAIL', label: 'Gel Content Out of Spec' },
  { code: 'THICKNESS_VARIATION', label: 'Thickness / Width Out of Spec' },
  { code: 'BUBBLE_DEFECT', label: 'Surface Bubble / Wrinkle Defect' }
];

const SapSyncDialog = ({
  isOpen,
  onClose,
  productionOrder: initialOrderProp,
  productionId,
  formData,
  distributionLines,
  lineContributions,
  workOrders = [],
  onSyncSuccess = null
}) => {
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle', 'syncing', 'success', 'error'
  const [syncMessage, setSyncMessage] = useState('');
  const [syncError, setSyncError] = useState('');

  const [liveSapOrders, setLiveSapOrders] = useState([]);
  const [loadingLiveOrders, setLoadingLiveOrders] = useState(false);

  const [selectedOrderNo, setSelectedOrderNo] = useState('');
  const [yieldQty, setYieldQty] = useState(0);
  const [scrapQty, setScrapQty] = useState(0);
  const [workCenter, setWorkCenter] = useState('BE1');
  const [orderOperation, setOrderOperation] = useState('0020');
  const [machineHours, setMachineHours] = useState(1.0);
  const [varianceReason, setVarianceReason] = useState('');
  const [remarks, setRemarks] = useState('');

  const currentUser = (() => {
    try {
      return JSON.parse(localStorage.getItem('user') || '{}');
    } catch {
      return {};
    }
  })();

  // Aggregate MES progress per orderNo from workOrders (for Site Supervisor view)
  const mesProgressMap = useMemo(() => {
    const map = {};
    (workOrders || []).forEach((w) => {
      const key = w.orderNo;
      if (!key) return;
      if (!map[key]) {
        map[key] = {
          orderNo: key,
          productionId: w.id,
          productName: w.productName,
          customer: w.customer,
          mesCompletedQty: 0,
          mesPlannedQty: 0,
          lines: new Set()
        };
      }
      map[key].mesCompletedQty += Number(w.operatorCompletedQty || w.currentCompletedQty || 0);
      map[key].mesPlannedQty += Number(w.operatorAssignedQty || w.estimatedQty || 0);
      if (w.assignedLine) map[key].lines.add(w.assignedLine);
    });
    return map;
  }, [workOrders]);

  // Fetch live SAP orders when opened
  useEffect(() => {
    if (!isOpen) return;

    setSyncStatus('idle');
    setSyncError('');
    setSyncMessage('');

    let active = true;
    const fetchLiveOrders = async () => {
      setLoadingLiveOrders(true);
      try {
        const res = await axios.get(`${API_ORIGIN}/api/sap/live-orders`);
        if (!active) return;
        const orders = Array.isArray(res.data?.orders) ? res.data.orders : [];
        setLiveSapOrders(orders);

        // Determine initial order selection
        const isPreset = initialOrderProp && initialOrderProp !== 'BULK_SYNC';
        if (isPreset) {
          setSelectedOrderNo(initialOrderProp);
        } else {
          // Prefer released / partially confirmed order that also exists in MES, or first non-CRTD order
          const mesMatch = orders.find(
            (o) => mesProgressMap[o.ManufacturingOrder] && o.SystemStatus !== 'CNF'
          );
          const firstReleased = orders.find((o) => o.SystemStatus === 'REL' || o.SystemStatus === 'PCNF');
          const firstAny = orders[0];
          const chosen = mesMatch || firstReleased || firstAny;
          if (chosen) {
            setSelectedOrderNo(chosen.ManufacturingOrder);
          } else {
            const mesKeys = Object.keys(mesProgressMap);
            setSelectedOrderNo(mesKeys[0] || '');
          }
        }
      } catch (err) {
        if (!active) return;
        console.warn('Could not load live SAP orders:', err?.message);
        const isPreset = initialOrderProp && initialOrderProp !== 'BULK_SYNC';
        if (isPreset) setSelectedOrderNo(initialOrderProp);
      } finally {
        if (active) setLoadingLiveOrders(false);
      }
    };

    fetchLiveOrders();
    return () => {
      active = false;
    };
  }, [isOpen, initialOrderProp, mesProgressMap]);

  const selectedSapOrder = useMemo(
    () => liveSapOrders.find((o) => o.ManufacturingOrder === selectedOrderNo) || null,
    [liveSapOrders, selectedOrderNo]
  );

  const selectedMesInfo = useMemo(
    () => (selectedOrderNo ? mesProgressMap[selectedOrderNo] : null),
    [mesProgressMap, selectedOrderNo]
  );

  // Auto-populate delta yield, line/work center, and remarks whenever selected order changes
  useEffect(() => {
    if (!isOpen) return;

    const sapYield = Number(selectedSapOrder?.ConfirmedYieldQty || 0);
    const sapTotal = Number(selectedSapOrder?.TotalQuantity || 0);
    const propCompleted =
      lineContributions?.reduce((sum, lc) => sum + (parseInt(lc.completedQty, 10) || 0), 0) || 0;
    const mesCompleted = selectedMesInfo ? selectedMesInfo.mesCompletedQty : propCompleted;

    // Pending delta that hasn't yet been posted to SAP
    const pendingDelta = Math.max(0, mesCompleted - sapYield);
    setYieldQty(pendingDelta);
    setScrapQty(0);

    // Pick line from MES or SAP routing
    if (selectedMesInfo && selectedMesInfo.lines.size > 0) {
      setWorkCenter(Array.from(selectedMesInfo.lines)[0]);
    } else if (lineContributions?.length > 0 && lineContributions[0].line) {
      setWorkCenter(lineContributions[0].line);
    } else if (selectedSapOrder?.to_Operation?.length > 0) {
      const op = selectedSapOrder.to_Operation.find((o) =>
        ['BE1', 'BE2', 'BE6'].includes(o.WorkCenter)
      );
      if (op?.WorkCenter) setWorkCenter(op.WorkCenter);
    }

    if (selectedOrderNo) {
      setRemarks(
        `Synced progress from Renewsys Site 1 (${mesCompleted}${sapTotal ? `/${sapTotal}` : ''} completed)`
      );
    }
  }, [isOpen, selectedOrderNo, selectedSapOrder, selectedMesInfo, lineContributions]);

  const handleSyncToSap = async () => {
    if (!selectedOrderNo) {
      setSyncError('Please select a SAP Production Order to sync.');
      setSyncStatus('error');
      return;
    }

    const numYield = Math.max(0, parseInt(yieldQty, 10) || 0);
    const numScrap = Math.max(0, parseInt(scrapQty, 10) || 0);

    try {
      setSyncStatus('syncing');
      setSyncMessage(`Posting confirmation for ${selectedOrderNo} to SAP S/4HANA...`);
      setSyncError('');

      const sapPayload = {
        productionOrder: selectedOrderNo,
        productionId: selectedMesInfo?.productionId || productionId || null,
        customer: selectedMesInfo?.customer || formData?.rows?.['1'] || '',
        itemCode: selectedSapOrder?.Material || formData?.rows?.['4'] || '',
        materialDescription: selectedSapOrder?.MaterialDescription || formData?.rows?.['7'] || '',
        plannedQty: Number(selectedSapOrder?.TotalQuantity || formData?.rows?.['5'] || 0),
        completedQty: numYield,
        yieldQty: numYield,
        scrapQty: numScrap,
        workCenter: workCenter || 'BE1',
        orderOperation: orderOperation || '0020',
        machineHours: Number(machineHours) || 0,
        varianceReason: varianceReason || '',
        operatorId: currentUser?.username || currentUser?.name || 'SITE_SUPERVISOR',
        remarks: remarks || 'Synced from Renewsys MES',
        status:
          numYield + Number(selectedSapOrder?.ConfirmedYieldQty || 0) >=
          Number(selectedSapOrder?.TotalQuantity || Infinity)
            ? 'COMPLETED'
            : 'IN_PROGRESS',
        lastSynced: new Date().toISOString()
      };

      const response = await fetch(`${API_ORIGIN}/api/sap/sync-production`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sapPayload)
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setSyncStatus('success');
        setSyncMessage(data.message || `Successfully synced ${selectedOrderNo} to SAP!`);
        if (onSyncSuccess) {
          onSyncSuccess(data);
        }
        setTimeout(() => {
          onClose();
          setSyncStatus('idle');
          setSyncMessage('');
        }, 1800);
      } else {
        throw new Error(data.message || 'SAP sync failed');
      }
    } catch (error) {
      console.error('❌ SAP sync error:', error);
      setSyncStatus('error');
      setSyncError(error.message || 'Failed to sync with SAP. Ensure SAP Backend (port 8080) is running.');
    }
  };

  if (!isOpen) return null;

  const sapTotal = Number(selectedSapOrder?.TotalQuantity || 0);
  const sapConfirmedYield = Number(selectedSapOrder?.ConfirmedYieldQty || 0);
  const sapConfirmedScrap = Number(selectedSapOrder?.ConfirmedScrapQty || 0);
  const mesCompleted = selectedMesInfo
    ? selectedMesInfo.mesCompletedQty
    : lineContributions?.reduce((s, lc) => s + (parseInt(lc.completedQty, 10) || 0), 0) || 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <motion.div
        initial={{ scale: 0.94, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-100 text-indigo-700 rounded-xl">
              <Database className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Sync Production Progress to SAP</h2>
              <p className="text-xs text-gray-500">
                Post completed yield, scrap, and operation hours back to SAP (`CO14` / `CONF21`)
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
              {/* Order Selector */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                  Select SAP Production Order *
                </label>
                {loadingLiveOrders ? (
                  <p className="text-sm text-gray-500">Loading live SAP orders...</p>
                ) : (
                  <select
                    value={selectedOrderNo}
                    onChange={(e) => setSelectedOrderNo(e.target.value)}
                    className="w-full px-3.5 py-2.5 border border-gray-300 rounded-xl text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                  >
                    {liveSapOrders.length === 0 && !selectedOrderNo && (
                      <option value="">No live SAP orders found</option>
                    )}
                    {liveSapOrders.map((ord) => {
                      const mesMatch = mesProgressMap[ord.ManufacturingOrder];
                      return (
                        <option key={ord.ManufacturingOrder} value={ord.ManufacturingOrder}>
                          {ord.ManufacturingOrder} — {ord.MaterialDescription || ord.Material} ({ord.SystemStatus} | SAP: {ord.ConfirmedYieldQty}/{ord.TotalQuantity}
                          {mesMatch ? ` | MES Done: ${mesMatch.mesCompletedQty}` : ''})
                        </option>
                      );
                    })}
                    {selectedOrderNo &&
                      !liveSapOrders.some((o) => o.ManufacturingOrder === selectedOrderNo) && (
                        <option value={selectedOrderNo}>{selectedOrderNo}</option>
                      )}
                  </select>
                )}
              </div>

              {/* SAP vs MES Live Comparison Card */}
              {selectedOrderNo && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">SAP Target</div>
                    <div className="text-lg font-bold text-gray-900">
                      {sapTotal} <span className="text-xs font-normal text-gray-500">{selectedSapOrder?.ProductionUnit || 'ROLL'}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">In SAP (Yield/Scrap)</div>
                    <div className="text-lg font-bold text-indigo-700">
                      {sapConfirmedYield} <span className="text-xs text-red-500">/ {sapConfirmedScrap}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">MES Completed</div>
                    <div className="text-lg font-bold text-emerald-700">{mesCompleted}</div>
                  </div>
                  <div>
                    <div className="text-[11px] text-gray-500 uppercase font-semibold">SAP Status</div>
                    <div className="text-sm font-bold text-blue-700 mt-1">
                      {selectedSapOrder?.SystemStatus || 'REL'}
                    </div>
                  </div>
                </div>
              )}

              {/* Yield & Scrap Inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Good Yield Qty to Post (+) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={yieldQty}
                    onChange={(e) => setYieldQty(e.target.value)}
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Added to SAP Confirmed Yield ({sapConfirmedYield} current)
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Scrap Qty to Post (+)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={scrapQty}
                    onChange={(e) => setScrapQty(e.target.value)}
                    className="w-full px-3.5 py-2 border border-gray-300 rounded-xl text-sm font-semibold focus:ring-2 focus:ring-red-400"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Added to SAP Confirmed Scrap ({sapConfirmedScrap} current)
                  </p>
                </div>
              </div>

              {/* Operation, Work Center & Machine Hours */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Line / Work Center
                  </label>
                  <input
                    type="text"
                    value={workCenter}
                    onChange={(e) => setWorkCenter(e.target.value)}
                    placeholder="BE1 / BE2 / BE6"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    SAP Operation
                  </label>
                  <select
                    value={orderOperation}
                    onChange={(e) => setOrderOperation(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  >
                    {OPERATIONS.map((op) => (
                      <option key={op.code} value={op.code}>
                        {op.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Machine Hours
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={machineHours}
                    onChange={(e) => setMachineHours(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              {/* Variance Reason & Remarks */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Scrap / Variance Reason
                  </label>
                  <select
                    value={varianceReason}
                    onChange={(e) => setVarianceReason(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm bg-white"
                  >
                    {VARIANCE_REASONS.map((r) => (
                      <option key={r.code} value={r.code}>
                        {r.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Sync Remarks
                  </label>
                  <input
                    type="text"
                    value={remarks}
                    onChange={(e) => setRemarks(e.target.value)}
                    placeholder="Shift progress / batch remarks"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm"
                  />
                </div>
              </div>

              {Number(yieldQty) === 0 && Number(scrapQty) === 0 && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 flex items-start gap-2">
                  <Layers className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Yield and Scrap are currently <strong>0</strong>. Syncing will send an{' '}
                    <strong>IN_PROGRESS</strong> status acknowledgment, or enter Yield / Scrap quantities above to post a full production confirmation (`CONF21`).
                  </span>
                </div>
              )}
            </div>
          )}

          {syncStatus === 'syncing' && (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Syncing with SAP S/4HANA</h3>
              <p className="text-gray-600 text-sm">{syncMessage}</p>
            </div>
          )}

          {syncStatus === 'success' && (
            <div className="text-center py-8">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-green-100 mb-4">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">SAP Updated Successfully!</h3>
              <p className="text-gray-700 text-sm font-medium">{syncMessage}</p>
              <p className="text-xs text-gray-500 mt-2">
                Confirmed yield, scrap, and work report logged in SAP (`CO02` / `CO14` / `WE02`).
              </p>
            </div>
          )}

          {syncStatus === 'error' && (
            <div className="text-center py-6">
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 mb-4">
                <AlertCircle className="h-6 w-6 text-red-600" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Sync Failed</h3>
              <p className="text-red-600 text-sm mb-4">{syncError}</p>
              <div className="flex gap-3 justify-center">
                <button
                  onClick={() => setSyncStatus('idle')}
                  className="bg-indigo-600 text-white py-2 px-5 rounded-xl hover:bg-indigo-700 flex items-center gap-2 text-sm font-semibold"
                >
                  <RefreshCw className="h-4 w-4" /> Edit &amp; Retry
                </button>
                <button
                  onClick={onClose}
                  className="border border-gray-300 text-gray-700 py-2 px-5 rounded-xl hover:bg-gray-50 text-sm"
                >
                  Close
                </button>
              </div>
            </div>
          )}
        </div>

        {syncStatus === 'idle' && (
          <div className="flex justify-end gap-3 p-6 border-t bg-gray-50 rounded-b-2xl">
            <button
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-xl hover:bg-gray-100 text-sm font-medium"
            >
              Cancel
            </button>
            <button
              onClick={handleSyncToSap}
              disabled={!selectedOrderNo}
              className="px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:bg-gray-400 flex items-center gap-2 text-sm font-semibold shadow-sm"
            >
              <ArrowUpRight className="h-4 w-4" />
              Post Confirmation to SAP
            </button>
          </div>
        )}
      </motion.div>
    </div>
  );
};

export default SapSyncDialog;
