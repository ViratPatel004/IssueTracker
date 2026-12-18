# Issue Tracker

A simple issue tracking application built with the MERN stack. Users can create issues, assign them to team members, update their status and add comments.

## Tech Stack

- React.js and CSS
- Node.js and Express.js
- MongoDB and Mongoose
- JWT and bcrypt

## Features

- Register and login
- Create, search and filter issues
- Assign issues to members
- Update issue status
- Add comments
- View activity history
- Dashboard with issue counts

## Roles

**Admin** can view all issues, assign members and update the status of any issue.

**Member** can create issues, view and comment on issues they created or are assigned, and update the status of their assigned issues.

## How to Run

Make sure Node.js and MongoDB are installed and MongoDB is running.

### Backend

```bash
cd Backend
npm install
```

Create a `.env` file inside the Backend folder:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/issueTracker
JWT_SECRET=your_secret_key
```

Create the sample admin and start the server:

```bash
node seedAdmin.js
node server.js
```

### Frontend

Open another terminal:

```bash
cd Frontend
npm install
npm run dev
```

Open the local URL shown in the terminal.

## Demo Admin

- Email: `admin@example.com`
- Password: `admin123`

## API Routes

| Method | Route | Description |
|---|---|---|
| POST | `/api/auth/register` | Register a member |
| POST | `/api/auth/login` | Login |
| POST | `/api/issues` | Create an issue |
| GET | `/api/issues` | Get accessible issues |
| GET | `/api/issues/:id` | Get issue details |
| PATCH | `/api/issues/:id/status` | Update status |
| PATCH | `/api/issues/:id/assign` | Assign a member |
| POST | `/api/issues/:id/comments` | Add a comment |
| GET | `/api/issues/members` | Get members for assignment |

Issue routes require a JWT token in the Authorization header.

A resolved issue must be changed to Open before moving it to In Progress.