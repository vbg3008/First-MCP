"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const zod_1 = require("zod");
const promises_1 = __importDefault(require("node:fs/promises"));
const server = new mcp_js_1.McpServer({
    name: "test",
    version: "1.0",
    capabilities: {
        resources: {},
        tools: {},
        prompts: {},
    },
});
server.tool("create-user", "Create An new User in DB", {
    name: zod_1.z.string(),
    email: zod_1.z.string(),
    address: zod_1.z.string(),
    phone: zod_1.z.number(),
}, {
    title: "Create User", //just an title
    readOnlyHint: false, // to tell ai is it readable or not
    destructiveHint: false, // to tell ai is it destructive or not
    idempotentHint: false,
    openWorldHint: true,
}, async (params, _extra) => {
    try {
        const id = await createUser(params);
        return {
            content: [
                { type: "text", text: `Created User Successfully for id = ${id}` },
            ],
        };
    }
    catch (error) {
        return {
            content: [
                { type: "text", text: "Failed to save user" }
            ],
        };
    }
});
const createUser = async (user) => {
    const users = JSON.parse(await promises_1.default.readFile("./src/data/users.json", "utf-8"));
    const id = users.length + 1;
    users.push({ id, ...user });
    promises_1.default.writeFile("./src/data/users.json", JSON.stringify(users));
    return id;
};
async function main() {
    const transporter = new stdio_js_1.StdioServerTransport();
    await server.connect(transporter);
}
main();
