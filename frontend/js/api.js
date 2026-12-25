/**
 * AgroGuide REST API client.
 */

export async function fetchCatalog() {
  const res = await fetch("/api/catalog");
  if (!res.ok) {
    throw new Error(`Failed to load agronomy catalog (${res.status})`);
  }
  return res.json();
}

export async function fetchKarnatakaIpm() {
  const res = await fetch("/api/karnataka-ipm");
  if (!res.ok) {
    throw new Error(`Failed to load Karnataka IPM dataset (${res.status})`);
  }
  return res.json();
}

export async function generateAdvisory(payload) {
  const res = await fetch("/api/advisory/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || `Advisory generation failed (${res.status})`);
  }
  return data;
}

export async function listSavedAdvisories() {
  const res = await fetch("/api/advisories");
  if (!res.ok) {
    throw new Error(`Failed to load saved advisories (${res.status})`);
  }
  return res.json();
}

export async function getSavedAdvisory(reportId) {
  const res = await fetch(`/api/advisories/${encodeURIComponent(reportId)}`);
  if (!res.ok) {
    throw new Error(`Advisory report not found (${res.status})`);
  }
  return res.json();
}

export async function deleteSavedAdvisory(reportId) {
  const res = await fetch(`/api/advisories/${encodeURIComponent(reportId)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    throw new Error(`Failed to delete report (${res.status})`);
  }
  return res.json();
}
