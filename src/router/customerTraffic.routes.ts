import { Router } from "express";
import { KnexCustomertrafficRepository } from "../databases/better-sqlite/repositories/customerTraffic.repository.js";
import { CustomerTrafficService } from "../services/customerTraffic.service.js";
import { CustomerTrafficController } from "../controllers/CustomerTraffic.controller.js";

const customerTrafficRouter = Router();

const customerTrafficRepository = new KnexCustomertrafficRepository();
const customerTrafficService = new CustomerTrafficService(
    customerTrafficRepository,
);
const customerTrafficController = new CustomerTrafficController(
    customerTrafficService,
);

customerTrafficRouter.post("/customer-traffic", (req, res, next) =>
    customerTrafficController.create(req, res, next),
);
customerTrafficRouter.get("/customer-traffic", (req, res, next) =>
    customerTrafficController.findAll(req, res, next),
);
customerTrafficRouter.get("/customer-traffic/hour/:hour", (req, res, next) =>
    customerTrafficController.findByHour(req, res, next),
);
customerTrafficRouter.get(
    "/customer-traffic/days/:startDay/:finalDay",
    (req, res, next) =>
        customerTrafficController.findBetweenDates(req, res, next),
);
customerTrafficRouter.get("/customer-traffic/:id", (req, res, next) =>
    customerTrafficController.findById(req, res, next),
);
customerTrafficRouter.delete("/customer-traffic/:id", (req, res, next) =>
    customerTrafficController.delete(req, res, next),
);
customerTrafficRouter.patch("/customer-traffic/:id", (req, res, next) =>
    customerTrafficController.update(req, res, next),
);

export default customerTrafficRouter;
