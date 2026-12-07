import express from "express";
import { ApiError } from "./utils/APIerror.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import employeeRoutes from "./router/employee.routes.js";
import taskRouter from "./router/task.routes.js";
import customerTrafficRouter from "./router/customerTraffic.routes.js";

const app = express();

app.use(express.json());
app.use(employeeRoutes);
app.use("/api", employeeRoutes);
app.use("/api", taskRouter);
app.use("/api", customerTrafficRouter);
app.use((req, _res, next) => {
    next(
        new ApiError(
            `Route ${req.method} ${req.originalUrl} not found`,
            "NotFoundError",
            400,
        ),
    );
});
app.use(errorHandler);

export default app;
