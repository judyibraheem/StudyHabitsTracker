/* ---------- Data model ----------
Session: { id, date: 'YYYY-MM-DD', course, topic, duration (minutes), notes }
Stored in localStorage under 'studyTracker.sessions' (array)
Courses stored under 'studyTracker.courses' (array of strings)
------------------------------------ */

const STORAGE_KEYS = {
  sessions: 'studyTracker.sessions',
  courses: 'studyTracker.courses'
};

const DEFAULT_COURSES = [
  'Andrew Ng - Machine Learning Specialization',
  'Fast.ai - Practical Deep Learning',
  'CS231n (Stanford)',
  'Other'
];

function loadSessions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.sessions)) || [];
  } catch {
    return [];
  }
}

function saveSessions(sessions) {
  localStorage.setItem(STORAGE_KEYS.sessions, JSON.stringify(sessions));
}

function loadCourses() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEYS.courses));
    return stored && stored.length ? stored : DEFAULT_COURSES;
  } catch {
    return DEFAULT_COURSES;
  }
}

function saveCourses(courses) {
  localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(courses));
}

let sessions = loadSessions();
let courses = loadCourses();

/* ---------- Utilities ---------- */

function todayISO() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
}

function formatMinutes(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h}h ${m}m`;
}

function formatDateLabel(iso) {
  const d = new Date(iso + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
/* ---------- Streak calculation ---------- */

function getStudyDaysSet() {
  return new Set(sessions.map(s => s.date));
}

function calcCurrentStreak() {
  const days = getStudyDaysSet();
  let streak = 0;
  let cursor = new Date();
  cursor.setHours(0, 0, 0, 0);

  // if nothing logged today yet, streak can still count from yesterday backward
  let checkDate = new Date(cursor);
  const todayStr = todayISO();
  if (!days.has(todayStr)) {
    checkDate.setDate(checkDate.getDate() - 1);
  }

  while (true) {
    const iso = checkDate.toISOString().slice(0, 10);
    // adjust for timezone-safe comparison using local date string
    const localISO = toLocalISO(checkDate);
    if (days.has(localISO)) {
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

function toLocalISO(d) {
  const copy = new Date(d);
  copy.setMinutes(copy.getMinutes() - copy.getTimezoneOffset());
  return copy.toISOString().slice(0, 10);
}

function calcLongestStreak() {
  const days = Array.from(getStudyDaysSet()).sort();
  if (days.length === 0) return 0;
  let longest = 1;
  let current = 1;
  for (let i = 1; i < days.length; i++) {
    const prev = new Date(days[i - 1] + 'T00:00:00');
    const curr = new Date(days[i] + 'T00:00:00');
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      current++;
    } else if (diffDays > 1) {
      current = 1;
    }
    longest = Math.max(longest, current);
  }
  return longest;
}

function calcThisWeekMinutes() {
  const now = new Date();
  const day = now.getDay(); // 0 = Sunday
  const monday = new Date(now);
  const diffToMonday = (day === 0 ? 6 : day - 1);
  monday.setDate(now.getDate() - diffToMonday);
  monday.setHours(0, 0, 0, 0);
  const mondayISO = toLocalISO(monday);

  return sessions
    .filter(s => s.date >= mondayISO)
    .reduce((sum, s) => sum + Number(s.duration), 0);
}

function calcTotalMinutes() {
  return sessions.reduce((sum, s) => sum + Number(s.duration), 0);
}

/* ---------- Heatmap ---------- */

function renderHeatmap() {
  const container = document.getElementById('heatmap');
  container.innerHTML = '';

  const WEEKS = 13;
  const totalDays = WEEKS * 7;

  // build minutes-per-day map
  const minutesByDay = {};
  sessions.forEach(s => {
    minutesByDay[s.date] = (minutesByDay[s.date] || 0) + Number(s.duration);
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  // align end to the coming Saturday so grid is clean (columns = weeks)
  const endDay = today.getDay(); // 0 sun .. 6 sat
  const gridEnd = new Date(today);
  gridEnd.setDate(today.getDate() + (6 - endDay));

  const gridStart = new Date(gridEnd);
  gridStart.setDate(gridEnd.getDate() - totalDays + 1);

  for (let i = 0; i < totalDays; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    const iso = toLocalISO(d);
    const cell = document.createElement('div');
    cell.className = 'heatmap-cell';

    if (d > today) {
      cell.dataset.future = '1';
    } else {
      const mins = minutesByDay[iso] || 0;
      cell.dataset.level = intensityLevel(mins);
      cell.title = `${formatDateLabel(iso)} — ${mins} min`;
    }
    container.appendChild(cell);
  }
}

function intensityLevel(mins) {
  if (mins <= 0) return 0;
  if (mins < 30) return 1;
  if (mins < 60) return 2;
  if (mins < 120) return 3;
  return 4;
}

/* ---------- Rendering ---------- */

function renderStats() {
  document.getElementById('stat-streak').textContent = calcCurrentStreak();
  document.getElementById('stat-longest').textContent = calcLongestStreak();
  document.getElementById('stat-week').textContent = formatMinutes(calcThisWeekMinutes());
  document.getElementById('stat-total').textContent = formatMinutes(calcTotalMinutes());
}

function renderCourseSelect() {
  const select = document.getElementById('course-select');
  const current = select.value;
  select.innerHTML = '';
  courses.forEach(c => {
    const opt = document.createElement('option');
    opt.value = c;
    opt.textContent = c;
    select.appendChild(opt);
  });
  if (courses.includes(current)) select.value = current;
}

function renderCourseProgress() {
  const wrap = document.getElementById('course-progress-list');
  if (sessions.length === 0) {
    wrap.innerHTML = '<p class="empty-note">Log a session to see your course breakdown.</p>';
    return;
  }

  const totals = {};
  sessions.forEach(s => {
    totals[s.course] = (totals[s.course] || 0) + Number(s.duration);
  });

  const maxMinutes = Math.max(...Object.values(totals));

  wrap.innerHTML = '';
  Object.entries(totals)
    .sort((a, b) => b[1] - a[1])
    .forEach(([course, mins]) => {
      const item = document.createElement('div');
      item.className = 'course-progress-item';
      const pct = Math.max(6, Math.round((mins / maxMinutes) * 100));
      item.innerHTML = `
        <div class="cp-top">
          <span class="cp-name">${escapeHTML(course)}</span>
          <span class="cp-time">${formatMinutes(mins)}</span>
        </div>
        <div class="cp-bar-track"><div class="cp-bar-fill" style="width:${pct}%"></div></div>
      `;
      wrap.appendChild(item);
    });
}

function renderSessionList() {
  const list = document.getElementById('session-list');
  const countLabel = document.getElementById('session-count');
  countLabel.textContent = `${sessions.length} logged`;

  if (sessions.length === 0) {
    list.innerHTML = '<p class="empty-note">No sessions yet. Your first log entry starts the streak.</p>';
    return;
  }

  const sorted = [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));
  list.innerHTML = '';
  sorted.slice(0, 25).forEach(s => {
    const item = document.createElement('div');
    item.className = 'session-item';
    item.innerHTML = `
      <div class="session-main">
        <div class="session-course">${escapeHTML(s.course)}</div>
        <div class="session-topic">${escapeHTML(s.topic || 'General study')}</div>
        ${s.notes ? `<div class="session-notes">${escapeHTML(s.notes)}</div>` : ''}
        ${s.certificate ? `<img src="${s.certificate}" class="session-cert-thumb" alt="Certificate for ${escapeHTML(s.course)}">` : ''}
      </div>
      <div class="session-meta">
        <span class="session-duration">${s.duration}m</span>
        <span>${formatDateLabel(s.date)}</span>
        <button class="delete-btn" data-id="${s.id}">delete</button>
      </div>
    `;
    list.appendChild(item);
  });

  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteSession(btn.dataset.id));
  });
}

function escapeHTML(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function renderAll() {
  renderStats();
  renderHeatmap();
  renderCourseProgress();
  renderSessionList();
}

/* ---------- Actions ---------- */

function addSession(session) {
  sessions.push(session);
  saveSessions(sessions);
  renderAll();
}

function deleteSession(id) {
  sessions = sessions.filter(s => s.id !== id);
  saveSessions(sessions);
  renderAll();
}

function addCourse(name) {
  if (!name || courses.includes(name)) return;
  courses.push(name);
  saveCourses(courses);
  renderCourseSelect();
  document.getElementById('course-select').value = name;
}

/* ---------- Init & events ---------- */

function init() {
  document.getElementById('today-date').textContent = new Date().toLocaleDateString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric'
  });
  document.getElementById('date-input').value = todayISO();
  document.getElementById('date-input').max = todayISO();

  renderCourseSelect();
  renderAll();

  document.getElementById('add-course-btn').addEventListener('click', () => {
    const row = document.getElementById('new-course-row');
    row.hidden = !row.hidden;
    if (!row.hidden) document.getElementById('new-course-name').focus();
  });

  document.getElementById('session-form').addEventListener('submit', async (e) => {
    e.preventDefault();

    const newCourseInput = document.getElementById('new-course-name');
    const newCourseVal = newCourseInput.value.trim();
    let course = document.getElementById('course-select').value;

    if (newCourseVal) {
      addCourse(newCourseVal);
      course = newCourseVal;
      newCourseInput.value = '';
      document.getElementById('new-course-row').hidden = true;
    }

    const topic = document.getElementById('topic-input').value.trim();
    const date = document.getElementById('date-input').value || todayISO();
    const duration = parseInt(document.getElementById('duration-input').value, 10);
    const notes = document.getElementById('notes-input').value.trim();

    if (!duration || duration <= 0) {
      document.getElementById('duration-input').focus();
      return;
    }

    const certificateFile = document.getElementById('certificate-input').files[0];
    const certificate = certificateFile ? await readFileAsDataURL(certificateFile) : null;

    addSession({ id: uid(), date, course, topic, duration, notes });

    document.getElementById('topic-input').value = '';
    document.getElementById('duration-input').value = '';
    document.getElementById('notes-input').value = '';
  });
}

document.addEventListener('DOMContentLoaded', init);
