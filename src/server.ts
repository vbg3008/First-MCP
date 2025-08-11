import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { json } from "stream/consumers";
import { z } from "zod";
import fs from "node:fs/promises";
const server = new McpServer({
  name: "test",
  version: "1.0",
  capabilities: {
    resources: {},
    tools: {},
    prompts: {},
  },
});

server.tool(
  "create-user",
  "Create An new User in DB",
  {
    name: z.string(),
    email: z.string(),
    address: z.string(),
    phone: z.number(),
  },
  {
    title: "Create User", //just an title
    readOnlyHint: false, // to tell ai is it readable or not
    destructiveHint: false, // to tell ai is it destructive or not
    idempotentHint: false,
    openWorldHint: true,
  },
  async (params, _extra) => {
    try {
      const id = await createUser(params);

      return {
        content: [
          { type: "text", text: `Created User Successfully for id = ${id}` },
        ],
      };
    } catch (error) {
      return {
        content: [
          { type: "text", text: "Failed to save user" }
        ],
      };
    }
  }
);

const createUser = async (user: {
  email: string;
  name: string;
  phone: number;
  address: string;
}) => {
  const users = JSON.parse(await fs.readFile("./src/data/users.json", "utf-8"));

  const id = users.length + 1;

  users.push({ id, ...user });

  fs.writeFile("./src/data/users.json", JSON.stringify(users));

  return id;
};

async function main() {
  const transporter = new StdioServerTransport();
  await server.connect(transporter);
}
main();
