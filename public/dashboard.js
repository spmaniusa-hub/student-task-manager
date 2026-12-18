const API_BASE_URL = 'http://localhost:3000';
const ALLOWED_STATUSES = ['Pending', 'In Progress', 'Completed'];

// Match the exact element IDs in public/dashboard.html
const userNameEl = document.getElementById('user-name');
const logoutBtn = document.getElementById('logout-btn');
const dashboardMessage = document.getElementById('dashboard-message');

const totalTasksCount = document.getElementById('total-tasks-count');
const pendingTasksCount = document.getElementById('pending-tasks-count');
const inProgressTasksCount = document.getElementById('in-progress-tasks-count');
const completedTasksCount = document.getElementById('completed-tasks-count');

const taskForm = document.getElementById('task-form');
const taskTitleInput = document.getElementById('task-title');
const taskDescriptionInput = document.getElementById('task-description');

const searchInput = document.getElementById('search-input');
const statusFilter = document.getElementById('status-filter');
const emptyState = document.getElementById('empty-state');
const taskList = document.getElementById('task-list');

// Store the logged-in user's tasks in memory for fast search/filtering
let allTasks = [];
let editingTaskId = null;

// Display a success or error message in #dashboard-message
function showMessage(text, type) {
  dashboardMessage.textContent = text;
  dashboardMessage.className = `message-box ${type}`;
}

function clearMessage() {
  dashboardMessage.textContent = '';
  dashboardMessage.className = 'message-box hidden';
}

// Convert a status string to its matching CSS badge class
function getStatusBadgeClass(status) {
  if (status === 'In Progress') return 'status-in-progress';
  if (status === 'Completed') return 'status-completed';
  return 'status-pending';
}

// Format the SQLite created_at timestamp for display
function formatDate(dateValue) {
  if (!dateValue) return '';
  const parsed = new Date(dateValue.replace(' ', 'T') + 'Z');
  if (Number.isNaN(parsed.getTime())) {
    return dateValue;
  }
  return parsed.toLocaleString();
}

