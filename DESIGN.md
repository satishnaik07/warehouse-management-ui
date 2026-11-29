# Design Notes

## Overview

This project is designed for a single warehouse floor with a 5×5 layout.

The warehouse has 25 positions in total. A1 is used as a transfer point for loading and unloading pallets, while the remaining 24 locations are used for storage. Each storage location can hold only one pallet at a time.

Loading and unloading are handled immediately. There is no real shuttle movement simulation.

## Architecture

The frontend is a React application that communicates with the Django REST API using JWT authentication over HTTPS.

- **Frontend:** React, TypeScript and Vite
- **Backend:** Django REST Framework
- **Database:** SQLite for local development and PostgreSQL for hosting

The backend is divided into separate apps for users, warehouse operations, dashboard data and shuttle information.

The stock-related rules are handled in the warehouse service layer rather than being placed directly in the API views.

The frontend is organized into pages, reusable components, API services, hooks and authentication context.

## Database Structure

The main models used in the project are:

- **Location:** Stores warehouse location details, including its code, row, column and whether it is a transfer point.
- **Pallet:** Stores pallet details such as pallet number, barcode, product name, quantity and storage location. A pallet is stored in the database only while it is in the warehouse.
- **Movement:** Records loading and unloading activities so that movement history remains available even after a pallet is unloaded.
- **Shuttle:** Stores shuttle information such as identifier, status and battery percentage.
- **OccupancySnapshot:** Stores warehouse occupancy information for dashboard history.

The warehouse locations are created through a data migration. The database constraints help prevent duplicate pallets and multiple pallets being stored in the same location.

## Warehouse Operations

### Loading a pallet

Loading is available to Admin and Technician users.

Before loading, the system checks that the required information is provided, the quantity is valid, and the pallet number and barcode are not already in use.

The system then checks the selected location. A1 cannot be used for storage, unknown locations are rejected, and occupied locations cannot accept another pallet.

If everything is valid, the pallet is added and a movement record is created within a database transaction.

If another request occupies the location at the same time, the database constraints help prevent duplicate placement, and the API returns a conflict response.

### Unloading a pallet

Unloading is also available to Admin and Technician users.

When a pallet is unloaded, it is removed from current warehouse stock and a movement record is created. A1 is treated as the transfer point, so there is no separate step to clear it.

If the selected location is empty, the operation is rejected.

The UI also sends the pallet number it currently displays. If the pallet has changed before the request is processed, the API rejects the operation rather than unloading a different pallet.

A pallet number can be used again after the pallet has been unloaded.

## API Error Handling

The API uses consistent error responses.

- **400:** Invalid input or validation error
- **401:** Authentication required
- **403:** User does not have permission
- **404:** Resource or route not found
- **409:** Conflict, such as an occupied location or changed pallet

## User Roles

The system has three roles with different permissions.

| Feature | Admin | Auditor | Technician |
|---|---|---|---|
| View warehouse map | Yes | Yes | Yes |
| View pallet details | Yes | Yes | Yes |
| View shuttle status | Yes | Yes | Yes |
| Load and unload pallets | Yes | No | Yes |
| View dashboard | Yes | Yes | No |
| Manage users | Yes | No | No |

Permissions are enforced on the backend and also reflected in the frontend.

Admins can create Auditor and Technician accounts. Admin accounts cannot be modified or removed through the user management API.

When a user is removed, their account is deactivated rather than deleted, so the movement history remains intact. Inactive users cannot continue making requests, even if they already have a token.

Role changes are checked on the backend, so updated permissions take effect on subsequent requests.

## Warehouse Map Updates

The warehouse map refreshes automatically every three seconds while the page is visible.

When the user returns to the page, the map is refreshed again. Loading and unloading operations also trigger an immediate refresh.

If a request fails, the last available map state remains visible and the UI shows a warning.

The map uses colours, icons and text to show whether a location is occupied, free or the transfer point.

## Dashboard and Occupancy History

The dashboard shows occupied and free storage locations at the end of each day.

Today's occupancy is calculated using the current pallet data. Previous days use stored occupancy snapshots.

For the demo, the `seed_demo` command generates sample occupancy data for the previous six days. This is sample data and is not based on actual warehouse movements.

The project also includes a command to record real occupancy snapshots. It was not scheduled on the free hosting setup.

If a snapshot is missing, the system reports it as missing instead of generating an arbitrary value.

## Design Decisions and Future Improvements

Some design decisions were made to keep the project simple and manageable:

- JWT tokens are stored in localStorage to keep frontend and backend authentication simple, although this has security trade-offs.
- The map uses polling instead of WebSockets because periodic updates are sufficient for this demo.
- The UI uses custom components instead of a large component library.
- Native dialog elements are used for dialog handling.

Possible improvements in the future include login rate limiting, scheduled occupancy snapshots, pagination, component-level tests, user management audit logs and support for multiple shuttles.
