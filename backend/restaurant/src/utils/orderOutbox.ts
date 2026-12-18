import { randomUUID } from 'crypto';
import { ClientSession } from 'mongoose';
import OrderOutbox from '../models/orderOutbox.model';

export async function createOrderOutboxEvent(
    session: ClientSession,
    type: string,
    data: Record<string, unknown>
) {
    await OrderOutbox.create(
        [{
            eventId: randomUUID(),
            type,
            destination: 'lifecycle',
            data
        }],
        { session }
    );
}
