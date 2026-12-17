import amqp from 'amqplib';

let channel: amqp.ConfirmChannel;

export async function connectRabbitMq() {
    const rabbitMqUrl = process.env.RABBITMQ_URL;

    if (!rabbitMqUrl) {
        throw new Error('Missing RabbitMQ configuration in environment variables');
    }

    const connection = await amqp.connect(rabbitMqUrl);
    
    channel = await connection.createConfirmChannel();

    console.log('Connected to RabbitMQ (rider service)');
}

export const getChannel = () => channel;