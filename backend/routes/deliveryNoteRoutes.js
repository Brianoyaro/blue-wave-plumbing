const express = require("express");
const router = express.Router();

const {
  generateDeliveryNote,
  getDeliveryNotes,
  getDeliveryNote,
  updateDeliveryNote,
  deleteDeliveryNote,
} = require("../controllers/deliveryNoteController");

router.get("/", getDeliveryNotes);
router.post(
  "/from-quotation/:quotationId",
  generateDeliveryNote
);
router.get("/:id", getDeliveryNote);
router.put("/:id", updateDeliveryNote);
router.delete("/:id", deleteDeliveryNote);

module.exports = router;