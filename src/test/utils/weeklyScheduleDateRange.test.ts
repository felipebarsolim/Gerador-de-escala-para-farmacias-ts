import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
    getWeeklyScheduleDateRange,
    isValidWeeklyScheduleStartDate,
} from "../../utils/weeklyScheduleDateRange.js";

describe("weekly schedule date range", () => {
    it("rolls a week at year end into January", () => {
        const { endDate } = getWeeklyScheduleDateRange(2026, 12, 29);

        assert.equal(endDate.getUTCFullYear(), 2027);
        assert.equal(endDate.getUTCMonth() + 1, 1);
        assert.equal(endDate.getUTCDate(), 4);
    });

    it("validates leap days using the selected year", () => {
        assert.equal(isValidWeeklyScheduleStartDate(2024, 2, 29), true);
        assert.equal(isValidWeeklyScheduleStartDate(2025, 2, 29), false);
    });
});
