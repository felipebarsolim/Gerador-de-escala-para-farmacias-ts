export interface ICustomerTraffic {
    readonly id: string;
    dayOfWeek: number;
    hour: number;
    customerVolume: number;

    hasNoError(info: CustomerTraffic): boolean;
}

export class CustomerTraffic implements ICustomerTraffic {
    constructor(
        public readonly id: string,
        public dayOfWeek: number,
        public hour: number,
        public customerVolume: number,
    ) {}

    public hasNoError(info: CustomerTraffic): boolean {
        const isHourOk: boolean = info.hour >= 7 && info.hour <= 23;
        const isVolumeOk: boolean = info.customerVolume >= 0;

        return isHourOk && isVolumeOk;
    }
}
