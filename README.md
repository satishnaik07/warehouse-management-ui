# Warehouse Management System (WMS)

A simple warehouse management system built using React and TypeScript. It manages warehouse locations, pallet loading and unloading, user roles, and warehouse activity.

The warehouse layout is a 5×5 grid with one transfer point (A1) and 24 storage locations.

## Project Links

- **UI Repository:** This repository
- **API Repository:** https://github.com/satishnaik07/warehouse-management-api
- **Live Application:** https://warehouse-management-ui-gold.vercel.app
- **Live API:** https://warehouse-management-api-5tz5.onrender.com
- **API Health:** https://warehouse-management-api-5tz5.onrender.com/health/

## Tech Stack

- React and TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide Icons
- Playwright
- Django REST Framework
- PostgreSQL

## Features

- Warehouse map with 24 storage locations and a transfer point
- Load and unload pallets
- Track warehouse occupancy
- Different access levels for Admin, Auditor and Technician
- Dashboard with warehouse activity and occupancy data
- Shuttle status monitoring
- User management for Admin
- Movement history

## Run Locally

Make sure the backend is running first.

Install the dependencies:

```bash
npm install
```

Start the frontend:

```bash
npm start
```

The UI will be available at:

http://127.0.0.1:5173

## Demo Accounts

The project includes three demo roles:

- Admin
- Auditor
- Technician

Demo passwords are configured through the backend environment variables and are not stored in this repository.

## Testing

The project includes Playwright tests for login, warehouse operations, user roles, dashboard, shuttle status, and responsive layout.

The test results documented for this project:

- Frontend: 33 tests passed
- Backend: 40 tests passed

These results were recorded in the project's test environment. They have not been independently rerun against the deployed application.

## Known Limitations

- Free hosting may take some time to respond after inactivity.
- Warehouse map updates are polled periodically.
- Some historical occupancy data is sample data.
- Tokens are stored in localStorage.
- The project is a demo and does not connect to real warehouse hardware.

For more details, see [DESIGN.md](DESIGN.md) and [AI_USAGE.md](AI_USAGE.md).
