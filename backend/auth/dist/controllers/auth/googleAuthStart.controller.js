"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.googleAuthStartHandler = googleAuthStartHandler;
const auth_helpers_1 = require("./auth.helpers");
async function googleAuthStartHandler(req, res) {
    try {
        const client = (0, auth_helpers_1.getGoogleClient)();
        const url = client.generateAuthUrl({
            access_type: 'offline',
            prompt: 'consent',
            scope: ['openid', 'email', 'profile'],
        });
        return res.redirect(url);
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
