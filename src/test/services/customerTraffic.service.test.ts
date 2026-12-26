import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CustomerTraffic } from "../../entities/CustomerTraffic.js";
import type {
    CustomerTrafficDTO,
    CustomerTrafficRepository,
    UpdateCustomerTrafficDTO,
} from "../../repositories/CustomerTrafficRepository.js";
import { CustomerTrafficService } from "../../services/customerTraffic.service.js";
import { assertApiError } from "../helpers/assertApiError.js";

const traffic = new CustomerTraffic(1, 1, 7, 8);
const otherTraffic = new CustomerTraffic(2, 1, 8, 12);
const batch: CustomerTrafficDTO[] = [
    { dayOfWeek: 1, hour: 7, customerVolume: 8 },
    { dayOfWeek: 1, hour: 8, customerVolume: 12 },
];

function createRepository(
    options: {
        traffic?: CustomerTraffic[];
        byId?: CustomerTraffic | null;
        byHour?: CustomerTraffic[];
        betweenDays?: CustomerTraffic[] | null;
        deleteResult?: number;
        updateResult?: CustomerTraffic | null;
    } = {},
) {
    const calls = {
        create: [] as Array<[number, CustomerTrafficDTO[]]>,
        delete: [] as Array<[number, number]>,
        findAll: [] as number[],
        findById: [] as Array<[number, number]>,
        findByHour: [] as Array<[number, number]>,
        findBetweenDates: [] as Array<[number, number, number]>,
        update: [] as Array<[number, number, UpdateCustomerTrafficDTO]>,
    };
    const repository: CustomerTrafficRepository = {
        async create(pharmacyId, data) {
            calls.create.push([pharmacyId, data]);
            return [traffic, otherTraffic];
        },
        async delete(pharmacyId, id) {
            calls.delete.push([pharmacyId, id]);
            return options.deleteResult ?? 1;
        },
        async findAll(pharmacyId) {
            calls.findAll.push(pharmacyId);
            return options.traffic ?? [traffic, otherTraffic];
        },
        async findById(pharmacyId, id) {
            calls.findById.push([pharmacyId, id]);
            return options.byId === undefined ? traffic : options.byId;
        },
        async findBetweenDates(pharmacyId, startDay, finalDay) {
            calls.findBetweenDates.push([pharmacyId, startDay, finalDay]);
            return options.betweenDays === undefined
                ? [traffic, otherTraffic]
                : options.betweenDays;
        },
        async findByHour(pharmacyId, hour) {
            calls.findByHour.push([pharmacyId, hour]);
            return options.byHour ?? [traffic, otherTraffic];
        },
        async update(pharmacyId, id, data) {
            calls.update.push([pharmacyId, id, data]);
            return options.updateResult === undefined
                ? new CustomerTraffic(
                      id,
                      traffic.dayOfWeek,
                      traffic.hour,
                      data.customerVolume,
                  )
                : options.updateResult;
        },
    };

    return { repository, calls };
}

