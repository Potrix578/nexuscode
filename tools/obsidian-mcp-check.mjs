import { spawn } from 'node:child_process';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';
const bridge = fileURLToPath(new URL('./obsidian-mcp-bridge.mjs', import.meta.url));
const child = spawn(process.execPath, [bridge], { stdio: ['pipe', 'pipe', 'pipe'] });
const pending = new Map();
let sequence = 0;
child.stderr.resume();
readline.createInterface({ input: child.stdout }).on('line', line => {
  const message = JSON.parse(line);
  const handler = pending.get(message.id);
  if (handler) { pending.delete(message.id); handler(message); }
});
function call(method, params) {
  return new Promise((resolve, reject) => {
    const id = ++sequence;
    const timeout = setTimeout(() => reject(new Error('Timeout: ' + method)), 30000);
    pending.set(id, message => {
      clearTimeout(timeout);
      if (message.error) reject(new Error(message.error.message));
      else resolve(message.result);
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
}
try {
  const init = await call('initialize', { protocolVersion: '2025-03-26',
    capabilities: {}, clientInfo: { name: 'obsidian-local-check', version: '1' } });
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  const list = await call('tools/list', {});
  const root = await call('tools/call', { name: 'vault_list', arguments: {} });
  if (root.isError) throw new Error('Vault list failed');
  const search = await call('tools/call', { name: 'search_simple', arguments: { query: 'MCP-Test' } });
  console.log(JSON.stringify({ server: init.serverInfo?.name, protocol: init.protocolVersion,
    rootRead: !root.isError, rootContainsTest: JSON.stringify(root).includes('MCP-Test.md'),
    searchSucceeded: !search.isError,
    schemas: list.tools.filter(t => ['vault_write', 'vault_append', 'vault_list'].includes(t.name))
      .map(t => ({ name: t.name, schema: t.inputSchema })) }));
  if (process.argv.includes('--write-test')) {
    if (JSON.stringify(root).includes('MCP-Test.md')) throw new Error('Test note already exists');
    const created = await call('tools/call', { name: 'vault_write',
      arguments: { path: 'MCP-Test.md', content: '# MCP Test\n\nTeste de escrita via MCP.\n', ifNoneMatch: '*' } });
    if (created.isError) throw new Error('Create failed');
    const updated = await call('tools/call', { name: 'vault_append',
      arguments: { path: 'MCP-Test.md', content: '\nAtualização via MCP confirmada.\n' } });
    if (updated.isError) throw new Error('Append failed');
    const read = await call('tools/call', { name: 'vault_read', arguments: { path: 'MCP-Test.md' } });
    console.log(JSON.stringify({ created: true, updated: true, verified: !read.isError &&
      JSON.stringify(read).includes('Atualização via MCP confirmada.') }));
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally { child.kill(); }
