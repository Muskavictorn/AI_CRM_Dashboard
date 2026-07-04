import { Router } from "express";
import {
    aiStatus,
    leadSummary,
    emailDraft,
    salesInsights,
} from "../controllers/ai.controller.js";
import { protect } from "../middlewares/auth.middleware.js";

const router = Router();
router.use(protect);
router.get("/status", aiStatus);
router.post("/lead-summary", leadSummary);
router.post("/generate-email", emailDraft);
router.post("/sales-insights", salesInsights);

export default router;