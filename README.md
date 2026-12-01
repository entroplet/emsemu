# Haverford College EMS Web App — Local Front-End Emulator

Standalone local Node.js / Express emulator replicating Haverford's 3-pane EMS room & service booking workflow (`Event Space (Staff)`), using your approved 151 canonical spaces, 6 service categories (82 items), and custom Haverford 4-row billing split validation without touching any production server.

## Quick Start

```bash
npm install
npm start
```

Open **http://localhost:3000** in your browser.

## What Is Included

- **`data/rooms_151.json`**: All 151 canonical bookable spaces across 29 buildings in exact frontend order, matched 1-to-1 with `haverford_ems_rooms.csv`, including Lutnick Library closed hours (`12:00 AM – 8:00 AM`) and `Private` schedule blocks.
- **`data/services_catalog.json`**: All 6 service categories, 18 subcategories, and 82 service items, including:
  - **Audio Visual Services** (`Service Type *` dropdown, required technology needs & on-site point person inputs, Terms checkbox, and `Audio-Visual ADA Assistance` 10-business-day notice).
  - **Catering Menu** (`Service Type *` dropdown, `Estimated Count`, dietary/allergy dropdown with conditional `Dietary and/or allergy restrictions:` child input, and all 11 subcategories).
  - **Dining Services Room Setup**, **Housekeeping Inventory**, **Electrical Inventory**, and **Campus Safety Officer Request**.
- **Pane 3 (`3 Reservation Details`)**:
  - `Event Details` (`Event Name *`, `Event Type *`)
  - `Group Details` (`Group *`, `1st Contact` auto-fill for `Dillman, Mark` and `Suchanic, Benjamin`)
  - `Attachments` file picker
  - `Additional Information` (all 9 required UDFs, including the `This event will have...` `Add/Remove` multi-select popover)
  - **Haverford Custom Billing Grid** (`CC2116` guidance banner, up to 4 dynamic split rows, live `/EMScustom/API.ashx` validation for `CCxxxx` cost centers and `act...` activity codes, and 100% allocation check)
  - `Terms and Conditions` checkbox & `Create Reservation` submission to `POST /ServerApi.aspx/SaveReservation` (logs locally to `data/submitted_reservations.json`).
