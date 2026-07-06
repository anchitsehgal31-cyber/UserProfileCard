import os
import sqlite3
from urllib.parse import urlparse

from flask import Flask, jsonify, render_template, request


BASE_DIR = os.path.abspath(os.path.dirname(__file__))
DATABASE = os.path.join(BASE_DIR, "database.db")

app = Flask(__name__)


def get_db_connection():
    conn = sqlite3.connect(DATABASE)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    with get_db_connection() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS profiles (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                bio TEXT NOT NULL,
                image_url TEXT
            )
            """
        )
        conn.commit()


def row_to_profile(row):
    return {
        "id": row["id"],
        "name": row["name"],
        "bio": row["bio"],
        "image_url": row["image_url"] or "",
    }


def is_valid_image_url(value):
    if not value:
        return True

    parsed = urlparse(value)
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def validate_profile_payload(data):
    name = str(data.get("name", "")).strip()
    bio = str(data.get("bio", "")).strip()
    image_url = str(data.get("image_url", "")).strip()

    errors = {}
    if not name:
        errors["name"] = "Name is required."
    elif len(name) > 80:
        errors["name"] = "Name must be 80 characters or fewer."

    if not bio:
        errors["bio"] = "Bio is required."
    elif len(bio) > 280:
        errors["bio"] = "Bio must be 280 characters or fewer."

    if len(image_url) > 500:
        errors["image_url"] = "Image URL must be 500 characters or fewer."
    elif image_url and not is_valid_image_url(image_url):
        errors["image_url"] = "Use a valid http or https image URL."

    return errors, {"name": name, "bio": bio, "image_url": image_url}


@app.route("/")
def index():
    return render_template("index.html")


@app.get("/profiles")
def get_profiles():
    with get_db_connection() as conn:
        profiles = conn.execute(
            "SELECT id, name, bio, image_url FROM profiles ORDER BY id DESC"
        ).fetchall()
    return jsonify([row_to_profile(profile) for profile in profiles])


@app.post("/profiles")
def create_profile():
    data = request.get_json(silent=True) or {}
    errors, profile = validate_profile_payload(data)
    if errors:
        return jsonify({"errors": errors}), 400

    with get_db_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO profiles (name, bio, image_url) VALUES (?, ?, ?)",
            (profile["name"], profile["bio"], profile["image_url"]),
        )
        conn.commit()
        created = conn.execute(
            "SELECT id, name, bio, image_url FROM profiles WHERE id = ?",
            (cursor.lastrowid,),
        ).fetchone()

    return jsonify(row_to_profile(created)), 201


@app.put("/profiles/<int:profile_id>")
def update_profile(profile_id):
    data = request.get_json(silent=True) or {}
    errors, profile = validate_profile_payload(data)
    if errors:
        return jsonify({"errors": errors}), 400

    with get_db_connection() as conn:
        existing = conn.execute(
            "SELECT id FROM profiles WHERE id = ?", (profile_id,)
        ).fetchone()
        if existing is None:
            return jsonify({"error": "Profile not found."}), 404

        conn.execute(
            """
            UPDATE profiles
            SET name = ?, bio = ?, image_url = ?
            WHERE id = ?
            """,
            (profile["name"], profile["bio"], profile["image_url"], profile_id),
        )
        conn.commit()
        updated = conn.execute(
            "SELECT id, name, bio, image_url FROM profiles WHERE id = ?",
            (profile_id,),
        ).fetchone()

    return jsonify(row_to_profile(updated))


@app.delete("/profiles/<int:profile_id>")
def delete_profile(profile_id):
    with get_db_connection() as conn:
        cursor = conn.execute("DELETE FROM profiles WHERE id = ?", (profile_id,))
        conn.commit()

    if cursor.rowcount == 0:
        return jsonify({"error": "Profile not found."}), 404

    return jsonify({"message": "Profile deleted.", "id": profile_id})


init_db()


if __name__ == "__main__":
    app.run(debug=True)
