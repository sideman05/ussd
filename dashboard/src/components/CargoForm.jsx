import { PackagePlus } from "lucide-react";
import { useState } from "react";

const initialForm = {
  pickupArea: "Kariakoo",
  dropoffArea: "Sinza",
  weightKg: "120",
  requiredVehicle: "PICKUP",
  price: "12000",
  customerPhone: "+255712345678",
  description: "Katoni 5 za bidhaa",
};

const vehicleOptions = [
  { value: "BODA", label: "boda" },
  { value: "BAJAJI", label: "bajaji" },
  { value: "PICKUP", label: "pickup" },
  { value: "TRUCK", label: "truck" },
];

export default function CargoForm({ onSubmit, submitting }) {
  const [form, setForm] = useState(initialForm);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const created = await onSubmit?.({
      ...form,
      weightKg: Number(form.weightKg),
      price: Number(form.price),
    });

    if (created) {
      setForm(initialForm);
    }
  }

  const inputClass = "rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-emerald-400 focus:ring-4 focus:ring-emerald-100";

  return (
    <form onSubmit={handleSubmit} className="rounded-3xl border border-slate-200 bg-white p-5 shadow-soft">
      <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
        <div className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-100">
          <PackagePlus size={24} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-950">Create Cargo</h2>
          <p className="text-sm text-slate-500">Submit a new job and trigger smart SMS offers.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Pickup Area
          <input className={inputClass} name="pickupArea" value={form.pickupArea} onChange={updateField} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Dropoff Area
          <input className={inputClass} name="dropoffArea" value={form.dropoffArea} onChange={updateField} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Weight (kg)
          <input className={inputClass} type="number" min="1" name="weightKg" value={form.weightKg} onChange={updateField} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Required Vehicle
          <select className={inputClass} name="requiredVehicle" value={form.requiredVehicle} onChange={updateField}>
            {vehicleOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Price (TZS)
          <input className={inputClass} type="number" min="0" name="price" value={form.price} onChange={updateField} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700">
          Customer Phone
          <input className={inputClass} name="customerPhone" value={form.customerPhone} onChange={updateField} required />
        </label>
        <label className="grid gap-2 text-sm font-semibold text-slate-700 md:col-span-2">
          Description
          <textarea className={`${inputClass} min-h-28 resize-y`} name="description" value={form.description} onChange={updateField} />
        </label>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="mt-5 inline-flex w-full items-center justify-center rounded-2xl bg-slate-950 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-slate-950/10 transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-400 sm:w-auto"
      >
        {submitting ? "Creating cargo..." : "Create Cargo and Send Offers"}
      </button>
    </form>
  );
}
