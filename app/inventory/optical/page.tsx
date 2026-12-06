"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, CheckCircle2, Glasses, Loader2, RefreshCw, Save } from "lucide-react";
import {
  getInventoryOpticalProductionQueue,
  markOpticalOrderCollected,
  markOpticalOrderReady,
  saveOpticalOrder,
  submitOpticalChargeForApproval,
  type InventoryOpticalProductionOrder,
} from "@/app/actions/optician";

type ProductionForm = {
  frameSelection: string;
  lensMaterial: string;
  opticalCharge: string;
};

function formFromOrder(order: InventoryOpticalProductionOrder): ProductionForm {
  return {
    frameSelection: order.frameSelection || "",
    lensMaterial: order.lensMaterial || "",
    opticalCharge: order.opticalCharge ? String(order.opticalCharge) : "",
  };
}

function stageLabel(status: InventoryOpticalProductionOrder["status"]) {
  if (status === "referred") return "Awaiting Inventory";
  if (status === "measurements") return "Sent to optical lab";
  if (status === "ready_for_dispense") return "Glasses fixed — ready for collection";
  return "Collected";
}

const inputClass = "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

export default function InventoryOpticalPage() {
  const [orders, setOrders] = useState<InventoryOpticalProductionOrder[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [forms, setForms] = useState<Record<string, ProductionForm>>({});
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState("");
  const [actionId, setActionId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadOrders = useCallback(async () => {
    try {
      const result = await getInventoryOpticalProductionQueue();
      if (!result.success) throw new Error(result.message || "Unable to load optical production orders.");
      setOrders(result.orders ?? []);
      setCanManage(result.canManage);
      setForms(previous => {
        const next = { ...previous };
        for (const order of result.orders ?? []) if (!next[order.id]) next[order.id] = formFromOrder(order);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load optical production orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- loadOrders updates state after its async request resolves.
  useEffect(() => { void loadOrders(); }, [loadOrders]);

  function updateForm(orderId: string, field: keyof ProductionForm, value: string) {
    setForms(previous => ({
      ...previous,
      [orderId]: { ...(previous[orderId] ?? { frameSelection: "", lensMaterial: "", opticalCharge: "" }), [field]: value },
    }));
  }

  async function saveProduction(order: InventoryOpticalProductionOrder) {
    const form = forms[order.id] ?? formFromOrder(order);
    if (!form.frameSelection.trim() || !form.lensMaterial.trim()) {
      setError("Enter the selected frame and lens material before sending the order to the optical lab.");
      return;
    }
    setSavingId(order.id);
    setError("");
    setNotice("");
    try {
      const result = await saveOpticalOrder({ orderId: order.id, ...form });
      if (!result.success) throw new Error(result.message);
      setNotice(`Saved production details for ${order.patientName}. The order is now routed to the optical lab.`);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save optical production details.");
    } finally {
      setSavingId("");
    }
  }

  async function submitCharge(order: InventoryOpticalProductionOrder) {
    setActionId(order.id);
    setError("");
    setNotice("");
    try {
      const result = await submitOpticalChargeForApproval(order.id);
      if (!result.success) throw new Error(result.message);
      setNotice(result.message);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to submit the optical charge for approval.");
    } finally {
      setActionId("");
    }
  }

  async function markReady(order: InventoryOpticalProductionOrder) {
    setActionId(order.id);
    setError("");
    setNotice("");
    try {
      const result = await markOpticalOrderReady(order.id);
      if (!result.success) throw new Error(result.message);
      setNotice(result.message);
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark glasses ready.");
    } finally {
      setActionId("");
    }
  }

  async function markCollected(order: InventoryOpticalProductionOrder) {
    setActionId(order.id);
    setError("");
    setNotice("");
    try {
      const result = await markOpticalOrderCollected(order.id);
      if (!result.success) throw new Error(result.message);
      setNotice(result.message || "Glasses marked as collected.");
      await loadOrders();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to mark glasses collected.");
    } finally {
      setActionId("");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white px-5 py-4 sm:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4"><div className="flex items-center gap-3"><Link href="/inventory" className="rounded-xl border border-slate-200 p-2 hover:bg-slate-50" aria-label="Back to inventory"><ArrowLeft className="h-4 w-4" /></Link><Image src="/Logo.png" alt="Sparkle Eye Specialist Hospital logo" width={48} height={48} priority className="h-12 w-12 shrink-0 object-contain" /><div><p className="text-xs font-bold uppercase tracking-wider text-violet-700">Inventory module</p><h1 className="text-xl font-extrabold">Glasses production & collection</h1><p className="text-xs text-slate-500">Manage frames, lens orders, optical lab status, fitting and collection.</p></div></div><button onClick={() => { setLoading(true); void loadOrders(); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold"><RefreshCw className="h-4 w-4" /> Refresh</button></div></header>
      <main className="mx-auto max-w-7xl space-y-5 px-5 py-8 sm:px-8">
        <section className="grid gap-3 sm:grid-cols-4">{[{label:"Awaiting Inventory",count:orders.filter(o=>o.status==="referred").length},{label:"Sent to optical lab",count:orders.filter(o=>o.status==="measurements").length},{label:"Ready for collection",count:orders.filter(o=>o.status==="ready_for_dispense").length},{label:"Collected",count:orders.filter(o=>o.status==="collected").length}].map(item=><div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-bold text-slate-500">{item.label}</p><p className="mt-2 text-2xl font-extrabold">{item.count}</p></div>)}</section>
        {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
        {notice && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{notice}</div>}
        {loading ? <div className="flex justify-center rounded-2xl border border-slate-200 bg-white p-12 text-sm text-slate-500"><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading optical orders…</div> : orders.length === 0 ? <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center"><Glasses className="mx-auto h-8 w-8 text-slate-300" /><h2 className="mt-3 font-extrabold">No glasses requests yet</h2><p className="mt-1 text-sm text-slate-500">Optical orders sent by the doctor will appear here.</p></div> : <div className="space-y-5">{orders.map(order=>{const form=forms[order.id] ?? formFromOrder(order); return <section key={order.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5"><div><h2 className="text-lg font-extrabold">{order.patientName}</h2><p className="mt-1 text-xs text-slate-500">{order.patientCode}</p><p className="mt-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-800"><span className="h-2 w-2 rounded-full bg-violet-600" />{stageLabel(order.status)}</p></div><div className="text-right"><p className="text-xs text-slate-500">Optical charge</p><p className="font-extrabold">{order.opticalCharge ? `₦${order.opticalCharge.toLocaleString("en-NG")}` : "Not set"}</p><p className="mt-1 text-[11px] text-slate-500">Charge approval: {order.chargeApprovalStatus.replace(/_/g," ")}</p></div></div>
          <div className="p-5"><div><h3 className="mb-3 font-extrabold">Glasses details</h3><div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-bold text-slate-600">Frame<input disabled={!canManage} value={form.frameSelection} onChange={e=>updateForm(order.id,"frameSelection",e.target.value)} className={inputClass} placeholder="Frame style / SKU" /></label>
            <label className="text-xs font-bold text-slate-600">Lens material<input disabled={!canManage} value={form.lensMaterial} onChange={e=>updateForm(order.id,"lensMaterial",e.target.value)} className={inputClass} placeholder="e.g. CR-39, polycarbonate, high-index" /></label>
            <label className="text-xs font-bold text-slate-600 sm:col-span-2">Total optical charge (₦)<input disabled={!canManage} type="number" min="0" step="0.01" value={form.opticalCharge} onChange={e=>updateForm(order.id,"opticalCharge",e.target.value)} className={inputClass} placeholder="Enter proposed price" /></label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {canManage ? (
              <>
                <button disabled={savingId === order.id} onClick={() => void saveProduction(order)} className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">
                  {savingId === order.id ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Save details &amp; send to lab
                </button>
                {order.status === "measurements" && order.chargeApprovalStatus !== "approved" && order.chargeApprovalStatus !== "pending" && order.opticalCharge > 0 && (
                  <button disabled={actionId === order.id} onClick={() => void submitCharge(order)} className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-extrabold text-amber-900 disabled:opacity-50">
                    <CheckCircle2 className="h-4 w-4" /> Submit charge for doctor approval
                  </button>
                )}
                {order.status === "measurements" && order.chargeApprovalStatus === "approved" && order.opticalCharge > 0 && (
                  <button disabled={actionId === order.id} onClick={() => void markReady(order)} className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-extrabold text-emerald-800 disabled:opacity-50">
                    <CheckCircle2 className="h-4 w-4" /> Mark glasses fixed / ready
                  </button>
                )}
                {order.status === "ready_for_dispense" && (
                  <button disabled={actionId === order.id} onClick={() => void markCollected(order)} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-extrabold text-white disabled:opacity-50">
                    <CheckCircle2 className="h-4 w-4" /> Mark glasses collected
                  </button>
                )}
              </>
            ) : (
              <span className="self-center text-xs text-slate-500">View-only access — inventory management permission required to update glasses production or collection.</span>
            )}
          </div>
          <p className="mt-3 text-[11px] leading-5 text-slate-500">Marking glasses ready uses the existing billing safeguards. Collection is blocked until the linked invoice is paid.</p>
        </div></div></section>})}</div>}
      </main>
    </div>
  );
}
