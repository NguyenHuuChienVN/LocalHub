import { Router } from "express";
import { getProviderRegistrationCategories, registerProvider } from "../controllers/providers.controller.ts";

const router = Router();

router.get("/categories", getProviderRegistrationCategories);
router.post("/register", registerProvider);

export default router;
