import PatientVisitRoutingQueue from "@/components/PatientVisitRoutingQueue";

export default function DoctorWorkflowQueuePage() {
  return (
    <div className="min-h-screen bg-[#F4F6FB] p-4 text-slate-800 sm:p-6">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-wider text-purple-700">
            Physician workspace
          </p>
          <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
            Workflow Queue
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review visiting patients routed to the Doctor department, acknowledge
            their arrival, and mark the handoff as handled.
          </p>
        </header>

        <PatientVisitRoutingQueue destination="DOCTOR" />
        <p className="text-xs text-slate-500">
          Appointment scheduling and the full clinical appointment queue remain
          available on the Doctor Overview.
        </p>
      </div>
    </div>
  );
}
