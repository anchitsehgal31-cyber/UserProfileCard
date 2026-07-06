# User Profile Card Generator

A polished full-stack Flask application for creating, previewing, editing, deleting, and storing user profile cards with SQLite.

## Features

- Modern responsive UI inspired by the provided internship task reference.
- Form fields for name, bio, and image URL.
- Client-side and server-side validation.
- AJAX form submission with the Fetch API.
- Professional profile card preview with circular image.
- Placeholder image when the image URL is empty or broken.
- Previously submitted profiles load from SQLite.
- Edit and delete profiles with instant UI updates.
- SQLite database is created automatically.

## Folder Structure

```text
UserProfileCard/
├── app.py
├── requirements.txt
├── README.md
├── database.db
├── .gitignore
├── templates/
│   └── index.html
└── static/
    ├── style.css
    └── script.js
```

## Installation

1. Create and activate a virtual environment.

```bash
python -m venv .venv
.venv\Scripts\activate
```

2. Install dependencies.

```bash
pip install -r requirements.txt
```

## Run Instructions

```bash
python app.py
```

Open the application at:

```text
http://127.0.0.1:5000
```

## API Endpoints

- `GET /` renders the app.
- `GET /profiles` returns all saved profiles.
- `POST /profiles` creates a profile.
- `PUT /profiles/<id>` updates a profile.
- `DELETE /profiles/<id>` deletes a profile.

## Technologies Used

- Python
- Flask
- SQLite
- HTML
- CSS
- Vanilla JavaScript
- Fetch API
