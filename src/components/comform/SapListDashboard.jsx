import { API_ORIGIN } from '../../config/apiConfig';
import React, { useEffect, useState, useMemo } from 'react';
import axios from 'axios';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Database,
  PlayCircle,
  PauseCircle,
  CheckCircle2,
  AlertTriangle,
  Server,
  ArrowRightCircle,
  Layers
} from 'lucide-react';

const STATE_BADGE_MAP = {
  IDLE: {
    label: 'Idle / Waiting',
    bg: 'bg-amber-100 text-amber-800 border-amber-200',
    icon: PauseCircle
  },
  RUNNING: {
    label: 'Running',
    bg: 'bg-blue-100 text-blue-800 border-blue-200',
    icon: PlayCircle
  },
  COMPLETED: {
    label: 'Completed',
    bg: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    icon: CheckCircle2
  }
};

const SAP_STATUS_LABEL = {
  CRTD: 'Created (CRTD)',
  REL: 'Released (REL)',
  PCNF: 'Partially Confirmed (PCNF)',
  CNF: 'Confirmed (CNF)'
};

const SapListDashboard = ({ onClose, onAssignOrder, workOrders = [] }) => {
  const [orders, setOrders] = useState([]);

  const assignedOrderSet = useMemo(() => {
    const set = new Set();
    (workOrders || []).forEach((w) => {
      if (w?.orderNo) set.add(String(w.orderNo).trim());
    });
    return set;
  }, [workOrders]);
  const [summary, setSummary] = useState({ total: 0, running: 0, idle: 0, completed: 0 });
  const [sapOnline, setSapOnline] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [fetchingOrderId, setFetchingOrderId] = useState(null);
  const [activeFilter, setActiveFilter] = useState('ALL'); // ALL | IDLE | RUNNING | COMPLETED
  const [searchTerm, setSearchTerm] = useState('');

  const loadLiveSapOrders = async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const res = await axios.get(`${API_ORIGIN}/api/sap/live-orders`);
      const data = res.data || {};
      setSapOnline(Boolean(data.sapOnline));
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      if (data.summary) {
        setSummary(data.summary);
      } else {
        const list = Array.isArray(data.orders) ? data.orders : [];
        setSummary({
          total: list.length,
          running: list.filter((o) => o.idleState === 'RUNNING').length,
          idle: list.filter((o) => o.idleState === 'IDLE').length,
          completed: list.filter((o) => o.idleState === 'COMPLETED').length
        });
      }
      if (!data.success && data.message) {
        setErrorMessage(data.message);
      }
    } catch (err) {
      setSapOnline(false);
      setOrders([]);
      setErrorMessage(
        err.response?.data?.message ||
          'Failed to connect to Renewsys Backend (8086) or SAP Backend (8080).'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLiveSapOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      if (activeFilter !== 'ALL' && order.idleState !== activeFilter) {
        return false;
      }
      if (!searchTerm.trim()) return true;
      const q = searchTerm.trim().toLowerCase();
      return (
        String(order.ManufacturingOrder || '').toLowerCase().includes(q) ||
        String(order.Material || '').toLowerCase().includes(q) ||
        String(order.MaterialDescription || '').toLowerCase().includes(q) ||
        String(order.ProductionPlant || '').toLowerCase().includes(q) ||
        String(order.SystemStatus || '').toLowerCase().includes(q)
      );
    });
  }, [orders, activeFilter, searchTerm]);

  const handleAssignFromList = async (order) => {
    const orderNo = order.ManufacturingOrder;
    setFetchingOrderId(orderNo);
    try {
      const res = await axios.get(`${API_ORIGIN}/api/sap/data/order/${orderNo}`);
      if (res.data?.success && res.data?.data) {
        onAssignOrder(res.data.data);
      } else {
        setErrorMessage(`Could not load full SAP details for order ${orderNo}`);
      }
    } catch (err) {
      setErrorMessage(
        err.response?.data?.message || `Failed to fetch order ${orderNo} from SAP`
      );
    } finally {
      setFetchingOrderId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header Bar */}
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={onClose}
              className="p-2.5 rounded-xl border border-gray-200 hover:bg-gray-100 text-gray-700 transition-colors"
              title="Back to Dashboard"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-gray-900">SAP Live Orders Dashboard</h1>
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${
                    sapOnline
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'
                  }`}
                >
                  <Server className="h-3.5 w-3.5" />
                  {sapOnline ? 'SAP S/4HANA Connected' : 'SAP Offline'}
                </span>
              </div>
              <p className="text-sm text-gray-500 mt-1">
                Monitor all SAP production orders — Idle, Running, and Completed — and dispatch them directly to Renewsys MES lines.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={loadLiveSapOrders}
              disabled={loading}
              className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-60 flex items-center gap-2 font-medium shadow-sm transition-colors"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              Refresh SAP
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2.5 border border-gray-300 bg-white text-gray-700 rounded-xl hover:bg-gray-50 font-medium"
            >
              Back to MES
            </button>
          </div>
        </motion.div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div
            onClick={() => setActiveFilter('ALL')}
            className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all shadow-sm ${
              activeFilter === 'ALL' ? 'border-indigo-500 ring-2 ring-indigo-100' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Total SAP Orders</span>
              <Layers className="h-5 w-5 text-indigo-600" />
            </div>
            <p className="text-3xl font-bold text-gray-900 mt-2">{summary.total}</p>
            <p className="text-xs text-gray-400 mt-1">All orders in SAP S/4HANA</p>
          </div>

          <div
            onClick={() => setActiveFilter('IDLE')}
            className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all shadow-sm ${
              activeFilter === 'IDLE' ? 'border-amber-500 ring-2 ring-amber-100' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Idle / Waiting</span>
              <PauseCircle className="h-5 w-5 text-amber-500" />
            </div>
            <p className="text-3xl font-bold text-amber-600 mt-2">{summary.idle}</p>
            <p className="text-xs text-gray-400 mt-1">Created or Released, not started in MES</p>
          </div>

          <div
            onClick={() => setActiveFilter('RUNNING')}
            className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all shadow-sm ${
              activeFilter === 'RUNNING' ? 'border-blue-500 ring-2 ring-blue-100' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Running / Active</span>
              <PlayCircle className="h-5 w-5 text-blue-600" />
            </div>
            <p className="text-3xl font-bold text-blue-600 mt-2">{summary.running}</p>
            <p className="text-xs text-gray-400 mt-1">In progress or acknowledged by MES</p>
          </div>

          <div
            onClick={() => setActiveFilter('COMPLETED')}
            className={`cursor-pointer bg-white rounded-2xl p-5 border transition-all shadow-sm ${
              activeFilter === 'COMPLETED' ? 'border-emerald-500 ring-2 ring-emerald-100' : 'border-gray-200 hover:border-gray-300'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-gray-500">Completed</span>
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            </div>
            <p className="text-3xl font-bold text-emerald-600 mt-2">{summary.completed}</p>
            <p className="text-xs text-gray-400 mt-1">Fully confirmed (CNF)</p>
          </div>
        </div>

        {/* Error Banner */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-red-700">
            <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-semibold">SAP Connection Notice</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        {/* Filter & Search Bar + Orders Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-5 border-b border-gray-200 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {['ALL', 'IDLE', 'RUNNING', 'COMPLETED'].map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveFilter(tab)}
                  className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
                    activeFilter === tab
                      ? 'bg-indigo-600 text-white'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {tab === 'ALL'
                    ? `All (${summary.total})`
                    : tab === 'IDLE'
                    ? `Idle (${summary.idle})`
                    : tab === 'RUNNING'
                    ? `Running (${summary.running})`
                    : `Completed (${summary.completed})`}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-80">
              <Search className="h-4 w-4 text-gray-400 absolute left-3.5 top-3" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search order #, material, plant..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-12 text-center text-gray-500">
              <RefreshCw className="h-8 w-8 animate-spin text-indigo-600 mx-auto mb-3" />
              <p className="font-medium">Fetching live production orders from SAP S/4HANA...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Database className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="font-semibold text-gray-700">No SAP orders found</p>
              <p className="text-sm text-gray-400 mt-1">
                {orders.length === 0
                  ? 'Create a Production Order in SAP Frontend (CO01) and click Refresh SAP.'
                  : 'Try changing the status filter or search query.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Order #</th>
                    <th className="py-3.5 px-4">Material & Description</th>
                    <th className="py-3.5 px-4">Plant / Batch</th>
                    <th className="py-3.5 px-4">Progress (Yield / Plan)</th>
                    <th className="py-3.5 px-4">SAP Status</th>
                    <th className="py-3.5 px-4">MES Ack</th>
                    <th className="py-3.5 px-4">State</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-sm">
                  {filteredOrders.map((order) => {
                    const total = order.TotalQuantity || 0;
                    const yieldQty = order.ConfirmedYieldQty || 0;
                    const scrapQty = order.ConfirmedScrapQty || 0;
                    const pct = total > 0 ? Math.min(100, Math.round((yieldQty / total) * 100)) : 0;
                    const stateCfg = STATE_BADGE_MAP[order.idleState] || STATE_BADGE_MAP.IDLE;
                    const StateIcon = stateCfg.icon;
                    const isReleased = order.SystemStatus === 'REL' || order.SystemStatus === 'PCNF';

                    return (
                      <tr key={order.ManufacturingOrder} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-4 px-4">
                          <div className="font-mono font-bold text-gray-900">
                            {order.ManufacturingOrder}
                          </div>
                          <div className="text-xs text-gray-400">
                            {order.ManufacturingOrderType || 'PP01'} • {order.Protocol || 'REST'}
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="font-semibold text-gray-900">{order.Material}</div>
                          <div className="text-xs text-gray-500">{order.MaterialDescription}</div>
                        </td>
                        <td className="py-4 px-4">
                          <div className="text-gray-800 font-medium">Plant {order.ProductionPlant}</div>
                          <div className="text-xs text-gray-400 font-mono">{order.Batch}</div>
                        </td>
                        <td className="py-4 px-4 min-w-[170px]">
                          <div className="flex justify-between text-xs font-semibold mb-1">
                            <span className="text-gray-700">
                              {yieldQty} / {total} {order.ProductionUnit || 'EA'}
                            </span>
                            <span className="text-indigo-600">{pct}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                            <div
                              className={`h-2 rounded-full ${
                                order.idleState === 'COMPLETED'
                                  ? 'bg-emerald-500'
                                  : order.idleState === 'RUNNING'
                                  ? 'bg-blue-600'
                                  : 'bg-amber-400'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          {scrapQty > 0 && (
                            <div className="text-[11px] text-red-500 mt-1">Scrap: {scrapQty}</div>
                          )}
                        </td>
                        <td className="py-4 px-4">
                          <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-slate-100 text-slate-700">
                            {SAP_STATUS_LABEL[order.SystemStatus] || order.SystemStatus}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="text-xs font-medium text-gray-600">
                            {order.MesAckStatus || 'PENDING'}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${stateCfg.bg}`}
                          >
                            <StateIcon className="h-3.5 w-3.5" />
                            {stateCfg.label}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-right">
                          {(() => {
                            const ack = String(order.MesAckStatus || '').toUpperCase();
                            const isAssignedInMes =
                              ack === 'RECEIVED_BY_MES' ||
                              ack === 'IN_PROGRESS' ||
                              ack === 'COMPLETED' ||
                              order.idleState === 'RUNNING' ||
                              assignedOrderSet.has(String(order.ManufacturingOrder).trim());

                            if (order.idleState === 'COMPLETED') {
                              return (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Done
                                </span>
                              );
                            }

                            if (isAssignedInMes) {
                              return (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Assigned in MES
                                </span>
                              );
                            }

                            return (
                              <button
                                onClick={() => handleAssignFromList(order)}
                                disabled={fetchingOrderId === order.ManufacturingOrder}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                  isReleased
                                    ? 'bg-blue-600 text-white hover:bg-blue-700'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                }`}
                                title={
                                  isReleased
                                    ? 'Fetch this order into Renewsys Assignment Form'
                                    : 'Order is CRTD in SAP (not yet released), click to preview/assign'
                                }
                              >
                                {fetchingOrderId === order.ManufacturingOrder ? (
                                  <>
                                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                                    Loading...
                                  </>
                                ) : (
                                  <>
                                    <ArrowRightCircle className="h-3.5 w-3.5" />
                                    Fetch & Assign
                                  </>
                                )}
                              </button>
                            );
                          })()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SapListDashboard;
