export function buildSettingsGlobal(args) {
    const { access, adminGroup, slug } = args;
    return {
        slug,
        access: {
            read: access,
            update: access,
        },
        admin: {
            description: 'Opciones de Checkout Pro. Las credenciales (access token y secreto de webhook) se configuran por variables de entorno.',
            group: adminGroup,
        },
        fields: [
            {
                name: 'enabled',
                type: 'checkbox',
                defaultValue: true,
                label: 'Mercado Pago habilitado',
            },
            {
                type: 'row',
                fields: [
                    {
                        name: 'maxInstallments',
                        type: 'number',
                        admin: {
                            width: '50%',
                        },
                        defaultValue: 12,
                        label: 'Cuotas máximas',
                        max: 36,
                        min: 1,
                        required: true,
                    },
                    {
                        name: 'expirationMinutes',
                        type: 'number',
                        admin: {
                            width: '50%',
                        },
                        defaultValue: 30,
                        label: 'Minutos de expiración de la preferencia',
                        max: 1440,
                        min: 1,
                        required: true,
                    },
                ],
            },
            {
                name: 'statementDescriptor',
                type: 'text',
                defaultValue: 'PAYLOAD',
                label: 'Descriptor en el estado de cuenta',
                maxLength: 22,
            },
            {
                type: 'row',
                fields: [
                    {
                        name: 'autoReturn',
                        type: 'select',
                        admin: {
                            width: '50%',
                        },
                        defaultValue: 'approved',
                        label: 'Retorno automático',
                        options: [
                            { label: 'Solo pagos aprobados', value: 'approved' },
                            { label: 'Todos los pagos', value: 'all' },
                            { label: 'Desactivado', value: 'none' },
                        ],
                    },
                    {
                        name: 'binaryMode',
                        type: 'checkbox',
                        admin: {
                            description: 'Solo aprobado o rechazado. Desactívalo si quieres permitir OXXO, SPEI u otros métodos pendientes.',
                            width: '50%',
                        },
                        defaultValue: false,
                        label: 'Modo binario',
                    },
                ],
            },
            {
                name: 'notificationUrl',
                type: 'text',
                admin: {
                    description: 'Opcional. Debe ser una URL pública HTTPS, por ejemplo https://tienda.mx/api/mercadopago/webhook. Si se deja vacío se usa SERVER_URL.',
                },
                label: 'URL de notificación',
            },
            {
                name: 'paymentMethods',
                type: 'group',
                label: 'Métodos de pago',
                fields: [
                    {
                        type: 'row',
                        fields: [
                            {
                                name: 'creditCard',
                                type: 'checkbox',
                                admin: {
                                    width: '50%',
                                },
                                defaultValue: true,
                                label: 'Tarjeta de crédito',
                            },
                            {
                                name: 'debitCard',
                                type: 'checkbox',
                                admin: {
                                    width: '50%',
                                },
                                defaultValue: true,
                                label: 'Tarjeta de débito',
                            },
                        ],
                    },
                    {
                        type: 'row',
                        fields: [
                            {
                                name: 'ticket',
                                type: 'checkbox',
                                admin: {
                                    width: '33%',
                                },
                                defaultValue: true,
                                label: 'Efectivo / OXXO',
                            },
                            {
                                name: 'bankTransfer',
                                type: 'checkbox',
                                admin: {
                                    width: '33%',
                                },
                                defaultValue: true,
                                label: 'Transferencia SPEI',
                            },
                            {
                                name: 'accountMoney',
                                type: 'checkbox',
                                admin: {
                                    width: '33%',
                                },
                                defaultValue: true,
                                label: 'Saldo Mercado Pago',
                            },
                        ],
                    },
                ],
            },
        ],
        label: 'Mercado Pago',
    };
}
//# sourceMappingURL=settings.js.map