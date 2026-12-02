(function () {
  const state = {
    bootstrap: null,
    visibleRooms: [],
    selectedRooms: [],
    selectedServices: [],
    activeBookings: [],
    servicesCategories: [],
    billingRows: [
      { Department: '', Activity: '', Percentage: '100%', deptValid: null, actValid: true }
    ],
    eventWillHave: [],
    attachments: [],
    activeModalRoom: null,
    activeModalService: null,
    categoryMeta: {},
    categoryCustomValues: {}
  };

  const HOURS_LABELS = [
    '12 AM', '1', '2', '3', '4', '5', '6', '7 AM', '8', '9', '10', '11',
    '12 PM', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'
  ];

  function generateTimeOptions() {
    const opts = [];
    for (let h = 0; h < 24; h++) {
      for (const m of [0, 30]) {
        const period = h < 12 ? 'AM' : 'PM';
        const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h;
        const displayM = m === 0 ? '00' : '30';
        opts.push(`${displayH}:${displayM} ${period}`);
      }
    }
    return opts;
  }

  function parseTimeToMinutes(str) {
    if (!str) return 0;
    const ampm = str.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
    if (ampm) {
      let h = parseInt(ampm[1], 10);
      const m = parseInt(ampm[2], 10);
      const p = ampm[3].toUpperCase();
      if (p === 'PM' && h !== 12) h += 12;
      if (p === 'AM' && h === 12) h = 0;
      return h * 60 + m;
    }
    const hhmm = str.trim().match(/^(\d{1,2}):(\d{2})$/);
    if (hhmm) {
      return parseInt(hhmm[1], 10) * 60 + parseInt(hhmm[2], 10);
    }
    return 0;
  }

  function showAlert(msg, type = 'error') {
    const area = document.getElementById('global-alert-area');
    if (!msg) {
      area.innerHTML = '';
      return;
    }
    area.innerHTML = `<div class="alert-banner ${type}">${msg}</div>`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

async function switchStep(stepNum) {
    showAlert('');
    document.querySelectorAll('.ems-step').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.step) === stepNum);
    });
    document.querySelectorAll('.ems-pane').forEach((pane) => {
      pane.classList.remove('active');
    });
    document.getElementById(`pane-${stepNum}`).classList.add('active');

    if (stepNum === 2) {
      await loadServicesForBooking();
    }
  }

  function updateCartUI() {
    const total = state.selectedRooms.length + state.selectedServices.length;
    document.getElementById('cart-count').textContent = total;

    const cartContent = document.getElementById('my-cart-content');
    if (total === 0) {
      cartContent.innerHTML = 'No rooms or services selected yet.';
    } else {
      const roomLines = state.selectedRooms
        .map((r) => `<li><strong>Room:</strong> ${r.description} (${r.building}) — ${r.date} ${r.startTime}–${r.endTime} | Attendance: ${r.attendance} | Setup: ${r.setupType}</li>`)
        .join('');
      const svcLines = state.selectedServices
        .map((s) => `<li><strong>${s.categoryTitle}:</strong> ${s.name} (Qty: ${s.quantity})${s.instructions ? ` — <em>${s.instructions}</em>` : ''}</li>`)
        .join('');
      cartContent.innerHTML = `<ul style="margin:4px 0; padding-left:18px;">${roomLines}${svcLines}</ul>`;
    }

    // Pane 1 Selected Rooms table
    const p1Box = document.getElementById('pane1-selected-rooms-box');
    const p1Body = document.getElementById('selected-rooms-tbody');
    document.getElementById('selected-rooms-count').textContent = state.selectedRooms.length;
    if (state.selectedRooms.length === 0) {
      p1Box.style.display = 'none';
    } else {
      p1Box.style.display = 'block';
      p1Body.innerHTML = state.selectedRooms
        .map(
          (r, idx) => `
          <tr>
            <td>${r.building}</td>
            <td><strong>${r.description}</strong></td>
            <td>${r.date} (${r.startTime} – ${r.endTime})</td>
            <td>${r.attendance}</td>
            <td>${r.setupType}</td>
            <td><button type="button" class="btn-ems-secondary" style="padding:2px 8px;" onclick="window.__removeRoom(${idx})">Remove</button></td>
          </tr>`
        )
        .join('');
    }

    // Pane 2 Selected Services table
    const p2Box = document.getElementById('pane2-selected-services-box');
    const p2Body = document.getElementById('selected-services-tbody');
    document.getElementById('selected-services-count').textContent = state.selectedServices.length;
    if (state.selectedServices.length === 0) {
      p2Box.style.display = 'none';
    } else {
      p2Box.style.display = 'block';
      p2Body.innerHTML = state.selectedServices
        .map(
          (s, idx) => `
          <tr>
            <td>${s.categoryTitle}</td>
            <td><strong>${s.name}</strong></td>
            <td>${s.quantity}</td>
            <td>${s.instructions || '—'}</td>
            <td>
              <button type="button" class="btn-ems-secondary" style="padding:2px 8px;" onclick="window.__editService(${idx})">Edit</button>
              <button type="button" class="btn-ems-secondary" style="padding:2px 8px;" onclick="window.__removeService(${idx})">Remove</button>
            </td>
          </tr>`
        )
        .join('');
    }
  }

  window.__removeRoom = function (idx) {
    state.selectedRooms.splice(idx, 1);
    updateCartUI();
    renderBookGrid();
  };

  window.__removeService = function (idx) {
    state.selectedServices.splice(idx, 1);
    updateCartUI();
    renderServicesPane();
  };

  window.__editService = function (idx) {
    const item = state.selectedServices[idx];
    if (item) {
      openServiceItemModal(item.categoryId, item.categoryTitle, {
        id: item.itemId,
        name: item.name,
        notice: item.notice || ''
      });
    }
  };

  // =========================================================================
  // PANE 1: SCHEDULE GRID & ROOM SELECTION
  // =========================================================================
  async function loadAvailability() {
    const buildingCode = document.getElementById('filter-building').value;
    const search = document.getElementById('filter-room-search').value;
    const minCapacity = document.getElementById('filter-capacity').value;
    const startTime = document.getElementById('filter-start-time').value;
    const endTime = document.getElementById('filter-end-time').value;

    const resp = await fetch('/ServerApi.aspx/GetAvailabilityList', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ buildingCode, search, minCapacity, startTime, endTime })
    });
    const data = await resp.json();
    state.visibleRooms = data.d.Rooms || [];
    document.getElementById('visible-room-count').textContent = state.visibleRooms.length;
    renderBookGrid();
  }

  function renderBookGrid() {
    const tbody = document.getElementById('bookgrid-tbody');
    const startTime = document.getElementById('filter-start-time').value;
    const endTime = document.getElementById('filter-end-time').value;
    const startMins = parseTimeToMinutes(startTime);
    const endMins = Math.max(startMins + 15, parseTimeToMinutes(endTime));
    const leftPct = (startMins / 1440) * 100;
    const rightPct = (endMins / 1440) * 100;

    const hourHeadersHtml = HOURS_LABELS.map((h) => `<th class="bookgrid-col-hour">${h}</th>`).join('');
    let currentBuilding = null;
    const rowsHtml = [];

    for (const room of state.visibleRooms) {
      if (room.building !== currentBuilding) {
        currentBuilding = room.building;
        rowsHtml.push(`
          <tr class="bookgrid-building-row">
            <td class="bookgrid-col-room" title="${room.building} (ET)">${room.building} (ET)</td>
            <td class="bookgrid-col-cap">Cap</td>
            ${hourHeadersHtml}
          </tr>
        `);
      }

      const inCart = state.selectedRooms.some((sr) => sr.id === room.id);
      const closedHtml = (room.closedHours || [])
        .map((c) => {
          const cs = (parseTimeToMinutes(c.start) / 1440) * 100;
          const ce = (parseTimeToMinutes(c.end) / 1440) * 100;
          return `<div class="timeline-closed-block" style="left:${cs}%; width:${ce - cs}%;">Closed</div>`;
        })
        .join('');

      const privateHtml = (room.privateBlocks || [])
        .map((p) => {
          const ps = (parseTimeToMinutes(p.start) / 1440) * 100;
          const pe = (parseTimeToMinutes(p.end) / 1440) * 100;
          return `<div class="timeline-private-block" style="left:${ps}%; width:${Math.max(1.5, pe - ps)}%;" title="${p.label} (${p.start}–${p.end})">${p.label}</div>`;
        })
        .join('');

      const addBtnHtml = room.isAvailableInWindow
        ? `<button type="button" class="btn-room-add" data-room-id="${room.id}" title="Add ${room.description}">+</button>`
        : `<span class="btn-room-add-placeholder"></span>`;

      rowsHtml.push(`
        <tr class="bookgrid-room-row ${inCart ? 'in-cart' : ''}">
          <td>
            <div class="bookgrid-room-cell" title="${room.description} [${room.code}]">
              ${addBtnHtml}
              <span class="room-label-link ${room.isAvailableInWindow ? '' : 'unavailable'}" data-room-id="${room.id}">${room.description}</span>
            </div>
          </td>
          <td class="bookgrid-cap-cell">${room.capacity}</td>
          <td colspan="24" class="bookgrid-timeline-cell">
            ${closedHtml}
            ${privateHtml}
            <div class="timeline-window-line" style="left:${leftPct}%;"></div>
            <div class="timeline-window-line" style="left:${rightPct}%;"></div>
          </td>
        </tr>
      `);
    }

    tbody.innerHTML = rowsHtml.join('');

    tbody.querySelectorAll('.btn-room-add, .room-label-link:not(.unavailable)').forEach((el) => {
      el.addEventListener('click', () => {
        const roomId = Number(el.dataset.roomId);
        const room = state.visibleRooms.find((r) => r.id === roomId);
        if (room) openAddRoomModal(room);
      });
    });
  }

  function openAddRoomModal(room) {
    state.activeModalRoom = room;
    document.getElementById('modal-room-name').textContent = `${room.description} (${room.building})`;
    const minCap = Number(document.getElementById('filter-capacity').value) || 0;
    document.getElementById('modal-room-attendance').value = minCap > 0 ? minCap : 10;
    document.getElementById('modal-room-setup').value = '(No Preference)';
    document.getElementById('modal-add-room').classList.add('open');
  }

  // =========================================================================
  // PANE 2: SERVICES MENU (6 CATEGORIES, 18 SUBCATEGORIES, 82 ITEMS)
  // =========================================================================
  const SETUP_TYPE_IDS = {
    '(No Preference)': 10,
    'Banquet': 11,
    'Classroom': 12,
    'Conference': 13,
    'Hollow Square': 14,
    'Lecture / Theater': 15,
    'Reception': 16,
    'U-Shape': 17
  };

  function normalizeIsoDate(dateStr) {
    if (!dateStr) return new Date().toISOString().slice(0, 10);
    const trimmed = dateStr.trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    const slash = trimmed.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (slash) {
      return `${slash[3]}-${slash[1].padStart(2, '0')}-${slash[2].padStart(2, '0')}`;
    }
    return trimmed.slice(0, 10);
  }

  function formatEmsDateTimes(dateStr, timeStr) {
    const isoDate = normalizeIsoDate(dateStr);
    const [y, m, d] = isoDate.split('-').map(Number);
    const totalMins = parseTimeToMinutes(timeStr);
    const hh = Math.floor(totalMins / 60);
    const mm = totalMins % 60;

    const pad = (n) => String(n).padStart(2, '0');
    const localStamp = `${isoDate} ${pad(hh)}:${pad(mm)}:00`;

    const probeUtc = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    const tzPart = new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/New_York',
      timeZoneName: 'shortOffset'
    })
      .formatToParts(probeUtc)
      .find((p) => p.type === 'timeZoneName')?.value || 'GMT-5';
    const offsetHours = Number((tzPart.match(/GMT([+-]\d+)/) || [, '-5'])[1]);

    const gmtDateObj = new Date(Date.UTC(y, m - 1, d, hh - offsetHours, mm, 0));
    const gmtStamp =
      `${gmtDateObj.getUTCFullYear()}-${pad(gmtDateObj.getUTCMonth() + 1)}-${pad(gmtDateObj.getUTCDate())} ` +
      `${pad(gmtDateObj.getUTCHours())}:${pad(gmtDateObj.getUTCMinutes())}:00`;

    return {
      dateMidnight: `${isoDate} 00:00:00`,
      localStamp,
      gmtStamp
    };
  }

  function formatSqlTimeTo12Hour(sqlDateTime) {
    const match = (sqlDateTime || '').match(/\d{4}-\d{2}-\d{2}\s+(\d{2}):(\d{2})/);
    if (!match) return '9:00 AM';
    let h = parseInt(match[1], 10);
    const m = match[2];
    const period = h >= 12 ? 'PM' : 'AM';
    if (h === 0) h = 12;
    else if (h > 12) h -= 12;
    return `${h}:${m} ${period}`;
  }

  function buildCartBookingsPayload() {
    const fallbackDate = document.getElementById('filter-date')?.value || '2026-12-16';
    const fallbackStart = document.getElementById('filter-start-time')?.value || '9:00 AM';
    const fallbackEnd = document.getElementById('filter-end-time')?.value || '10:00 AM';

    const sourceBookings =
      state.selectedRooms.length > 0
        ? state.selectedRooms
        : [
            {
              id: state.visibleRooms[0]?.id || 60,
              date: fallbackDate,
              startTime: fallbackStart,
              endTime: fallbackEnd,
              attendance: Number(document.getElementById('filter-capacity')?.value) || 8,
              setupType: '(No Preference)'
            }
          ];

    return sourceBookings.map((r) => {
      const startInfo = formatEmsDateTimes(r.date, r.startTime);
      const endInfo = formatEmsDateTimes(r.date, r.endTime);
      return {
        Date: startInfo.dateMidnight,
        End: endInfo.localStamp,
        GmtEnd: endInfo.gmtStamp,
        GmtStart: startInfo.gmtStamp,
        IsHost: false,
        RecordType: 2,
        RoomId: Number(r.id),
        RoomType: 1,
        SetupCount: String(r.attendance || 8),
        SetupTypeId: SETUP_TYPE_IDS[r.setupType] ?? 10,
        Start: startInfo.localStamp,
        TempRoomDescription: '',
        TimeZoneId: '61'
      };
    });
  }

  function normalizeServicesResponse(raw) {
    const d = typeof raw?.d === 'string' ? JSON.parse(raw.d) : (raw?.d || raw || {});
    const rawCats = d.Categories || d.Catalog?.categories || [];

    return rawCats.map((cat) => ({
      id: String(cat.CategoryId ?? cat.id),
      title: cat.CategoryDescription ?? cat.title,
      hasHelpIcon: Boolean(cat.HasHelpIcon ?? cat.hasHelpIcon),
      helpText: cat.HelpText ?? cat.helpText ?? '',
      hasHeaderBar: Boolean(cat.HasHeaderBar ?? cat.hasHeaderBar),
      hasEstimatedCount: Boolean(cat.HasEstimatedCount ?? cat.hasEstimatedCount),
      defaultEstimatedCount: cat.DefaultEstimatedCount ?? cat.defaultEstimatedCount ?? 8,
      serviceTypes: (cat.ServiceTypes || cat.serviceTypes || []).map((st) =>
        typeof st === 'string' ? st : st.Description
      ),
      customFields: (cat.UserDefinedFields || cat.customFields || []).map((cf) => ({
        id: String(cf.Id ?? cf.id),
        type:
          (cf.FieldType || cf.type || 'text').toLowerCase() === 'list'
            ? 'select'
            : (cf.FieldType || cf.type || 'text').toLowerCase(),
        label: cf.Prompt ?? cf.label,
        linkText: cf.LinkText ?? cf.linkText,
        required: Boolean(cf.Required ?? cf.required),
        options: cf.Options ?? cf.options ?? [],
        childField: cf.ChildField
          ? {
              id: String(cf.ChildField.Id ?? cf.ChildField.id),
              triggerValue: cf.ChildField.TriggerValue ?? cf.ChildField.triggerValue,
              label: cf.ChildField.Prompt ?? cf.ChildField.label,
              required: Boolean(cf.ChildField.Required ?? cf.ChildField.required)
            }
          : cf.childField || null
      })),
      subcategories: (cat.Groupings || cat.subcategories || []).map((sub) => ({
        id: String(sub.GroupingId ?? sub.id),
        title: sub.Description ?? sub.title,
        items: (sub.Resources || sub.items || []).map((item) => ({
          id: String(item.ResourceId ?? item.id),
          name: item.Description ?? item.name,
          notice: item.Notes ?? item.notice ?? ''
        }))
      }))
    }));
  }

  async function loadServicesForBooking() {
    const payload = {
      reservationId: -1,
      templateId: state.bootstrap?.template?.id || 54,
      cartBookings: buildCartBookingsPayload(),
      eventTypeId: 0
    };

    const resp = await fetch('/ServerApi.aspx/GetServicesForBooking', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();
    const d = typeof data?.d === 'string' ? JSON.parse(data.d) : (data?.d || {});

    state.activeBookings = d.Bookings || payload.cartBookings;
    state.servicesCategories = normalizeServicesResponse(d);

    const primary = state.activeBookings[0];
    if (primary) {
      const startDisplay = formatSqlTimeTo12Hour(primary.Start);
      const endDisplay = formatSqlTimeTo12Hour(primary.End);
      const count = Number(primary.SetupCount) || 8;
      for (const cat of state.servicesCategories) {
        state.categoryMeta[cat.id] = {
          ...(state.categoryMeta[cat.id] || {}),
          startTime: startDisplay,
          endTime: endDisplay,
          serviceType: state.categoryMeta[cat.id]?.serviceType || '(Select Service Type)',
          estimatedCount: count
        };
      }
    }

    renderServicesPane();
  }
  
  function renderServicesPane() {
    const container = document.getElementById('services-categories-container');
    const categories = state.servicesCategories || [];
    const defaultStart = document.getElementById('filter-start-time').value;
    const defaultEnd = document.getElementById('filter-end-time').value;

    container.innerHTML = categories
      .map((cat) => {
        if (!state.categoryMeta[cat.id]) {
          state.categoryMeta[cat.id] = {
            startTime: defaultStart,
            endTime: defaultEnd,
            serviceType: '(Select Service Type)',
            estimatedCount: cat.defaultEstimatedCount || 8
          };
        }
        const meta = state.categoryMeta[cat.id];

        const helpHtml = cat.hasHelpIcon
          ? `<span class="ems-help-circle" title="${cat.helpText || ''}">?</span>`
          : '';

        let headerBarHtml = '';
        if (cat.hasHeaderBar) {
          const svcTypeOpts = cat.serviceTypes
            .map((st) => `<option value="${st}" ${meta.serviceType === st ? 'selected' : ''}>${st}</option>`)
            .join('');
          const estCountHtml = cat.hasEstimatedCount
            ? `
              <div class="ems-field-group">
                <label>Estimated Count</label>
                <input type="number" class="ems-input cat-est-count" data-cat-id="${cat.id}" value="${meta.estimatedCount}" min="1" style="width: 110px;" />
              </div>`
            : '';

          headerBarHtml = `
            <div class="service-header-row">
              <div class="ems-field-group">
                <label>Start Time [ET]</label>
                <div class="time-input-group">
                  <input type="text" class="ems-input cat-start-time" data-cat-id="${cat.id}" value="${meta.startTime}" />
                  <span class="time-clock-addon">&#128339;</span>
                </div>
              </div>
              <div class="ems-field-group">
                <label>End Time [ET]</label>
                <div class="time-input-group">
                  <input type="text" class="ems-input cat-end-time" data-cat-id="${cat.id}" value="${meta.endTime}" />
                  <span class="time-clock-addon">&#128339;</span>
                </div>
              </div>
              <div class="ems-field-group">
                <label>Service Type <span class="requiredAsterisk">*</span></label>
                <select class="ems-select cat-service-type" data-cat-id="${cat.id}" style="min-width: 240px;">
                  ${svcTypeOpts}
                </select>
              </div>
              ${estCountHtml}
            </div>`;
        }

        let customFieldsHtml = '';
        if (cat.customFields && cat.customFields.length > 0) {
          const fieldsInner = cat.customFields
            .map((cf) => {
              const val = state.categoryCustomValues[cf.id] ?? '';
              if (cf.type === 'text') {
                return `
                  <div class="ems-field-group">
                    <label>${cf.label} ${cf.required ? '<span class="requiredAsterisk">*</span>' : ''}</label>
                    <input type="text" class="ems-input cat-custom-input ${cf.required && !val ? 'req-empty' : ''}" data-field-id="${cf.id}" value="${val}" />
                  </div>`;
              }
              if (cf.type === 'checkbox') {
                return `
                  <label style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; margin-top:4px;">
                    <input type="checkbox" class="cat-custom-check" data-field-id="${cf.id}" ${val ? 'checked' : ''} />
                    <span>I have read and agree to the <a href="#av-terms" style="color:#165a96;">Terms and Conditions</a></span>
                  </label>`;
              }
              if (cf.type === 'select') {
                const selectedVal = val || cf.options[0];
                const optsHtml = cf.options
                  .map((o) => `<option value="${o}" ${selectedVal === o ? 'selected' : ''}>${o}</option>`)
                  .join('');
                let childHtml = '';
                if (cf.childField && selectedVal === cf.childField.triggerValue) {
                  const childVal = state.categoryCustomValues[cf.childField.id] || '';
                  childHtml = `
                    <div class="dietary-child-box">
                      <div class="ems-field-group">
                        <label>${cf.childField.label}</label>
                        <input type="text" class="ems-input cat-custom-input" data-field-id="${cf.childField.id}" value="${childVal}" />
                      </div>
                    </div>`;
                }
                return `
                  <div class="ems-field-group">
                    <label>${cf.label} ${cf.required ? '<span class="requiredAsterisk">*</span>' : ''}</label>
                    <select class="ems-select cat-custom-select ${cf.required && selectedVal === 'Choose one' ? 'req-empty' : ''}" data-field-id="${cf.id}">
                      ${optsHtml}
                    </select>
                    ${childHtml}
                  </div>`;
              }
              return '';
            })
            .join('');
          customFieldsHtml = `<div class="service-questions-stack">${fieldsInner}</div>`;
        }

        const subcatsHtml = cat.subcategories
          .map((sub) => {
            const itemsHtml = sub.items
              .map((item) => {
                const existing = state.selectedServices.find((s) => s.itemId === item.id);
                const pill = existing ? `<span class="service-qty-pill">Qty: ${existing.quantity}</span>` : '';
                return `
                  <div class="service-item-cell ${existing ? 'selected' : ''}"
                       data-cat-id="${cat.id}"
                       data-cat-title="${cat.title}"
                       data-item-id="${item.id}"
                       data-item-name="${item.name}"
                       data-item-notice="${item.notice || ''}">
                    <span>${item.name}</span>
                    ${pill}
                  </div>`;
              })
              .join('');

            return `
              <div class="service-subcat-box">
                <div class="service-subcat-header" onclick="this.nextElementSibling.style.display = this.nextElementSibling.style.display === 'none' ? 'grid' : 'none'">
                  <span>${sub.title}</span>
                  <span>&#8964;</span>
                </div>
                <div class="service-items-grid">${itemsHtml}</div>
              </div>`;
          })
          .join('');

        return `
          <div class="ems-service-category-block">
            <div class="ems-section-bar">
              <span>${cat.title}</span>
              ${helpHtml}
            </div>
            ${headerBarHtml}
            ${customFieldsHtml}
            ${subcatsHtml}
          </div>`;
      })
      .join('');

    // Wire inputs
    container.querySelectorAll('.cat-service-type').forEach((el) => {
      el.addEventListener('change', () => {
        state.categoryMeta[el.dataset.catId].serviceType = el.value;
      });
    });
    container.querySelectorAll('.cat-est-count').forEach((el) => {
      el.addEventListener('change', () => {
        state.categoryMeta[el.dataset.catId].estimatedCount = Number(el.value) || 8;
      });
    });
    container.querySelectorAll('.cat-custom-input').forEach((el) => {
      el.addEventListener('input', () => {
        state.categoryCustomValues[el.dataset.fieldId] = el.value;
        el.classList.toggle('req-empty', el.value.trim() === '');
      });
    });
    container.querySelectorAll('.cat-custom-check').forEach((el) => {
      el.addEventListener('change', () => {
        state.categoryCustomValues[el.dataset.fieldId] = el.checked;
      });
    });
    container.querySelectorAll('.cat-custom-select').forEach((el) => {
      el.addEventListener('change', () => {
        state.categoryCustomValues[el.dataset.fieldId] = el.value;
        renderServicesPane();
      });
    });

    container.querySelectorAll('.service-item-cell').forEach((cell) => {
      cell.addEventListener('click', () => {
        openServiceItemModal(cell.dataset.catId, cell.dataset.catTitle, {
          id: cell.dataset.itemId,
          name: cell.dataset.itemName,
          notice: cell.dataset.itemNotice
        });
      });
    });
  }

  function openServiceItemModal(categoryId, categoryTitle, item) {
    state.activeModalService = { categoryId, categoryTitle, ...item };
    document.getElementById('modal-svc-title').textContent = item.name;
    const noticeBox = document.getElementById('modal-svc-notice');
    if (item.notice) {
      noticeBox.textContent = item.notice;
      noticeBox.style.display = 'block';
    } else {
      noticeBox.style.display = 'none';
    }

    const existing = state.selectedServices.find((s) => s.itemId === item.id);
    document.getElementById('modal-svc-qty').value = existing ? existing.quantity : 1;
    document.getElementById('modal-svc-notes').value = existing ? existing.instructions : '';
    document.getElementById('modal-service-item').classList.add('open');
  }

  // =========================================================================
  // PANE 3: RESERVATION DETAILS & HAVERFORD BILLING SPLIT VALIDATION
  // =========================================================================
  function initPane3Dropdowns() {
    const cat = state.bootstrap.servicesCatalog;

    // Event Type *
    const etSel = document.getElementById('res-event-type');
    etSel.innerHTML = cat.eventTypes.map((et) => `<option value="${et}">${et}</option>`).join('');

    // Group * & 1st Contact
    const grpSel = document.getElementById('res-group');
    grpSel.innerHTML = cat.groups.map((g) => `<option value="${g.id}">${g.name}</option>`).join('');

    function populateContacts() {
      const gid = Number(grpSel.value);
      const grp = cat.groups.find((g) => g.id === gid) || cat.groups[0];
      const cSel = document.getElementById('res-contact-select');
      cSel.innerHTML = grp.contacts.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
    }
    populateContacts();

    grpSel.addEventListener('change', populateContacts);
    document.getElementById('res-contact-select').addEventListener('change', (e) => {
      const gid = Number(grpSel.value);
      const grp = cat.groups.find((g) => g.id === gid) || cat.groups[0];
      const contact = grp.contacts.find((c) => c.id === Number(e.target.value));
      if (contact) {
        document.getElementById('res-contact-name').value = contact.name;
        document.getElementById('res-contact-phone').value = contact.phone;
        document.getElementById('res-contact-alt-phone').value = contact.altPhone;
        document.getElementById('res-contact-email').value = contact.email;
        syncRequiredBorders();
      }
    });

    // Additional Information dropdowns
    const udfs = cat.additionalInfoUdfs;
    document.getElementById('udf-external-guests').innerHTML = udfs.externalGuests.map((o) => `<option value="${o}">${o}</option>`).join('');
    document.getElementById('udf-accommodations').innerHTML = udfs.accommodations.map((o) => `<option value="${o}">${o}</option>`).join('');
    document.getElementById('udf-door-unlock').innerHTML = udfs.doorUnlock.map((o) => `<option value="${o}">${o}</option>`).join('');
    document.getElementById('udf-publicity').innerHTML = udfs.publicitySetting.map((o) => `<option value="${o}">${o}</option>`).join('');
    document.getElementById('udf-major-event').innerHTML = udfs.majorEvent.map((o) => `<option value="${o}">${o}</option>`).join('');

    // "This event will have..." multi-select popover
    const optsContainer = document.getElementById('event-will-have-options');
    optsContainer.innerHTML = udfs.thisEventWillHave
      .map(
        (label) => `
        <label class="multiselect-option">
          <input type="checkbox" value="${label}" class="ewh-checkbox" />
          <span>${label}</span>
        </label>`
      )
      .join('');

    optsContainer.querySelectorAll('.ewh-checkbox').forEach((cb) => {
      cb.addEventListener('change', () => {
        state.eventWillHave = Array.from(optsContainer.querySelectorAll('.ewh-checkbox:checked')).map((c) => c.value);
        renderEventWillHaveTags();
      });
    });

    // Billing guidance text from hc_custom_config.js
    document.getElementById('hc-billing-guidance-text').textContent =
      (window.hcCustom && window.hcCustom.strBillingMessage) ||
      'Student Groups should use Department Account "CC2116" unless instructed otherwise by event sponsor.';

    renderBillingRows();
  }

  function renderEventWillHaveTags() {
    const tagsEl = document.getElementById('event-will-have-tags');
    if (state.eventWillHave.length === 0) {
      tagsEl.innerHTML = '';
      return;
    }
    tagsEl.innerHTML = state.eventWillHave
      .map((t) => `<span class="selected-tag-chip">${t}</span>`)
      .join('');
  }

  function renderBillingRows() {
    const container = document.getElementById('hc-billing-rows');
    const allocOpts = state.bootstrap.servicesCatalog.allocationOptions;

    container.innerHTML = state.billingRows
      .map((row, idx) => {
        const deptClass =
          row.deptValid === true ? 'billing-valid' : row.deptValid === false ? 'billing-invalid' : row.Department ? '' : 'req-empty';
        const actClass =
          row.Activity && row.actValid === false ? 'billing-invalid' : row.Activity && row.actValid === true ? 'billing-valid' : '';
        const optionsHtml = allocOpts
          .map((opt) => `<option value="${opt}" ${row.Percentage === opt ? 'selected' : ''}>${opt}</option>`)
          .join('');

        return `
          <div class="hc-billing-row" data-row-idx="${idx}">
            <div class="ems-field-group">
              ${idx === 0 ? '<label>Department Account <span class="requiredAsterisk">*</span></label>' : ''}
              <input type="text"
                     id="hc-custom-CostCenter${idx}"
                     class="ems-input hc-dept-input ${deptClass}"
                     data-idx="${idx}"
                     value="${row.Department}"
                     placeholder="e.g. CC2116" />
            </div>
            <div class="ems-field-group">
              ${idx === 0 ? '<label>Activity Code</label>' : ''}
              <input type="text"
                     id="hc-custom-Activity${idx}"
                     class="ems-input hc-act-input ${actClass}"
                     data-idx="${idx}"
                     value="${row.Activity}"
                     placeholder="Optional (e.g. act101)" />
            </div>
            <div class="ems-field-group">
              ${idx === 0 ? '<label>Allocation</label>' : ''}
              <select id="hc-custom-Percent${idx}" class="ems-select hc-pct-select" data-idx="${idx}">
                ${optionsHtml}
              </select>
            </div>
            <div class="hc-billing-btns">
              <button type="button" class="btn-hc-minus" data-idx="${idx}" ${state.billingRows.length <= 1 ? 'disabled' : ''}>&minus;</button>
              <button type="button" class="btn-hc-plus" ${state.billingRows.length >= 4 ? 'disabled' : ''}>+</button>
            </div>
          </div>`;
      })
      .join('');

    container.querySelectorAll('.hc-dept-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        state.billingRows[i].Department = inp.value;
      });
      inp.addEventListener('blur', validateBillingWithServer);
    });

    container.querySelectorAll('.hc-act-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const i = Number(inp.dataset.idx);
        state.billingRows[i].Activity = inp.value;
      });
      inp.addEventListener('blur', validateBillingWithServer);
    });

    container.querySelectorAll('.hc-pct-select').forEach((sel) => {
      sel.addEventListener('change', () => {
        const i = Number(sel.dataset.idx);
        state.billingRows[i].Percentage = sel.value;
        updateBillingSummaryStatus();
      });
    });

    container.querySelectorAll('.btn-hc-minus').forEach((btn) => {
      btn.addEventListener('click', () => {
        const i = Number(btn.dataset.idx);
        if (state.billingRows.length > 1) {
          state.billingRows.splice(i, 1);
          renderBillingRows();
        }
      });
    });

    container.querySelectorAll('.btn-hc-plus').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (state.billingRows.length < 4) {
          state.billingRows.push({ Department: '', Activity: '', Percentage: '50%', deptValid: null, actValid: true });
          renderBillingRows();
        }
      });
    });

    updateBillingSummaryStatus();
  }

  function updateBillingSummaryStatus() {
    const total = state.billingRows.reduce((sum, r) => sum + (parseFloat(r.Percentage) || 0), 0);
    const statusEl = document.getElementById('hc-billing-status');
    const ok = Math.abs(total - 100) <= 0.25;
    statusEl.innerHTML = `Total Allocation: <strong style="color:${ok ? '#197b3c' : '#a94442'};">${total.toFixed(1)}%</strong> ${ok ? '(Valid 100% split)' : '(Must equal 100%)'}`;
  }

  async function validateBillingWithServer() {
    const payload = state.billingRows.map((r) => ({
      Department: r.Department,
      Activity: r.Activity,
      Percentage: r.Percentage,
      Function: 'Billing'
    }));

    const resp = await fetch('/EMScustom/API.ashx', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const results = await resp.json();
    results.forEach((res, idx) => {
      if (state.billingRows[idx]) {
        state.billingRows[idx].deptValid = res.Department;
        state.billingRows[idx].actValid = res.Activity;
      }
    });
    renderBillingRows();
    return results.every((r) => r.Department && r.Activity);
  }

  function syncRequiredBorders() {
    document.querySelectorAll('#pane-3 .ems-input, #pane-3 .ems-select').forEach((el) => {
      if (!el.classList.contains('req-empty') && el.dataset.wasReq !== '1') return;
      el.dataset.wasReq = '1';
      const val = el.value.trim();
      const empty = val === '' || val === 'Choose one';
      el.classList.toggle('req-empty', empty);
    });
  }

  async function submitReservation() {
    showAlert('');
    const billingValid = await validateBillingWithServer();
    if (!billingValid) {
      showAlert('Billing validation failed via /EMScustom/API.ashx: please verify your Department Account (e.g., CC2116) and Activity Code.');
      return;
    }

    const groupSel = document.getElementById('res-group');
    const groupName = groupSel.options[groupSel.selectedIndex]?.text || '';

    const payload = {
      rooms: state.selectedRooms,
      services: state.selectedServices,
      serviceCategoryHeaders: state.categoryMeta,
      serviceCustomFields: state.categoryCustomValues,
      eventDetails: {
        eventName: document.getElementById('res-event-name').value.trim(),
        eventType: document.getElementById('res-event-type').value.trim()
      },
      groupDetails: {
        groupId: Number(groupSel.value),
        groupName,
        contactName: document.getElementById('res-contact-name').value.trim(),
        contactPhone: document.getElementById('res-contact-phone').value.trim(),
        contactAltPhone: document.getElementById('res-contact-alt-phone').value.trim(),
        contactEmail: document.getElementById('res-contact-email').value.trim()
      },
      attachments: state.attachments,
      additionalInformation: {
        externalGuestsInvited: document.getElementById('udf-external-guests').value,
        accommodationsNeeded: document.getElementById('udf-accommodations').value,
        dayOfContact: document.getElementById('udf-dayof-contact').value.trim(),
        doorUnlockSetting: document.getElementById('udf-door-unlock').value,
        thisEventWillHave: state.eventWillHave,
        sponsoringDepartment: document.getElementById('udf-sponsoring-dept').value.trim(),
        briefDescription: document.getElementById('udf-event-description').value.trim(),
        publicitySetting: document.getElementById('udf-publicity').value,
        isMajorEvent: document.getElementById('udf-major-event').value
      },
      billing: state.billingRows.map((r) => ({
        Department: r.Department.trim(),
        Activity: r.Activity.trim(),
        Percentage: r.Percentage
      })),
      termsAccepted: document.getElementById('res-terms-checkbox').checked
    };

    const resp = await fetch('/ServerApi.aspx/SaveReservation', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await resp.json();

    if (!resp.ok || !data.d?.Success) {
      const errs = data.d?.Errors || ['Unable to create reservation.'];
      showAlert(`<strong>Please complete all required fields:</strong><ul style="margin:6px 0 0; padding-left:18px;">${errs.map((e) => `<li>${e}</li>`).join('')}</ul>`);
      return;
    }

    await refreshSavedReservationsCount();
    document.getElementById('modal-conf-title').textContent = `Reservation Created — ${data.d.ReservationId}`;
    document.getElementById('modal-conf-body').innerHTML = `
      <div class="alert-banner info">
        Saved locally to <code>data/submitted_reservations.json</code> (no production EMS backend modified).
      </div>
      <p><strong>Confirmation ID:</strong> ${data.d.ReservationId}</p>
      <p><strong>Event:</strong> ${payload.eventDetails.eventName} (${payload.eventDetails.eventType})</p>
      <p><strong>Rooms (${payload.rooms.length}):</strong> ${payload.rooms.map((r) => r.description).join(', ')}</p>
      <p><strong>Services (${payload.services.length}):</strong> ${payload.services.length ? payload.services.map((s) => `${s.name} x${s.quantity}`).join(', ') : 'None'}</p>
      <details style="margin-top:10px;">
        <summary style="cursor:pointer; font-weight:600; color:#1b4f82;">Inspect Submitted JSON Payload</summary>
        <pre style="background:#f6f8fa; padding:10px; border:1px solid #ddd; max-height:240px; overflow:auto; font-size:11px;">${JSON.stringify(data.d.Record, null, 2)}</pre>
      </details>
    `;
    document.getElementById('modal-confirmation').classList.add('open');
  }

  async function refreshSavedReservationsCount() {
    const resp = await fetch('/api/reservations');
    const data = await resp.json();
    document.getElementById('saved-res-count').textContent = data.count || 0;
  }

  // =========================================================================
  // INITIALIZATION
  // =========================================================================
  async function init() {
    const primaryBooking = state.activeBookings[0] || {};
      const entry = {
        categoryId: svc.categoryId,
        categoryTitle: svc.categoryTitle,
        itemId: svc.id,
        name: svc.name,
        notice: svc.notice || '',
        quantity,
        instructions,
        RoomId: primaryBooking.RoomId ?? null,
        Date: primaryBooking.Date ?? null,
        Start: primaryBooking.Start ?? null,
        End: primaryBooking.End ?? null,
        GmtStart: primaryBooking.GmtStart ?? null,
        GmtEnd: primaryBooking.GmtEnd ?? null,
        TimeZoneId: primaryBooking.TimeZoneId ?? '61'
      };
    const timeOpts = generateTimeOptions();
    const startSel = document.getElementById('filter-start-time');
    const endSel = document.getElementById('filter-end-time');
    startSel.innerHTML = timeOpts.map((t) => `<option value="${t}" ${t === '9:00 AM' ? 'selected' : ''}>${t}</option>`).join('');
    endSel.innerHTML = timeOpts.map((t) => `<option value="${t}" ${t === '10:00 AM' ? 'selected' : ''}>${t}</option>`).join('');

    const bootResp = await fetch('/api/bootstrap');
    state.bootstrap = await bootResp.json();

    const bldSel = document.getElementById('filter-building');
    bldSel.innerHTML =
      `<option value="-1">(all) — 29 Buildings / 151 Rooms</option>` +
      state.bootstrap.buildings
        .map((b) => `<option value="${b.code}">${b.name} (${b.roomCount})</option>`)
        .join('');

    const setupSel = document.getElementById('modal-room-setup');
    setupSel.innerHTML = state.bootstrap.servicesCatalog.setupTypes
      .map((s) => `<option value="${s}">${s}</option>`)
      .join('');

    // Wire Pane 1 filters
    document.getElementById('btn-search-rooms').addEventListener('click', loadAvailability);
    bldSel.addEventListener('change', loadAvailability);
    startSel.addEventListener('change', loadAvailability);
    endSel.addEventListener('change', loadAvailability);
    document.getElementById('filter-room-search').addEventListener('input', loadAvailability);
    document.getElementById('filter-capacity').addEventListener('change', loadAvailability);

    // Add Room confirmation
    document.getElementById('btn-confirm-add-room').addEventListener('click', () => {
      const room = state.activeModalRoom;
      if (!room) return;
      const attendance = Number(document.getElementById('modal-room-attendance').value) || 0;
      const setupType = document.getElementById('modal-room-setup').value;
      const date = document.getElementById('filter-date').value;
      const startTime = document.getElementById('filter-start-time').value;
      const endTime = document.getElementById('filter-end-time').value;

      const existingIdx = state.selectedRooms.findIndex((r) => r.id === room.id);
      const entry = {
        id: room.id,
        code: room.code,
        description: room.description,
        building: room.building,
        capacity: room.capacity,
        date,
        startTime,
        endTime,
        attendance,
        setupType
      };
      if (existingIdx >= 0) {
        state.selectedRooms[existingIdx] = entry;
      } else {
        state.selectedRooms.push(entry);
      }

      document.getElementById('modal-add-room').classList.remove('open');
      updateCartUI();
      renderBookGrid();
    });

// Service Item confirmation
    document.getElementById('btn-confirm-svc-item').addEventListener('click', () => {
      const svc = state.activeModalService;
      if (!svc) return;
      const quantity = Math.max(1, Number(document.getElementById('modal-svc-qty').value) || 1);
      const instructions = document.getElementById('modal-svc-notes').value.trim();

      const existingIdx = state.selectedServices.findIndex((s) => s.itemId === svc.id);
      const primaryBooking = state.activeBookings[0] || {};
      const entry = {
        categoryId: svc.categoryId,
        categoryTitle: svc.categoryTitle,
        itemId: svc.id,
        name: svc.name,
        notice: svc.notice || '',
        quantity,
        instructions,
        RoomId: primaryBooking.RoomId ?? null,
        Date: primaryBooking.Date ?? null,
        Start: primaryBooking.Start ?? null,
        End: primaryBooking.End ?? null,
        GmtStart: primaryBooking.GmtStart ?? null,
        GmtEnd: primaryBooking.GmtEnd ?? null,
        TimeZoneId: primaryBooking.TimeZoneId ?? '61'
      };
      if (existingIdx >= 0) {
        state.selectedServices[existingIdx] = entry;
      } else {
        state.selectedServices.push(entry);
      }

      document.getElementById('modal-service-item').classList.remove('open');
      updateCartUI();
      renderServicesPane();
    });

    // Stepper & Next/Back buttons
    document.querySelectorAll('.ems-step').forEach((btn) => {
      btn.addEventListener('click', () => switchStep(Number(btn.dataset.step)));
    });
    document.getElementById('btn-step1-next').addEventListener('click', () => switchStep(2));
    document.getElementById('btn-step2-back').addEventListener('click', () => switchStep(1));
    document.getElementById('btn-step2-next').addEventListener('click', () => switchStep(3));
    document.getElementById('btn-step3-back').addEventListener('click', () => switchStep(2));
    document.getElementById('btn-create-reservation').addEventListener('click', submitReservation);

    // Cart Drawer toggle
    document.getElementById('btn-toggle-cart').addEventListener('click', () => {
      const drawer = document.getElementById('my-cart-drawer');
      drawer.style.display = drawer.style.display === 'none' ? 'block' : 'none';
    });
    document.getElementById('btn-close-cart').addEventListener('click', () => {
      document.getElementById('my-cart-drawer').style.display = 'none';
    });

    // Multi-select popover
    document.getElementById('btn-toggle-event-will-have').addEventListener('click', () => {
      const pop = document.getElementById('event-will-have-popover');
      pop.style.display = pop.style.display === 'none' ? 'block' : 'none';
    });
    document.getElementById('btn-close-event-will-have').addEventListener('click', () => {
      document.getElementById('event-will-have-popover').style.display = 'none';
    });

    // File attachments preview
    document.getElementById('res-file-input').addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      for (const f of files) {
        state.attachments.push({ name: f.name, size: f.size, type: f.type || 'application/octet-stream' });
      }
      document.getElementById('attachments-list').innerHTML = state.attachments
        .map((a) => `<span class="selected-tag-chip" style="margin-right:6px;">&#128206; ${a.name} (${Math.round(a.size / 1024)} KB)</span>`)
        .join('');
    });

    // Required field border listener
    document.querySelectorAll('#pane-3 .ems-input, #pane-3 .ems-select').forEach((el) => {
      el.addEventListener('input', syncRequiredBorders);
      el.addEventListener('change', syncRequiredBorders);
    });

    // Modal close buttons
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.closeModal).classList.remove('open');
      });
    });

    // View submitted reservations button
    document.getElementById('btn-view-reservations').addEventListener('click', async () => {
      const resp = await fetch('/api/reservations');
      const data = await resp.json();
      document.getElementById('modal-conf-title').textContent = `Submitted Local Test Reservations (${data.count})`;
      document.getElementById('modal-conf-body').innerHTML =
        data.count === 0
          ? '<p>No test reservations submitted yet in this session.</p>'
          : `<pre style="background:#f6f8fa; padding:10px; border:1px solid #ddd; max-height:360px; overflow:auto; font-size:11px;">${JSON.stringify(data.reservations, null, 2)}</pre>`;
      document.getElementById('modal-confirmation').classList.add('open');
    });

    await loadAvailability();
    renderServicesPane();
    initPane3Dropdowns();
    await refreshSavedReservationsCount();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
