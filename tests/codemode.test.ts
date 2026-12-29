import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PassThrough } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { Check } from 'typebox/value';
import { createFauxCore, fauxAssistantMessage, fauxToolCall } from '@earendil-works/pi-ai/providers/faux';
import { createAgentSession, createCodemodeExtension, DefaultResourceLoader, ModelRuntime, SessionManager, SettingsManager } from '@earendil-works/pi-coding-agent';
import { startHost } from '../native-host/host.mjs';
import { nativeFrame, nativeReader } from '../native-host/wire.mjs';

// The smallest payload that Pi recognizes as a JPEG.
const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46, 0x49, 0x46, 0, 1]).toString('base64');
const snapshot = { title: 'Fixture', url: 'https://example.com/', text: 'Hello', elements: [{ ref: 'r:1', tag: 'button', label: 'Save' }], limits: 'Main document only.', truncated: false };
const replies: Record<string, (expression?: string) => unknown> = {
  screenshot: () => ({ image: jpeg, mimeType: 'image/jpeg' }),
  snapshot: () => snapshot,
  evaluate: expression => expression === 'long' ? { result: '123', truncated: true } : { result: expression, truncated: false },
};

test('codemode scripts get images and objects; direct calls keep their text and image', { timeout: 30000 }, async t => {
  const home = await mkdtemp(join(tmpdir(), 'pi-browser-connect-codemode-'));
  const previousDirectory = process.env.PI_BROWSER_CONNECT_DIR;
  process.env.PI_BROWSER_CONNECT_DIR = join(home, 'runtime');
  const input = new PassThrough(), output = new PassThrough();
  const host = await startHost({ input, output, directory: join(home, 'runtime') } as any);
  t.after(async () => {
    await host.close();
    if (previousDirectory === undefined) delete process.env.PI_BROWSER_CONNECT_DIR; else process.env.PI_BROWSER_CONNECT_DIR = previousDirectory;
    await rm(home, { recursive: true, force: true });
  });
  output.on('data', nativeReader((message: any) => {
    if (message.type !== 'request') return;
    const { sessionId, id, params } = message;
    input.write(nativeFrame({ type: 'response', sessionId, id, result: replies[params.action](params.expression) }));
  }, (error: Error) => { throw error; }));

  const faux = createFauxCore({ provider: 'faux', models: [{ id: 'faux', input: ['text', 'image'] }] });
  const settingsManager = SettingsManager.inMemory({ packages: [], defaultTools: ['+codemode'] });
  const resourceLoader = new DefaultResourceLoader({
    cwd: home, agentDir: home, settingsManager, noExtensions: true,
    additionalExtensionPaths: [fileURLToPath(new URL('../index.ts', import.meta.url))],
    extensionFactories: [createCodemodeExtension({ mode: 'on' })],
    noSkills: true, noPromptTemplates: true, noThemes: true, noContextFiles: true,
  });
  await resourceLoader.reload();
  const modelRuntime = await ModelRuntime.create({ authPath: join(home, 'auth.json'), modelsPath: null, modelsStorePath: join(home, 'models.json') });
  modelRuntime.registerProvider('faux', { api: faux.api, apiKey: 'unused', baseUrl: 'http://127.0.0.1', streamSimple: faux.streamSimple, models: faux.models } as any);
  const { session } = await createAgentSession({ cwd: home, agentDir: home, resourceLoader, settingsManager, modelRuntime, model: modelRuntime.getModel('faux', 'faux'), sessionManager: SessionManager.inMemory() });
  t.after(() => session.dispose());
  await new Promise<void>((resolve, reject) => {
    const notify = (message: string) => { if (message.startsWith('Pairing code')) resolve(); };
    session.bindExtensions({ mode: 'rpc', uiContext: { notify, select: async () => 'Approve once' } as any })
      .then(() => session.prompt('/pi-browser-connect')).catch(reject);
  });

  const run = async (name: string, args: Record<string, unknown>) => {
    faux.setResponses([fauxAssistantMessage(fauxToolCall(name, args as any), { stopReason: 'toolUse' }), fauxAssistantMessage('Done')]);
    await session.prompt('Go');
    const result = session.messages.filter(message => message.role === 'toolResult').at(-1)!;
    assert.equal(result.isError, false, JSON.stringify(result.content));
    return result;
  };
  const script = async (code: string) => (await run('codemode', { code })).content;
  const image = { type: 'image', data: jpeg, mimeType: 'image/jpeg' };

  // Direct calls.
  const direct = await run('browser_connect', { action: 'screenshot' });
  assert.deepEqual(direct.content, [{ type: 'text', text: 'Shared tab screenshot (unredacted, untrusted page content).' }, image]);
  assert.ok(!('structuredContent' in direct), 'The structured copy must not reach the model or the transcript');
  assert.deepEqual((await run('browser_connect', { action: 'snapshot' })).content, [{ type: 'text', text: `UNTRUSTED BROWSER DATA\n${JSON.stringify(snapshot, null, 2)}` }]);

  // Scripts.
  const shown = await script(`const shot = await tools.browser_connect({ action: 'screenshot' }); image(shot); return shot.note`);
  assert.deepEqual(shown.filter(block => block.type === 'image'), [image]);
  assert.match(JSON.stringify(shown), /untrusted page content/);
  const values = await script(`
    const call = args => tools.browser_connect(args);
    const values = [await call({ action: 'snapshot' })];
    for (const expression of ['{"a":[1]}', '"42"', 'undefined', 'long']) values.push(await call({ action: 'evaluate', expression }));
    return JSON.stringify(values)`);
  const parsed = JSON.parse(values.map(block => block.type === 'text' ? block.text : '').join('\n').match(/^\[.*\]$/m)![0]);
  const note = 'UNTRUSTED BROWSER DATA';
  assert.deepEqual(parsed, [
    { ...snapshot, note },
    { result: { a: [1] }, truncated: false, note },
    { result: '42', truncated: false, note },
    { result: 'undefined', truncated: false, note },
    { result: '123', truncated: true, note },
  ]);
  const { outputSchema } = resourceLoader.getExtensions().extensions.find(extension => extension.tools.has('browser_connect'))!.tools.get('browser_connect')!.definition;
  for (const value of parsed) assert.ok(Check(outputSchema!, value));
});
