"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Import required libraries
const mcp_js_1 = require("@modelcontextprotocol/sdk/server/mcp.js"); // MCP server framework
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js"); // Communication transport
const zod_1 = require("zod"); // Schema validation library
const promises_1 = __importDefault(require("node:fs/promises")); // File system module for async read/write
// Create the MCP server instance
const server = new mcp_js_1.McpServer({
    name: "test", // Name of the server
    version: "1.0", // Version number
    capabilities: {
        resources: {}, // Resources your server can provide
        tools: {}, // Tools (commands) your server can run
        prompts: {}, // Prompt templates your server can use
    },
});
/**
 * ======================
 * CREATE USER TOOL
 * ======================
 * This tool accepts user details and stores them in a JSON file.
 */
server.tool("create-user", // Tool name (used by the AI to call this action)
"Create a new User in DB", // Description of what the tool does
{
    // zod schema to validate incoming parameters
    name: zod_1.z.string(),
    email: zod_1.z.string(),
    address: zod_1.z.string(),
    phone: zod_1.z.number(),
}, {
    // Tool metadata (helps AI understand how/when to use it)
    title: "Create User",
    readOnlyHint: false, // This tool changes data
    destructiveHint: false, // It does not delete data
    idempotentHint: false, // Running it twice would create duplicates
    openWorldHint: true,
}, async (params) => {
    try {
        const id = await createUser(params); // Save new user
        return {
            content: [{ type: "text", text: `Created User Successfully for id = ${id}` }],
        };
    }
    catch {
        return {
            content: [{ type: "text", text: "Failed to save user" }],
        };
    }
});
/**
 * ======================
 * GET USERS TOOL
 * ======================
 * This tool retrieves all users from the database (JSON file).
 */
server.tool("get-users", "Retrieve all users from DB", {}, // No input needed
{
    title: "Get Users",
    readOnlyHint: true, // This tool does NOT change data
    destructiveHint: false,
    idempotentHint: true, // Running it multiple times gives same result
    openWorldHint: false,
}, async () => {
    try {
        const users = await getUsers();
        return {
            content: [
                {
                    type: "text",
                    text: users.length
                        ? JSON.stringify(users, null, 2) // Pretty-print users
                        : "No users found",
                },
            ],
        };
    }
    catch {
        return { content: [{ type: "text", text: "Failed to retrieve users" }] };
    }
});
/**
 * ======================
 * UPDATE USER TOOL
 * ======================
 * This tool updates an existing user's information by ID.
 */
server.tool("update-user", "Update an existing User in DB", {
    id: zod_1.z.number(), // ID is required
    name: zod_1.z.string().optional(), // Other fields are optional
    email: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    phone: zod_1.z.number().optional(),
}, {
    title: "Update User",
    readOnlyHint: false, // This changes data
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
}, async (params) => {
    try {
        const updated = await updateUser(params);
        if (!updated) {
            return { content: [{ type: "text", text: "User not found" }] };
        }
        return { content: [{ type: "text", text: `User ${params.id} updated successfully` }] };
    }
    catch {
        return { content: [{ type: "text", text: "Failed to update user" }] };
    }
});
/**
 * ======================
 * DELETE USER TOOL
 * ======================
 * This tool deletes a user from the database by ID.
 */
server.tool("delete-user", "Delete an existing User from DB", {
    id: zod_1.z.number(),
}, {
    title: "Delete User",
    readOnlyHint: false, // Changes data
    destructiveHint: true, // Deletes data permanently
    idempotentHint: false,
    openWorldHint: false,
}, async (params) => {
    try {
        const deleted = await deleteUser(params.id);
        if (!deleted) {
            return { content: [{ type: "text", text: "User not found" }] };
        }
        return { content: [{ type: "text", text: `User ${params.id} deleted successfully` }] };
    }
    catch {
        return { content: [{ type: "text", text: "Failed to delete user" }] };
    }
});
/**
 * ======================
 * DATABASE FUNCTIONS
 * ======================
 * These functions handle reading/writing user data
 * from/to the JSON file on disk.
 */
// Create a new user and return their ID
const createUser = async (user) => {
    const users = JSON.parse(await promises_1.default.readFile("./src/data/users.json", "utf-8"));
    const id = users.length + 1; // Simple auto-increment ID
    users.push({ id, ...user });
    await promises_1.default.writeFile("./src/data/users.json", JSON.stringify(users, null, 2));
    return id;
};
// Get all users from the file
const getUsers = async () => {
    return JSON.parse(await promises_1.default.readFile("./src/data/users.json", "utf-8"));
};
// Update a user's details
const updateUser = async (updates) => {
    const users = JSON.parse(await promises_1.default.readFile("./src/data/users.json", "utf-8"));
    const index = users.findIndex((u) => u.id === updates.id);
    if (index === -1)
        return false; // User not found
    users[index] = { ...users[index], ...updates }; // Merge updates
    await promises_1.default.writeFile("./src/data/users.json", JSON.stringify(users, null, 2));
    return true;
};
// Delete a user by ID
const deleteUser = async (id) => {
    const users = JSON.parse(await promises_1.default.readFile("./src/data/users.json", "utf-8"));
    const filtered = users.filter((u) => u.id !== id);
    if (filtered.length === users.length)
        return false; // No user deleted
    await promises_1.default.writeFile("./src/data/users.json", JSON.stringify(filtered, null, 2));
    return true;
};
/**
 * ======================
 * START THE SERVER
 * ======================
 * This sets up communication over stdio so other apps
 * can talk to this MCP server.
 */
async function main() {
    const transporter = new stdio_js_1.StdioServerTransport();
    await server.connect(transporter);
}
main();
