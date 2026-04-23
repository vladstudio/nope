const toggle = document.getElementById('toggle');
const editLink = document.getElementById('editLink');
const editor = document.getElementById('editor');
const domains = document.getElementById('domains');
const save = document.getElementById('save');
const status = document.getElementById('status');

const iconOff = document.getElementById('iconOff');
const iconOn = document.getElementById('iconOn');

function updateToggle(enabled) {
  toggle.className = enabled ? 'track on' : 'track';
  iconOff.classList.toggle('dim', enabled);
  iconOn.classList.toggle('dim', !enabled);
}

chrome.storage.local.get({ enabled: false, domains: [] }, (data) => {
  updateToggle(data.enabled);
  domains.value = data.domains.join('\n');
});

toggle.addEventListener('click', () => {
  chrome.storage.local.get({ enabled: false }, (data) => {
    const next = !data.enabled;
    chrome.storage.local.set({ enabled: next });
    updateToggle(next);
  });
});

editLink.addEventListener('click', () => {
  editor.classList.remove('hidden');
  editLink.classList.add('hidden');
});

save.addEventListener('click', () => {
  const list = domains.value
    .split('\n')
    .map(d => d.replace(/^(https?:\/\/)?(www\.)?/, '').split('/')[0].trim().toLowerCase())
    .filter(Boolean);
  chrome.storage.local.set({ domains: list });
  editor.classList.add('hidden');
  editLink.classList.remove('hidden');
  status.classList.remove('hidden');
  setTimeout(() => status.classList.add('hidden'), 1500);
});
