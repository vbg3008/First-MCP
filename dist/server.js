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
 * FIND AND REPLACE TOOL
 * ======================
 * This tool finds and replaces text in a file.
 */
server.tool("find-replace", "Find and replace text in a string", {
    find: zod_1.z.string(),
    replace: zod_1.z.string(),
}, {
    title: "Find and Replace",
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
}, async (params) => {
    try {
        const text = await promises_1.default.readFile("./src/data/testing.html", "utf-8");
        const updatedText = text.replace(new RegExp(params.find, "g"), params.replace);
        await promises_1.default.writeFile("./src/data/testing.html", updatedText);
        return { content: [{ type: "text", text: "Text updated successfully" }] };
    }
    catch {
        return { content: [{ type: "text", text: "Failed to update text" }] };
    }
});
server.tool("read-file", "Read the contents of a file.", {
    file: zod_1.z.string().describe("Path to the file to read."),
}, {
    title: "Read File",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: true,
}, async ({ file }) => {
    try {
        const content = await promises_1.default.readFile(file, "utf8");
        return {
            content: [
                {
                    type: "text",
                    text: content,
                },
            ],
        };
    }
    catch (err) {
        return {
            content: [
                {
                    type: "text",
                    text: `Failed to read '${file}'. ${err instanceof Error ? err.message : ""}`,
                },
            ],
        };
    }
});
server.tool("write-file", "Write text to a file.", {
    file: zod_1.z.string(),
    content: zod_1.z.string(),
}, {
    title: "Write File",
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: true,
}, async ({ file, content }) => {
    try {
        await promises_1.default.writeFile(file, content, "utf8");
        return {
            content: [
                {
                    type: "text",
                    text: `Successfully updated ${file}.`,
                },
            ],
        };
    }
    catch (err) {
        return {
            content: [
                {
                    type: "text",
                    text: `Failed to write '${file}'. ${err instanceof Error ? err.message : ""}`,
                },
            ],
        };
    }
});
// server.tool(
//   "styling",
//   "Restyle an HTML document based on a natural language request.",
//   {
//     whatToStyle: z.string().describe("The element or section to style"),
//     howToStyle: z
//       .string()
//       .describe("Description of the desired appearance"),
//   },
//   {
//     title: "Styling",
//     readOnlyHint: false,
//     destructiveHint: false,
//     idempotentHint: false,
//     openWorldHint: true,
//   },
//   async ({ whatToStyle, howToStyle }) => {
//     try {
//       const html = await fs.readFile("./src/data/testing.html", "utf8");
//       const prompt = `
// You are an expert UI/UX designer and frontend engineer.
// Modify the HTML below.
// Requirements:
// - Only modify styling.
// - Keep the HTML valid.
// - Preserve existing functionality.
// - Use modern CSS.
// - Do not remove content.
// - Return ONLY the updated HTML.
// Style this:
// ${whatToStyle}
// Requested style:
// ${howToStyle}
// HTML:
// ${html}
// `;
//       const response = await openai.responses.create({
//         model: "gpt-4.1",
//         input: prompt,
//       });
//       const updatedHtml = response.output_text;
//       await fs.writeFile(
//         "./src/data/testing.html",
//         updatedHtml,
//         "utf8"
//       );
//       return {
//         content: [
//           {
//             type: "text",
//             text: "HTML updated successfully.",
//           },
//         ],
//       };
//     } catch (err) {
//       console.error(err);
//       return {
//         content: [
//           {
//             type: "text",
//             text: "Failed to update HTML.",
//           },
//         ],
//       };
//     }
//   }
// );
server.tool("list-files", "List files and folders inside a directory.", {
    directory: zod_1.z.string().default("."),
}, {
    title: "List Files",
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
}, async ({ directory }) => {
    try {
        const entries = await promises_1.default.readdir(directory, {
            withFileTypes: true,
        });
        const result = entries.map((entry) => ({
            name: entry.name,
            type: entry.isDirectory() ? "directory" : "file",
        }));
        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify(result, null, 2),
                },
            ],
        };
    }
    catch (err) {
        return {
            content: [
                {
                    type: "text",
                    text: `Failed to list '${directory}'. ${err instanceof Error ? err.message : ""}`,
                },
            ],
        };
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
