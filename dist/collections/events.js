export function buildEventsCollection(args) {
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
            defaultColumns: ['type', 'dataId', 'processed', 'signatureValid', 'receivedAt'],
            description: 'Bitácora de webhooks recibidos de Mercado Pago. Sirve para idempotencia y diagnóstico.',
            group: adminGroup,
            listSearchableFields: ['eventId', 'dataId', 'type', 'action'],
            useAsTitle: 'eventId',
        },
        defaultSort: '-receivedAt',
        fields: [
            {
                name: 'eventId',
                type: 'text',
                index: true,
                label: 'ID de notificación',
                required: true,
                unique: true,
            },
            {
                name: 'type',
                type: 'text',
                index: true,
                label: 'Tipo',
            },
            {
                name: 'action',
                type: 'text',
                label: 'Acción',
            },
            {
                name: 'dataId',
                type: 'text',
                index: true,
                label: 'ID del recurso',
            },
            {
                name: 'liveMode',
                type: 'checkbox',
                label: 'Modo producción',
            },
            {
                name: 'signatureValid',
                type: 'checkbox',
                defaultValue: false,
                label: 'Firma válida',
            },
            {
                name: 'processed',
                type: 'checkbox',
                defaultValue: false,
                index: true,
                label: 'Procesado',
            },
            {
                name: 'attempts',
                type: 'number',
                defaultValue: 1,
                label: 'Intentos',
            },
            {
                name: 'processingError',
                type: 'textarea',
                label: 'Error de procesamiento',
            },
            {
                name: 'receivedAt',
                type: 'date',
                admin: {
                    readOnly: true,
                },
                label: 'Recibido',
            },
            {
                name: 'processedAt',
                type: 'date',
                admin: {
                    readOnly: true,
                },
                label: 'Procesado',
            },
            {
                name: 'payload',
                type: 'json',
                admin: {
                    hidden: true,
                    readOnly: true,
                },
                label: 'Payload original',
            },
        ],
        labels: {
            plural: 'Eventos de Mercado Pago',
            singular: 'Evento de Mercado Pago',
        },
    };
}
//# sourceMappingURL=events.js.map