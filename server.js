const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

const SCRAPE_DIR = path.join(__dirname, 'EMS Redesign Scrape');
const EMS_WEBAPP_DIR = path.join(SCRAPE_DIR, 'EmsWebApp');
const PUBLIC_DIR = path.join(__dirname, 'public');
const DEFAULT_ROOM_REQUEST_URL =
  '/EmsWebApp/RoomRequest.aspx?data=ity3Dem%2byxxGFZTQvNr970b1u%2bksWb%2fY';

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const roomsData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'rooms_151.json'), 'utf8')
);
const servicesCatalog = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'services_catalog.json'), 'utf8')
);

const reservationsStore = [];

function collectHarFiles(dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;

  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectHarFiles(fullPath));
    } else if (entry.isFile() && entry.name.toLowerCase().endsWith('.har')) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Load and index all .har captures in EMS Redesign Scrape so Knockout
 * component templates (Scripts/modules/*), WebResource.axd, fonts, and
 * ServerApi.aspx AJAX calls can be replayed faithfully without modifying bundles.
 */
function loadHarIndex(scrapeDir) {
  const harGetExact = new Map();
  const harGetByPath = new Map();
  const harPostByPath = new Map();
  let loadedFiles = 0;

  const harFiles = collectHarFiles(scrapeDir).sort();

  for (const fullPath of harFiles) {
    const fileName = path.relative(scrapeDir, fullPath);
    try {
      const har = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
      const entries = har?.log?.entries || [];
      loadedFiles += 1;

      for (const entry of entries) {
        const req = entry?.request;
        const res = entry?.response;
        if (!req?.url || !res) continue;

        const status = Number(res.status) || 0;
        if (status < 200 || status >= 300) continue;

        const content = res.content || {};
        if (typeof content.text !== 'string' && status !== 204) continue;

        let parsedUrl;
        try {
          parsedUrl = new URL(req.url);
        } catch {
          continue;
        }

        const method = String(req.method || 'GET').toUpperCase();
        const normPath = parsedUrl.pathname.toLowerCase();
        const exactKey = `${normPath}${parsedUrl.search.toLowerCase()}`;
        const mimeType = content.mimeType || 'application/octet-stream';
        const bodyBuffer =
          typeof content.text === 'string'
            ? Buffer.from(
                content.text,
                content.encoding === 'base64' ? 'base64' : 'utf8'
              )
            : Buffer.alloc(0);

        if (method === 'GET') {
          const record = { status, mimeType, bodyBuffer, source: fileName };
          harGetExact.set(exactKey, record);
          if (!harGetByPath.has(normPath) || bodyBuffer.length > 0) {
            harGetByPath.set(normPath, record);
          }
        } else if (method === 'POST') {
          const requestText = req.postData?.text || '';
          const responseText =
            typeof content.text === 'string' ? content.text : '';
          if (!harPostByPath.has(normPath)) {
            harPostByPath.set(normPath, []);
          }
          harPostByPath.get(normPath).push({
            requestText,
            requestJson: tryParseJson(requestText),
            status,
            mimeType,
            responseText,
            source: fileName
          });
        }
      }
    } catch (err) {
      console.warn(`[HAR] Failed to parse ${fileName}:`, err.message);
    }
  }

  return { harGetExact, harGetByPath, harPostByPath, loadedFiles };
}

function tryParseJson(text) {
  if (!text || typeof text !== 'string') return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

function scoreJsonMatch(candidateObj, incomingObj) {
  if (!candidateObj || !incomingObj || typeof candidateObj !== 'object' || typeof incomingObj !== 'object') {
    return 0;
  }
  let score = 0;
  for (const key of Object.keys(incomingObj)) {
    if (!(key in candidateObj)) continue;
    const a = candidateObj[key];
    const b = incomingObj[key];
    if (JSON.stringify(a) === JSON.stringify(b)) {
      score += 3;
    } else if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
      score += 1 + scoreJsonMatch(a, b);
    }
  }
  return score;
}

function findBestHarPostMatch(entries, incomingBody) {
  if (!entries || entries.length === 0) return null;
  if (entries.length === 1) return entries[0];

  const incomingJson =
    incomingBody && typeof incomingBody === 'object' ? incomingBody : null;
  const incomingRaw = incomingJson ? JSON.stringify(incomingJson) : String(incomingBody || '');

  let best = entries[entries.length - 1];
  let bestScore = -1;

  for (const entry of entries) {
    if (entry.requestJson && incomingJson && JSON.stringify(entry.requestJson) === incomingRaw) {
      return entry;
    }
    const score = scoreJsonMatch(entry.requestJson, incomingJson);
    if (score >= bestScore) {
      bestScore = score;
      best = entry;
    }
  }

  return best;
}

function loadSanitizedRoomRequestHtml() {
  const candidates = [
    path.join(EMS_WEBAPP_DIR, 'emswebapp', 'RoomRequest.aspx'),
    path.join(SCRAPE_DIR, 'RoomRequest.html')
  ];
  const htmlPath = candidates.find((p) => fs.existsSync(p));
  if (!htmlPath) return null;

  let html = fs.readFileSync(htmlPath, 'utf8');
  // Omit jquery-ui.min.css (returns 302 -> Error.aspx on live IIS)
  html = html.replace(
    /<link\b[^>]*href=["']Content\/jqueryui\.1\.13\.2\/jquery-ui\.min\.css["'][^>]*\/?>/gi,
    '<!-- omitted jquery-ui.min.css (live IIS 302s to Error.aspx) -->'
  );
  // Disable dead external AddThis script injection
  html = html.replace(
    /if\s*\(\s*['"]true['"]\s*===\s*['"]true['"]\s*\)\s*\{([\s\S]*?addthis_widget\.js[\s\S]*?)\}/i,
    'if (false) {$1}'
  );
  return html;
}

const harIndex = loadHarIndex(SCRAPE_DIR);
console.log(
  `[HAR] Indexed ${harIndex.loadedFiles} file(s): ${harIndex.harGetByPath.size} GET routes, ${harIndex.harPostByPath.size} POST routes`
);

// Redirect root & /EmsWebApp to the live RoomRequest.aspx shell
app.get(['/', '/EmsWebApp', '/EmsWebApp/'], (req, res) => {
  res.redirect(DEFAULT_ROOM_REQUEST_URL);
});

// Serve the real EMS RoomRequest.aspx HTML shell (minus missing jquery-ui.min.css)
app.get('/EmsWebApp/RoomRequest.aspx', (req, res) => {
  const html = loadSanitizedRoomRequestHtml();
  if (!html) {
    return res.status(404).send('Scraped RoomRequest.aspx / RoomRequest.html not found.');
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  return res.send(html);
});

// Serve extensionless ASP.NET bundles (/EmsWebApp/bundles/* -> *.js)
app.use(
  '/EmsWebApp/bundles',
  express.static(path.join(EMS_WEBAPP_DIR, 'bundles'), {
    extensions: ['js']
  })
);

// Serve extensionless CSS bundles + nested Content assets (/EmsWebApp/Content/*)
app.use(
  '/EmsWebApp/Content',
  express.static(path.join(EMS_WEBAPP_DIR, 'Content'), {
    extensions: ['css']
  })
);
app.use(
  '/EmsWebApp/Content',
  express.static(path.join(EMS_WEBAPP_DIR, 'emswebapp', 'Content'))
);

// Serve Haverford custom JS (with public/CustomJs fallback for hc_custom_config.js)
app.use(
  '/EmsWebApp/CustomJs',
  express.static(path.join(EMS_WEBAPP_DIR, 'CustomJS'))
);
app.use(
  '/EmsWebApp/CustomJs',
  express.static(path.join(PUBLIC_DIR, 'CustomJs'))
);

// Serve scraped Images and Fonts
app.use('/EmsWebApp/Images', express.static(path.join(EMS_WEBAPP_DIR, 'Images')));
app.use(
  '/EmsWebApp/Images',
  express.static(path.join(EMS_WEBAPP_DIR, 'emswebapp', 'Images'))
);
app.use('/EmsWebApp/fonts', express.static(path.join(EMS_WEBAPP_DIR, 'fonts')));

// Suppress noisy browser requests if jquery-ui.min.css or icons are ever requested directly
app.get(
  ['/EmsWebApp/Content/jqueryui.1.13.2/jquery-ui.min.css', '/EmsWebApp/favicon.ico', '/EmsWebApp/ShortcutIcon.ico'],
  (req, res, next) => {
    if (req.path.toLowerCase().endsWith('jquery-ui.min.css')) {
      return res.status(204).end();
    }
    const harHit = harIndex.harGetByPath.get(req.path.toLowerCase());
    if (harHit) {
      res.setHeader('Content-Type', harHit.mimeType);
      return res.status(harHit.status).send(harHit.bodyBuffer);
    }
    return res.status(204).end();
  }
);

// Legacy prototype fallback (accessible via /index.html)
app.use(express.static(PUBLIC_DIR));

function parseTimeToMinutes(str) {
  if (!str) return null;
  const trimmed = str.trim();
  // Support "HH:MM" (24h) or "H:MM AM/PM"
  const ampm = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampm) {
    let h = parseInt(ampm[1], 10);
    const m = parseInt(ampm[2], 10);
    const period = ampm[3].toUpperCase();
    if (period === 'PM' && h !== 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  const hhmm = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (hhmm) {
    return parseInt(hhmm[1], 10) * 60 + parseInt(hhmm[2], 10);
  }
  return null;
}

function intervalsOverlap(aStart, aEnd, bStart, bEnd) {
  return aStart < bEnd && bStart < aEnd;
}

function buildBuildingsList() {
  const seen = new Map();
  for (const r of roomsData) {
    if (!seen.has(r.buildingCode)) {
      seen.set(r.buildingCode, {
        code: r.buildingCode,
        name: r.building,
        roomCount: 0
      });
    }
    seen.get(r.buildingCode).roomCount += 1;
  }
  return Array.from(seen.values());
}

// Bootstrap data for front-end
app.get('/api/bootstrap', (req, res) => {
  res.json({
    template: {
      id: 29,
      name: 'Event Space (Staff)',
      timeZone: 'ET'
    },
    buildings: buildBuildingsList(),
    rooms: roomsData,
    servicesCatalog
  });
});

// EMS GetAvailabilityList endpoint
app.post('/ServerApi.aspx/GetAvailabilityList', (req, res) => {
  const { buildingCode = '-1', search = '', minCapacity = 0, startTime = '9:00 AM', endTime = '10:00 AM' } = req.body || {};
  const reqStart = parseTimeToMinutes(startTime) ?? 540;
  const reqEnd = parseTimeToMinutes(endTime) ?? 600;
  const q = String(search || '').trim().toLowerCase();
  const minCap = parseInt(minCapacity, 10) || 0;

  const filtered = roomsData
    .filter((room) => {
      if (buildingCode && buildingCode !== '-1' && room.buildingCode !== buildingCode) {
        return false;
      }
      if (minCap > 0 && room.capacity < minCap) {
        return false;
      }
      if (q && !room.description.toLowerCase().includes(q) && !room.building.toLowerCase().includes(q) && !room.code.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    })
    .map((room) => {
      const hasPrivateConflict = (room.privateBlocks || []).some((b) => {
        const bStart = parseTimeToMinutes(b.start);
        const bEnd = parseTimeToMinutes(b.end);
        return bStart !== null && bEnd !== null && intervalsOverlap(reqStart, reqEnd, bStart, bEnd);
      });
      const hasClosedConflict = (room.closedHours || []).some((c) => {
        const cStart = parseTimeToMinutes(c.start);
        const cEnd = parseTimeToMinutes(c.end);
        return cStart !== null && cEnd !== null && intervalsOverlap(reqStart, reqEnd, cStart, cEnd);
      });
      return {
        ...room,
        isAvailableInWindow: !hasPrivateConflict && !hasClosedConflict
      };
    });

  res.json({
    d: {
      Success: true,
      Rooms: filtered,
      TotalCount: filtered.length
    }
  });
});

// EMS GetServicesForBooking endpoint
app.post('/ServerApi.aspx/GetServicesForBooking', (req, res) => {
  res.json({
    d: {
      Success: true,
      Catalog: servicesCatalog
    }
  });
});

// Haverford custom billing split validator (/EMScustom/API.ashx)
app.post(['/EMScustom/API.ashx', '/EmsWebApp/EMScustom/API.ashx'], (req, res) => {
  const rows = Array.isArray(req.body) ? req.body : (req.body?.items || []);
  const results = rows.map((row) => {
    const dept = String(row.Department || '').trim();
    const act = String(row.Activity || '').trim();

    // Haverford Cost Center format: e.g., CC2116 or CC + 4 digits (or valid alphanumeric dept code >= 4 chars)
    const deptValid = /^CC\d{4}$/i.test(dept) || /^[A-Z]{2,4}\d{3,6}$/i.test(dept);
    // Activity Code is optional; if entered, must begin with 'act' (matching RoomRequest.js rule)
    const actValid = act === '' || /^act[a-zA-Z0-9_-]{1,20}$/i.test(act);

    return {
      Department: deptValid,
      Activity: actValid
    };
  });

  res.json(results);
});

// Keep-alive stub so EMS session timer doesn't redirect locally
app.post(
  [
    '/EmsWebApp/AnonymousServersApi.aspx/KeepAliveSession',
    '/EmsWebApp/AnonymousServerApi.aspx/KeepAliveSession'
  ],
  (req, res) => {
    res.json({ d: true });
  }
);

function persistReservationRecord(record) {
  reservationsStore.unshift(record);
  try {
    fs.writeFileSync(
      path.join(__dirname, 'data', 'submitted_reservations.json'),
      JSON.stringify(reservationsStore, null, 2)
    );
  } catch (err) {
    console.warn('Could not persist local log file:', err.message);
  }
}

// EMS SaveReservation endpoint (supports both real Knockout payload and legacy prototype)
app.post(['/EmsWebApp/ServerApi.aspx/SaveReservation', '/ServerApi.aspx/SaveReservation'], (req, res) => {
  const payload = req.body || {};

  // Real EMS Knockout payload from RoomRequest.aspx
  if (Array.isArray(payload.cartBookings)) {
    const numericId = Math.floor(200000 + Math.random() * 99999);
    const record = {
      reservationId: numericId,
      submittedAt: new Date().toISOString(),
      source: 'ems-knockout',
      ...payload
    };
    persistReservationRecord(record);
    console.log(`[SaveReservation] Captured Knockout booking #${numericId} (${payload.cartBookings.length} booking(s))`);

    const contactEmail = payload.reservationDetails?.FirstEmail || 'user@haverford.edu';
    const successMessage = JSON.stringify({
      ReservationId: numericId,
      ReservationSummaryLink: `ReservationSummary.aspx?data=LOCAL_EMU_${numericId}`,
      EmailSentMessage: `Local emulator captured reservation #${numericId} (no email sent to ${contactEmail})`,
      EmailError: false,
      EmailErrorMsg: '',
      PamError: false,
      PamErrorMsg: '',
      ConferencingError: false,
      ConferencingErrorMsg: '',
      UploadSuccess: true,
      UploadErrorMessage: '',
      ServiceOrderViolation: false,
      ServiceOrderViolationList: [],
      HasBookingConflict: false
    });

    return res.json({
      d: JSON.stringify({
        Success: true,
        SuccessMessage: successMessage,
        ErrorMessage: null,
        JsonData: null
      })
    });
  }

  // Legacy prototype payload
  const errors = [];

  if (!Array.isArray(payload.rooms) || payload.rooms.length === 0) {
    errors.push('At least one room must be added to your cart.');
  }
  if (!payload.eventDetails?.eventName?.trim()) {
    errors.push('Event Name is required.');
  }
  if (!payload.eventDetails?.eventType?.trim()) {
    errors.push('Event Type is required.');
  }
  if (!payload.groupDetails?.contactName?.trim()) {
    errors.push('1st Contact Name is required.');
  }
  if (!payload.groupDetails?.contactPhone?.trim()) {
    errors.push('1st Contact Phone is required.');
  }
  if (!payload.groupDetails?.contactEmail?.trim()) {
    errors.push('1st Contact Email Address is required.');
  }
  if (!payload.termsAccepted) {
    errors.push('You must agree to the Terms and Conditions.');
  }

  const billingRows = Array.isArray(payload.billing) ? payload.billing : [];
  if (billingRows.length === 0) {
    errors.push('At least one Billing Information row is required.');
  } else {
    const totalPct = billingRows.reduce((acc, r) => acc + (parseFloat(r.Percentage) || 0), 0);
    if (Math.abs(totalPct - 100) > 0.25) {
      errors.push(`Billing allocation percentages must equal 100% (currently ${totalPct.toFixed(1)}%).`);
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      d: {
        Success: false,
        Errors: errors
      }
    });
  }

  const reservationId = `EMS-2026-${Math.floor(10000 + Math.random() * 90000)}`;
  const record = {
    reservationId,
    submittedAt: new Date().toISOString(),
    source: 'legacy-prototype',
    ...payload
  };

  persistReservationRecord(record);

  res.json({
    d: {
      Success: true,
      ReservationId: reservationId,
      Record: record
    }
  });
});

// Replay any captured GET assets/templates under /EmsWebApp/* (Scripts/modules/*, WebResource.axd, etc.)
app.get('/EmsWebApp/*', (req, res) => {
  const normPath = req.path.toLowerCase();
  const search = req.originalUrl.includes('?')
    ? req.originalUrl.slice(req.originalUrl.indexOf('?')).toLowerCase()
    : '';

  const hit =
    harIndex.harGetExact.get(`${normPath}${search}`) ||
    harIndex.harGetByPath.get(normPath);

  if (hit) {
    console.log(`[HAR GET HIT] ${req.originalUrl} <- ${hit.source}`);
    res.setHeader('Content-Type', hit.mimeType);
    return res.status(hit.status).send(hit.bodyBuffer);
  }

  console.warn(`[404 GET MISS] ${req.originalUrl}`);
  return res.status(404).send(`Not found in static scrape or HAR: ${req.path}`);
});

// Replay captured POST endpoints under /EmsWebApp/ServerApi.aspx/* & AnonymousServersApi.aspx/*
app.post(
  [
    '/EmsWebApp/ServerApi.aspx/*',
    '/EmsWebApp/AnonymousServersApi.aspx/*',
    '/EmsWebApp/AnonymousServerApi.aspx/*'
  ],
  (req, res) => {
    const normPath = req.path.toLowerCase();
    const candidates =
      harIndex.harPostByPath.get(normPath) ||
      harIndex.harPostByPath.get(normPath.replace('anonymousserverapi.aspx', 'anonymousserversapi.aspx'));

    const match = findBestHarPostMatch(candidates, req.body);
    if (match) {
      console.log(`[HAR POST HIT] ${req.path} <- ${match.source}`);
      res.setHeader('Content-Type', match.mimeType || 'application/json; charset=utf-8');
      return res.status(match.status).send(match.responseText);
    }

    console.warn(`[501 POST MISS] ${req.path} body=${JSON.stringify(req.body)}`);
    return res.status(501).json({
      d: JSON.stringify({
        Success: false,
        ErrorMessage: `No HAR capture found for ${req.path}`
      })
    });
  }
);

// List locally submitted test reservations
app.get('/api/reservations', (req, res) => {
  res.json({
    count: reservationsStore.length,
    reservations: reservationsStore
  });
});

app.listen(PORT, () => {
  console.log(`Haverford EMS Local Emulator running at http://localhost:${PORT}`);
  console.log(`Live EMS Clone URL: http://localhost:${PORT}${DEFAULT_ROOM_REQUEST_URL}`);
});
