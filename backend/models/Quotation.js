
const mongoose = require("mongoose");

const quotationItemSchema = new mongoose.Schema(
  {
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
      trim: true,
    },
    rate: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: true }
);

const quotationSchema = new mongoose.Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    date: {
      type: Date,
      required: true,
    },

    validUntil: {
      type: Date,
      default: null,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    customerId: {
      type: String,
      default: "",
    },

    preparedBy: {
      type: String,
      required: true,
    },

    paymentTerms: {
      type: String,
      default: "CASH BASIS",
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxRate: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },

    notes: {
      type: String,
      default: "",
    },

    items: {
      type: [quotationItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "At least one quotation item is required.",
      },
    },

    subtotal: {
      type: Number,
      default: 0,
    },

    total: {
      type: Number,
      default: 0,
    },

    status: {
      type: String,
      enum: ["draft", "issued"],
      default: "draft",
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

// Calculate totals on the server.
quotationSchema.pre("validate", function () {
  const subtotal = this.items.reduce(
    (sum, item) => sum + item.quantity * item.rate,
    0
  );

  const discount = Math.min(subtotal, this.discount || 0);
  const taxable = Math.max(0, subtotal - discount);

  this.subtotal = subtotal;
  this.total = taxable + taxable * ((this.taxRate || 0) / 100);
});

quotationSchema.index({ createdBy: 1, createdAt: -1 });

module.exports = mongoose.model("Quotation", quotationSchema);
