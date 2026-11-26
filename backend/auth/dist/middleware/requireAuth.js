"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const token_1 = require("../lib/token");
const user_model_1 = require("../models/user.model");
async function requireAuth(req, res, next) {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const token = authHeader.split(' ')[1];
        const payload = (0, token_1.verifyAccessToken)(token);
        const user = await user_model_1.User.findById(payload.sub);
        if (!user) {
            return res.status(401).json({ message: 'Unauthorized' });
        }
        const authReq = req;
        authReq.user = {
            id: user.id,
            email: user.email,
            role: user.role,
        };
        next();
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
;
exports.default = requireAuth;
