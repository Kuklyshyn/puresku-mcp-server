# PureSKU MCP Server

Official Model Context Protocol (MCP) server for [PureSKU](https://puresku.com) — inspect WooCommerce, Shopify, and PrestaShop 9 product catalogs, find missing photos, descriptions, or alt text, and publish human-approved text updates with 90-day rollback.

- **Website:** [https://puresku.com](https://puresku.com)
- **Hosted Remote MCP URL:** `https://puresku.com/mcp`
- **Setup Guide:** [https://puresku.com/integrations/claude](https://puresku.com/integrations/claude)
- **Official MCP Registry ID:** `com.puresku/mcp`

## Available Tools

| Tool | Description |
| --- | --- |
| `list_stores` | Lists connected WooCommerce, Shopify, and PrestaShop 9 stores and their latest catalog check summary. |
| `find_incomplete_products` | Finds visible products missing a photo, description, alt text, or price, or with small main photos. Read-only. |
| `search_products` | Lists or searches products (including drafts) by name across a connected store. |
| `get_product` | Reads one product's title, descriptions, alt text, SKU, tags, gaps, and main photo for inspection. |
| `update_product_texts` | Writes approved title, descriptions, or alt text back to the store. Never modifies prices, stock, or photos. |

## Option 1: Hosted Remote MCP (Recommended for Claude)

Claude.ai and Claude Desktop support PureSKU's Streamable HTTP endpoint directly with OAuth — no local installation required:

```text
https://puresku.com/mcp
```

See step-by-step instructions at [puresku.com/integrations/claude](https://puresku.com/integrations/claude).

## Option 2: Local Stdio Bridge (`npx`)

For MCP clients that expect a local stdio command (such as Cursor, Windsurf, or custom agents):

```json
{
  "mcpServers": {
    "puresku": {
      "command": "npx",
      "args": ["-y", "puresku-mcp-server"],
      "env": {
        "PURESKU_API_TOKEN": "your-puresku-token"
      }
    }
  }
}
```

### Environment Variables

- `PURESKU_API_TOKEN` — Bearer access token for authenticating with `https://puresku.com/mcp`.
- `PURESKU_MCP_URL` — Optional endpoint override (defaults to `https://puresku.com/mcp`).

## Requirements

- Node.js 18 or newer (zero external npm dependencies).
- A free [PureSKU](https://puresku.com) account with a connected WooCommerce, Shopify, or PrestaShop 9 store.

## License

MIT © [PureSKU](https://puresku.com)
