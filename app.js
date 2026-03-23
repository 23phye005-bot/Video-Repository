/* ================================================
   PHYSICSVAULT — app.js
   Login: user@physicsvault.edu / user123
          admin@physicsvault.edu / admin123
   Works standalone (no Supabase) or with Supabase
================================================ */

'use strict';

/* ── CREDENTIALS ── */
var USERS = {
  user:  { email: 'user@physicsvault.edu',  password: 'user123'  },
  admin: { email: 'admin@physicsvault.edu', password: 'admin123' }
};

/* ── STATE ── */
var currentRole = 'user';
var selectedFile = null;
var videos = [];

/* ── HELPERS ── */
var $ = function(id) { return document.getElementById(id); };

var pgLogin = $('pg-login');
var pgUser  = $('pg-user');
var pgAdmin = $('pg-admin');
var inpEmail = $('inp-email');
var inpPass  = $('inp-pass');
var errMsg   = $('err-msg');
var roleTabs = document.querySelectorAll('.role-tab');

/* ── PAGE ROUTER ── */
function showPage(pg) {
  [pgLogin, pgUser, pgAdmin].forEach(function(p) {
    p.classList.remove('active');
    p.style.display = '';
  });
  pg.style.display = 'flex';
  requestAnimationFrame(function() { pg.classList.add('active'); });
}

/* ── TOAST ── */
function toast(msg, type) {
  var t = $('toast');
  t.textContent = msg;
  t.className = 'toast ' + (type || '');
  requestAnimationFrame(function() { t.classList.add('show'); });
  clearTimeout(t._timer);
  t._timer = setTimeout(function() { t.classList.remove('show'); }, 3000);
}

/* ══════════════════════
   ROLE TABS
══════════════════════ */
roleTabs.forEach(function(btn) {
  btn.addEventListener('click', function() {
    roleTabs.forEach(function(b) { b.classList.remove('active'); });
    btn.classList.add('active');
    currentRole = btn.getAttribute('data-role');
    errMsg.textContent = '';
    inpEmail.placeholder = currentRole === 'admin'
      ? 'admin@physicsvault.edu'
      : 'user@physicsvault.edu';
  });
});

/* ══════════════════════
   FILL CREDENTIALS
══════════════════════ */
function fillCreds(role) {
  var cred = USERS[role];
  inpEmail.value = cred.email;
  inpPass.value  = cred.password;
  roleTabs.forEach(function(b) { b.classList.remove('active'); });
  document.querySelector('.role-tab[data-role="' + role + '"]').classList.add('active');
  currentRole = role;
  errMsg.textContent = '';
  toast('Credentials filled for ' + (role === 'admin' ? 'Admin' : 'User'), 'ok');
}

/* ══════════════════════
   PASSWORD TOGGLE
══════════════════════ */
$('tp-btn').addEventListener('click', function() {
  var isText = inpPass.type === 'text';
  inpPass.type = isText ? 'password' : 'text';
  $('tp-btn').textContent = isText ? '\uD83D\uDC41' : '\uD83D\uDE48';
});

/* ══════════════════════
   LOGIN
══════════════════════ */
$('btn-signin').addEventListener('click', doLogin);
[inpEmail, inpPass].forEach(function(el) {
  el.addEventListener('keydown', function(e) { if (e.key === 'Enter') doLogin(); });
});

function doLogin() {
  errMsg.textContent = '';
  var email = inpEmail.value.trim().toLowerCase();
  var pass  = inpPass.value;

  if (!email || !pass) {
    errMsg.textContent = 'Please fill in both fields.';
    return;
  }

  var cred = USERS[currentRole];
  if (email !== cred.email || pass !== cred.password) {
    errMsg.textContent = 'Wrong email or password for ' + currentRole + ' role.';
    var btn = $('btn-signin');
    btn.classList.add('shaking');
    setTimeout(function() { btn.classList.remove('shaking'); }, 400);
    return;
  }

  if (currentRole === 'admin') {
    $('admin-email-disp').textContent = email;
    showPage(pgAdmin);
    renderAdmin();
    loadFromSupabase('admin');
  } else {
    $('user-email-disp').textContent = email;
    showPage(pgUser);
    renderUser();
    loadFromSupabase('user');
  }
}

function logout() {
  closeModal();
  inpEmail.value = '';
  inpPass.value  = '';
  errMsg.textContent = '';
  showPage(pgLogin);
}

/* ══════════════════════
   ESCAPE HTML
══════════════════════ */
function esc(s) {
  var d = document.createElement('div');
  d.appendChild(document.createTextNode(String(s || '')));
  return d.innerHTML;
}

