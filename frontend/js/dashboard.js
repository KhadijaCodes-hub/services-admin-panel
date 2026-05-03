

const API_BASE = 'http://localhost:3000/api';
const token = localStorage.getItem('adminToken');
const user  = JSON.parse(localStorage.getItem('adminUser') || '{}');

if (!token) window.location.href = 'login.html';
let state = {
  services:       [],
  categories:     [],
  currentPage:    1,
  totalPages:     1,
  total:          0,
  limit:          10,
  search:         '',
  filterCategory: '',
  filterStatus:   '',
  sortCol:        'created_at',
  sortOrder:      'DESC',
  editingId:      null,
  deletingId:     null,
  uploadedImageUrl: null,
};
document.addEventListener('DOMContentLoaded', () => {
  setUserInfo();
  loadStats();
  loadRecentServices();
  loadServices();
  bindEvents();
});
function setUserInfo() {
  const name = user.username || 'Admin';
  const initial = name.charAt(0).toUpperCase();
  document.getElementById('sidebarUsername').textContent = name;
  document.getElementById('sidebarRole').textContent     = user.role || 'admin';
  document.getElementById('topbarUsername').textContent  = name;
  document.getElementById('userAvatar').textContent      = initial;
  document.getElementById('topbarAvatar').textContent    = initial;
}
async function api(method, path, body = null) {
  const opts = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  };
  if (body) opts.body = JSON.stringify(body);

  const res  = await fetch(`${API_BASE}${path}`, opts);
  const data = await res.json();

  if (res.status === 401) {
    localStorage.clear();
    window.location.href = 'login.html';
    return;
  }
  return data;
}
function showToast(msg, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;

  const icons = {
    success: '✓',
    error:   '✕',
    info:    'ℹ'
  };

  toast.innerHTML = `<span style="font-size:15px;font-weight:700">${icons[type] || '•'}</span> ${msg}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('exit');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}
function switchView(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.add('hidden'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));

  document.getElementById(`view-${view}`).classList.remove('hidden');
  document.querySelector(`[data-view="${view}"]`).classList.add('active');

  const titles = { dashboard: 'Dashboard', services: 'Services' };
  document.getElementById('pageTitle').textContent = titles[view] || view;

  if (view === 'services') loadServices();
  if (view === 'dashboard') { loadStats(); loadRecentServices(); }
}
function bindEvents() {
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', e => {
      e.preventDefault();
      switchView(item.dataset.view);
      document.getElementById('sidebar').classList.remove('open');
    });
  });
  document.getElementById('mobileMenuBtn').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('open');
  });
  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await api('POST', '/auth/logout');
    localStorage.clear();
    window.location.href = 'login.html';
  });
  document.getElementById('addServiceBtn').addEventListener('click', () => openModal());
  let searchTimer;
  document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      state.search      = e.target.value.trim();
      state.currentPage = 1;
      loadServices();
    }, 400);
  });
  document.getElementById('filterCategory').addEventListener('change', e => {
    state.filterCategory = e.target.value;
    state.currentPage    = 1;
    loadServices();
  });
  document.getElementById('filterStatus').addEventListener('change', e => {
    state.filterStatus = e.target.value;
    state.currentPage  = 1;
    loadServices();
  });
  document.querySelectorAll('.services-table th[data-sort]').forEach(th => {
    th.addEventListener('click', () => {
      const col = th.dataset.sort;
      if (state.sortCol === col) {
        state.sortOrder = state.sortOrder === 'ASC' ? 'DESC' : 'ASC';
      } else {
        state.sortCol   = col;
        state.sortOrder = 'DESC';
      }
      loadServices();
    });
  });
  document.getElementById('modalClose').addEventListener('click',  closeModal);
  document.getElementById('cancelBtn').addEventListener('click',   closeModal);
  document.getElementById('deleteModalClose').addEventListener('click',  closeDeleteModal);
  document.getElementById('cancelDeleteBtn').addEventListener('click',   closeDeleteModal);
  document.getElementById('serviceModal').addEventListener('click', e => {
    if (e.target === document.getElementById('serviceModal')) closeModal();
  });
  document.getElementById('deleteModal').addEventListener('click', e => {
    if (e.target === document.getElementById('deleteModal')) closeDeleteModal();
  });
  document.getElementById('serviceForm').addEventListener('submit', handleFormSubmit);
  document.getElementById('confirmDeleteBtn').addEventListener('click', handleDelete);
  document.querySelectorAll('.img-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.img-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      if (tab.dataset.tab === 'url') {
        document.getElementById('imgUrlPanel').classList.remove('hidden');
        document.getElementById('imgUploadPanel').classList.add('hidden');
      } else {
        document.getElementById('imgUrlPanel').classList.add('hidden');
        document.getElementById('imgUploadPanel').classList.remove('hidden');
      }
    });
  });
  document.getElementById('svcImageUrl').addEventListener('input', e => {
    const url = e.target.value.trim();
    if (url) showImgPreview(url);
    else hideImgPreview();
  });
  const fileInput  = document.getElementById('svcImageFile');
  const uploadZone = document.getElementById('uploadZone');

  uploadZone.addEventListener('click', () => fileInput.click());
  uploadZone.addEventListener('dragover', e => { e.preventDefault(); uploadZone.classList.add('drag-over'); });
  uploadZone.addEventListener('dragleave', () => uploadZone.classList.remove('drag-over'));
  uploadZone.addEventListener('drop', e => {
    e.preventDefault();
    uploadZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  });
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) handleFileUpload(e.target.files[0]);
  });
  document.getElementById('removeImg').addEventListener('click', () => {
    hideImgPreview();
    document.getElementById('svcImageUrl').value = '';
    document.getElementById('svcImageFile').value = '';
    state.uploadedImageUrl = null;
  });
  document.getElementById('svcDesc').addEventListener('input', e => {
    document.getElementById('descCharCount').textContent = `${e.target.value.length} / 2000`;
  });
}
async function loadStats() {
  try {
    const data = await api('GET', '/services/stats');
    if (!data?.success) return;

    const { total, active, inactive, byCategory } = data.data;
    document.getElementById('statTotal').textContent      = total;
    document.getElementById('statActive').textContent     = active;
    document.getElementById('statInactive').textContent   = inactive;
    document.getElementById('statCategories').textContent = byCategory.length;

    renderCategoryBars(byCategory, total);
  } catch (err) {
    console.error('loadStats:', err);
  }
}

function renderCategoryBars(cats, total) {
  const el = document.getElementById('categoryChart');
  if (!cats.length) { el.innerHTML = '<p style="color:var(--muted);padding:16px;font-size:13px">No data yet</p>'; return; }

  el.innerHTML = cats.map(c => `
    <div class="cat-bar-item">
      <div class="cat-bar-header">
        <span class="cat-bar-name">${escHtml(c.category)}</span>
        <span class="cat-bar-count">${c.count}</span>
      </div>
      <div class="cat-bar-track">
        <div class="cat-bar-fill" style="width:0%" data-pct="${Math.round((c.count/total)*100)}"></div>
      </div>
    </div>
  `).join('');
  requestAnimationFrame(() => {
    document.querySelectorAll('.cat-bar-fill').forEach(bar => {
      bar.style.width = bar.dataset.pct + '%';
    });
  });
}
async function loadRecentServices() {
  try {
    const data = await api('GET', '/services?limit=5&sort=created_at&order=DESC');
    if (!data?.success) return;

    const el = document.getElementById('recentServices');
    if (!data.data.length) {
      el.innerHTML = '<p style="color:var(--muted);padding:16px;font-size:13px">No services yet</p>';
      return;
    }

    el.innerHTML = data.data.map(s => `
      <div class="recent-row">
        ${s.image_url
          ? `<img class="recent-thumb" src="${escHtml(s.image_url)}" alt="" onerror="this.style.display='none'">`
          : `<div class="recent-thumb" style="display:flex;align-items:center;justify-content:center;font-size:18px">📦</div>`
        }
        <div class="recent-info">
          <div class="recent-title">${escHtml(s.title)}</div>
          <div class="recent-cat">${escHtml(s.category)}</div>
        </div>
        <span class="badge ${s.status}">${s.status}</span>
      </div>
    `).join('');
  } catch (err) {
    console.error('loadRecentServices:', err);
  }
}
async function loadServices() {
  const tbody = document.getElementById('servicesTableBody');
  tbody.innerHTML = `<tr><td colspan="8" class="table-loading">
    <div class="loader-wrap"><div class="loader"></div><span>Loading…</span></div>
  </td></tr>`;

  try {
    const params = new URLSearchParams({
      page:     state.currentPage,
      limit:    state.limit,
      search:   state.search,
      category: state.filterCategory,
      status:   state.filterStatus,
      sort:     state.sortCol,
      order:    state.sortOrder,
    });

    const data = await api('GET', `/services?${params}`);
    if (!data?.success) { showToast('Failed to load services', 'error'); return; }

    state.services   = data.data;
    state.totalPages = data.pagination.totalPages;
    state.total      = data.pagination.total;
    state.categories = data.categories || [];

    renderTable(data.data);
    renderPagination(data.pagination);
    updateCategoryFilter(data.categories);
    updateSortHeaders();

  } catch (err) {
    console.error('loadServices:', err);
    tbody.innerHTML = `<tr><td colspan="8" class="table-loading" style="color:var(--danger)">
      ⚠ Could not connect to server. Is the backend running?
    </td></tr>`;
  }
}

function renderTable(services) {
  const tbody = document.getElementById('servicesTableBody');

  if (!services.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="table-loading" style="color:var(--muted)">
      No services found. Try a different search or add a new one.
    </td></tr>`;
    return;
  }

  tbody.innerHTML = services.map((s, i) => `
    <tr style="animation: fadeUp 0.25s ease ${i * 0.04}s both">
      <td style="color:var(--muted);font-size:12px">#${s.id}</td>
      <td>
        ${s.image_url
          ? `<img class="service-img" src="${escHtml(s.image_url)}" alt="" onerror="this.parentElement.innerHTML='<div class=\\'img-placeholder\\'>📦</div>'">`
          : `<div class="img-placeholder">📦</div>`
        }
      </td>
      <td><div class="service-title">${escHtml(s.title)}</div></td>
      <td><div class="service-desc">${escHtml(s.description)}</div></td>
      <td>
        <span style="background:rgba(79,209,197,0.1);color:var(--accent2);padding:3px 10px;border-radius:99px;font-size:11.5px;font-weight:600">
          ${escHtml(s.category)}
        </span>
      </td>
      <td><span class="badge ${s.status}">${s.status}</span></td>
      <td style="font-size:12.5px;color:var(--muted)">${formatDate(s.created_at)}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon" onclick="openModal(${s.id})" title="Edit">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
            </svg>
          </button>
          <button class="btn-icon delete-btn" onclick="openDeleteModal(${s.id}, '${escHtml(s.title).replace(/'/g, "\\'")}')" title="Delete">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="3 6 5 6 21 6"/>
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/>
              <path d="M10 11v6M14 11v6"/>
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
            </svg>
          </button>
        </div>
      </td>
    </tr>
  `).join('');
}

