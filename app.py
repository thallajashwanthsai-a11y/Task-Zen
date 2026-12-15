
from flask import Flask, render_template, request, jsonify
from database import initialize_database, get_connection

app = Flask(__name__)

# Initialize the database
initialize_database()


@app.route("/")
def home():
    return render_template("index.html")


# Get all tasks
@app.route("/api/tasks", methods=["GET"])
def get_tasks():
    connection = get_connection()

    tasks = connection.execute(
        "SELECT * FROM tasks ORDER BY id DESC"
    ).fetchall()

    connection.close()

    return jsonify([dict(task) for task in tasks])


# Add a new task
@app.route("/api/tasks", methods=["POST"])
def add_task():
    data = request.get_json() or {}

    title = data.get("title", "").strip()

    if not title:
        return jsonify({"error": "Task title is required"}), 400

    description = data.get("description", "").strip()
    priority = data.get("priority", "Medium")
    due_date = data.get("due_date") or None

    if priority not in ["Low", "Medium", "High"]:
        return jsonify({"error": "Invalid priority"}), 400

    connection = get_connection()

    cursor = connection.execute(
        """
        INSERT INTO tasks (title, description, priority, due_date)
        VALUES (?, ?, ?, ?)
        """,
        (title, description, priority, due_date)
    )

    connection.commit()
    task_id = cursor.lastrowid
    connection.close()

    return jsonify({
        "message": "Task added successfully",
        "id": task_id
    }), 201


# Edit an existing task
@app.route("/api/tasks/<int:task_id>", methods=["PUT"])
def update_task(task_id):
    data = request.get_json() or {}

    title = data.get("title", "").strip()

    if not title:
        return jsonify({"error": "Task title is required"}), 400

    priority = data.get("priority", "Medium")

    if priority not in ["Low", "Medium", "High"]:
        return jsonify({"error": "Invalid priority"}), 400

    connection = get_connection()

    cursor = connection.execute(
        """
        UPDATE tasks
        SET title = ?, description = ?, priority = ?, due_date = ?
        WHERE id = ?
        """,
        (
            title,
            data.get("description", "").strip(),
            priority,
            data.get("due_date") or None,
            task_id
        )
    )

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({"message": "Task updated successfully"})


# Mark task as completed or pending
@app.route("/api/tasks/<int:task_id>/complete", methods=["PATCH"])
def toggle_task(task_id):
    connection = get_connection()

    cursor = connection.execute(
        """
        UPDATE tasks
        SET completed = CASE WHEN completed = 0 THEN 1 ELSE 0 END
        WHERE id = ?
        """,
        (task_id,)
    )

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({"message": "Task status updated"})


# Delete a task
@app.route("/api/tasks/<int:task_id>", methods=["DELETE"])
def delete_task(task_id):
    connection = get_connection()

    cursor = connection.execute(
        "DELETE FROM tasks WHERE id = ?",
        (task_id,)
    )

    connection.commit()
    connection.close()

    if cursor.rowcount == 0:
        return jsonify({"error": "Task not found"}), 404

    return jsonify({"message": "Task deleted successfully"})


if __name__ == "__main__":
    app.run(debug=True)
