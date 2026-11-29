import amqp from 'amqplib';

let channel: amqp.Channel;

export async function connectRabbitMq() {
    const rabbitMqUrl = process.env.RABBITMQ_URL;

    if (!rabbitMqUrl) {
        throw new Error('Missing RabbitMQ configuration in environment variables');
    }

    const connection = await amqp.connect(rabbitMqUrl);
    
    channel = await connection.createChannel();

    console.log('Connected to RabbitMQ (restaurant service)');
}

export const getChannel = () => channel;