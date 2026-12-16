import { useCallback, useEffect, useState } from "react";
import { deliveryNoteService } from "../services/deliveryNoteService";
import { quotationService } from "../services/quotationService";

const makeDeliveryNoteNumber = () => {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `DN-${date}-${suffix}`;
};

const createEmptyNote = () => ({
  deliveryNoteNumber: makeDeliveryNoteNumber(),
  date: new Date().toISOString().slice(0, 10),
  deliverTo: "",
  preparedBy: "",
  items: [],
  deliveredBy: { name: "", date: "" },
  receivedBy: { name: "", date: "" },
  notes: "Goods received in good order and condition. Please check quantities upon receipt.",
});

const dateInputValue = (value) => (value ? new Date(value).toISOString().slice(0, 10) : "");

export default function DeliveryNotes() {
  const [deliveryNotes, setDeliveryNotes] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [selectedQuotationId, setSelectedQuotationId] = useState("");
  const [formData, setFormData] = useState(createEmptyNote);
  const [editingId, setEditingId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  const refreshRecords = useCallback(async () => {
    setIsLoading(true);
    setLoadError("");
    try {
      const [noteResponse, quotationResponse] = await Promise.all([
        deliveryNoteService.getAll(),
        quotationService.getAll(),
      ]);
      setDeliveryNotes(noteResponse.deliveryNotes || []);
      setQuotations(quotationResponse.quotations || []);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshRecords();
  }, [refreshRecords]);

  const startNew = () => {
    setFormData(createEmptyNote());
    setSelectedQuotationId("");
    setEditingId(null);
    setMessage("");
  };

  const handleQuotationChange = (event) => {
    const quotationId = event.target.value;
    setSelectedQuotationId(quotationId);
    const quotation = quotations.find((record) => record._id === quotationId);
    if (!quotation) {
      setFormData((current) => ({ ...current, items: [] }));
      return;
    }

    setFormData((current) => ({
      ...current,
      deliverTo: quotation.customerName,
      preparedBy: quotation.preparedBy,
      items: quotation.items.map((item) => ({
        quotationItemId: item._id,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
      })),
    }));
  };

  const editNote = (note) => {
    setFormData({
      deliveryNoteNumber: note.deliveryNoteNumber,
      date: dateInputValue(note.date),
      deliverTo: note.deliverTo,
      preparedBy: note.preparedBy,
      items: (note.items || []).map((item) => ({
        quotationItemId: item.quotationItemId,
        description: item.description,
        quantity: item.quantity,
        unit: item.unit,
      })),
      deliveredBy: {
        name: note.deliveredBy?.name || "",
        date: dateInputValue(note.deliveredBy?.date),
      },
      receivedBy: {
        name: note.receivedBy?.name || "",
        date: dateInputValue(note.receivedBy?.date),
      },
      notes: note.notes || "",
    });
    setSelectedQuotationId(String(note.quotation?._id || note.quotation || ""));
    setEditingId(note._id);
    setMessage(`Editing delivery note ${note.deliveryNoteNumber}.`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.deliverTo.trim() || !formData.preparedBy.trim() || !formData.items.length) {
      setMessage("Choose a quotation and complete the recipient and prepared-by fields.");
      return;
    }

    setIsSaving(true);
    setMessage("");
    const payload = {
      ...formData,
      deliveredBy: { ...formData.deliveredBy, date: formData.deliveredBy.date || null },
      receivedBy: { ...formData.receivedBy, date: formData.receivedBy.date || null },
    };

    try {
      if (editingId) {
        await deliveryNoteService.update(editingId, payload);
      } else {
        if (!selectedQuotationId) {
          setMessage("Select a quotation before creating a delivery note.");
          return;
        }
        await deliveryNoteService.createFromQuotation(selectedQuotationId, payload);
      }
      await refreshRecords();
      startNew();
      setMessage(editingId ? "Delivery note updated." : "Delivery note created.");
    } catch (error) {
      setMessage(`Delivery note could not be saved: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const deleteNote = async (note) => {
    if (!window.confirm(`Delete delivery note ${note.deliveryNoteNumber}? This cannot be undone.`)) return;
    try {
      await deliveryNoteService.delete(note._id);
      setDeliveryNotes((records) => records.filter((record) => record._id !== note._id));
      if (editingId === note._id) startNew();
      setMessage(`Delivery note ${note.deliveryNoteNumber} deleted.`);
    } catch (error) {
      setMessage(`Delivery note could not be deleted: ${error.message}`);
    }
  };

  const updateField = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const updatePerson = (field, key, value) => {
    setFormData((current) => ({
      ...current,
      [field]: { ...current[field], [key]: value },
    }));
  };

  const updateQuantity = (index, value) => {
    setFormData((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, quantity: value === "" ? "" : Math.max(0, Number(value) || 0) }
          : item
      ),
    }));
  };

  return (
    <div className="min-h-screen bg-gray-100 p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Delivery notes</h1>
            <p className="mt-1 text-sm text-gray-600">Create delivery notes from saved quotations and manage existing records.</p>
          </div>
          <button type="button" onClick={startNew} className="rounded-md border bg-white px-4 py-2 text-sm font-medium hover:bg-gray-50">
            New delivery note
          </button>
        </header>

        <section className="mb-8 rounded-xl bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">Saved delivery notes</h2>
          {loadError && <p className="mb-3 text-sm text-red-700">Could not load records: {loadError}</p>}
          {isLoading ? (
            <p className="text-sm text-gray-500">Loading records…</p>
          ) : deliveryNotes.length === 0 ? (
            <p className="text-sm text-gray-500">No delivery notes have been saved yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="border-b text-xs uppercase text-gray-500">
                  <tr><th className="py-2 pr-3">Note number</th><th className="py-2 pr-3">Deliver to</th><th className="py-2 pr-3">Quotation</th><th className="py-2 pr-3">Date</th><th className="py-2">Actions</th></tr>
                </thead>
                <tbody>
                  {deliveryNotes.map((note) => (
                    <tr key={note._id} className="border-b last:border-0">
                      <td className="py-3 pr-3 font-medium">{note.deliveryNoteNumber}</td>
                      <td className="py-3 pr-3">{note.deliverTo}</td>
                      <td className="py-3 pr-3">{note.quotationNumber}</td>
                      <td className="py-3 pr-3">{dateInputValue(note.date)}</td>
                      <td className="py-3">
                        <div className="flex gap-3">
                          <button type="button" onClick={() => editNote(note)} className="font-medium text-blue-700">Edit</button>
                          <button type="button" onClick={() => deleteNote(note)} className="font-medium text-red-700">Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <form onSubmit={handleSubmit} className="space-y-6 rounded-xl bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-gray-900">{editingId ? "Edit delivery note" : "Create delivery note"}</h2>
            {editingId && <span className="text-sm text-gray-500">{formData.deliveryNoteNumber}</span>}
          </div>

          {!editingId && (
            <div>
              <label htmlFor="quotation-select" className="mb-1 block text-sm font-medium">Create from quotation</label>
              <select id="quotation-select" value={selectedQuotationId} onChange={handleQuotationChange} className="w-full rounded-md border px-3 py-2">
                <option value="">Select a saved quotation</option>
                {quotations.map((quotation) => (
                  <option key={quotation._id} value={quotation._id}>{quotation.quotationNumber} — {quotation.customerName}</option>
                ))}
              </select>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Delivery note number
              <input required value={formData.deliveryNoteNumber} onChange={(event) => updateField("deliveryNoteNumber", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium">Date
              <input required type="date" value={formData.date} onChange={(event) => updateField("date", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium">Deliver to
              <input required value={formData.deliverTo} onChange={(event) => updateField("deliverTo", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
            </label>
            <label className="text-sm font-medium">Prepared by
              <input required value={formData.preparedBy} onChange={(event) => updateField("preparedBy", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
            </label>
          </div>

          <section>
            <h3 className="mb-3 font-semibold">Delivered items</h3>
            {formData.items.length ? (
              <div className="space-y-3">
                {formData.items.map((item, index) => (
                  <div key={item.quotationItemId} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_130px_100px] sm:items-center">
                    <div className="text-sm">{item.description}</div>
                    <label className="text-xs font-medium text-gray-600">Quantity
                      <input type="number" min="0" step="0.01" required value={item.quantity} onChange={(event) => updateQuantity(index, event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 text-sm text-gray-900" />
                    </label>
                    <div className="text-sm text-gray-600">{item.unit}</div>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-gray-500">Select a quotation to load its items.</p>}
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              ["deliveredBy", "Delivered by"],
              ["receivedBy", "Received by"],
            ].map(([field, label]) => (
              <section key={field} className="rounded-lg border p-4">
                <h3 className="mb-3 font-semibold">{label}</h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-sm font-medium">Name
                    <input value={formData[field].name} onChange={(event) => updatePerson(field, "name", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
                  </label>
                  <label className="text-sm font-medium">Date
                    <input type="date" value={formData[field].date} onChange={(event) => updatePerson(field, "date", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
                  </label>
                </div>
              </section>
            ))}
          </div>

          <label className="block text-sm font-medium">Notes
            <textarea rows={3} value={formData.notes} onChange={(event) => updateField("notes", event.target.value)} className="mt-1 w-full rounded-md border px-3 py-2 font-normal" />
          </label>

          {message && <p className="text-sm text-blue-800" role="status">{message}</p>}
          <button type="submit" disabled={isSaving} className="rounded-md bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60">
            {isSaving ? "Saving…" : editingId ? "Save delivery note" : "Create delivery note"}
          </button>
        </form>
      </div>
    </div>
  );
}