function renderPagination(pg) {
  const bar = document.getElementById('paginationBar');
  if (pg.totalPages <= 1 && pg.total === 0) { bar.innerHTML = ''; return; }

  const start = (pg.page - 1) * state.limit + 1;
  const end   = Math.min(pg.page * state.limit, pg.total);
  let pages = [];
  const delta = 2;
  for (let i = Math.max(1, pg.page - delta); i <= Math.min(pg.totalPages, pg.page + delta); i++) {
    pages.push(i);
  }

  bar.innerHTML = `
    <span class="pagination-info">
      Showing <strong>${start}–${end}</strong> of <strong>${pg.total}</strong> services
    </span>
    <div class="pagination-btns">
      <button class="page-btn" onclick="goToPage(1)" ${pg.page === 1 ? 'disabled' : ''} title="First">«</button>
      <button class="page-btn" onclick="goToPage(${pg.page - 1})" ${!pg.hasPrev ? 'disabled' : ''} title="Previous">‹</button>
      ${pages.map(p => `
        <button class="page-btn ${p === pg.page ? 'active' : ''}" onclick="goToPage(${p})">${p}</button>
      `).join('')}
      <button class="page-btn" onclick="goToPage(${pg.page + 1})" ${!pg.hasNext ? 'disabled' : ''} title="Next">›</button>
      <button class="page-btn" onclick="goToPage(${pg.totalPages})" ${pg.page === pg.totalPages ? 'disabled' : ''} title="Last">»</button>
    </div>
  `;
}