describe("CustomerTrafficService", () => {
    describe("create", () => {
        it("delegates a valid batch to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            assert.deepEqual(await service.create(7, batch), [
                traffic,
                otherTraffic,
            ]);
            assert.deepEqual(calls.create, [[7, batch]]);
        });

        const invalidBatches: Array<[string, CustomerTrafficDTO[]]> = [
            [
                "a day outside the DTO range",
                [
                    {
                        dayOfWeek: 7,
                        hour: 7,
                        customerVolume: 8,
                    } as unknown as CustomerTrafficDTO,
                ],
            ],
            [
                "an hour before opening",
                [{ dayOfWeek: 1, hour: 6, customerVolume: 8 }],
            ],
            [
                "a negative customer volume",
                [{ dayOfWeek: 1, hour: 7, customerVolume: -1 }],
            ],
        ];

        for (const [description, data] of invalidBatches) {
            it(`rejects ${description} before repository insertion`, async () => {
                const { repository, calls } = createRepository();
                const service = new CustomerTrafficService(repository);

                await assertApiError(
                    service.create(7, data),
                    "ValidationError",
                    400,
                );
                assert.equal(calls.create.length, 0);
            });
        }
    });

    describe("delete", () => {
        it("delegates the traffic ID to the repository", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            await service.delete(7, 1);
            assert.deepEqual(calls.delete, [[7, 1]]);
        });

        it("throws not found when no row was deleted", async () => {
            const { repository } = createRepository({ deleteResult: 0 });
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.delete(7, 1),
                "NotFound",
                404,
                "Customer Traffic not found",
            );
        });
    });

    describe("update", () => {
        it("delegates a valid customer volume update", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            const updated = await service.update(7, 1, {
                customerVolume: 20,
            });

            assert.equal(updated.customerVolume, 20);
            assert.deepEqual(calls.update, [[7, 1, { customerVolume: 20 }]]);
        });

        it("rejects an invalid field before updating", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.update(7, 1, {
                    notExistingField: true,
                } as unknown as UpdateCustomerTrafficDTO),
                "ValidationError",
                400,
            );
            assert.deepEqual(calls.update, []);
        });

        it("rejects a non-numeric customer volume", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.update(7, 1, {
                    customerVolume: "20",
                } as unknown as UpdateCustomerTrafficDTO),
                "ValidationError",
                400,
            );
            assert.deepEqual(calls.update, []);
        });

        it("rejects a negative customer volume", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.update(7, 1, { customerVolume: -1 }),
                "ValidationError",
                400,
            );
            assert.deepEqual(calls.update, []);
        });

        it("throws not found when the traffic row does not exist", async () => {
            const { repository } = createRepository({ updateResult: null });
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.update(7, 999999, { customerVolume: 20 }),
                "NotFound",
                404,
                "Customer traffic not found",
            );
        });
    });

    describe("findAll", () => {
        it("returns all traffic rows", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            assert.deepEqual(await service.findAll(7), [traffic, otherTraffic]);
            assert.deepEqual(calls.findAll, [7]);
        });

        it("throws not found when the repository is empty", async () => {
            const { repository } = createRepository({ traffic: [] });
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.findAll(7),
                "NotFound",
                404,
                "Customer Traffic data is empty",
            );
        });
    });

    describe("findById", () => {
        it("returns the matching traffic row", async () => {
            const { repository, calls } = createRepository({ byId: traffic });
            const service = new CustomerTrafficService(repository);

            assert.equal(await service.findById(7, 1), traffic);
            assert.deepEqual(calls.findById, [[7, 1]]);
        });

        it("throws not found when the ID is missing", async () => {
            const { repository } = createRepository({ byId: null });
            const service = new CustomerTrafficService(repository);

            await assertApiError(service.findById(7, 1), "NotFound", 404);
        });
    });

    describe("findByHour", () => {
        it("returns all rows for the requested hour", async () => {
            const { repository, calls } = createRepository({
                byHour: [traffic, otherTraffic],
            });
            const service = new CustomerTrafficService(repository);

            assert.deepEqual(await service.findByHour(7, 7), [
                traffic,
                otherTraffic,
            ]);
            assert.deepEqual(calls.findByHour, [[7, 7]]);
        });

        it("throws not found when no rows match the hour", async () => {
            const { repository } = createRepository({ byHour: [] });
            const service = new CustomerTrafficService(repository);

            await assertApiError(service.findByHour(7, 7), "NotFound", 404);
        });
    });

    describe("findBetweenDates", () => {
        it("delegates a valid day range", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            assert.deepEqual(await service.findBetweenDates(7, 1, 3), [
                traffic,
                otherTraffic,
            ]);
            assert.deepEqual(calls.findBetweenDates, [[7, 1, 3]]);
        });

        it("rejects a reversed day range before querying", async () => {
            const { repository, calls } = createRepository();
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.findBetweenDates(7, 4, 2),
                "ValidationError",
                400,
            );
            assert.deepEqual(calls.findBetweenDates, []);
        });

        it("throws not found when the repository has no matching days", async () => {
            const { repository } = createRepository({ betweenDays: null });
            const service = new CustomerTrafficService(repository);

            await assertApiError(
                service.findBetweenDates(7, 1, 3),
                "NotFound",
                404,
            );
        });
    });
});
