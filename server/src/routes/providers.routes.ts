import { Router } from "express";
import {
	getProviderCatalog,
	getProviderDetail,
	getProviderRegistrationCategories,
	getPublicCatalogStats,
	getPublicServices,
	getPublicServiceReviews,
} from "../controllers/providers.controller.ts";

const router = Router();

router.get("/categories", getProviderRegistrationCategories);
router.get("/catalog/stats", getPublicCatalogStats);
router.get("/catalog", getProviderCatalog);
router.get("/catalog/services", getPublicServices);
router.get("/catalog/services/:serviceId/reviews", getPublicServiceReviews);
router.get("/catalog/:providerId", getProviderDetail);

export default router;
