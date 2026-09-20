import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import studyforgeRouter from "./studyforge";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(studyforgeRouter);

export default router;
