
const express = require("express");

const router = express.Router();

const {
  createQuotation,
  getQuotations,
  getQuotation,
  updateQuotation,
  issueQuotation,
  deleteQuotation,
} = require("../controllers/quotationController");


router.post("/", createQuotation);
router.get("/", getQuotations);
router.get("/:id", getQuotation);
router.put("/:id", updateQuotation);
router.patch("/:id/issue", issueQuotation);
router.delete("/:id", deleteQuotation);

module.exports = router;
