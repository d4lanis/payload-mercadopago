import { randomUUID } from 'node:crypto';
import { calculatePreferenceTotal, resolveCurrency } from './amounts.js';
import { getClients } from './client.js';
import { assertEnabled } from './config.js';
import { MercadoPagoValidationError } from './errors.js';
function asString(value) {
    return typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined;
}
function isAbsoluteUrl(value) {
    try {
        const url = new URL(value);
        return url.protocol === 'http:' || url.protocol === 'https:';
    }
    catch {
        return false;
    }
}
export function normalizeNotificationUrl(value) {
    if (!value)
        return undefined;
    return value.startsWith('https://') ? value : undefined;
}
function mapPayer(payer) {
    if (!payer)
        return undefined;
    const mapped = {
        email: payer.email,
        identification: payer.identification
            ? {
                number: payer.identification.number,
                type: payer.identification.type,
            }
            : undefined,
        name: payer.name,
        surname: payer.surname,
    };
    if (payer.phone) {
        mapped.phone = {
            area_code: payer.phone.areaCode,
            number: payer.phone.number,
        };
    }
    if (payer.address) {
        mapped.address = {
            city: payer.address.city,
            federal_unit: payer.address.federalUnit,
            neighborhood: payer.address.neighborhood,
            street_name: payer.address.streetName,
            street_number: payer.address.streetNumber,
            zip_code: payer.address.zipCode,
        };
    }
    return mapped;
}
export function buildPreferenceBody(input, config) {
    if (!Array.isArray(input.items) || input.items.length === 0) {
        throw new MercadoPagoValidationError('A preference needs at least one item.');
    }
    const externalReference = asString(input.externalReference);
    if (!externalReference) {
        throw new MercadoPagoValidationError('externalReference is required.');
    }
    if (externalReference.length > 256) {
        throw new MercadoPagoValidationError('externalReference cannot exceed 256 characters.');
    }
    for (const [index, item] of input.items.entries()) {
        if (!asString(item.title)) {
            throw new MercadoPagoValidationError(`Item ${index + 1} needs a title.`);
        }
        if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
            throw new MercadoPagoValidationError(`Item ${index + 1} has an invalid quantity.`);
        }
        if (!Number.isFinite(item.unitPrice) || item.unitPrice < 0) {
            throw new MercadoPagoValidationError(`Item ${index + 1} has an invalid unit price.`);
        }
    }
    for (const [key, value] of Object.entries(input.backUrls)) {
        if (!isAbsoluteUrl(value)) {
            throw new MercadoPagoValidationError(`backUrls.${key} must be an absolute URL.`);
        }
    }
    const total = calculatePreferenceTotal(input.items);
    if (total <= 0) {
        throw new MercadoPagoValidationError('The preference total must be greater than zero.');
    }
    if (input.expectedAmount !== undefined && Math.abs(input.expectedAmount - total) >= 0.01) {
        throw new MercadoPagoValidationError(`The preference total (${total}) does not match the expected amount (${input.expectedAmount}).`);
    }
    const checkout = config.checkout;
    const currencyId = input.currencyId || resolveCurrency(input.items);
    const excludedTypes = new Set([
        ...checkout.excludedPaymentTypes,
        ...(input.excludedPaymentTypes || []),
    ]);
    const excludedMethods = new Set([
        ...checkout.excludedPaymentMethods,
        ...(input.excludedPaymentMethods || []),
    ]);
    const methodFlags = {
        ...checkout.paymentMethods,
        ...(input.paymentMethods || {}),
    };
    if (methodFlags.creditCard === false)
        excludedTypes.add('credit_card');
    if (methodFlags.debitCard === false)
        excludedTypes.add('debit_card');
    if (methodFlags.ticket === false)
        excludedTypes.add('ticket');
    if (methodFlags.bankTransfer === false)
        excludedTypes.add('bank_transfer');
    if (methodFlags.accountMoney === false)
        excludedTypes.add('account_money');
    const maxInstallments = Math.max(1, input.maxInstallments ?? checkout.maxInstallments);
    const expirationMinutes = Math.max(1, input.expirationMinutes ?? checkout.expirationMinutes);
    const now = new Date();
    const expiresAt = new Date(now.getTime() + expirationMinutes * 60_000);
    const body = {
        back_urls: {
            failure: input.backUrls.failure,
            pending: input.backUrls.pending,
            success: input.backUrls.success,
        },
        binary_mode: input.binaryMode ?? checkout.binaryMode,
        expiration_date_from: now.toISOString(),
        expiration_date_to: expiresAt.toISOString(),
        expires: true,
        external_reference: externalReference,
        items: input.items.map((item) => ({
            category_id: item.categoryId,
            currency_id: item.currencyId || currencyId,
            description: item.description?.slice(0, 600),
            id: item.id,
            picture_url: item.pictureUrl,
            quantity: item.quantity,
            title: item.title.slice(0, 256),
            unit_price: item.unitPrice,
        })),
        metadata: input.metadata,
        payer: mapPayer(input.payer),
        payment_methods: {
            excluded_payment_methods: [...excludedMethods].map((id) => ({ id })),
            excluded_payment_types: [...excludedTypes].map((id) => ({ id })),
            installments: maxInstallments,
        },
        statement_descriptor: (input.statementDescriptor ||
            checkout.statementDescriptor ||
            'PAYLOAD').slice(0, 22),
    };
    const notificationUrl = normalizeNotificationUrl(input.notificationUrl || checkout.notificationUrl);
    if (notificationUrl)
        body.notification_url = notificationUrl;
    const autoReturn = input.autoReturn ?? checkout.autoReturn;
    if (autoReturn && input.backUrls.success.startsWith('https://')) {
        body.auto_return = autoReturn;
    }
    return body;
}
export async function createPreference(args) {
    const { config, input, payload } = args;
    assertEnabled(config);
    const body = buildPreferenceBody(input, config);
    const total = calculatePreferenceTotal(input.items);
    const currencyId = input.currencyId || resolveCurrency(input.items);
    const idempotencyKey = input.idempotencyKey || randomUUID();
    const draft = await payload.create({
        collection: config.slugs.payments,
        data: {
            currencyId,
            description: input.description,
            expectedAmount: total,
            externalReference: input.externalReference,
            metadata: input.metadata,
            status: 'created',
            transactionAmount: total,
        },
        overrideAccess: true,
    });
    try {
        const clients = getClients(config);
        const preference = (await clients.preference.create({
            body: body,
            requestOptions: { idempotencyKey },
        }));
        if (!preference?.id) {
            throw new MercadoPagoValidationError('Mercado Pago did not return a preference id.');
        }
        const initPoint = config.environment === 'sandbox'
            ? preference.sandbox_init_point || preference.init_point
            : preference.init_point || preference.sandbox_init_point;
        if (!initPoint) {
            throw new MercadoPagoValidationError('Mercado Pago did not return an init point.');
        }
        const updated = await payload.update({
            collection: config.slugs.payments,
            id: draft.id,
            data: {
                initPoint,
                preferenceId: preference.id,
                raw: preference,
                sandboxInitPoint: preference.sandbox_init_point,
                status: 'created',
            },
            overrideAccess: true,
        });
        return {
            initPoint,
            payment: updated,
            preference,
            sandboxInitPoint: preference.sandbox_init_point,
        };
    }
    catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown Mercado Pago error.';
        try {
            await payload.update({
                collection: config.slugs.payments,
                id: draft.id,
                data: {
                    processingError: message,
                },
                overrideAccess: true,
            });
        }
        catch {
            // Keep the original error; the draft may already be gone.
        }
        throw error;
    }
}
//# sourceMappingURL=preferences.js.map