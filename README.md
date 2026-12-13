# MigrationOps – Database Migration Management & Validation Platform

MigrationOps is a MERN-stack web application designed to manage and monitor database migration workflows through a centralized dashboard.

The application provides user authentication, migration project management, simulated batch-based migration execution, real-time progress monitoring, execution logs, validation reports and migration history.

It demonstrates how migration workflows can be organized, monitored and validated through a full-stack web application.

## Features

### 1. User Authentication
- User registration and login.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Protected routes and authenticated API access.

### 2. Project Management
- Create, view, update and delete migration projects.
- Configure source and target database information.
- Associate projects with individual authenticated users.
- Maintain owner-scoped project access.

### 3. Migration Management
- Start simulated migration jobs.
- Configure the number of records and batch size.
- Process records in sequential batches.
- Monitor migration progress and execution status.
- Track successful and failed records.

### 4. Execution Logs
- Generate batch-level execution logs.
- View processed, successful and failed record counts.
- Monitor individual batch execution details.

### 5. Migration Validation
- Compare source and target record counts.
- Calculate migration success rates.
- Generate validation reports.
- Identify incomplete or unsuccessful migration operations.

### 6. Migration History
- View previously executed migration jobs.
- Filter jobs by execution status.
- View migration details and execution results.
- Navigate through paginated migration records.

### 7. Dashboard
- View total migration projects.
- Track migration job statistics.
- Monitor successful and failed migration counts.
- Review recent migration activity.

## Technology Stack

### Frontend
- React.js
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
- JSON Web Tokens (JWT)
- bcryptjs
- express-validator

### Testing
- Jest
- Supertest
- ESLint

### Development Tools
- Visual Studio Code
- Code0 VS Code Extension
- Git and GitHub
- npm

## Application Architecture

MigrationOps follows a modular MERN architecture.

```text
                 React Frontend
                    (Vite)
                      |
                      |
                 Axios / REST
                      |
                      v
                Express.js API
                      |
             -------------------
             |        |        |
          Routes  Middleware Controllers
                               |
                               v
                            Services
                               |
                               v
                         Mongoose Models
                               |
                               v
                         MongoDB Atlas
```

### Frontend Architecture

The frontend is organized into reusable components, pages, API utilities and authentication context.

- `api/` – Axios configuration and API communication.
- `components/` – Shared layout and protected route components.
- `context/` – Authentication state management.
- `pages/` – Login, registration, dashboard, projects, project details and migration history.

### Backend Architecture

The backend follows a modular structure that separates responsibilities.

- `config/` – Database and environment configuration.
- `controllers/` – Request handling and API responses.
- `middleware/` – Authentication, validation and error handling.
- `models/` – MongoDB data models.
- `routes/` – REST API route definitions.
- `services/` – Authentication, project, dashboard and migration business logic.
- `tests/` – Backend automated tests.
- `utils/` – Shared utility functions.
- `validators/` – Request validation rules.

## Project Structure

```text
migrationops/
|
├── client/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── context/
│       ├── pages/
│       ├── App.jsx
│       └── index.css
|
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── services/
│   ├── tests/
│   ├── utils/
│   ├── validators/
│   ├── app.js
│   └── server.js
|
├── .gitignore
└── README.md
```

## Prerequisites

Install the following before running the application:

- Node.js
- npm
- Git
- MongoDB Atlas account

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/TejaswiniChelluri/migrationops.git
cd migrationops
```

### 2. Configure the Backend

Navigate to the server directory:

```bash
cd server
npm install
```

Create the environment configuration file:

```bash
cp .env.example .env
```

Configure the `server/.env` file:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_random_secret_at_least_32_characters
CLIENT_URL=http://localhost:5173
```

Replace the MongoDB connection string and JWT secret with your own values.

Do not commit your `.env` file or expose database credentials.

### 3. Start the Backend

From the `server` directory:

```bash
npm run dev
```

The backend runs at:

`http://localhost:5000`

API health endpoint:

`http://localhost:5000/api/health`

### 4. Configure the Frontend

Open another terminal and navigate to the project root:

