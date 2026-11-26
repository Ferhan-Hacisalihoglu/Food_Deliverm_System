"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const role_controller_1 = require("../controllers/role/role.controller");
const requireAuth_1 = __importDefault(require("../middleware/requireAuth"));
const requireRole_1 = __importDefault(require("../middleware/requireRole"));
const router = (0, express_1.Router)();
router.post('/add', requireAuth_1.default, (0, requireRole_1.default)('role'), role_controller_1.addRoleHandler);
router.post('/select', requireAuth_1.default, role_controller_1.selectRoleHandler);
router.put('/update', requireAuth_1.default, (0, requireRole_1.default)('role'), role_controller_1.updateRoleHandler);
router.delete('/remove', requireAuth_1.default, (0, requireRole_1.default)('role'), role_controller_1.removeRoleHandler);
exports.default = router;
