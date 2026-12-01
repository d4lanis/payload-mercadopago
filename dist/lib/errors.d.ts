export declare class MercadoPagoError extends Error {
    code: string;
    status?: number;
    cause?: unknown;
    constructor(message: string, options?: {
        code?: string;
        status?: number;
        cause?: unknown;
    });
}
export declare class MercadoPagoNotConfiguredError extends MercadoPagoError {
    constructor(message?: string);
}
export declare class MercadoPagoValidationError extends MercadoPagoError {
    constructor(message: string);
}
//# sourceMappingURL=errors.d.ts.map