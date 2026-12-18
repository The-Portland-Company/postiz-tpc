// Shared client helper for calling our MCP tools through the backend proxy.
// The proxy (POST /tpc/mcp) forwards a JSON-RPC 2.0 body to the external MCP
// Worker with a server-side token, so the frontend never sees any token.

export interface McpTextContent {
  type: string;
  text?: string;
}

export interface McpResponse {
  result?: {
    content?: McpTextContent[];
    [key: string]: any;
  };
  error?: {
    message?: string;
    [key: string]: any;
  };
}

// The useFetch hook returns this shape of function.
type FetchFn = (url: string, options?: RequestInit) => Promise<Response>;

let requestId = 0;

/**
 * Call a single MCP tool through the backend proxy.
 *
 * Posts a stateless JSON-RPC 2.0 `tools/call` request to `/tpc/mcp`, then
 * unwraps `result.content[0].text` (parsed as JSON when it parses, else the
 * raw string). Throws an Error carrying the upstream message on `error`, or
 * when the proxy/transport itself fails.
 */
export async function mcpCall<T = any>(
  fetch: FetchFn,
  name: string,
  args: Record<string, any> = {}
): Promise<T> {
  const rpc = {
    jsonrpc: '2.0',
    id: ++requestId,
    method: 'tools/call',
    params: { name, arguments: args },
  };

  let res: Response;
  try {
    res = await fetch('/tpc/mcp', {
      method: 'POST',
      body: JSON.stringify(rpc),
    });
  } catch (err) {
    throw new Error(
      err instanceof Error ? err.message : 'Could not reach the MCP proxy.'
    );
  }

  let json: McpResponse;
  try {
    json = (await res.json()) as McpResponse;
  } catch {
    throw new Error(`MCP request failed (${res.status}).`);
  }

  if (json?.error) {
    throw new Error(json.error.message || 'The MCP tool returned an error.');
  }

  if (!res.ok) {
    throw new Error(`MCP request failed (${res.status}).`);
  }

  const text = json?.result?.content?.[0]?.text;
  if (typeof text !== 'string') {
    // Some tools may return a structured result without text content.
    return (json?.result ?? null) as T;
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    return text as unknown as T;
  }
}
