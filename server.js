const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

const roomsData = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'rooms_151.json'), 'utf8')
);
const servicesCatalog = JSON.parse(
  fs.readFileSync(path.join(__dirname, 'data', 'services_catalog.json'), 'utf8')
);

const reservationsStore = [];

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
app.post('/EMScustom/API.ashx', (req, res) => {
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

// EMS SaveReservation endpoint
app.post('/ServerApi.aspx/SaveReservation', (req, res) => {
  const payload = req.body || {};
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
    ...payload
  };

  reservationsStore.unshift(record);
  try {
    fs.writeFileSync(
      path.join(__dirname, 'data', 'submitted_reservations.json'),
      JSON.stringify(reservationsStore, null, 2)
    );
  } catch (err) {
    console.warn('Could not persist local log file:', err.message);
  }

  res.json({
    d: {
      Success: true,
      ReservationId: reservationId,
      Record: record
    }
  });
});

// List locally submitted test reservations
app.get('/api/reservations', (req, res) => {
  res.json({
    count: reservationsStore.length,
    reservations: reservationsStore
  });
});

app.listen(PORT, () => {
  console.log(`Haverford EMS Local Emulator running at http://localhost:${PORT}`);
});
