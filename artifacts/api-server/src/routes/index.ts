import { Router, type IRouter } from "express";
import healthRouter from "./health";
import floodsRouter from "./floods";
import sensorsRouter from "./sensors";
import weatherRouter from "./weather";
import weatherLiveRouter from "./weather-live";
import alertsRouter from "./alerts";
import predictionsRouter from "./predictions";
import reportsRouter from "./reports";
import dashboardRouter from "./dashboard";
import authRouter from "./auth";
import uploadRouter from "./upload";

const router: IRouter = Router();

router.use(authRouter);
router.use(uploadRouter);
router.use(healthRouter);
router.use(floodsRouter);
router.use(sensorsRouter);
router.use(weatherRouter);
router.use(weatherLiveRouter);
router.use(alertsRouter);
router.use(predictionsRouter);
router.use(reportsRouter);
router.use(dashboardRouter);

export default router;
