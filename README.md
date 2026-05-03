# Services Admin Panel

A full-stack administration dashboard for managing business services. Built with a Node.js/Express backend, MySQL database, and a vanilla HTML/CSS/JS frontend.

## Features

- **Secure Authentication:** JWT-based login system for administrator access with secure password hashing (bcrypt).
- **Service Management:** Full CRUD operations (Create, Read, Update, Delete) for managing services.
- **Image Uploads:** Handled via Multer for uploading and serving service images.
- **Search & Filtering:** Real-time search, sorting, and pagination functionalities on the frontend.
- **Dashboard Analytics:** Overview of total services and recent activities.
- **Responsive UI:** Clean, modern, and fully responsive user interface.

## Tech Stack

- **Frontend:** HTML5, CSS3 (Vanilla), JavaScript (Vanilla, ES6+), Fetch API
- **Backend:** Node.js, Express.js
- **Database:** MySQL (using `mysql2` pool)
- **Authentication:** JSON Web Tokens (JWT), bcryptjs
- **File Handling:** Multer

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) installed
- [MySQL](https://www.mysql.com/) server running locally or remotely

### Backend Setup

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Set up environment variables:
   - Copy `.env.example` to `.env` (or create a `.env` file).
   - Configure your MySQL database connection and JWT secret:
     ```env
     PORT=3000
     DB_HOST=localhost
     DB_PORT=3306
     DB_USER=root
     DB_PASSWORD=your_password
     DB_NAME=services_admin
     JWT_SECRET=your_super_secret_key
     ```
4. Run the database migrations/scripts (if provided) to create the `admin_users` and `services` tables.
5. Start the backend server:
   ```bash
   npm run dev
   # or
   npm start
   ```

### Frontend Setup

1. You can serve the frontend via any static server (like VS Code Live Server).
2. Or simply open `frontend/login.html` directly in your browser.
3. The frontend is configured to communicate with the backend running on `http://localhost:3000`.

## License

This project is licensed under the MIT License.
