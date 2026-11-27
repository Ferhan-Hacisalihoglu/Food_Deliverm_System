"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRolesHandler = getRolesHandler;
const role_model_1 = require("../../models/role.model");
async function getRolesHandler(req, res) {
    try {
        const roles = await role_model_1.Role.find();
        return res.status(200).json({ roles });
    }
    catch (error) {
        console.log(error);
        return res.status(500).json({ message: 'Internal server error' });
    }
}
