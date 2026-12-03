import { api } from './mockApi.js';
import { createApp } from './page.js';
import { runExperiment, SAMPLE } from './experiment.js';

const $ = (sel) => document.querySelector(sel);
const ui = {
  form: $('#check-form'),
  input: $('#numbers'),
  limit: $('#limit'),
  submit: $('#submit'),
  cancel: $('#cancel'),
  list: $('#results'),
  status: $('#status'),
};

const app = createApp({ ui, api });
ui.form.addEventListener('submit', app.onSubmit);
ui.cancel.addEventListener('click', app.cancel);

$('#sample').addEventListener('click', () => {
  ui.input.value = [...SAMPLE, '12345', '<b>abc</b>', '100007', '424242', '310077'].join('\n');
  ui.input.focus();
});

// Даалгавар 5: хугацааны туршилт
const runBtn = $('#run-exp');
const expBody = $('#exp-body');
runBtn.addEventListener('click', async () => {
  runBtn.disabled = true;
  runBtn.textContent = 'Хэмжиж байна…';
  const rows = await runExperiment({ delay: 300 });
  expBody.replaceChildren(...rows.map((r) => {
    const tr = document.createElement('tr');
    const label = r.limit === 1 ? 'Дараалан (1)' : r.limit >= 5 ? `Бүгдийг зэрэг (${r.limit})` : `${r.limit}-аар`;
    [label, `${r.theory} мс`, `${r.measured} мс`, String(r.maxActive)].forEach((text) => {
      const td = document.createElement('td');
      td.textContent = text;
      tr.append(td);
    });
    return tr;
  }));
  runBtn.disabled = false;
  runBtn.textContent = 'Дахин хэмжих';
});
