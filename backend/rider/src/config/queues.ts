export function getOrderQueue() {
    return process.env.ORDER_QUEUE ?? 'rider-order-events';
}

export function getPaymentQueue() {
    return process.env.PAYMENT_QUEUE ?? 'payment-events';
}

export function getLifecycleQueue() {
    return process.env.ORDER_EVENTS_QUEUE ?? 'order-lifecycle-events';
}
