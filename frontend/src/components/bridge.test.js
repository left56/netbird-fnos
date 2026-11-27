// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { createApp, h, nextTick, ref } from 'vue';
import { act } from 'react';
import FnButton from './FnButton.vue';
import FnInput from './FnInput.vue';
import FnSwitch from './FnSwitch.vue';
import FnDialog from './FnDialog.vue';
import FnSelect from './FnSelect.vue';
import FnTable from './FnTable.vue';
import FnTabs from './FnTabs.vue';

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
let app;
afterEach(async () => { await act(async () => { app?.unmount(); }); document.body.innerHTML = ''; });

test('React tabs and select bridge state, keyboard, and Vue panel content', async () => {
  const selected = ref('a'); const active = ref('one'); const rows = ref(['first']);
  const host = document.createElement('div'); document.body.appendChild(host);
  app = createApp({ render: () => h('div', [
    h(FnSelect, { modelValue: selected.value, options: [{ value: 'a', label: 'A' }, { value: 'b', label: 'B' }], 'aria-label': 'filter', 'onUpdate:modelValue': value => { selected.value = value; } }),
    h(FnTabs, { modelValue: active.value, items: [{key: 'one', label: 'One'}, {key: 'two', label: 'Two'}], 'onUpdate:modelValue': value => { active.value = value; } }, () => h('p', active.value === 'one' ? 'first content' : 'second content')),
    h(FnTable, null, () => h('tbody', rows.value.map(row => h('tr', { key: row }, h('td', row))))),
  ]) });
  await act(async () => { app.mount(host); await nextTick(); });
  const select = host.querySelector('select');
  expect(select.getAttribute('aria-label')).toBe('filter');
  expect(select.querySelectorAll(':scope > option')).toHaveLength(2);
  expect(select.querySelector('span')).toBeNull();
  let tabs = host.querySelectorAll('[role=tab]');
  let panel = document.getElementById(tabs[0].getAttribute('aria-controls'));
  expect(panel.textContent).toContain('first content');
  expect(panel.getAttribute('aria-labelledby')).toBe(tabs[0].id);
  await act(async () => {
    select.value = 'b'; select.dispatchEvent(new Event('change', { bubbles: true }));
    tabs[0].focus(); tabs[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    rows.value.push('second'); await nextTick();
  });
  expect(selected.value).toBe('b'); expect(active.value).toBe('two');
  tabs = host.querySelectorAll('[role=tab]');
  panel = document.getElementById(tabs[1].getAttribute('aria-controls'));
  expect(tabs[1].getAttribute('aria-selected')).toBe('true');
  expect(document.activeElement).toBe(tabs[1]);
  expect(panel.hidden).toBe(false); expect(panel.textContent).toContain('second content');
  expect(panel.getAttribute('aria-labelledby')).toBe(tabs[1].id);
  expect(host.querySelector('table').textContent).toContain('second');
});

test('Vue slots and events work through real React components', async () => {
  const text = ref('initial'); const checked = ref(false); const open = ref(false); let clicks = 0;
  const host = document.createElement('div'); document.body.appendChild(host);
  app = createApp({ render: () => h('div', [
    h(FnButton, { onClick: () => { clicks++; open.value = true; } }, () => 'Open'),
    h(FnInput, { modelValue: text.value, 'onUpdate:modelValue': value => { text.value = value; } }),
    h(FnSwitch, { modelValue: checked.value, label: '选择 Network 工作网络', 'onUpdate:modelValue': value => { checked.value = value; } }),
    h(FnDialog, { open: open.value, title: 'Example', onClose: () => { open.value = false; } }, { default: () => 'Dialog content' }),
  ]) });
  await act(async () => { app.mount(host); await nextTick(); });
  expect(host.querySelector('.fn-button').textContent).toBe('Open');
  await act(async () => { host.querySelector('button').click(); await nextTick(); });
  expect(clicks).toBe(1);
  expect(document.querySelector('[role=dialog]').textContent).toContain('Dialog content');
  const input = host.querySelector('.fn-input');
  const toggle = host.querySelector('[role=switch]');
  expect(toggle.getAttribute('aria-label')).toBe('选择 Network 工作网络');
  expect(toggle.checked).toBe(false);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'changed');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    toggle.click();
    await nextTick();
  });
  expect(text.value).toBe('changed');
  expect(checked.value).toBe(true);
  expect(toggle.checked).toBe(true);
  await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); await nextTick(); });
  expect(document.querySelector('[role=dialog]')).toBeNull();
});
