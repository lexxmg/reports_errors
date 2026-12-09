const STORAGE_KEY = 'report_generator_state_v2';
    let currentType = 'night';
    let isRestoring = false;

    function switchTab(type) {
      currentType = type;
      document.getElementById('tab-night').classList.toggle('active', type === 'night');
      document.getElementById('tab-day').classList.toggle('active', type === 'day');
      document.getElementById('tab-timing').classList.toggle('active', type === 'timing');

      document.getElementById('night-fields').classList.toggle('hidden', type !== 'night');
      document.getElementById('day-fields').classList.toggle('hidden', type !== 'day');
      document.getElementById('timing-fields').classList.toggle('hidden', type !== 'timing');
      updatePreview();
    }

    function addPartRow(tabType, name = '', plan = '', fact = '', defect = '') {
      const containerId = tabType === 'day' ? 'parts-day-container' : 'parts-night-container';
      const container = document.getElementById(containerId);
      const row = document.createElement('div');
      row.className = 'part-row';
      row.innerHTML = `
        <input type="text" class="part-name" placeholder="16v4" oninput="updatePreview()">
        <input type="number" class="part-plan" placeholder="0" oninput="updatePreview()">
        <input type="number" class="part-fact" placeholder="0" oninput="updatePreview()">
        <input type="number" class="part-defect" placeholder="0" oninput="updatePreview()">
        <button class="btn-del" onclick="removeRow(this)">×</button>
      `;
      row.querySelector('.part-name').value = name;
      row.querySelector('.part-plan').value = plan;
      row.querySelector('.part-fact').value = fact;
      row.querySelector('.part-defect').value = defect;

      container.appendChild(row);
      if (!isRestoring) updatePreview();
    }

    function removeRow(btn) {
      const container = btn.parentElement.parentElement;
      const rows = container.querySelectorAll('.part-row');
      if (rows.length > 1) {
        btn.parentElement.remove();
        updatePreview();
      }
    }

    function addRemovedRow(name = '', qty = '') {
      const container = document.getElementById('t-removed-container');
      const row = document.createElement('div');
      row.className = 'timing-row t-removed-row';
      row.innerHTML = `
        <input type="text" class="t-rem-name text-left" placeholder="16v4" oninput="updatePreview()">
        <input type="number" class="t-rem-qty" placeholder="218" oninput="updatePreview()">
        <button class="btn-del" onclick="removeTimingRow(this, '.t-removed-row')">×</button>
      `;
      row.querySelector('.t-rem-name').value = name;
      row.querySelector('.t-rem-qty').value = qty;

      container.appendChild(row);
      if (!isRestoring) updatePreview();
    }

    function addLaunchedRow(part = '', count = '', time = '') {
      const container = document.getElementById('t-launched-container');
      const row = document.createElement('div');
      row.className = 'timing-row t-launched-row';
      row.style.gridTemplateColumns = '1.2fr 0.9fr 1fr 34px';
      row.innerHTML = `
        <input type="text" class="t-launch-part text-left" placeholder="16v4" oninput="updatePreview()">
        <input type="number" class="t-launch-count" placeholder="104" oninput="updatePreview()">
        <input type="text" class="t-launch-time" placeholder="5:00" maxlength="5" oninput="formatDurationInput(this)">
        <button class="btn-del" onclick="removeTimingRow(this, '.t-launched-row')">×</button>
      `;
      row.querySelector('.t-launch-part').value = part;
      row.querySelector('.t-launch-count').value = count;
      row.querySelector('.t-launch-time').value = time;

      container.appendChild(row);
      if (!isRestoring) updatePreview();
    }

    function removeTimingRow(btn, selector) {
      const rows = document.querySelectorAll(selector);
      if (rows.length > 1) {
        btn.parentElement.remove();
        updatePreview();
      }
    }

    function formatDurationInput(el) {
      let val = el.value.replace(/\D/g, '').slice(0, 4);
      if (val.length >= 3) {
        val = val.slice(0, -2) + ':' + val.slice(-2);
      }
      el.value = val;
      updatePreview();
    }

    function getMoscowEndTime(durationStr) {
      const match = durationStr.match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return '--:--';
      const addHours = parseInt(match[1], 10);
      const addMins = parseInt(match[2], 10);

      const now = new Date();
      const utcMs = now.getTime() + (now.getTimezoneOffset() * 60000);
      const mskTarget = new Date(utcMs + (3 * 3600000) + (addHours * 3600000) + (addMins * 3600000));

      const hh = String(mskTarget.getHours());
      const mm = String(mskTarget.getMinutes()).padStart(2, '0');
      return `${hh}:${mm}`;
    }

    function getPartsData(containerId) {
      return Array.from(document.querySelectorAll(`#${containerId} .part-row`)).map(row => ({
        name: row.querySelector('.part-name').value,
        plan: row.querySelector('.part-plan').value,
        fact: row.querySelector('.part-fact').value,
        defect: row.querySelector('.part-defect').value
      }));
    }

    function saveState() {
      if (isRestoring) return;

      const state = {
        currentType: currentType,
        sector: document.getElementById('sector').value,
        printersIn: document.getElementById('printers-in').value,
        printersOut: document.getElementById('printers-out').value,
        comment: document.getElementById('comment').value,
        nightParts: getPartsData('parts-night-container'),
        dayParts: getPartsData('parts-day-container'),
        removed: Array.from(document.querySelectorAll('.t-removed-row')).map(row => ({
          name: row.querySelector('.t-rem-name').value,
          qty: row.querySelector('.t-rem-qty').value
        })),
        launched: Array.from(document.querySelectorAll('.t-launched-row')).map(row => ({
          part: row.querySelector('.t-launch-part').value,
          count: row.querySelector('.t-launch-count').value,
          time: row.querySelector('.t-launch-time').value
        }))
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    }

    function loadState() {
      isRestoring = true;
      const raw = localStorage.getItem(STORAGE_KEY);

      if (!raw) {
        document.getElementById('sector').value = localStorage.getItem('saved_sector') || '29';
        addPartRow('night');
        addPartRow('day');
        addRemovedRow();
        addLaunchedRow();
        isRestoring = false;
        switchTab('night');
        return;
      }

      try {
        const state = JSON.parse(raw);

        document.getElementById('sector').value = state.sector ?? '29';
        document.getElementById('printers-in').value = state.printersIn ?? '';
        document.getElementById('printers-out').value = state.printersOut ?? '';
        document.getElementById('comment').value = state.comment ?? '';

        document.getElementById('parts-night-container').innerHTML = '';
        if (Array.isArray(state.nightParts) && state.nightParts.length > 0) {
          state.nightParts.forEach(p => addPartRow('night', p.name, p.plan, p.fact, p.defect));
        } else {
          addPartRow('night');
        }

        document.getElementById('parts-day-container').innerHTML = '';
        if (Array.isArray(state.dayParts) && state.dayParts.length > 0) {
          state.dayParts.forEach(p => addPartRow('day', p.name, p.plan, p.fact, p.defect));
        } else {
          addPartRow('day');
        }

        document.getElementById('t-removed-container').innerHTML = '';
        if (Array.isArray(state.removed) && state.removed.length > 0) {
          state.removed.forEach(r => addRemovedRow(r.name, r.qty));
        } else {
          addRemovedRow();
        }

        document.getElementById('t-launched-container').innerHTML = '';
        if (Array.isArray(state.launched) && state.launched.length > 0) {
          state.launched.forEach(l => addLaunchedRow(l.part, l.count, l.time));
        } else {
          addLaunchedRow();
        }

        isRestoring = false;
        switchTab(state.currentType || 'night');
      } catch (e) {
        isRestoring = false;
        addPartRow('night');
        addPartRow('day');
        addRemovedRow();
        addLaunchedRow();
        switchTab('night');
      }
    }

    function clearCurrentTab() {
      if (!confirm('Очистить поля в текущей вкладке?')) return;

      isRestoring = true;
      if (currentType === 'night') {
        document.getElementById('parts-night-container').innerHTML = '';
        addPartRow('night');
      } else if (currentType === 'day') {
        document.getElementById('parts-day-container').innerHTML = '';
        addPartRow('day');
        document.getElementById('printers-in').value = '';
        document.getElementById('printers-out').value = '';
        document.getElementById('comment').value = '';
      } else if (currentType === 'timing') {
        document.getElementById('t-removed-container').innerHTML = '';
        document.getElementById('t-launched-container').innerHTML = '';
        addRemovedRow();
        addLaunchedRow();
      }
      isRestoring = false;

      updatePreview();
    }

    function buildPartLines(containerId) {
      const rows = document.querySelectorAll(`#${containerId} .part-row`);
      let lines = [];
      let totalPlan = 0;
      let totalFact = 0;

      rows.forEach(row => {
        const name = row.querySelector('.part-name').value.trim();
        const plan = row.querySelector('.part-plan').value.trim();
        const fact = row.querySelector('.part-fact').value.trim();
        const defect = row.querySelector('.part-defect').value.trim() || '0';

        if (name || plan || fact) {
          lines.push(`${name || '?'} - ${plan || 0} / ${fact || 0} / ${defect}`);
          totalPlan += Number(plan) || 0;
          totalFact += Number(fact) || 0;
        }
      });

      return { lines, totalPlan, totalFact };
    }

    function updatePreview() {
      saveState();

      const sector = document.getElementById('sector').value.trim() || '__';
      let text = '';

      if (currentType === 'night') {
        const { lines } = buildPartLines('parts-night-container');
        text = `#отчет\n${sector} участок, с ночи (снял)\n\nДеталь-план/факт/брак\n` + lines.join('\n');
      } else if (currentType === 'timing') {
        let remLines = [];
        document.querySelectorAll('.t-removed-row').forEach(row => {
          const name = row.querySelector('.t-rem-name').value.trim();
          const qty = row.querySelector('.t-rem-qty').value.trim();
          if (name || qty) {
            remLines.push(`${name || '?'} - ${qty || 0}шт`);
          }
        });

        let launchLines = [];
        document.querySelectorAll('.t-launched-row').forEach(row => {
          const part = row.querySelector('.t-launch-part').value.trim();
          const count = row.querySelector('.t-launch-count').value.trim();
          const dur = row.querySelector('.t-launch-time').value.trim();
          if (part || count || dur) {
            const endTime = getMoscowEndTime(dur);
            const partPrefix = part ? `${part} - ` : '';
            launchLines.push(`${partPrefix}${count || 0} пр. (закончат: ${endTime})`);
          }
        });

        text = `#тайминги \n\n` +
          `уч. ${sector}\n\n` +
          `Снял:\n${remLines.length ? remLines.join('\n') : '-'}\n\n` +
          `Запущено:\n${launchLines.length ? launchLines.join('\n') : '-'}`;
      } else {
        const { lines, totalPlan, totalFact } = buildPartLines('parts-day-container');
        const percent = totalPlan > 0 ? ((totalFact / totalPlan) * 100).toFixed(2).replace('.', ',') : "0,00";
        const pIn = document.getElementById('printers-in').value.trim() || '0';
        const pOut = document.getElementById('printers-out').value.trim() || '0';
        const comment = document.getElementById('comment').value.trim() || '-';

        text = `#отчет\n${sector} участок, за весь день\nДеталь - план / факт / брак\n\n` +
          lines.join('\n') + `\nИтог: ${percent}%\n\n` +
          `Принял / Сдал\n${pIn} / ${pOut} принтеров\n\n` +
          `Коментарий: ${comment}`;
      }

      document.getElementById('preview').textContent = text;
    }

    function copyReport() {
      const text = document.getElementById('preview').textContent;
      const btn = document.getElementById('copy-btn');
      navigator.clipboard.writeText(text).then(() => {
        btn.textContent = 'Скопировано! Можно вставлять';
        btn.style.background = '#28a745';
        setTimeout(() => {
          btn.textContent = 'Скопировать отчет';
          btn.style.background = '#2481cc';
        }, 2000);
      });
    }

    // Запуск при открытии
    loadState();