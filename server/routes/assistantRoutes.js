const express = require("express");
const { getRecommendations } = require("../controllers/assistantController");
const { validate, assistantRules } = require("../middleware/validators");

const router = express.Router();

router.post("/recommend", assistantRules, validate, getRecommendations);

module.exports = router;