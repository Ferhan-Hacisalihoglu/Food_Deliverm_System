"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getMeHandler = getMeHandler;
async function getMeHandler(req, res) {
    const authReq = req;
    const authUser = authReq.user;
    return res.json({
        user: authUser,
    });
}