/* ══════════════════════
   RENDER — USER GRID
══════════════════════ */
function renderUser() {
  var grid  = $('user-grid');
  var empty = $('user-empty');
  var cnt   = $('user-count');
  grid.innerHTML = '';

  if (!videos.length) {
    empty.style.display = 'block';
    cnt.textContent = '';
    return;
  }
  empty.style.display = 'none';
  cnt.textContent = videos.length + ' video' + (videos.length !== 1 ? 's' : '') + ' available';

  videos.forEach(function(v, i) {
    var card = document.createElement('div');
    card.className = 'vcard';
    card.style.animationDelay = (i * 0.07) + 's';
    card.innerHTML =
      '<div class="vthumb">' +
        '<video src="' + esc(v.url) + '" muted preload="metadata"></video>' +
        '<div class="vplay"><div class="vplay-btn">&#9654;</div></div>' +
      '</div>' +
      '<div class="vinfo">' +
        '<h3>' + esc(v.title) + '</h3>' +
        '<p>' + esc(v.desc || 'No description.') + '</p>' +
        '<span class="vmeta">' + esc(v.date) + '</span>' +
      '</div>';
    card.addEventListener('click', function() { openModal(v); });
    grid.appendChild(card);
  });
}

/* ══════════════════════
   RENDER — ADMIN LIST
══════════════════════ */
function renderAdmin() {
  var list  = $('admin-list');
  var empty = $('admin-empty');
  var cnt   = $('admin-count');
  list.innerHTML = '';
  cnt.textContent = videos.length + ' video' + (videos.length !== 1 ? 's' : '');

  if (!videos.length) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  videos.forEach(function(v, i) {
    var card = document.createElement('div');
    card.className = 'acard';
    card.style.animationDelay = (i * 0.06) + 's';
    card.innerHTML =
      '<div class="athumb">' +
        '<video src="' + esc(v.url) + '" muted preload="metadata"></video>' +
      '</div>' +
      '<div class="ainfo">' +
        '<h3>' + esc(v.title) + '</h3>' +
        '<p>' + esc(v.desc || 'No description.') + '</p>' +
        '<span class="ameta">' + esc(v.filename) + ' &middot; ' + esc(v.date) + '</span>' +
      '</div>' +
      '<div class="abtns">' +
        '<button class="btn-act btn-view" type="button">&#9654; View</button>' +
        '<button class="btn-act btn-del"  type="button">&#10005; Delete</button>' +
      '</div>';
    card.querySelector('.btn-view').addEventListener('click', function() { openModal(v); });
    card.querySelector('.btn-del').addEventListener('click',  function() { deleteVid(v.id, card); });
    list.appendChild(card);
  });
}

function deleteVid(id, card) {
  if (!confirm('Delete this video? This cannot be undone.')) return;
  card.style.transition = 'opacity .3s, transform .3s';
  card.style.opacity    = '0';
  card.style.transform  = 'translateX(20px)';
  setTimeout(function() {
    videos = videos.filter(function(v) { return v.id !== id; });
    deleteFromSupabase(id);
    renderAdmin();
  }, 300);
  toast('Video deleted', 'ok');
}

/* ══════════════════════
   SUPABASE INTEGRATION
══════════════════════ */
function checkSupabase() {
  return (
    typeof supabase       !== 'undefined' &&
    typeof SUPABASE_URL   !== 'undefined' &&
    !SUPABASE_URL.includes('YOUR_')
  );
}

async function loadFromSupabase(role) {
  if (!checkSupabase()) return;
  try {
    var result = await supabase
      .from('videos')
      .select('*')
      .order('created_at', { ascending: false });
    if (result.error) throw result.error;
    if (result.data && result.data.length) {
      videos = result.data.map(function(v) {
        return {
          id:          v.id,
          title:       v.title,
          desc:        v.description,
          url:         v.public_url,
          filename:    v.filename || '',
          storagePath: v.storage_path,
          date:        formatDate(v.created_at)
        };
      });
      role === 'admin' ? renderAdmin() : renderUser();
    }
  } catch(e) {
    console.warn('Supabase load error:', e.message);
  }
}

async function saveToSupabase(title, desc, url, filename, storagePath) {
  if (!checkSupabase()) return;
  try {
    await supabase.from('videos').insert([{
      title:        title,
      description:  desc,
      public_url:   url,
      filename:     filename,
      storage_path: storagePath,
      created_at:   new Date().toISOString()
    }]);
  } catch(e) {
    console.warn('Supabase save error:', e.message);
  }
}

async function deleteFromSupabase(id) {
  if (!checkSupabase()) return;
  try {
    var v = videos.find(function(x) { return x.id === id; });
    if (v && v.storagePath) {
      await supabase.storage.from('videos').remove([v.storagePath]);
    }
    await supabase.from('videos').delete().eq('id', id);
  } catch(e) {
    console.warn('Supabase delete error:', e.message);
  }
}

/* ══════════════════════
   DROP ZONE
══════════════════════ */
var dz       = $('dropzone');
var fi       = $('file-input');
var dzInner  = $('dz-inner');
var dzPrev   = $('dz-prev');

