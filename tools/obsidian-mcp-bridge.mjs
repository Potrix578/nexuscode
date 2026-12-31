// Local-only stdio transport for the Obsidian Local REST API MCP endpoint.
// The plugin's own CA is trusted only for this HTTPS connection.
import fs from 'node:fs';
import path from 'node:path';
import https from 'node:https';
import readline from 'node:readline';

const registry = JSON.parse(fs.readFileSync(
  path.join(process.env.APPDATA, 'obsidian', 'obsidian.json'), 'utf8'));
const open = Object.values(registry.vaults ?? {}).filter(v => v.open);
if (open.length !== 1) throw new Error('Exactly one open Obsidian vault is required.');
const settings = JSON.parse(fs.readFileSync(path.join(open[0].path,
  '.obsidian', 'plugins', 'obsidian-local-rest-api', 'data.json'), 'utf8'));
if (!settings.apiKey || !settings.crypto?.caCert) throw new Error('Missing local plugin credentials.');
const endpoint = new URL('https://127.0.0.1:' + (settings.port || 27124) + '/mcp/');
let session;
let version;
const allowed = new Set(['vault_list', 'vault_read', 'vault_write', 'vault_append',
  'vault_patch', 'vault_get_document_map', 'search_query', 'search_simple', 'tag_list']);
const emit = message => process.stdout.write(JSON.stringify(message) + '\n');

async function forward(message) {
  const body = JSON.stringify(message);
  const headers = {
    Authorization: 'Bearer ' + settings.apiKey,
    'Content-Type': 'application/json',
    Accept: 'application/json, text/event-stream',
    'Content-Length': Buffer.byteLength(body),
    ...(session ? { 'Mcp-Session-Id': session } : {}),
    ...(version ? { 'MCP-Protocol-Version': version } : {}),
  };
  await new Promise((resolve, reject) => {
    const req = https.request(endpoint, { method: 'POST', headers,
      ca: settings.crypto.caCert, rejectUnauthorized: true }, res => {
      if (res.headers['mcp-session-id']) session = res.headers['mcp-session-id'];
      if (res.statusCode >= 400) {
        res.resume();
        reject(new Error('Obsidian HTTPS status ' + res.statusCode));
        return;
      }
      const isSse = String(res.headers['content-type']).includes('text/event-stream');
      let buffer = '';
      res.setEncoding('utf8');
      res.on('data', chunk => {
        buffer += chunk;
        if (isSse) {
          let match;
          while ((match = /\r?\n\r?\n/.exec(buffer))) {
            const event = buffer.slice(0, match.index);
            buffer = buffer.slice(match.index + match[0].length);
            const data = event.split(/\r?\n/).filter(l => l.startsWith('data:'))
              .map(l => l.slice(5).trimStart()).join('\n');
            if (data) deliver(JSON.parse(data));
          }
        }
      });
      function deliver(reply) {
        if (message.method === 'initialize' && reply.result?.protocolVersion)
          version = reply.result.protocolVersion;
        if (message.method === 'tools/list' && Array.isArray(reply.result?.tools))
          reply.result.tools = reply.result.tools.filter(tool => allowed.has(tool.name));
        emit(reply);
      }
      res.on('end', () => {
        try {
          if (!isSse && buffer.trim()) deliver(JSON.parse(buffer));
          resolve();
        } catch { reject(new Error('Invalid MCP response')); }
      });
      res.on('error', reject);
    });
    req.on('error', reject);
    req.setTimeout(120000, () => req.destroy(new Error('Request timed out')));
    req.end(body);
  });
}

// Preserve initialization ordering and avoid racing session creation.
const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
let queue = Promise.resolve();
input.on('line', line => {
  queue = queue.then(async () => {
    let message;
    try {
      message = JSON.parse(line);
      if (message.method === 'tools/call' && !allowed.has(message.params?.name))
        throw new Error('Tool is not permitted by the local bridge');
      await forward(message);
    } catch (error) {
      if (message && Object.hasOwn(message, 'id'))
        emit({ jsonrpc: '2.0', id: message.id, error: {
          code: -32000, message: 'Local Obsidian connection failed: ' + error.message } });
    }
  });
});
