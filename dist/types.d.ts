import type { Access, Payload, PayloadRequest } from 'payload';
export declare const MERCADO_PAGO_PAYMENT_STATUSES: readonly ["created", "pending", "in_process", "authorized", "approved", "rejected", "cancelled", "refunded", "charged_back", "in_mediation", "unknown"];
export type MercadoPagoPaymentStatus = (typeof MERCADO_PAGO_PAYMENT_STATUSES)[number];
export type MercadoPagoEnvironment = 'sandbox' | 'production';
export type MercadoPagoAutoReturn = 'approved' | 'all' | false;
export type MercadoPagoPayer = {
    name?: string;
    surname?: string;
    email?: string;
    phone?: {
        areaCode?: string;
        number?: string;
    };
    identification?: {
        type: string;
        number: string;
    };
    address?: {
        zipCode?: string;
        streetName?: string;
        streetNumber?: string;
        neighborhood?: string;
        city?: string;
        federalUnit?: string;
    };
};
export type MercadoPagoItem = {
    id?: string;
    title: string;
    description?: string;
    categoryId?: string;
    quantity: number;
    unitPrice: number;
    currencyId?: string;
    pictureUrl?: string;
};
export type MercadoPagoBackUrls = {
    success: string;
    failure: string;
    pending: string;
};
export type MercadoPagoPaymentMethods = {
    creditCard?: boolean;
    debitCard?: boolean;
    ticket?: boolean;
    bankTransfer?: boolean;
    accountMoney?: boolean;
};
export type MercadoPagoCheckoutConfig = {
    statementDescriptor?: string;
    maxInstallments: number;
    binaryMode: boolean;
    autoReturn: MercadoPagoAutoReturn;
    expirationMinutes: number;
    notificationUrl?: string;
    paymentMethods: MercadoPagoPaymentMethods;
    excludedPaymentTypes: string[];
    excludedPaymentMethods: string[];
};
export type CreatePreferenceInput = {
    externalReference: string;
    items: MercadoPagoItem[];
    payer?: MercadoPagoPayer;
    backUrls: MercadoPagoBackUrls;
    notificationUrl?: string;
    statementDescriptor?: string;
    maxInstallments?: number;
    binaryMode?: boolean;
    autoReturn?: MercadoPagoAutoReturn;
    expirationMinutes?: number;
    metadata?: Record<string, unknown>;
    paymentMethods?: MercadoPagoPaymentMethods;
    excludedPaymentTypes?: string[];
    excludedPaymentMethods?: string[];
    idempotencyKey?: string;
    expectedAmount?: number;
    currencyId?: string;
    description?: string;
};
export type MercadoPagoPreference = {
    id: string;
    init_point?: string;
    sandbox_init_point?: string;
    [key: string]: unknown;
};
export type MercadoPagoApiRefund = {
    id?: number | string;
    payment_id?: number | string;
    amount?: number;
    status?: string;
    date_created?: string;
    [key: string]: unknown;
};
export type MercadoPagoApiPayment = {
    id?: number | string;
    status?: string;
    status_detail?: string;
    payment_method_id?: string;
    payment_type_id?: string;
    transaction_amount?: number;
    transaction_amount_refunded?: number;
    net_received_amount?: number;
    total_paid_amount?: number;
    currency_id?: string;
    installments?: number;
    description?: string;
    external_reference?: string;
    date_created?: string;
    date_approved?: string;
    date_last_updated?: string;
    date_of_expiration?: string;
    payer?: {
        id?: number | string;
        email?: string;
        first_name?: string;
        last_name?: string;
        identification?: {
            type?: string;
            number?: string;
        };
        phone?: {
            area_code?: string;
            number?: string;
        };
    };
    metadata?: Record<string, unknown>;
    refunds?: MercadoPagoApiRefund[];
    [key: string]: unknown;
};
export type MercadoPagoPayment = {
    id: number | string;
    externalReference: string;
    preferenceId?: string | null;
    paymentId?: string | null;
    status: MercadoPagoPaymentStatus;
    statusDetail?: string | null;
    paymentMethodId?: string | null;
    paymentTypeId?: string | null;
    transactionAmount?: number | null;
    expectedAmount?: number | null;
    currencyId?: string | null;
    netReceivedAmount?: number | null;
    totalPaidAmount?: number | null;
    refundedAmount?: number | null;
    amountMismatch?: boolean | null;
    installments?: number | null;
    description?: string | null;
    statementDescriptor?: string | null;
    initPoint?: string | null;
    sandboxInitPoint?: string | null;
    payerEmail?: string | null;
    payerName?: string | null;
    refunds?: Array<{
        refundId: string;
        amount: number;
        status?: string;
        dateCreated?: string;
        raw?: Record<string, unknown>;
    }>;
    metadata?: Record<string, unknown> | null;
    processingError?: string | null;
    raw?: Record<string, unknown> | null;
    lastSyncedAt?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;
};
export type MercadoPagoHookArgs = {
    payload: Payload;
    req?: PayloadRequest;
    payment: MercadoPagoPayment;
    mpPayment: MercadoPagoApiPayment;
    previousStatus?: MercadoPagoPaymentStatus;
};
export type MercadoPagoHooks = {
    onPaymentCreated?: (args: MercadoPagoHookArgs) => Promise<void> | void;
    onPaymentUpdated?: (args: MercadoPagoHookArgs) => Promise<void> | void;
    onPaymentApproved?: (args: MercadoPagoHookArgs) => Promise<void> | void;
    onPaymentPending?: (args: MercadoPagoHookArgs) => Promise<void> | void;
    onPaymentRejected?: (args: MercadoPagoHookArgs) => Promise<void> | void;
    onPaymentRefunded?: (args: MercadoPagoHookArgs) => Promise<void> | void;
};
export type MercadoPagoEndpointConfig = {
    webhookPath: string;
    refundPath: string;
    syncPath: string;
    reconcilePath: string;
    statusPath: string;
};
export type MercadoPagoPluginConfig = {
    accessToken?: string;
    publicKey?: string;
    webhookSecret?: string;
    environment?: MercadoPagoEnvironment;
    enabled?: boolean;
    allowUnsignedWebhooks?: boolean;
    cronSecret?: string;
    collections?: {
        payments?: string | false;
        events?: string | false;
    };
    globals?: {
        settings?: string | false;
    };
    access?: {
        admin?: Access;
    };
    admin?: {
        group?: string;
    };
    checkout?: Partial<MercadoPagoCheckoutConfig>;
    hooks?: MercadoPagoHooks;
    endpoints?: Partial<MercadoPagoEndpointConfig>;
};
export type MercadoPagoResolvedConfig = {
    accessToken?: string;
    publicKey?: string;
    webhookSecret?: string;
    environment: MercadoPagoEnvironment;
    enabled: boolean;
    allowUnsignedWebhooks: boolean;
    cronSecret?: string;
    checkout: MercadoPagoCheckoutConfig;
    slugs: {
        payments: string;
        events: string;
        settings: string | null;
    };
    accessAdmin: Access;
    adminGroup: string;
    hooks: MercadoPagoHooks;
    endpoints: MercadoPagoEndpointConfig;
};
export type CreatePreferenceResult = {
    payment: MercadoPagoPayment;
    preference: MercadoPagoPreference;
    initPoint: string;
    sandboxInitPoint?: string;
};
export type SyncPaymentResult = {
    payment: MercadoPagoPayment;
    mpPayment: MercadoPagoApiPayment;
    previousStatus?: MercadoPagoPaymentStatus;
    statusChanged: boolean;
    amountMismatch: boolean;
};
export type RefundPaymentInput = {
    paymentId: string;
    amount?: number;
    metadata?: Record<string, unknown>;
    idempotencyKey?: string;
};
export type SearchPaymentsOptions = {
    externalReference: string;
    limit?: number;
};
//# sourceMappingURL=types.d.ts.map