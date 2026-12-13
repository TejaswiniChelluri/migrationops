# MigrationOps – Database Migration Management & Validation Platform

MigrationOps is a MERN-stack web application for managing and monitoring database migration workflows. It provides project management, simulated migration execution, batch-level progress tracking, execution logs, validation reports, and migration history through a centralized dashboard.

## Features

- **Authentication:** User registration, login, password hashing, JWT authentication, and protected routes.
- **Project Management:** Create, view, update, and delete migration projects with source and target database details.
- **Migration Management:** Start simulated migration jobs, configure record counts and batch sizes, and monitor progress.
- **Execution Logs:** View batch-level processing details, including successful and failed records.
- **Validation:** Compare source and target record counts and generate validation reports.
- **Migration History:** Browse previous jobs with status filtering and pagination.
- **Dashboard:** View project and migration statistics.

## Technology Stack

### Frontend
- React
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React

### Backend
- Node.js
- Express.js
- MongoDB Atlas
- Mongoose
- JWT
- bcryptjs
- express-validator

### Testing
- Jest
- Supertest

## Project Structure

```text
migrationops/
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       └── pages/
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   └── validators/
├── .gitignore
└── README.md
```

## Prerequisites
- Node.js and npm
- MongoDB Atlas account
- Git
## Installation and Setup
1. Clone the repository
git clone <repository-url>
cd migrationops

2. Configure the backend
cd server
npm install
cp .env.example .env

Configure server/.env:
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_random_secret_at_least_32_characters
CLIENT_URL=http://localhost:5173

3. Start the backend
npm run dev

The backend runs at http://localhost:5000.

Health endpoint: http://localhost:5000/api/health
4. Configure and start the frontend
Open another terminal from the project root:
cd client
npm install
npm run dev

The frontend runs at http://localhost:5173.

The default API URL is http://localhost:5000/api. To change it, create client/.env:
VITE_API_URL=http://localhost:5000/api

## API Endpoints
All endpoints use the /api prefix.
Method	Endpoint	Description
POST	/auth/register	Register a user
POST	/auth/login	Authenticate a user
GET	/auth/me	Get the authenticated user
GET	/projects	List the user's projects
POST	/projects	Create a project
GET	/projects/:projectId	Get project details
PATCH	/projects/:projectId	Update a project
DELETE	/projects/:projectId	Delete a project
GET	/dashboard	Get dashboard statistics
POST	/projects/:projectId/migrations	Start a migration job
GET	/projects/:projectId/migrations	List project migration jobs
GET	/projects/:projectId/migrations/history	Get project migration history
GET	/migrations/history	Get migration history
GET	/migrations/:jobId	Get migration job details
GET	/migrations/:jobId/logs	Get migration logs
GET	/migrations/:jobId/validation	Get a validation report
GET	/health	Check API health


Protected endpoints require a valid JWT bearer token.
Migration Simulation
Important: The current implementation simulates migration execution. It does not transfer records between live MySQL and MongoDB databases.

The simulator:
- Processes records in configurable batches.
- Updates migration job progress and status.
- Records batch-level execution logs.
- Tracks successful and failed records.
- Generates validation reports using source and target record counts.
- Uses deterministic failure scenarios for repeatable testing.
Default limits:
Setting	Value
Default records per job	1,000
Default batch size	100
Maximum records per job	10,000
Maximum batch size	1,000


## Running Tests
Backend tests
cd server
npm test

Frontend lint
cd client
npm run lint

Frontend production build
cd client
npm run build

## Security
- Passwords are hashed before storage.
- JWT authentication protects private endpoints.
- Project and migration resources are scoped to their owners.
- Environment variables and credentials are excluded from version control.
## Future Enhancements
- Integration with live MySQL and MongoDB databases.
- Actual schema and data migration.
- Advanced schema mapping and transformation.
- Detailed migration analytics and downloadable reports.
- Retry and recovery mechanisms for failed migration batches.
## Author
Developed as a database migration management and validation platform using the MERN stack.
