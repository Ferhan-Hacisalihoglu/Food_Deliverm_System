import axios from 'axios';

export async function syncRestaurantBanStatus(
    userId: string,
    isBanned: boolean,
    authorization: string | undefined
) {
    const serviceUrl = process.env.RESTAURANT_SERVICE_URL;

    if (!serviceUrl) {
        throw new Error('RESTAURANT_SERVICE_URL is not configured');
    }

    if (!authorization?.startsWith('Bearer ')) {
        throw new Error('Admin authorization is required to update restaurant ban status');
    }

    const serviceBaseUrl = serviceUrl.replace(/\/+$/, '');
    const banUrl = serviceBaseUrl.endsWith('/api')
        ? `${serviceBaseUrl}/restaurants/internal/users/${encodeURIComponent(userId)}/ban`
        : `${serviceBaseUrl}/api/restaurants/internal/users/${encodeURIComponent(userId)}/ban`;

    await axios.patch(
        banUrl,
        { isBanned },
        {
            headers: { Authorization: authorization },
            timeout: 5_000
        }
    );
}
