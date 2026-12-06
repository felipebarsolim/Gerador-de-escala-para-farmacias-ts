export class ApiError extends Error {
    constructor(
        public readonly message: string,
        public readonly type: string = "BAD_REQUEST",
        public readonly statusCode: number = 400,
        public readonly isOperational: boolean = true,
    ) {
        super(message);

        this.name = this.constructor.name;
        this.statusCode = statusCode;
        this.type = type;
        this.isOperational = isOperational;

        Object.setPrototypeOf(this, new.target.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}
