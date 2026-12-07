export interface ICustomerTraffic {
    readonly id: number;
    dayOfWeek: number;
    hour: number;
    customerVolume: number;

    hasNoError(info: CustomerTraffic): boolean;
}

export class CustomerTraffic implements ICustomerTraffic {
    constructor(
        public readonly id: number,
        public dayOfWeek: number,
        public hour: number,
        public customerVolume: number,
    ) {}

    public hasNoError(): boolean {
        const isHourOk: boolean = this.hour >= 7 && this.hour <= 23;
        const isVolumeOk: boolean = this.customerVolume >= 0;

        return isHourOk && isVolumeOk;
    }
}
