
const taskForm = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

const taskTitle = document.getElementById("taskTitle");
const taskDescription = document.getElementById("taskDescription");
const taskPriority = document.getElementById("taskPriority");
const taskDate = document.getElementById("taskDate");

const taskId = document.getElementById("taskId");
const submitButton = document.getElementById("submitButton");
const cancelEditButton = document.getElementById("cancelEditButton");

const filterButtons = document.querySelectorAll(".filter-button");

let tasks = [];
let currentFilter = "all";


// Display current date
document.getElementById("currentDate").textContent =
    new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });


// Fetch tasks from database
async function loadTasks() {
    try {
        const response = await fetch("/api/tasks");

        if (!response.ok) {
            throw new Error("Unable to load tasks.");
        }

        tasks = await response.json();

        renderTasks();
        updateStatistics();

    } catch (error) {
        console.error(error);
        taskList.textContent = "Unable to load tasks. Please refresh.";
    }
}


// Update dashboard statistics
function updateStatistics() {
    const total = tasks.length;

    const completed = tasks.filter(
        task => Number(task.completed) === 1
    ).length;

    const pending = total - completed;

    const progress = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("completedTasks").textContent = completed;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("progressPercent").textContent =
        progress + "%";
}


// Render tasks based on selected filter
function renderTasks() {
    taskList.replaceChildren();

    let filteredTasks = tasks;

    if (currentFilter === "pending") {
        filteredTasks = tasks.filter(
            task => Number(task.completed) === 0
        );
    } else if (currentFilter === "completed") {
        filteredTasks = tasks.filter(
            task => Number(task.completed) === 1
        );
    }

    // Empty state
    if (filteredTasks.length === 0) {
        const empty = document.createElement("div");
        empty.className = "empty-state";

        const heading = document.createElement("h3");
        const message = document.createElement("p");

        if (currentFilter === "all") {
            heading.textContent = "Nothing here yet";
            message.textContent =
                "Add your first task and start making progress.";
        } else if (currentFilter === "pending") {
            heading.textContent = "No pending tasks";
            message.textContent =
                "You're all caught up with your pending work.";
        } else {
            heading.textContent = "No completed tasks";
            message.textContent =
                "Complete a task to see it here.";
        }

        empty.append(heading, message);
        taskList.appendChild(empty);
        return;
    }

    // Create each task card
    filteredTasks.forEach(task => {
        const isCompleted = Number(task.completed) === 1;

        const card = document.createElement("div");
        card.className = "task-card";

        if (isCompleted) {
            card.classList.add("completed");
        }

        // Task heading
        const top = document.createElement("div");
        top.className = "task-top";

        const titleArea = document.createElement("div");
        titleArea.className = "task-title-area";

        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.className = "task-checkbox";
        checkbox.checked = isCompleted;
        checkbox.setAttribute("aria-label", "Mark task complete");

        checkbox.addEventListener("change", () => {
            toggleTask(task.id);
        });

        const title = document.createElement("h3");
        title.className = "task-title";
        title.textContent = task.title;

        titleArea.append(checkbox, title);
        top.appendChild(titleArea);
        card.appendChild(top);

        // Task description
        if (task.description) {
            const description = document.createElement("p");
            description.className = "task-description";
            description.textContent = task.description;
            card.appendChild(description);
        }

        // Priority and due date
        const meta = document.createElement("div");
        meta.className = "task-meta";

        const priority = document.createElement("span");
        priority.className =
            "priority " + String(task.priority).toLowerCase();

        priority.textContent = task.priority + " Priority";

        meta.appendChild(priority);

        if (task.due_date) {
            const dueDate = document.createElement("span");
            dueDate.className = "due-date";

            const formattedDate = new Date(
                task.due_date + "T00:00:00"
            ).toLocaleDateString();

            dueDate.textContent = "Due: " + formattedDate;
            meta.appendChild(dueDate);
        }

        card.appendChild(meta);

        // Action buttons
        const actions = document.createElement("div");
        actions.className = "task-actions";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.textContent = "Edit";

        editButton.addEventListener("click", () => {
            editTask(task);
        });

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.textContent = "Delete";
        deleteButton.className = "delete-button";

        deleteButton.addEventListener("click", () => {
            deleteTask(task.id);
        });

        actions.append(editButton, deleteButton);
        card.appendChild(actions);

        taskList.appendChild(card);
    });
}


// Add or update a task
taskForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const title = taskTitle.value.trim();

    if (!title) {
        alert("Please enter a task title.");
        return;
    }

    const data = {
        title: title,
        description: taskDescription.value.trim(),
        priority: taskPriority.value,
        due_date: taskDate.value
    };

    const id = taskId.value;

    const url = id
        ? `/api/tasks/${id}`
        : "/api/tasks";

    const method = id ? "PUT" : "POST";

    submitButton.disabled = true;

    try {
        const response = await fetch(url, {
            method: method,
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(data)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Unable to save task.");
        }

        resetForm();
        await loadTasks();

    } catch (error) {
        alert(error.message);
    } finally {
        submitButton.disabled = false;
    }
});


// Edit task
function editTask(task) {
    taskId.value = task.id;
    taskTitle.value = task.title;
    taskDescription.value = task.description || "";
    taskPriority.value = task.priority;
    taskDate.value = task.due_date || "";

    submitButton.textContent = "Save Changes";
    cancelEditButton.hidden = false;

    taskForm.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

    taskTitle.focus();
}


// Reset form
function resetForm() {
    taskForm.reset();
    taskId.value = "";

    submitButton.textContent = "+ Add Task";
    cancelEditButton.hidden = true;
}


// Cancel editing
cancelEditButton.addEventListener("click", resetForm);


// Toggle task completion
async function toggleTask(id) {
    try {
        const response = await fetch(
            `/api/tasks/${id}/complete`,
            { method: "PATCH" }
        );

        if (!response.ok) {
            throw new Error("Unable to update task.");
        }

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}


// Delete task
async function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) {
        return;
    }

    try {
        const response = await fetch(`/api/tasks/${id}`, {
            method: "DELETE"
        });

        if (!response.ok) {
            throw new Error("Unable to delete task.");
        }

        await loadTasks();

    } catch (error) {
        alert(error.message);
    }
}


// Filter buttons
filterButtons.forEach(button => {
    button.addEventListener("click", () => {

        currentFilter = button.dataset.filter;

        filterButtons.forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        renderTasks();
    });
});


// Load tasks when website opens
loadTasks();
