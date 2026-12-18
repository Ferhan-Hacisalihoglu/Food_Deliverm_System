import amqp from 'amqplib';

export const MAX_MESSAGE_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

export type QueueMessage = amqp.Message;

function getRetryCount(message: QueueMessage) {
    const raw = message.properties?.headers?.['x-retry-count'] as unknown;
    const parsed = Number(raw);

    return Number.isInteger(parsed) && parsed > 0 ? parsed : 0;
}

export async function assertQueueWithRetry(channel: amqp.Channel, queue: string) {
    const retryQueue = `${queue}.retry`;
    const deadLetterQueue = `${queue}.dlq`;

    await channel.assertQueue(queue, { durable: true });
    await channel.assertQueue(retryQueue, {
        durable: true,
        arguments: {
            'x-message-ttl': RETRY_DELAY_MS,
            'x-dead-letter-exchange': '',
            'x-dead-letter-routing-key': queue
        }
    });
    await channel.assertQueue(deadLetterQueue, { durable: true });
}

export async function sendToDeadLetterQueue(
    channel: amqp.Channel,
    queue: string,
    message: QueueMessage
) {
    channel.sendToQueue(`${queue}.dlq`, message.content, {
        persistent: true,
        headers: message.properties?.headers
    });
    channel.ack(message);
}

export async function retryOrDeadLetter(
    channel: amqp.Channel,
    queue: string,
    message: QueueMessage,
    error: unknown
) {
    const retries = getRetryCount(message);

    if (retries >= MAX_MESSAGE_RETRIES) {
        console.error(
            `Message for ${queue} exceeded ${MAX_MESSAGE_RETRIES} retries; sending to DLQ:`,
            error
        );
        await sendToDeadLetterQueue(channel, queue, message);
        return;
    }

    const retryQueue = `${queue}.retry`;
    const headers = {
        ...(message.properties?.headers ?? {}),
        'x-retry-count': retries + 1
    };

    try {
        const sent = channel.sendToQueue(retryQueue, message.content, {
            persistent: true,
            headers
        });

        if (!sent) {
            await new Promise<void>((resolve, reject) => {
                const timeout = setTimeout(
                    () => reject(new Error('RabbitMQ backpressure timeout')),
                    10_000
                );

                channel.once('drain', () => {
                    clearTimeout(timeout);
                    resolve();
                });
            });
        }

        channel.ack(message);
    } catch (sendError) {
        console.error(`Failed to publish retry for ${queue}; requeueing:`, sendError);
        channel.nack(message, false, true);
    }
}
