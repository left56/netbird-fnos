// @vitest-environment jsdom
import { test, expect, vi } from 'vitest';
import { createApp, nextTick } from 'vue';
import { act } from 'react';
import Networks from './NetworksView.vue';
import Peers from './PeersView.vue';
vi.mock('../api', () => ({
  api: vi.fn(async path => path === '/api/networks' ? { all: [
    { id: 'a', name: 'Alpha', selected: false, overlap: true },
    { id: 'b', name: 'Beta', selected: false },
  ] } : [{ id: 'p1', name: 'Online', connected: true, direct: true }, { id: 'p2', name: 'Offline', connected: false }]),
  json: value => value,
}));
globalThis.IS_REACT_ACT_ENVIRONMENT = true;

test('Networks keyboard tabs filter the live panel and keep actions and empty state', async () => {
  const host = document.createElement('div'); document.body.appendChild(host);
  const app = createApp(Networks);
  await act(async () => { app.mount(host); await Promise.resolve(); await nextTick(); });
  let tabs = host.querySelectorAll('[role=tab]');
  expect(host.querySelector('[role=tabpanel]:not([hidden])').textContent).toContain('Beta');
  await act(async () => { tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await nextTick(); });
  let panel = host.querySelector('[role=tabpanel]:not([hidden])');
  expect(panel.id).toBe(tabs[1].getAttribute('aria-controls'));
  expect(panel.textContent).toContain('Alpha'); expect(panel.textContent).not.toContain('Beta');
  await act(async () => { [...host.querySelectorAll('button')].find(b => b.textContent.includes('全选当前')).click(); await nextTick(); });
  expect(panel.querySelector('[role=switch]').checked).toBe(true);
  expect(host.querySelector('[role=status]').textContent).toContain('待应用更改');
  expect(host.querySelector('[role=status]').textContent).toContain('全部分类');
  expect(host.querySelector('[role=status]').textContent).toContain('启用 1 · 停用 0');
  await act(async () => { tabs[0].click(); await nextTick(); });
  panel = host.querySelector('[role=tabpanel]:not([hidden])');
  expect(panel.querySelectorAll('[role=switch]')[0].checked).toBe(true);
  await act(async () => { panel.querySelectorAll('[role=switch]')[1].click(); await nextTick(); });
  expect(host.textContent).toContain('启用 2 · 停用 0');
  await act(async () => { tabs[1].click(); await nextTick(); });
  panel = host.querySelector('[role=tabpanel]:not([hidden])');
  expect(panel.querySelector('[role=switch]').checked).toBe(true);
  expect(host.textContent).toContain('启用 2 · 停用 0');
  await act(async () => { tabs[2].click(); await nextTick(); });
  panel = host.querySelector('[role=tabpanel]:not([hidden])');
  expect(panel.textContent).toContain('此分类没有 Networks');
  await act(async () => { app.unmount(); }); host.remove();
});

test('Peers select filters and retains expandable table row', async () => {
  const host = document.createElement('div'); document.body.appendChild(host);
  const app = createApp(Peers);
  await act(async () => { app.mount(host); await Promise.resolve(); await nextTick(); });
  const select = host.querySelector('select');
  expect(select.getAttribute('aria-label')).toBe('Peer 连接状态筛选');
  await act(async () => { select.value = 'online'; select.dispatchEvent(new Event('change', { bubbles: true })); await nextTick(); });
  expect(host.textContent).toContain('Online'); expect(host.textContent).not.toContain('Offline');
  await act(async () => { host.querySelector('.peer-toggle').click(); await nextTick(); });
  expect(host.querySelector('.detail td').getAttribute('colspan')).toBe('5');
  await act(async () => { app.unmount(); }); host.remove();
});
