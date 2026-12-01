import { MERCADO_PAGO_PAYMENT_STATUSES } from '../types.js';
const STATUS_LABELS = {
    approved: 'Aprobado',
    authorized: 'Autorizado',
    cancelled: 'Cancelado',
    charged_back: 'Contracargo',
    created: 'Creado',
    in_mediation: 'En mediación',
    in_process: 'En proceso',
    pending: 'Pendiente',
    refunded: 'Reembolsado',
    rejected: 'Rechazado',
    unknown: 'Desconocido',
};
export function buildPaymentsCollection(args) {
    const { access, adminGroup, slug } = args;
    return {
        slug,
        access: {
            create: access,
            delete: access,
            read: access,
            update: access,
        },
        admin: {
            components: {
                edit: {
                    beforeDocumentControls: ['payload-mercadopago/admin#RefundButton'],
                },
            },
            defaultColumns: [
                'externalReference',
                'status',
                'transactionAmount',
                'currencyId',
                'paymentMethodId',
                'createdAt',
            ],
            description: 'Preferencias y pagos procesados con Mercado Pago. Los webhooks actualizan estos registros automáticamente.',
            group: adminGroup,
            listSearchableFields: ['externalReference', 'paymentId', 'preferenceId', 'payerEmail'],
            useAsTitle: 'externalReference',
        },
        defaultSort: '-createdAt',
        fields: [
            {
                name: 'status',
                type: 'select',
                admin: {
                    position: 'sidebar',
                },
                defaultValue: 'created',
                index: true,
                label: 'Estado',
                options: MERCADO_PAGO_PAYMENT_STATUSES.map((value) => ({
                    label: STATUS_LABELS[value] || value,
                    value,
                })),
                required: true,
            },
            {
                name: 'statusDetail',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                label: 'Detalle del estado',
            },
            {
                name: 'externalReference',
                type: 'text',
                index: true,
                label: 'Referencia externa',
                required: true,
            },
            {
                name: 'paymentId',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                index: true,
                label: 'ID de pago Mercado Pago',
                unique: true,
            },
            {
                name: 'preferenceId',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                index: true,
                label: 'ID de preferencia',
            },
            {
                name: 'paymentMethodId',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                label: 'Método de pago',
            },
            {
                name: 'paymentTypeId',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                label: 'Tipo de pago',
            },
            {
                name: 'transactionAmount',
                type: 'number',
                admin: {
                    readOnly: true,
                    step: 0.01,
                },
                label: 'Monto de la transacción',
            },
            {
                name: 'expectedAmount',
                type: 'number',
                admin: {
                    readOnly: true,
                    step: 0.01,
                },
                label: 'Monto esperado',
            },
            {
                name: 'currencyId',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                defaultValue: 'MXN',
                label: 'Moneda',
            },
            {
                name: 'netReceivedAmount',
                type: 'number',
                admin: {
                    readOnly: true,
                    step: 0.01,
                },
                label: 'Monto neto recibido',
            },
            {
                name: 'totalPaidAmount',
                type: 'number',
                admin: {
                    readOnly: true,
                    step: 0.01,
                },
                label: 'Total pagado',
            },
            {
                name: 'refundedAmount',
                type: 'number',
                admin: {
                    readOnly: true,
                    step: 0.01,
                },
                label: 'Monto reembolsado',
            },
            {
                name: 'installments',
                type: 'number',
                admin: {
                    readOnly: true,
                },
                label: 'Cuotas',
            },
            {
                name: 'amountMismatch',
                type: 'checkbox',
                admin: {
                    readOnly: true,
                },
                defaultValue: false,
                label: 'Monto no coincide',
            },
            {
                name: 'description',
                type: 'textarea',
                admin: {
                    readOnly: true,
                },
                label: 'Descripción',
            },
            {
                name: 'statementDescriptor',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                label: 'Descriptor en el estado de cuenta',
            },
            {
                name: 'initPoint',
                type: 'text',
                admin: {
                    hidden: true,
                    readOnly: true,
                },
                label: 'URL de Checkout Pro',
            },
            {
                name: 'sandboxInitPoint',
                type: 'text',
                admin: {
                    hidden: true,
                    readOnly: true,
                },
                label: 'URL de Checkout Pro sandbox',
            },
            {
                name: 'payerEmail',
                type: 'email',
                admin: {
                    readOnly: true,
                },
                label: 'Email del pagador',
            },
            {
                name: 'payerName',
                type: 'text',
                admin: {
                    readOnly: true,
                },
                label: 'Nombre del pagador',
            },
            {
                name: 'metadata',
                type: 'json',
                admin: {
                    readOnly: true,
                },
                label: 'Metadata',
            },
            {
                name: 'refunds',
                type: 'array',
                admin: {
                    readOnly: true,
                },
                fields: [
                    {
                        name: 'refundId',
                        type: 'text',
                        label: 'ID de reembolso',
                    },
                    {
                        name: 'amount',
                        type: 'number',
                        label: 'Monto',
                    },
                    {
                        name: 'status',
                        type: 'text',
                        label: 'Estado',
                    },
                    {
                        name: 'dateCreated',
                        type: 'date',
                        label: 'Fecha',
                    },
                    {
                        name: 'raw',
                        type: 'json',
                        admin: {
                            hidden: true,
                        },
                        label: 'Payload original',
                    },
                ],
                label: 'Reembolsos',
            },
            {
                name: 'lastSyncedAt',
                type: 'date',
                admin: {
                    readOnly: true,
                },
                label: 'Última sincronización',
            },
            {
                name: 'processingError',
                type: 'textarea',
                admin: {
                    readOnly: true,
                },
                label: 'Error de procesamiento',
            },
            {
                name: 'raw',
                type: 'json',
                admin: {
                    hidden: true,
                    readOnly: true,
                },
                label: 'Payload original',
            },
        ],
        labels: {
            plural: 'Pagos de Mercado Pago',
            singular: 'Pago de Mercado Pago',
        },
    };
}
//# sourceMappingURL=payments.js.map