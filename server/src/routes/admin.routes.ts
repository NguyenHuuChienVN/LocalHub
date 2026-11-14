import { Router } from "express";
import {
	createAdminService,
	getAdminCategories,
	getAdminProviders,
	getProviderApplications,
	updateProviderApplicationStatus,
} from "../controllers/admin.controller.ts";
import { authenticate, authorize } from "../middleware/auth.middleware.ts";

const router = Router();

router.use(authenticate, authorize("admin"));
router.get("/categories", getAdminCategories);
router.get("/provider-applications", getProviderApplications);
router.get("/providers", getAdminProviders);
router.patch("/providers/:providerId/status", updateProviderApplicationStatus);
router.post("/services", createAdminService);

export default router;