// 1. Check whether the user has an active session
async function checkSession() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/me`, {
      method: 'GET',
      credentials: 'include'
    });

    if (!response.ok) {
      window.location.href = 'index.html';
      return false;
    }

    const data = await response.json();
    if (!data.user) {
      window.location.href = 'index.html';
      return false;
    }

    userNameEl.textContent = data.user.name;
    return true;
  } catch (error) {
    console.error('Session check error:', error);
    window.location.href = 'index.html';
    return false;
  }
}

// 2. Load tasks from the backend
async function loadTasks() {
  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'GET',
      credentials: 'include'
    });

    if (response.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to load tasks.', 'error');
      return;
    }

    // server.js returns { tasks: [...] }
    allTasks = Array.isArray(data) ? data : data.tasks || [];
    updateSummaryCounts();
    renderTasks();
  } catch (error) {
    console.error('Load tasks error:', error);
    showMessage('Unable to load tasks from the server.', 'error');
  }
}

// 3. Update the four dashboard summary cards
function updateSummaryCounts() {
  const total = allTasks.length;
  const pending = allTasks.filter((task) => task.status === 'Pending').length;
  const inProgress = allTasks.filter(
    (task) => task.status === 'In Progress'
  ).length;
  const completed = allTasks.filter(
    (task) => task.status === 'Completed'
  ).length;

  totalTasksCount.textContent = total;
  pendingTasksCount.textContent = pending;
  inProgressTasksCount.textContent = inProgress;
  completedTasksCount.textContent = completed;
}

// 4. Filter tasks by search text and selected status
function getFilteredTasks() {
  const query = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  return allTasks.filter((task) => {
    const matchesStatus =
      selectedStatus === 'All' || task.status === selectedStatus;

    const titleText = (task.title || '').toLowerCase();
    const descriptionText = (task.description || '').toLowerCase();
    const matchesSearch =
      !query || titleText.includes(query) || descriptionText.includes(query);

    return matchesStatus && matchesSearch;
  });
}

// Build an inline edit form inside a task card using safe DOM methods
function createEditForm(task) {
  const form = document.createElement('form');
  form.className = 'task-form';

  // Title field
  const titleGroup = document.createElement('div');
  titleGroup.className = 'form-group';
  const titleLabel = document.createElement('label');
  titleLabel.textContent = 'Title';
  const titleField = document.createElement('input');
  titleField.type = 'text';
  titleField.required = true;
  titleField.value = task.title;
  titleGroup.appendChild(titleLabel);
  titleGroup.appendChild(titleField);

  // Description field
  const descGroup = document.createElement('div');
  descGroup.className = 'form-group';
  const descLabel = document.createElement('label');
  descLabel.textContent = 'Description';
  const descField = document.createElement('textarea');
  descField.rows = 2;
  descField.value = task.description || '';
  descGroup.appendChild(descLabel);
  descGroup.appendChild(descField);

  // Status dropdown
  const statusGroup = document.createElement('div');
  statusGroup.className = 'form-group';
  const statusLabel = document.createElement('label');
  statusLabel.textContent = 'Status';
  const statusField = document.createElement('select');
  ALLOWED_STATUSES.forEach((statusOption) => {
    const option = document.createElement('option');
    option.value = statusOption;
    option.textContent = statusOption;
    if (statusOption === task.status) {
      option.selected = true;
    }
    statusField.appendChild(option);
  });
  statusGroup.appendChild(statusLabel);
  statusGroup.appendChild(statusField);

  // Action buttons
  const actions = document.createElement('div');
  actions.className = 'form-actions';

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn btn-secondary btn-small';
  cancelBtn.textContent = 'Cancel';
  cancelBtn.addEventListener('click', () => {
    editingTaskId = null;
    renderTasks();
  });

  const saveBtn = document.createElement('button');
  saveBtn.type = 'submit';
  saveBtn.className = 'btn btn-primary btn-small';
  saveBtn.textContent = 'Save Changes';

  actions.appendChild(cancelBtn);
  actions.appendChild(saveBtn);

  form.appendChild(titleGroup);
  form.appendChild(descGroup);
  form.appendChild(statusGroup);
  form.appendChild(actions);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    await updateTask(task.id, {
      title: titleField.value.trim(),
      description: descField.value.trim(),
      status: statusField.value
    });
  });

  return form;
}

// 5. Render the filtered task list safely using textContent
function renderTasks() {
  taskList.replaceChildren();
  const filteredTasks = getFilteredTasks();

  if (filteredTasks.length === 0) {
    emptyState.classList.remove('hidden');
    emptyState.textContent =
      allTasks.length === 0
        ? 'No tasks to display yet. Add your first task above to get started.'
        : 'No tasks match your current search or filter.';
    return;
  }

  emptyState.classList.add('hidden');

  filteredTasks.forEach((task) => {
    const card = document.createElement('article');
    card.className = 'task-card';

    // Show inline edit form if this task is currently being edited
    if (editingTaskId === task.id) {
      const content = document.createElement('div');
      content.className = 'task-content';
      content.appendChild(createEditForm(task));
      card.appendChild(content);
      taskList.appendChild(card);
      return;
    }

    const content = document.createElement('div');
    content.className = 'task-content';

    const topRow = document.createElement('div');
    topRow.className = 'task-top-row';

    const titleEl = document.createElement('h3');
    titleEl.className = 'task-title';
    titleEl.textContent = task.title;

    const statusBadge = document.createElement('span');
    statusBadge.className = `status-badge ${getStatusBadgeClass(task.status)}`;
    statusBadge.textContent = task.status;

    topRow.appendChild(titleEl);
    topRow.appendChild(statusBadge);
    content.appendChild(topRow);

    if (task.description) {
      const descEl = document.createElement('p');
      descEl.className = 'task-description';
      descEl.textContent = task.description;
      content.appendChild(descEl);
    }

    const dateEl = document.createElement('p');
    dateEl.className = 'task-date';
    dateEl.textContent = `Created: ${formatDate(task.created_at)}`;
    content.appendChild(dateEl);

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-secondary btn-small';
    editBtn.textContent = 'Edit';
    editBtn.addEventListener('click', () => {
      clearMessage();
      editingTaskId = task.id;
      renderTasks();
    });

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-danger btn-small';
    deleteBtn.textContent = 'Delete';
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    card.appendChild(content);
    card.appendChild(actions);
    taskList.appendChild(card);
  });
}

// 6. Add a new task (POST /api/tasks)
taskForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  clearMessage();

  const title = taskTitleInput.value.trim();
  const description = taskDescriptionInput.value.trim();

  if (!title) {
    showMessage('Task title is required.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify({ title, description })
    });

    if (response.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to add task.', 'error');
      return;
    }

    taskForm.reset();
    showMessage(data.message || 'Task created successfully.', 'success');
    await loadTasks();
  } catch (error) {
    console.error('Add task error:', error);
    showMessage('Unable to connect to the server.', 'error');
  }
});

// 7. Update an existing task (PUT /api/tasks/:id)
async function updateTask(taskId, updatedData) {
  clearMessage();

  if (!updatedData.title) {
    showMessage('Task title cannot be empty.', 'error');
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      credentials: 'include',
      body: JSON.stringify(updatedData)
    });

    if (response.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to update task.', 'error');
      return;
    }

    editingTaskId = null;
    showMessage(data.message || 'Task updated successfully.', 'success');
    await loadTasks();
  } catch (error) {
    console.error('Update task error:', error);
    showMessage('Unable to connect to the server.', 'error');
  }
}

// 8. Delete a task (DELETE /api/tasks/:id)
async function deleteTask(taskId) {
  clearMessage();

  const confirmed = window.confirm('Are you sure you want to delete this task?');
  if (!confirmed) {
    return;
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
      method: 'DELETE',
      credentials: 'include'
    });

    if (response.status === 401) {
      window.location.href = 'index.html';
      return;
    }

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to delete task.', 'error');
      return;
    }

    showMessage(data.message || 'Task deleted successfully.', 'success');
    await loadTasks();
  } catch (error) {
    console.error('Delete task error:', error);
    showMessage('Unable to connect to the server.', 'error');
  }
}

// 9. Logout (POST /api/logout)
logoutBtn.addEventListener('click', async () => {
  clearMessage();

  try {
    const response = await fetch(`${API_BASE_URL}/api/logout`, {
      method: 'POST',
      credentials: 'include'
    });

    const data = await response.json();

    if (!response.ok) {
      showMessage(data.message || 'Failed to log out.', 'error');
      return;
    }

    window.location.href = 'index.html';
  } catch (error) {
    console.error('Logout error:', error);
    showMessage('Unable to connect to the server.', 'error');
  }
});

// Live search and status filter events
searchInput.addEventListener('input', renderTasks);
statusFilter.addEventListener('change', renderTasks);

// Initialize dashboard on page load
async function initDashboard() {
  const isAuthenticated = await checkSession();
  if (isAuthenticated) {
    await loadTasks();
  }
}

initDashboard();
