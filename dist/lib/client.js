import { MercadoPagoConfig, MerchantOrder, Payment, PaymentRefund, Preference, } from 'mercadopago';
import { assertConfigured } from './config.js';
const clientCache = new Map();
export function getSdkConfig(config) {
    assertConfigured(config);
    const token = config.accessToken;
    const cached = clientCache.get(token);
    if (cached)
        return cached;
    const sdkConfig = new MercadoPagoConfig({
        accessToken: token,
        options: {
            timeout: 15_000,
        },
    });
    clientCache.set(token, sdkConfig);
    return sdkConfig;
}
export function getClients(config) {
    const sdkConfig = getSdkConfig(config);
    return {
        config: sdkConfig,
        merchantOrder: new MerchantOrder(sdkConfig),
        payment: new Payment(sdkConfig),
        preference: new Preference(sdkConfig),
        refund: new PaymentRefund(sdkConfig),
    };
}
//# sourceMappingURL=client.js.map