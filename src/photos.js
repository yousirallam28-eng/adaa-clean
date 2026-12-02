/* Evaluation photo: the evaluator can take a picture (phone camera) or pick one and attach it to the evaluation.
   The photo is shrunk in the browser before it is sent, and the server deletes it automatically after PHOTO_KEEP_DAYS days.
   The evaluation itself (scores and notes) stays; only the picture goes away. */
const PHOTO_KEEP_DAYS = 7;
const PHOTO_MAX_SIDE = 1280;
const PHOTO_QUALITY = 0.72;
const evalPhoto = { data: null, remove: false, existingUrl: '' };

function resetEvalPhoto(existingUrl) { evalPhoto.data = null; evalPhoto.remove = false; evalPhoto.existingUrl = existingUrl || ''; }

function photoFieldHtml() {
  return `<div class="form-section-title">صورة مرفقة (اختياري)</div>
  <div class="photo-field" id="eval-photo-field">
    <div class="photo-preview" id="eval-photo-preview" hidden><img id="eval-photo-img" alt="صورة التقييم"></div>
    <div class="photo-actions">
      <label class="btn btn-secondary photo-pick" for="eval-photo-input">📷 تصوير أو اختيار صورة</label>
      <input id="eval-photo-input" type="file" accept="image/*" capture="environment" hidden>
      <button type="button" class="btn btn-secondary btn-small" id="eval-photo-remove" hidden>إزالة الصورة</button>
    </div>
    <p class="photo-note">تُحذف الصورة تلقائيًا من السحابة بعد ${PHOTO_KEEP_DAYS} أيام. التقييم يبقى كما هو.</p>
    <div id="eval-photo-error" class="photo-error"></div>
  </div>`;
}

function refreshPhotoField() {
  const preview = document.getElementById('eval-photo-preview'); if (!preview) return;
  const img = document.getElementById('eval-photo-img'), removeBtn = document.getElementById('eval-photo-remove');
  const src = evalPhoto.data || (!evalPhoto.remove ? evalPhoto.existingUrl : '');
  if (src) { img.src = src; preview.hidden = false; removeBtn.hidden = false; }
  else { img.removeAttribute('src'); preview.hidden = true; removeBtn.hidden = true; }
}

function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('تعذر قراءة الصورة.')); };
    img.src = url;
  });
}

async function compressPhoto(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error('اختر ملف صورة.');
  const img = await loadImageFile(file);
  const scale = Math.min(1, PHOTO_MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale)); canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', PHOTO_QUALITY);
}

function photoDetailHtml(e) {
  if (!e || !e.photoUrl) return '';
  let note = `تُحذف تلقائيًا بعد ${PHOTO_KEEP_DAYS} أيام من إضافتها.`;
  if (e.photoExpiresAt) { const d = new Date(e.photoExpiresAt); if (!isNaN(d)) note = `تُحذف تلقائيًا بتاريخ ${new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(d)}.`; }
  return `<div class="form-section-title">الصورة المرفقة</div><div class="photo-detail"><a href="${esc(e.photoUrl)}" target="_blank" rel="noopener"><img src="${esc(e.photoUrl)}" alt="صورة التقييم"></a><p class="photo-note">${note}</p></div>`;
}

document.addEventListener('change', async event => {
  const input = event.target; if (!input || input.id !== 'eval-photo-input') return;
  const errorBox = document.getElementById('eval-photo-error'); errorBox.textContent = '';
  const file = input.files && input.files[0]; if (!file) return;
  try { evalPhoto.data = await compressPhoto(file); evalPhoto.remove = false; refreshPhotoField(); }
  catch (error) { errorBox.textContent = error.message || 'تعذر إضافة الصورة.'; }
  input.value = '';
});
document.addEventListener('click', event => {
  if (!event.target || event.target.id !== 'eval-photo-remove') return;
  evalPhoto.data = null; evalPhoto.remove = Boolean(evalPhoto.existingUrl); refreshPhotoField();
});
