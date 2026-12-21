import express from "express";
import { ApiError } from "./utils/APIerror.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import employeeRoutes from "./router/employee.routes.js";
import taskRouter from "./router/task.routes.js";
import customerTrafficRouter from "./router/customerTraffic.routes.js";
import weeklyScheduleRouter from "./router/weeklySchedule.routes.js";
import serviceScheduleRouter from "./router/serviceSchedule.routes.js";
import authRoutes from "./router/Auth.routes.js";

const app = express();

app.use(express.json());
app.use("/api", employeeRoutes);
app.use("/api", taskRouter);
app.use("/api", customerTrafficRouter);
app.use("/api", weeklyScheduleRouter);
app.use("/api", serviceScheduleRouter);
app.use("/api", authRoutes);
app.use((req, _res, next) => {
    next(
        new ApiError(
            `Route ${req.method} ${req.originalUrl} not found`,
            "NotFoundError",
            404,
        ),
    );
});
app.use(errorHandler);

export default app;