dz.addEventListener('click', function(e) {
  if (!$('btn-clear').contains(e.target)) fi.click();
});
dz.addEventListener('dragover',  function(e) { e.preventDefault(); dz.classList.add('over'); });
dz.addEventListener('dragleave', function()  { dz.classList.remove('over'); });
dz.addEventListener('drop', function(e) {
  e.preventDefault();
  dz.classList.remove('over');
  var f = e.dataTransfer.files[0];
  if (f && f.type.startsWith('video/')) setFile(f);
  else toast('Please drop a valid video file', 'er');
});
fi.addEventListener('change', function() {
  if (fi.files[0]) setFile(fi.files[0]);
});

function setFile(f) {
  selectedFile = f;
  $('prev-vid').src = URL.createObjectURL(f);
  $('dz-fname').textContent = f.name;
  dzInner.style.display = 'none';
  dzPrev.style.display  = 'block';
  setStatus('');
}

$('btn-clear').addEventListener('click', function(e) {
  e.stopPropagation();
  clearFile();
});

function clearFile() {
  selectedFile  = null;
  fi.value      = '';
  $('prev-vid').src = '';
  dzInner.style.display          = 'block';
  dzPrev.style.display           = 'none';
  $('prog-wrap').style.display   = 'none';
  setProgress(0);
  setStatus('');
}

function setProgress(p) {
  $('prog-fill').style.width = p + '%';
  $('prog-pct').textContent  = p + '%';
}

function setStatus(msg, type) {
  var el = $('ul-status');
  el.textContent = msg;
  el.className   = 'ul-status ' + (type || '');
}

/* ══════════════════════
   UPLOAD
══════════════════════ */
$('btn-upload').addEventListener('click', doUpload);

async function doUpload() {
  var title = $('inp-title').value.trim();
  var desc  = $('inp-desc').value.trim();

  if (!selectedFile) { setStatus('Please select a video file first.', 'er'); return; }
  if (!title)        { setStatus('Please enter a video title.', 'er');       return; }

  var btn = $('btn-upload');
  btn.disabled    = true;
  btn.textContent = 'Uploading...';
  $('prog-wrap').style.display = 'flex';
  setProgress(0);
  setStatus('');

  var url         = URL.createObjectURL(selectedFile);
  var storagePath = '';

  if (checkSupabase()) {
    /* ── Upload to Supabase Storage ── */
    try {
      var ext = selectedFile.name.split('.').pop();
      storagePath = Date.now() + '_' + Math.random().toString(36).slice(2) + '.' + ext;

      var pct = 0;
      var iv  = setInterval(function() {
        pct = Math.min(pct + Math.random() * 15, 85);
        setProgress(Math.round(pct));
      }, 250);

      var up = await supabase.storage
        .from('videos')
        .upload(storagePath, selectedFile, { cacheControl: '3600', upsert: false });

      clearInterval(iv);
      if (up.error) throw up.error;

      setProgress(90);
      var ud = supabase.storage.from('videos').getPublicUrl(storagePath);
      url = ud.data.publicUrl;
      setProgress(95);

    } catch(e) {
      btn.disabled    = false;
      btn.textContent = '\u2B06 Upload Video';
      $('prog-wrap').style.display = 'none';
      setStatus('Upload failed: ' + e.message, 'er');
      toast('Upload failed!', 'er');
      return;
    }
  } else {
    /* ── Demo mode (no Supabase) ── */
    var pct2 = 0;
    var iv2  = setInterval(function() {
      pct2 = Math.min(pct2 + Math.random() * 20, 95);
      setProgress(Math.round(pct2));
    }, 200);
    await new Promise(function(res) { setTimeout(res, 1000); });
    clearInterval(iv2);
  }

  setProgress(100);

  var newVideo = {
    id:          Date.now(),
    title:       title,
    desc:        desc,
    url:         url,
    filename:    selectedFile.name,
    storagePath: storagePath,
    date:        new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
  };
  videos.unshift(newVideo);

  await saveToSupabase(title, desc, url, selectedFile.name, storagePath);

  $('inp-title').value = '';
  $('inp-desc').value  = '';
  clearFile();

  btn.disabled    = false;
  btn.textContent = '\u2B06 Upload Video';
  setStatus('Video uploaded successfully!', 'ok');
  toast('Video uploaded!', 'ok');
  setTimeout(function() { setStatus(''); }, 3500);
  renderAdmin();
}

/* ══════════════════════
   VIDEO MODAL
══════════════════════ */
function openModal(v) {
  $('modal-vid').src           = v.url;
  $('modal-title').textContent = v.title;
  $('modal-desc').textContent  = v.desc || '';
  $('modal').classList.add('open');
  $('modal-vid').play();
}

function closeModal() {
  $('modal').classList.remove('open');
  $('modal-vid').pause();
  $('modal-vid').src = '';
}

$('modal').addEventListener('click', function(e) {
  if (e.target === $('modal')) closeModal();
});
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') closeModal();
});

/* ── DATE FORMATTER ── */
function formatDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric'
  });
}

/* ── START ── */
showPage(pgLogin);
