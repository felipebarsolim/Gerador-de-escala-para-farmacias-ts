import type {
    CustomerTrafficRepository,
    CustomerTrafficDTO,
    finalDayDTO,
    startDayDTO,
    UpdateCustomerTrafficDTO,
} from "../repositories/CustomerTrafficRepository.js";
import { ApiError } from "../utils/APIerror.js";
import type { CustomerTraffic } from "../entities/CustomerTraffic.js";

export class CustomerTrafficService {
    constructor(
        private readonly customerTrafficRepository: CustomerTrafficRepository,
    ) {}
    async create(
        pharmacyId: number,
        data: CustomerTrafficDTO[],
    ): Promise<CustomerTraffic[]> {
        const validatedData = data.map((ct) => {
            const isValid =
                ct !== null &&
                typeof ct === "object" &&
                Number.isInteger(ct.dayOfWeek) &&
                ct.dayOfWeek >= 0 &&
                ct.dayOfWeek <= 6 &&
                Number.isInteger(ct.hour) &&
                ct.hour >= 7 &&
                ct.hour <= 23 &&
                Number.isFinite(ct.customerVolume) &&
                ct.customerVolume >= 0;
            if (!isValid)
                throw new ApiError(
                    "Invalid payload. verify the body's params",
                    "ValidationError",
                    400,
                );
            return ct;
        });

        const customerTraffic = await this.customerTrafficRepository.create(
            pharmacyId,
            validatedData,
        );
        return customerTraffic;
    }

    async delete(pharmacyId: number, id: number): Promise<void> {
        const affectedLines = await this.customerTrafficRepository.delete(
            pharmacyId,
            id,
        );
        if (affectedLines <= 0)
            throw new ApiError("Customer Traffic not found", "NotFound", 404);
        return;
    }

    async update(
        pharmacyId: number,
        id: number,
        data: UpdateCustomerTrafficDTO,
    ): Promise<CustomerTraffic> {
        const allowedFields = ["customerVolume"];

        if (!data || typeof data !== "object") {
            throw new ApiError(
                "Request body must be an object",
                "ValidationError",
                400,
            );
        }

        const receivedFields = Object.keys(data);

        if (receivedFields.length === 0) {
            throw new ApiError("No fields to update", "ValidationError", 400);
        }

        for (const field of receivedFields) {
            if (!allowedFields.includes(field)) {
                throw new ApiError(
                    `Invalid field ${field}`,
                    "ValidationError",
                    400,
                );
            }
        }

        if (
            data.customerVolume !== undefined &&
            typeof data.customerVolume !== "number"
        )
            throw new ApiError(
                "customerVolume must be a number",
                "ValidationError",
                400,
            );

        if (
            !Number.isSafeInteger(data.customerVolume) ||
            data.customerVolume < 0
        ) {
            throw new ApiError(
                "Customer Volume must be a positive integer",
                "ValidationError",
                400,
            );
        }

        const updated = await this.customerTrafficRepository.update(
            pharmacyId,
            id,
            data,
        );
        if (!updated)
            throw new ApiError("Customer traffic not found", "NotFound", 404);

        return updated;
    }

    async findAll(pharmacyId: number): Promise<CustomerTraffic[]> {
        const customerTraffic =
            await this.customerTrafficRepository.findAll(pharmacyId);
        if (customerTraffic.length === 0)
            throw new ApiError(
                "Customer Traffic data is empty",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findById(
        pharmacyId: number,
        id: number,
    ): Promise<CustomerTraffic | null> {
        const customerTraffic = await this.customerTrafficRepository.findById(
            pharmacyId,
            id,
        );
        if (!customerTraffic)
            throw new ApiError(
                "Customer Traffic data was not fount",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findByHour(
        pharmacyId: number,
        hour: number,
    ): Promise<CustomerTraffic[]> {
        const customerTraffic = await this.customerTrafficRepository.findByHour(
            pharmacyId,
            hour,
        );
        if (customerTraffic.length === 0)
            throw new ApiError(
                "Customer Traffic data was not fount",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findBetweenDates(
        pharmacyId: number,
        startDay: startDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[]> {
        if (startDay > finalDay)
            throw new ApiError(
                "start day must be minor than final day",
                "ValidationError",
                400,
            );
        const customerTraffic =
            await this.customerTrafficRepository.findBetweenDates(
                pharmacyId,
                startDay,
                finalDay,
            );
        if (!customerTraffic || customerTraffic.length === 0)
            throw new ApiError("No data founded", "NotFound", 404);
        return customerTraffic;
    }
}