```bash
cd migrationops/client
npm install
```

The default API URL is:

`http://localhost:5000/api`

To configure a different API URL, create a `client/.env` file:

```env
VITE_API_URL=http://localhost:5000/api
```

### 5. Start the Frontend

From the `client` directory:

```bash
npm run dev
```

The frontend runs at:

`http://localhost:5173`

Open the application in your browser and register a new account to get started.

## API Endpoints

All API endpoints use the `/api` prefix.

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate a user |
| GET | `/auth/me` | Get authenticated user details |
| GET | `/projects` | List the user's projects |
| POST | `/projects` | Create a migration project |
| GET | `/projects/:projectId` | Get project details |
| PATCH | `/projects/:projectId` | Update a project |
| DELETE | `/projects/:projectId` | Delete a project |
| GET | `/dashboard` | Get dashboard statistics |
| POST | `/projects/:projectId/migrations` | Start a migration job |
| GET | `/projects/:projectId/migrations` | List project migration jobs |
| GET | `/projects/:projectId/migrations/history` | Get project migration history |
| GET | `/migrations/history` | Get migration history |
| GET | `/migrations/:jobId` | Get migration job details |
| GET | `/migrations/:jobId/logs` | Get migration execution logs |
| GET | `/migrations/:jobId/validation` | Get a validation report |
| GET | `/health` | Check API health |

Protected endpoints require a valid JWT bearer token.

## Migration Simulation

**Important:** The current implementation simulates database migration execution. It does not transfer actual records between live MySQL and MongoDB databases.

The simulator demonstrates the workflow of a batch-based migration management system.

### How It Works

1. A user creates a migration project with source and target database details.
2. The user starts a migration job and specifies the record count and batch size.
3. The backend divides the requested records into sequential batches.
4. Each batch is processed asynchronously.
5. Migration progress and execution status are updated.
6. Batch-level logs record successful and failed records.
7. A validation report compares source and target record counts.
8. Completed jobs are stored and displayed in migration history.

### Simulation Limits

| Setting | Value |
|---|---:|
| Default records per job | 1,000 |
| Default batch size | 100 |
| Maximum records per job | 10,000 |
| Maximum batch size | 1,000 |

The simulator uses deterministic failure scenarios to make testing and validation repeatable.

A completed job indicates that execution has finished; it does not necessarily mean every record was successful.

## Testing and Verification

The application was tested through automated backend tests and manual frontend workflows.

### Backend Tests

Navigate to the server directory:

```bash
cd server
npm test
```

**Verified result:**
- 9 test suites passed.
- 54 tests passed.

### Frontend Linting

Navigate to the client directory:

```bash
cd client
npm run lint
```

ESLint completed successfully.

### Frontend Production Build

```bash
npm run build
```

The Vite production build completed successfully.

### Manual Testing

The following workflows were manually tested:

- User registration and login.
- Protected route access.
- Dashboard data retrieval.
- Project creation and management.
- Migration job execution.
- Batch progress monitoring.
- Execution log retrieval.
- Migration validation.
- Migration history and pagination.
- MongoDB Atlas connectivity.

### Example Migration Test

A migration simulation was executed using 100 records with a batch size of 20.

| Metric | Result |
|---|---:|
| Total records | 100 |
| Number of batches | 5 |
| Successful records | 95 |
| Failed records | 5 |
| Execution status | Completed |

The resulting job and its execution details were persisted and displayed in migration history.

## Screenshots and Demonstration

Screenshots of the application's main workflows are maintained in the `screenshots/` directory.

### Dashboard

![MigrationOps Dashboard](screenshots/dashboard.png)

### Project Management

![MigrationOps Projects](screenshots/projects.png)

### Project Details

![MigrationOps Project Details](screenshots/project-details.png)

### Migration Monitoring

![MigrationOps Migration Monitoring](screenshots/migration-monitor.png)

### Migration History

![MigrationOps Migration History](screenshots/migration-history.png)

## AI Development Experience – Code0

The Code0 VS Code Extension was used as an AI development assistant during the development of MigrationOps.

