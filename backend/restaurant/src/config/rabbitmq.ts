import amqp from 'amqplib';

type AmqpConnection = Awaited<ReturnType<typeof amqp.connect>>;
type AmqpChannel = Awaited<ReturnType<AmqpConnection['createChannel']>>;

const RECONNECT_DELAY_MS = 5000;

let connection: AmqpConnection | undefined;
let channel: AmqpChannel | undefined;
let reconnectTimer: NodeJS.Timeout | undefined;
let connecting: Promise<void> | undefined;
const reconnectHandlers: Array<() => Promise<void> | void> = [];

function getRabbitMqUrl() {
    const rabbitMqUrl = process.env.RESTAURANT_RABBITMQ_URL ?? process.env.RABBITMQ_URL;

    if (!rabbitMqUrl) {
        throw new Error('Missing RabbitMQ configuration in environment variables');
    }

    if (
        process.env.NODE_ENV === 'production' &&
        /(^|[/:])guest(:|@)/.test(rabbitMqUrl)
    ) {
        throw new Error('RabbitMQ must use dedicated credentials in production');
    }

    return rabbitMqUrl;
}

export function onRabbitMqReconnect(handler: () => Promise<void> | void) {
    reconnectHandlers.push(handler);
}

function scheduleReconnect() {
    if (reconnectTimer) {
        return;
    }

    reconnectTimer = setTimeout(() => {
        reconnectTimer = undefined;
        void connectRabbitMq().catch(error => {
            console.error(
                'RabbitMQ reconnect failed; retrying:',
                error instanceof Error ? error.message : error
            );
            scheduleReconnect();
        });
    }, RECONNECT_DELAY_MS);
}

export async function connectRabbitMq() {
    if (connecting) {
        return connecting;
    }

    connecting = (async () => {
        const conn = await amqp.connect(getRabbitMqUrl());
        connection = conn;

        conn.on('error', error => {
            console.error('RabbitMQ connection error (restaurant service):', error);
        });

        conn.on('close', () => {
            if (connection !== conn) {
                return;
            }

            connection = undefined;
            channel = undefined;
            console.error('RabbitMQ connection closed (restaurant service); reconnecting');
            scheduleReconnect();
        });

        const newChannel = await conn.createChannel();
        newChannel.on('error', error => {
            console.error('RabbitMQ channel error (restaurant service):', error);
        });
        newChannel.on('close', () => {
            if (channel === newChannel) {
                channel = undefined;
            }
        });

        channel = newChannel;
        console.log('Connected to RabbitMQ (restaurant service)');

        for (const handler of reconnectHandlers) {
            try {
                await handler();
            } catch (error) {
                console.error(
                    'RabbitMQ consumer setup failed after connect:',
                    error instanceof Error ? error.message : error
                );
            }
        }
    })();

    try {
        await connecting;
    } finally {
        connecting = undefined;
    }
}

export const getChannel = () => channel;
