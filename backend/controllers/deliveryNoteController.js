
const Quotation = require("../models/Quotation");
const DeliveryNote = require("../models/DeliveryNote");

const buildDeliveryItems = (quotation, requestedItems) => {
  const quotationItems = new Map(
    quotation.items.map((item) => [String(item._id), item])
  );

  return requestedItems.map((item) => {
    const quotationItem = quotationItems.get(String(item.quotationItemId || item._id));
    if (!quotationItem) {
      throw new Error("Every delivery item must belong to the selected quotation.");
    }

    return {
      quotationItemId: quotationItem._id,
      description: quotationItem.description,
      quantity: item.quantity ?? quotationItem.quantity,
      unit: quotationItem.unit,
    };
  });
};

const getDeliveryNotes = async (req, res) => {
  try {
    const deliveryNotes = await DeliveryNote.find().sort({ createdAt: -1 });
    res.json({ success: true, deliveryNotes });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getDeliveryNote = async (req, res) => {
  try {
    const deliveryNote = await DeliveryNote.findById(req.params.id);
    if (!deliveryNote) {
      return res.status(404).json({ success: false, message: "Delivery note not found" });
    }

    res.json({ success: true, deliveryNote });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const generateDeliveryNote = async (req, res) => {
  try {
    const quotation = await Quotation.findById(req.params.quotationId);

    if (!quotation) {
      return res.status(404).json({
        success: false,
        message: "Quotation not found",
      });
    }

    const requestedItems = req.body.items || quotation.items;
    const items = buildDeliveryItems(quotation, requestedItems);

    const deliveryNote = await DeliveryNote.create({
      deliveryNoteNumber: req.body.deliveryNoteNumber,
      quotation: quotation._id,
      quotationNumber: quotation.quotationNumber,

      date: req.body.date || new Date(),

      deliverTo: req.body.deliverTo || quotation.customerName,
      preparedBy: req.body.preparedBy || quotation.preparedBy,
      items,
      deliveredBy: req.body.deliveredBy,
      receivedBy: req.body.receivedBy,

      notes:
        req.body.notes ??
        "Goods received in good order and condition. Please check quantities upon receipt.",
    });

    res.status(201).json({
      success: true,
      deliveryNote,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const updateDeliveryNote = async (req, res) => {
  try {
    const deliveryNote = await DeliveryNote.findById(req.params.id);
    if (!deliveryNote) {
      return res.status(404).json({ success: false, message: "Delivery note not found" });
    }

    [
      "deliveryNoteNumber",
      "date",
      "deliverTo",
      "preparedBy",
      "deliveredBy",
      "receivedBy",
      "notes",
    ].forEach((field) => {
      if (req.body[field] !== undefined) deliveryNote[field] = req.body[field];
    });

    if (req.body.items !== undefined) {
      const quotation = await Quotation.findById(deliveryNote.quotation);
      if (!quotation) {
        return res.status(409).json({
          success: false,
          message: "The linked quotation no longer exists.",
        });
      }
      deliveryNote.items = buildDeliveryItems(quotation, req.body.items);
    }

    await deliveryNote.save();
    res.json({ success: true, deliveryNote });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

const deleteDeliveryNote = async (req, res) => {
  try {
    const deliveryNote = await DeliveryNote.findByIdAndDelete(req.params.id);
    if (!deliveryNote) {
      return res.status(404).json({ success: false, message: "Delivery note not found" });
    }

    res.json({ success: true, message: "Delivery note deleted successfully" });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

module.exports = {
  generateDeliveryNote,
  getDeliveryNotes,
  getDeliveryNote,
  updateDeliveryNote,
  deleteDeliveryNote,
};
