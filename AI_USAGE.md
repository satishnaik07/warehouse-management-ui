# AI Usage

I used Claude (Anthropic) as a coding assistant while working on this Warehouse Management System.

I started with my Django project setup, which already had a custom User model, roles, Django REST Framework, JWT authentication and CORS configuration. I also provided the assessment requirements.

Claude helped me build the backend APIs, database models, services, serializers, permissions, demo data setup, migrations and backend tests. It also helped create the React frontend, Playwright tests and project documentation.

I kept the existing User model and project structure, and updated the settings to support environment-based configuration.

## Testing and Verification

According to the project's recorded test results:

- Django checks and migration checks completed successfully.
- Backend tests: 40 passed.
- Demo data setup was tested more than once.
- API endpoints were tested for health, login, permissions and validation.
- Frontend build and TypeScript checks completed successfully.
- Playwright tests: 33 passed.
- Desktop and mobile layouts were reviewed, and some UI issues were fixed during development.

## Limitations

- Tests were run in the project's sandbox environment, not independently on my Windows machine.
- The application has not been fully tested against the hosted deployment.
- Testing was done using Chromium, not multiple browsers.
- Parallel request handling has not been fully tested under real concurrent traffic.
- The application does not connect to real warehouse hardware.

AI was used to assist with development, but I am responsible for understanding the code, verifying the application and making any necessary changes.
