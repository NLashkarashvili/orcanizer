import { beforeEach, expect, test, vi } from 'vitest';

const m = vi.hoisted(() => ({ write: vi.fn(), share: vi.fn(), on: vi.fn(), leave: vi.fn() }));
vi.mock('@capacitor/filesystem', () => ({
  Filesystem: { writeFile: m.write }, Directory: { Documents: 'DOCUMENTS', Cache: 'CACHE' }, Encoding: { UTF8: 'utf8' },
}));
vi.mock('@capacitor/share', () => ({ Share: { share: m.share } }));
vi.mock('@capacitor/app', () => ({ App: { addListener: m.on, minimizeApp: m.leave } }));
import { NATIVE, listenForBack, saveFile } from './native';

beforeEach(() => { vi.resetAllMocks(); vi.unstubAllGlobals(); });

test('the website is not the Android app', () => expect(NATIVE).toBe(false));

test('a copy goes to Documents, as it is', async () => {
  m.write.mockResolvedValue({ uri: 'file:///d' });
  expect(await saveFile('a.json', '{"name":"ორკა 🐋"}')).toBe('documents');
  expect(m.write).toHaveBeenCalledWith(expect.objectContaining({ path: 'a.json', data: '{"name":"ორკა 🐋"}', directory: 'DOCUMENTS', encoding: 'utf8' }));
  expect(m.share).not.toHaveBeenCalled();
});

test('if Documents is not allowed, the share sheet gets the copy', async () => {
  m.write.mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce({ uri: 'file:///cache/a.json' });
  expect(await saveFile('a.json', '{}')).toBe('shared');
  expect(m.share).toHaveBeenCalledWith({ files: ['file:///cache/a.json'] });
});

test('never says saved when it was not', async () => {
  m.write.mockRejectedValue(new Error('full'));
  expect(await saveFile('a.json', '{}')).toBeNull();
  m.write.mockReset().mockRejectedValueOnce(new Error('denied')).mockResolvedValueOnce({ uri: 'x' });
  m.share.mockRejectedValue(new Error('Share canceled'));
  expect(await saveFile('a.json', '{}')).toBeNull();
});

test('Back goes a step back, and from a main screen leaves the app', async () => {
  const back = vi.fn();
  vi.stubGlobal('history', { back });
  await listenForBack();
  const press = m.on.mock.calls[0][1];
  press({ canGoBack: true });
  expect(back).toHaveBeenCalledOnce(); expect(m.leave).not.toHaveBeenCalled();
  press({ canGoBack: false });
  expect(back).toHaveBeenCalledOnce(); expect(m.leave).toHaveBeenCalledOnce();
});
