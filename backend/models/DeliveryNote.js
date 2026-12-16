
const mongoose = require("mongoose");

const deliveryItemSchema = new mongoose.Schema({
  quotationItemId: {
    type: mongoose.Schema.Types.ObjectId,
    required: true,
  },

  description: {
    type: String,
    required: true,
    trim: true,
  },

  quantity: {
    type: Number,
    required: true,
    min: 0,
  },

  unit: {
    type: String,
    default: "Pcs",
  },
});

const deliveryNoteSchema = new mongoose.Schema(
  {
    deliveryNoteNumber: {
      type: String,
      required: true,
      unique: true,
    },

    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      required: true,
      index: true,
    },

    quotationNumber: {
      type: String,
      required: true,
    },

    date: {
      type: Date,
      required: true,
      default: Date.now,
    },

    deliverTo: {
      type: String,
      required: true,
    },

    preparedBy: {
      type: String,
      required: true,
    },

    items: {
      type: [deliveryItemSchema],
      required: true,
    },

    deliveredBy: {
      name: { type: String, default: "" },
      signature: { type: String, default: "" },
      date: { type: Date, default: null },
    },

    receivedBy: {
      name: { type: String, default: "" },
      signature: { type: String, default: "" },
      date: { type: Date, default: null },
    },

    notes: {
      type: String,
      default:
        "Goods received in good order and condition. Please check quantities upon receipt.",
    },

    createdBy: {
      type: String,
    //   required: true,
      trim: true,
      default: "Benard Chunga",
    },
  },
  { timestamps: true }
);

deliveryNoteSchema.index({
  createdBy: 1,
  createdAt: -1,
});

module.exports = mongoose.model(
  "DeliveryNote",
  deliveryNoteSchema
);
