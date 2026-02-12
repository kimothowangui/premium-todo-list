// Constants
const STORAGE_KEY = 'todo_tasks_v1';
const THEME_KEY = 'todo_theme_v1';

// DOM Elements
const taskInput = document.getElementById('task-input');
const prioritySelect = document.getElementById('priority-select');
const dueDateInput = document.getElementById('due-date-input');
const addBtn = document.getElementById('add-btn');
const taskList = document.getElementById('task-list');
const emptyState = document.getElementById('empty-state');
const themeToggle = document.getElementById('theme-toggle');

// State
let tasks = [];
let isDarkMode = false;

// Audio Context for Sound Effects
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Initialization
document.addEventListener('DOMContentLoaded', () => {
    loadTheme();
    loadTasks();
    renderTasks();
});

// Event Listeners
addBtn.addEventListener('click', addTask);
taskInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') addTask();
});
themeToggle.addEventListener('click', toggleTheme);
// Re-enable AudioContext on user interaction if suspended (browser policy)
document.addEventListener('click', () => {
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}, { once: true });


// Functions

function loadTheme() {
    const savedTheme = localStorage.getItem(THEME_KEY);
    isDarkMode = savedTheme === 'dark';
    applyTheme();
}

function toggleTheme() {
    isDarkMode = !isDarkMode;
    localStorage.setItem(THEME_KEY, isDarkMode ? 'dark' : 'light');
    applyTheme();
}

function applyTheme() {
    document.documentElement.setAttribute('data-theme', isDarkMode ? 'dark' : 'light');
    const icon = themeToggle.querySelector('.material-icons-round');
    icon.textContent = isDarkMode ? 'light_mode' : 'dark_mode';
}

function loadTasks() {
    const savedTasks = localStorage.getItem(STORAGE_KEY);
    if (savedTasks) {
        tasks = JSON.parse(savedTasks);
    }
}

function saveTasks() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    checkEmptyState();
}

function checkEmptyState() {
    if (tasks.length === 0) {
        emptyState.style.display = 'flex';
        taskList.style.display = 'none';
    } else {
        emptyState.style.display = 'none';
        taskList.style.display = 'flex';
    }
}

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return;

    const newTask = {
        id: Date.now(),
        text: text,
        priority: prioritySelect.value,
        dueDate: dueDateInput.value,
        completed: false,
        createdAt: new Date().toISOString()
    };

    tasks.unshift(newTask); // Add to top
    saveTasks();
    renderTasks();
    
    // Reset inputs
    taskInput.value = '';
    taskInput.focus();
}

function deleteTask(id) {
    tasks = tasks.filter(task => task.id !== id);
    saveTasks();
    renderTasks();
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        if (task.completed) {
            playSound();
            // Move to bottom if completed, or just re-render
            // For now, let's keep position but maybe sort? 
            // Let's just re-render in place to avoid confusion
        }
        saveTasks();
        renderTasks();
    }
}

function renderTasks() {
    taskList.innerHTML = '';
    checkEmptyState();

    tasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item priority-${task.priority} ${task.completed ? 'completed' : ''}`;
        
        // Format Date
        let dateDisplay = '';
        if (task.dueDate) {
            const date = new Date(task.dueDate);
            dateDisplay = `<span class="material-icons-round" style="font-size: 14px;">event</span> ${date.toLocaleDateString()}`;
        }

        li.innerHTML = `
            <div class="task-checkbox-container" onclick="toggleTask(${task.id})">
                <div class="custom-checkbox">
                    ${task.completed ? '<span class="material-icons-round" style="font-size: 16px; color: white;">check</span>' : ''}
                </div>
            </div>
            <div class="task-content">
                <div class="task-text">${escapeHtml(task.text)}</div>
                <div class="task-meta">
                    <span style="text-transform: capitalize; color: var(--priority-${task.priority}); font-weight: 600;">${task.priority}</span>
                    ${dateDisplay ? `<span>${dateDisplay}</span>` : ''}
                </div>
            </div>
            <button class="delete-btn" onclick="deleteTask(${task.id})" aria-label="Delete Task">
                <span class="material-icons-round">close</span>
            </button>
        `;
        
        taskList.appendChild(li);
    });
}

function playSound() {
    // Simple "ping" sound using Oscillator
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(500, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1000, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);

    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}
