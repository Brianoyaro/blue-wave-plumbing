import { useCallback, useEffect, useState } from "react";
import jsPDF from "jspdf";
import { deliveryNoteService } from "../services/deliveryNoteService";
import { quotationService } from "../services/quotationService";

const COMPANY = {
  name: "BLUEWAVE PLUMBERS",
  address: "Maasai Lodge Rd, Next to NIBS, Rongai",
  phone: "(+254) 797-965-768",
};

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

const formatPdfDate = (value) => {
  if (!value) return "—";
  const date = new Date(`${dateInputValue(value)}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};

const downloadDeliveryNotePdf = (note) => {
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = 210;
  const margin = 14;
  const right = pageWidth - margin;
  const contentWidth = right - margin;
  let y = 16;

  const drawItemsHeader = () => {
    pdf.setFillColor(238, 238, 238);
    pdf.rect(margin, y, contentWidth, 9, "F");
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(9);
    pdf.text("DESCRIPTION", margin + 2, y + 6);
    pdf.text("QTY", 153, y + 6, { align: "right" });
    pdf.text("UNIT", right - 2, y + 6, { align: "right" });
    y += 9;
  };

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(17);
  pdf.text(COMPANY.name, margin, y);
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(8);
  pdf.text(COMPANY.address, margin, y + 6);
  pdf.text(`Phone: ${COMPANY.phone}`, margin, y + 10);

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(20);
  pdf.text("DELIVERY NOTE", right, y + 1, { align: "right" });
  pdf.setFontSize(9);
  pdf.text(`No. ${note.deliveryNoteNumber || "—"}`, right, y + 8, { align: "right" });
  pdf.line(margin, y + 15, right, y + 15);
  y += 22;

  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("DATE", margin, y);
  pdf.text("QUOTATION", 108, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(formatPdfDate(note.date), margin, y + 5);
  pdf.text(note.quotationNumber || "—", 108, y + 5);
  y += 14;

  pdf.setFont("helvetica", "bold");
  pdf.text("DELIVER TO", margin, y);
  pdf.text("PREPARED BY", 108, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(pdf.splitTextToSize(note.deliverTo || "—", 82), margin, y + 5);
  pdf.text(pdf.splitTextToSize(note.preparedBy || "—", 82), 108, y + 5);
  y += 18;

  drawItemsHeader();
  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  (note.items || []).forEach((item) => {
    const descriptionLines = pdf.splitTextToSize(item.description || "—", 120);
    const rowHeight = Math.max(8, descriptionLines.length * 4.5 + 2);
    if (y + rowHeight > 275) {
      pdf.addPage();
      y = 18;
      drawItemsHeader();
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(9);
    }

    pdf.text(descriptionLines, margin + 2, y + 5);
    pdf.text(String(item.quantity ?? "—"), 153, y + 5, { align: "right" });
    pdf.text(item.unit || "—", right - 2, y + 5, { align: "right" });
    pdf.setDrawColor(220, 220, 220);
    pdf.line(margin, y + rowHeight, right, y + rowHeight);
    y += rowHeight;
  });

  const notesLines = pdf.splitTextToSize(note.notes || "—", contentWidth);
  if (y + 14 + notesLines.length * 4.5 > 275) {
    pdf.addPage();
    y = 18;
  } else {
    y += 8;
  }
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(9);
  pdf.text("NOTES", margin, y);
  pdf.setFont("helvetica", "normal");
  pdf.text(notesLines, margin, y + 5);
  y += 10 + notesLines.length * 4.5;

  if (y + 35 > 275) {
    pdf.addPage();
    y = 18;
  }
  const signers = [
    ["PREPARED BY", note.preparedBy, ""],
    ["DELIVERED BY", note.deliveredBy?.name, note.deliveredBy?.date],
    ["RECEIVED BY", note.receivedBy?.name, note.receivedBy?.date],
  ];
  const signerWidth = contentWidth / signers.length;
  signers.forEach(([label, name, date], index) => {
    const x = margin + index * signerWidth;
    pdf.setFont("helvetica", "bold");
    pdf.setFontSize(8);
    pdf.text(label, x, y);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(8);
    pdf.text(pdf.splitTextToSize(name || "________________", signerWidth - 8), x, y + 6);
    pdf.text(`Date: ${formatPdfDate(date)}`, x, y + 13);
    const signature = signers[index][0] === "DELIVERED BY"
      ? note.deliveredBy?.signature
      : signers[index][0] === "RECEIVED BY"
        ? note.receivedBy?.signature
        : "";
    pdf.text(`Signature: ${signature || "________________"}`, x, y + 20);
  });

  const pageCount = pdf.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    pdf.setPage(page);
    pdf.setFontSize(8);
    pdf.setTextColor(120);
    pdf.text(`Page ${page} of ${pageCount}`, right, 289, { align: "right" });
  }

  const filename = String(note.deliveryNoteNumber || "delivery-note")
    .replace(/[^a-zA-Z0-9_-]/g, "-");
  pdf.save(`delivery-note-${filename}.pdf`);
};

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
      quotationNumber: note.quotationNumber,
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

  const downloadCurrentNote = () => {
    if (
      !formData.deliveryNoteNumber.trim() ||
      !formData.deliverTo.trim() ||
      !formData.preparedBy.trim() ||
      !formData.items.length
    ) {
      setMessage("Complete the delivery note details and add items before downloading.");
      return;
    }

    if (!editingId && !selectedQuotationId) {
      setMessage("Select a quotation before downloading the delivery note.");
      return;
    }

    const quotation = quotations.find((record) => record._id === selectedQuotationId);
    try {
      downloadDeliveryNotePdf({
        ...formData,
        quotationNumber: formData.quotationNumber || quotation?.quotationNumber,
      });
      setMessage("Delivery note PDF downloaded.");
    } catch (error) {
      console.error("Could not generate delivery note PDF:", error);
      setMessage(`Delivery note PDF could not be generated: ${error.message}`);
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
                        <div className="flex flex-wrap gap-3">
                          <button type="button" onClick={() => editNote(note)} className="font-medium text-blue-700">Edit</button>
                          <button type="button" onClick={() => downloadDeliveryNotePdf(note)} className="font-medium text-green-700">Download PDF</button>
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
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={isSaving} className="rounded-md bg-gray-900 px-5 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-60">
              {isSaving ? "Saving…" : editingId ? "Save delivery note" : "Create delivery note"}
            </button>
            <button type="button" onClick={downloadCurrentNote} className="rounded-md border border-blue-700 px-5 py-3 text-sm font-semibold text-blue-800 hover:bg-blue-50">
              Download PDF
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
