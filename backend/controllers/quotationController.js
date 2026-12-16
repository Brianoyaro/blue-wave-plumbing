
const Quotation = require("../models/Quotation");
const DeliveryNote = require("../models/DeliveryNote");

const createQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.create({
      ...req.body,
    });

    res.status(201).json({
      success: true,
      quotation,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

const getQuotations = async (req, res) => {
  try {
    const quotations = await Quotation.find().sort({ createdAt: -1 });

    res.json({
      success: true,
      quotations,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findOne({
      _id: req.params.id,
    });

    if (!quotation) {
      return res.status(404).json({
        message: "Quotation not found",
      });
    }

    res.json({ success: true, quotation });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

const updateQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findOne({
      _id: req.params.id,
    });

    if (!quotation) {
      return res.status(404).json({
        message: "Quotation not found",
      });
    }

    if (quotation.status === "issued") {
      return res.status(409).json({
        message: "Issued quotations cannot be edited.",
      });
    }

    const allowedFields = [
      "quotationNumber",
      "date",
      "validUntil",
      "customerName",
      "customerId",
      "preparedBy",
      "paymentTerms",
      "discount",
      "taxRate",
      "notes",
      "items",
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        quotation[field] = req.body[field];
      }
    });

    await quotation.save();

    res.json({
      success: true,
      quotation,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

const issueQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findOne({
      _id: req.params.id,
    });

    if (!quotation) {
      return res.status(404).json({
        message: "Quotation not found",
      });
    }

    quotation.status = "issued";
    await quotation.save();

    res.json({
      success: true,
      quotation,
    });
  } catch (error) {
    res.status(400).json({
      message: error.message,
    });
  }
};

const deleteQuotation = async (req, res) => {
  try {
    const quotation = await Quotation.findOne({
      _id: req.params.id,
    });

    if (!quotation) {
      return res.status(404).json({
        message: "Quotation not found",
      });
    }

    // Prevent deletion when delivery notes reference it.
    const hasDeliveryNotes = await DeliveryNote.exists({
      quotation: quotation._id,
    });

    if (hasDeliveryNotes) {
      return res.status(409).json({
        message: "This quotation has delivery notes. Delete or archive those first.",
      });
    }

    await quotation.deleteOne();

    res.json({
      success: true,
      message: "Quotation deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

module.exports = {
  createQuotation,
  getQuotations,
  getQuotation,
  updateQuotation,
  issueQuotation,
  deleteQuotation,
};
