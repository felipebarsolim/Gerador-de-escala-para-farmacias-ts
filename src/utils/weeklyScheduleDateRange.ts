export interface WeeklyScheduleDateRange {
    startDate: Date;
    endDate: Date;
}

export function isValidWeeklyScheduleStartDate(
    year: number,
    month: number,
    startDay: number,
): boolean {
    if (
        !Number.isInteger(year) ||
        year < 1900 ||
        year > 9999 ||
        !Number.isInteger(month) ||
        month < 1 ||
        month > 12 ||
        !Number.isInteger(startDay) ||
        startDay < 1 ||
        startDay > 31
    ) {
        return false;
    }

    const date = new Date(Date.UTC(year, month - 1, startDay));
    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === startDay
    );
}

export function getWeeklyScheduleDateRange(
    year: number,
    month: number,
    startDay: number,
): WeeklyScheduleDateRange {
    const startDate = new Date(Date.UTC(year, month - 1, startDay));
    const endDate = new Date(startDate);
    endDate.setUTCDate(endDate.getUTCDate() + 6);
    return { startDate, endDate };
}

export function weeklyScheduleDateRangesOverlap(
    first: WeeklyScheduleDateRange,
    second: WeeklyScheduleDateRange,
): boolean {
    return (
        first.startDate.getTime() <= second.endDate.getTime() &&
        first.endDate.getTime() >= second.startDate.getTime()
    );
}
