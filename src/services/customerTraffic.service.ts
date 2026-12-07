import type {
    CustomerTrafficRepository,
    CustomerTrafficDTO,
    finalDayDTO,
    inicialDayDTO,
} from "../repositories/CustomerTrafficRepository.js";
import { ApiError } from "../utils/APIerror.js";
import type { CustomerTraffic } from "../entities/CustomerTraffic.js";

export class CustomerTrafficService {
    constructor(
        private readonly customerTrafficRepository: CustomerTrafficRepository,
    ) {}
    async create(data: CustomerTrafficDTO[]): Promise<CustomerTraffic[]> {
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

        const customerTraffic =
            await this.customerTrafficRepository.create(validatedData);
        return customerTraffic;
    }

    async delete(id: number): Promise<void> {
        const affectedLines = await this.customerTrafficRepository.delete(id);
        if (affectedLines <= 0)
            throw new ApiError("Customer Traffic not found", "NotFound", 404);
        return;
    }

    // async update(id: number): Promise<CustomerTraffic | null> {
    //     const customerTrafficUpdated =
    //         await this.customerTrafficRepository.update(id);
    //     if (!customerTrafficUpdated)
    //         throw new ApiError(
    //             "Customer Traffic was not found",
    //             "NotFound",
    //             404,
    //         );
    //     return customerTrafficUpdated;
    // }

    async findAll(): Promise<CustomerTraffic[]> {
        const customerTraffic = await this.customerTrafficRepository.findAll();
        if (customerTraffic.length === 0)
            throw new ApiError(
                "Customer Traffic data is empty",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findById(id: number): Promise<CustomerTraffic | null> {
        const customerTraffic =
            await this.customerTrafficRepository.findById(id);
        if (!customerTraffic)
            throw new ApiError(
                "Customer Traffic data was not fount",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findByHour(hour: number): Promise<CustomerTraffic[]> {
        const customerTraffic =
            await this.customerTrafficRepository.findByHour(hour);
        if (customerTraffic.length === 0)
            throw new ApiError(
                "Customer Traffic data was not fount",
                "NotFound",
                404,
            );
        return customerTraffic;
    }

    async findBetweenDates(
        inicialDay: inicialDayDTO,
        finalDay: finalDayDTO,
    ): Promise<CustomerTraffic[]> {
        if (inicialDay > finalDay)
            throw new ApiError(
                "Inicial day must be minor than final day",
                "ValidationError",
                400,
            );
        const customerTraffic =
            await this.customerTrafficRepository.findBetweenDates(
                inicialDay,
                finalDay,
            );
        if (!customerTraffic || customerTraffic.length === 0)
            throw new ApiError("No data founded", "NotFound", 404);
        return customerTraffic;
    }
}