function goToPage(page) {
  state.currentPage = page;
  loadServices();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function updateCategoryFilter(categories) {
  const sel = document.getElementById('filterCategory');
  const cur = sel.value;
  sel.innerHTML = '<option value="">All Categories</option>' +
    categories.map(c => `<option value="${escHtml(c)}" ${c === cur ? 'selected' : ''}>${escHtml(c)}</option>`).join('');
  const dl = document.getElementById('categoryList');
  dl.innerHTML = categories.map(c => `<option value="${escHtml(c)}">`).join('');
}

function updateSortHeaders() {
  document.querySelectorAll('.services-table th[data-sort]').forEach(th => {
    th.classList.remove('sort-active');
    const icon = th.querySelector('.sort-icon');
    if (th.dataset.sort === state.sortCol) {
      th.classList.add('sort-active');
      if (icon) icon.textContent = state.sortOrder === 'ASC' ? '↑' : '↓';
    } else {
      if (icon) icon.textContent = '↕';
    }
  });
}
function openModal(id = null) {
  state.editingId        = id;
  state.uploadedImageUrl = null;

  resetForm();

  if (id) {
    const svc = state.services.find(s => s.id === id);
    if (svc) populateForm(svc);
    else fetchAndPopulate(id);
    document.getElementById('modalTitle').textContent = 'Edit Service';
    document.getElementById('saveBtn').querySelector('.btn-text').textContent = 'Update Service';
  } else {
    document.getElementById('modalTitle').textContent = 'Add New Service';
    document.getElementById('saveBtn').querySelector('.btn-text').textContent = 'Save Service';
  }

  document.getElementById('serviceModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  setTimeout(() => document.getElementById('svcTitle').focus(), 100);
}

async function fetchAndPopulate(id) {
  const data = await api('GET', `/services/${id}`);
  if (data?.success) populateForm(data.data);
}

function populateForm(svc) {
  document.getElementById('serviceId').value   = svc.id;
  document.getElementById('svcTitle').value    = svc.title;
  document.getElementById('svcDesc').value     = svc.description;
  document.getElementById('svcCategory').value = svc.category;
  document.getElementById('svcImageUrl').value = svc.image_url || '';
  document.getElementById('descCharCount').textContent = `${svc.description.length} / 2000`;

  if (svc.status === 'active') {
    document.getElementById('statusActive').checked = true;
  } else {
    document.getElementById('statusInactive').checked = true;
  }

  if (svc.image_url) showImgPreview(svc.image_url);
}

function closeModal() {
  document.getElementById('serviceModal').classList.add('hidden');
  document.body.style.overflow = '';
  state.editingId        = null;
  state.uploadedImageUrl = null;
  resetForm();
}

function resetForm() {
  document.getElementById('serviceForm').reset();
  document.getElementById('serviceId').value = '';
  document.getElementById('descCharCount').textContent = '0 / 2000';
  hideImgPreview();
  ['svcTitleErr','svcDescErr','svcCategoryErr','svcImageErr'].forEach(id => {
    document.getElementById(id).textContent = '';
  });
  ['svcTitle','svcDesc','svcCategory','svcImageUrl'].forEach(id => {
    document.getElementById(id)?.classList.remove('err');
  });
  document.querySelectorAll('.img-tab').forEach(t => t.classList.remove('active'));
  document.querySelector('[data-tab="url"]').classList.add('active');
  document.getElementById('imgUrlPanel').classList.remove('hidden');
  document.getElementById('imgUploadPanel').classList.add('hidden');
}
async function handleFormSubmit(e) {
  e.preventDefault();

  const title       = document.getElementById('svcTitle').value.trim();
  const description = document.getElementById('svcDesc').value.trim();
  const category    = document.getElementById('svcCategory').value.trim();
  const image_url   = state.uploadedImageUrl || document.getElementById('svcImageUrl').value.trim() || null;
  const status      = document.querySelector('input[name="svcStatus"]:checked').value;
  let valid = true;

  if (!title || title.length < 3) {
    setFieldError('svcTitle', 'svcTitleErr', 'Title must be at least 3 characters');
    valid = false;
  } else clearFieldError('svcTitle', 'svcTitleErr');

  if (!description || description.length < 10) {
    setFieldError('svcDesc', 'svcDescErr', 'Description must be at least 10 characters');
    valid = false;
  } else clearFieldError('svcDesc', 'svcDescErr');

  if (!category) {
    setFieldError('svcCategory', 'svcCategoryErr', 'Category is required');
    valid = false;
  } else clearFieldError('svcCategory', 'svcCategoryErr');

  if (image_url && !isValidUrl(image_url)) {
    setFieldError('svcImageUrl', 'svcImageErr', 'Please enter a valid URL');
    valid = false;
  } else clearFieldError('svcImageUrl', 'svcImageErr');

  if (!valid) return;
  const saveBtn = document.getElementById('saveBtn');
  setBtnLoading(saveBtn, true);

  try {
    const body   = { title, description, category, image_url, status };
    const isEdit = !!state.editingId;
    const data   = isEdit
      ? await api('PUT',  `/services/${state.editingId}`, body)
      : await api('POST', '/services', body);

    if (data?.success) {
      showToast(data.message, 'success');
      closeModal();
      loadServices();
      loadStats();
      if (document.getElementById('view-dashboard').classList.contains('hidden') === false) {
        loadRecentServices();
      }
    } else {
      if (data?.errors) {
        data.errors.forEach(err => {
          const fieldMap = { title: ['svcTitle','svcTitleErr'], description: ['svcDesc','svcDescErr'], category: ['svcCategory','svcCategoryErr'], image_url: ['svcImageUrl','svcImageErr'] };
          if (fieldMap[err.field]) setFieldError(...fieldMap[err.field], err.message);
        });
      } else {
        showToast(data?.message || 'Operation failed', 'error');
      }
    }
  } catch (err) {
    showToast('Server error. Please try again.', 'error');
  } finally {
    setBtnLoading(saveBtn, false);
  }
}
function openDeleteModal(id, title) {
  state.deletingId = id;
  document.getElementById('deleteServiceName').textContent = title;
  document.getElementById('deleteModal').classList.remove('hidden');
  document.body.style.overflow = 'hidden';
}

function closeDeleteModal() {
  document.getElementById('deleteModal').classList.add('hidden');
  document.body.style.overflow = '';
  state.deletingId = null;
}

async function handleDelete() {
  if (!state.deletingId) return;

  const btn = document.getElementById('confirmDeleteBtn');
  setBtnLoading(btn, true);

  try {
    const data = await api('DELETE', `/services/${state.deletingId}`);

    if (data?.success) {
      showToast(data.message, 'success');
      closeDeleteModal();
      if (state.services.length === 1 && state.currentPage > 1) {
        state.currentPage--;
      }
      loadServices();
      loadStats();
    } else {
      showToast(data?.message || 'Delete failed', 'error');
    }
  } catch (err) {
    showToast('Server error. Please try again.', 'error');
  } finally {
    setBtnLoading(btn, false);
  }
}
async function handleFileUpload(file) {
  if (!file.type.startsWith('image/')) {
    showToast('Only image files allowed', 'error'); return;
  }
  if (file.size > 5 * 1024 * 1024) {
    showToast('File too large. Max 5MB', 'error'); return;
  }
  const progress = document.getElementById('uploadProgress');
  const bar      = document.getElementById('progressBar');
  progress.classList.remove('hidden');
  bar.style.width = '0%';
  let prog = 0;
  const interval = setInterval(() => {
    prog = Math.min(prog + 15, 85);
    bar.style.width = prog + '%';
  }, 150);

  try {
    const formData = new FormData();
    formData.append('image', file);

    const res  = await fetch(`${API_BASE}/upload/image`, {
      method:  'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body:    formData
    });
    const data = await res.json();

    clearInterval(interval);
    bar.style.width = '100%';
    setTimeout(() => progress.classList.add('hidden'), 500);

    if (data.success) {
      state.uploadedImageUrl = data.imageUrl;
      showImgPreview(data.imageUrl);
      showToast('Image uploaded!', 'success');
    } else {
      showToast(data.message || 'Upload failed', 'error');
    }
  } catch (err) {
    clearInterval(interval);
    progress.classList.add('hidden');
    showToast('Upload failed. Check backend.', 'error');
  }
}
function showImgPreview(url) {
  const preview = document.getElementById('imgPreview');
  const img     = document.getElementById('imgPreviewEl');
  img.src = url;
  preview.classList.remove('hidden');
}

function hideImgPreview() {
  document.getElementById('imgPreview').classList.add('hidden');
  document.getElementById('imgPreviewEl').src = '';
}
function setFieldError(fieldId, errId, msg) {
  document.getElementById(fieldId)?.classList.add('err');
  document.getElementById(errId).textContent = msg;
}
function clearFieldError(fieldId, errId) {
  document.getElementById(fieldId)?.classList.remove('err');
  document.getElementById(errId).textContent = '';
}

function setBtnLoading(btn, loading) {
  btn.disabled = loading;
  btn.querySelector('.btn-text')?.classList.toggle('hidden', loading);
  btn.querySelector('.btn-loader')?.classList.toggle('hidden', !loading);
}

function isValidUrl(url) {
  try { new URL(url); return true; } catch { return false; }
}

function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-US', { day: '2-digit', month: 'short', year: 'numeric' });
}