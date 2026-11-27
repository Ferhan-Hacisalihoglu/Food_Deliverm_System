import { isValidObjectId } from 'mongoose';
import type { RestaurantLocation } from '../../models/restaurant.model';

export function parseLocation(value: unknown): RestaurantLocation | null {
    let locationValue = value;

    if (typeof locationValue === 'string') {
        try {
            locationValue = JSON.parse(locationValue);
        } catch {
            return null;
        }
    }

    if (typeof locationValue !== 'object' || locationValue === null || Array.isArray(locationValue)) {
        return null;
    }

    const location = locationValue as Record<string, unknown>;
    const coordinates = location.coordinates;

    if (
        location.type !== 'Point' ||
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        typeof coordinates[0] !== 'number' ||
        typeof coordinates[1] !== 'number' ||
        !Number.isFinite(coordinates[0]) ||
        !Number.isFinite(coordinates[1]) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90 ||
        (location.formattedAddress !== undefined && typeof location.formattedAddress !== 'string')
    ) {
        return null;
    }

    return {
        type: 'Point',
        coordinates: [coordinates[0], coordinates[1]],
        ...(typeof location.formattedAddress === 'string'
            ? { formattedAddress: location.formattedAddress }
            : {})
    };
}

export function parsePhoneNumber(value: unknown): number | null {
    if (typeof value === 'number') {
        return Number.isFinite(value) ? value : null;
    }

    if (typeof value !== 'string' || value.trim() === '') {
        return null;
    }

    const phoneNumber = Number(value);
    return Number.isFinite(phoneNumber) ? phoneNumber : null;
}

export function parseCoordinate(value: unknown, min: number, max: number): number | null {
    if (typeof value !== 'string' || value.trim() === '') {
        return null;
    }

    const coordinate = Number(value);

    if (!Number.isFinite(coordinate) || coordinate < min || coordinate > max) {
        return null;
    }

    return coordinate;
}

export function isValidRestaurantId(id: unknown): id is string {
    return typeof id === 'string' && isValidObjectId(id);
}