Code0 assisted with repository exploration, implementation planning, backend development, debugging and testing.

Proposed implementation plans and changes were reviewed before proceeding. Generated and modified code was independently inspected and tested.

### Development Activities Using Code0

#### 1. Repository Exploration and Implementation Planning

**Activity:**
- Used Code0 to explore the existing repository and understand its structure.
- Requested an implementation plan for developing the backend foundation.
- Reviewed the proposed implementation plan and approved the changes.

**Independent Verification:**
- Inspected the repository structure and modified files.
- Verified the backend startup and health endpoint.

**Outcome:**

Established a structured development approach and backend implementation plan.

#### 2. Backend Architecture and Configuration

**Activity:**
- Used Code0 to assist with Express application structure, environment configuration, routing, middleware and error handling.
- Worked on separating controllers, services, models and validators.

**Independent Verification:**
- Inspected the resulting backend files.
- Tested server startup and MongoDB Atlas connectivity.
- Verified API health responses.

**Outcome:**

Established a modular Express backend with centralized configuration and error handling.

#### 3. Authentication and Project Management

**Activity:**
- Used Code0 to assist with user registration, login, JWT authentication and project management APIs.
- Worked on owner-scoped project operations.

**Independent Verification:**
- Tested registration and login.
- Verified protected API access.
- Tested project creation and retrieval.
- Checked that project access was restricted to the authenticated owner.

**Outcome:**

Implemented authenticated user access and project management functionality.

#### 4. Migration Processing and Dashboard

**Activity:**
- Used Code0 to assist with migration job management, dashboard metrics and batch-based migration execution.
- Worked on migration progress tracking and execution status management.

**Independent Verification:**
- Executed migration jobs with different record counts and batch sizes.
- Verified batch progress and successful/failed record counts.
- Checked persisted migration records and dashboard statistics.

**Outcome:**

Implemented simulated migration execution with batch processing, progress tracking and dashboard metrics.

#### 5. Debugging, Validation and Backend Testing

**Activity:**
- Used Code0 to assist with debugging backend route handling, migration processing, execution logs and validation functionality.
- Worked on regression fixes and backend test coverage.

**Independent Verification:**
- Ran the complete backend Jest and Supertest test suite.
- Tested migration history, execution logs and validation APIs.
- Performed frontend linting and production builds.
- Manually verified the major application workflows.

**Outcome:**

Completed backend regression testing successfully, with all 9 test suites and 54 tests passing.

### Independent Development and Verification

AI assistance was used as a development aid rather than a replacement for implementation understanding and testing.

The development process included:
- Reviewing proposed implementation plans.
- Inspecting generated and modified code.
- Running automated backend tests.
- Performing manual frontend testing.
- Verifying API responses and MongoDB Atlas persistence.
- Fixing issues identified during testing.

The frontend pages and integration work were also completed manually after the Code0 organisation allowance was exhausted.

## Security

- Passwords are hashed before storage.
- JWT authentication protects private API endpoints.
- Project and migration resources are scoped to their owners.
- Request validation is implemented for relevant API operations.
- Authentication rate limiting is implemented.
- Environment variables and database credentials are excluded from version control.

## Known Limitations

- Migration execution is simulated and does not currently perform actual MySQL-to-MongoDB data transfer.
- Record failures are generated deterministically for repeatable testing.
- Live schema mapping and data transformation are not implemented.
- The application is a migration management and validation prototype, not a production migration engine.

## Future Enhancements

- Integration with live MySQL and MongoDB databases.
- Actual schema and data migration.
- Advanced schema mapping and transformation.
- Retry and recovery mechanisms for failed migration batches.
- Detailed migration analytics.
- Downloadable validation and execution reports.
- Improved migration scheduling and monitoring.

## GitHub Repository

**Repository:**  
https://github.com/TejaswiniChelluri/migrationops

**Merged Pull Request:**  
https://github.com/TejaswiniChelluri/migrationops/pull/1

## Author

Developed as a MERN-stack database migration management and validation platform as part of the Software Developer Intern technical assessment for Frigga Cloud Labs.
