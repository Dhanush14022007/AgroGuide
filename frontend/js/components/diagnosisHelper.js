/**
 * Guided Diagnosis Photo Helper & Progress Strip (sits cleanly above the Advisory Form).
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderDiagnosisHelper(container, { photoDataUrl, photoName, bilingual, onPhotoChange, onJumpToReport }) {
  container.innerHTML = `
    <section class="card diag-helper-card" aria-label="Guided Diagnosis Steps">
      <div class="diag-steps-strip">
        <span class="diag-step-pill is-done">1. Select Crop</span>
        <span class="diag-step-pill ${photoDataUrl ? "is-done" : "is-active"}">2. Add Photo / Symptoms</span>
        <span class="diag-step-pill">3. Possible Diagnosis</span>
        <span class="diag-step-pill">4. Safe Next Steps</span>
      </div>

      <div class="diag-photo-row">
        <div>
          <strong style="display:block;font-size:0.95rem;">
            ${bilingual ? "📷 ಎಲೆ ಅಥವಾ ಬೆಳೆಯ ಫೋಟೋ ಸೇರಿಸಿ (Optional Crop Photo)" : "📷 Upload Leaf / Crop Photograph (Optional)"}
          </strong>
          <p style="font-size:0.83rem;color:var(--ink-secondary);margin:0.2rem 0 0;">
            Keep a photo beside your diagnosis report to compare spots, curling, or insects while selecting symptoms below.
          </p>
          <div style="display:flex;flex-wrap:wrap;gap:0.5rem;margin-top:0.65rem;">
            <label class="btn-secondary" for="diag-photo-input" style="cursor:pointer;">
              ${photoDataUrl ? "Change Photo" : "Choose / Take Photo"}
            </label>
            <input id="diag-photo-input" type="file" accept="image/*" capture="environment" class="sr-only" />
            ${
              photoDataUrl
                ? `<button type="button" id="diag-photo-clear" class="btn-secondary">Remove Photo</button>`
                : ""
            }
            <button type="button" id="diag-jump-report" class="btn-secondary">View Current Diagnosis ↓</button>
          </div>
        </div>

        ${
          photoDataUrl
            ? `
          <div class="diag-photo-preview">
            <img src="${photoDataUrl}" alt="Uploaded crop symptom preview: ${escapeHtml(photoName || "crop photo")}" />
            <span>${escapeHtml(photoName || "Uploaded photo")}</span>
          </div>
        `
            : `
          <div class="diag-photo-placeholder" aria-hidden="true">
            <span>🌿</span>
            <small>Photo preview appears here</small>
          </div>
        `
        }
      </div>
    </section>
  `;

  container.querySelector("#diag-photo-input")?.addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onPhotoChange({ photoDataUrl: String(reader.result || ""), photoName: file.name });
    };
    reader.readAsDataURL(file);
  });

  container.querySelector("#diag-photo-clear")?.addEventListener("click", () => {
    onPhotoChange({ photoDataUrl: "", photoName: "" });
  });

  container.querySelector("#diag-jump-report")?.addEventListener("click", onJumpToReport);
}
