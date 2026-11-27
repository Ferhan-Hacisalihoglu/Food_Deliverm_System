"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const db_1 = require("./config/db");
const dotenv_1 = __importDefault(require("dotenv"));
const http_1 = __importDefault(require("http"));
const app_1 = __importDefault(require("./app"));
dotenv_1.default.config();
async function startServer() {
    await (0, db_1.connectDB)();
    const server = http_1.default.createServer(app_1.default);
    const port = process.env.PORT;
    server.listen(port, () => {
        console.log(`Auth service is now listing to port ${port}`);
    });
}
startServer().catch(error => {
    console.error(`Error while starting the server`);
    process.exit(1);
});
