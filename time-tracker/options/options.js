const DEFAULT_TAGS = {
  'Work': '#4285f4',
  'Social': '#ea4335',
  'Entertainment': '#fbbc04',
  'Shopping': '#34a853',
  'News': '#9c27b0',
  'Other': '#607d8b'
};

let isDarkMode = false;

const DEFAULT_DOMAIN_TAGS = {
  'youtube.com': 'Entertainment',
  'youtu.be': 'Entertainment',
  'tiktok.com': 'Entertainment',
  'twitch.tv': 'Entertainment',
  'netflix.com': 'Entertainment',
  'spotify.com': 'Entertainment',
  'soundcloud.com': 'Entertainment',
  'vimeo.com': 'Entertainment',
  'dailymotion.com': 'Entertainment',
  'facebook.com': 'Social',
  'twitter.com': 'Social',
  'x.com': 'Social',
  'instagram.com': 'Social',
  'linkedin.com': 'Social',
  'reddit.com': 'Social',
  'discord.com': 'Social',
  'discordapp.com': 'Social',
  'slack.com': 'Social',
  'messenger.com': 'Social',
  'whatsapp.com': 'Social',
  'telegram.org': 'Social',
  'snapchat.com': 'Social',
  'pinterest.com': 'Social',
  'github.com': 'Work',
  'gitlab.com': 'Work',
  'bitbucket.org': 'Work',
  'stackoverflow.com': 'Work',
  'stackexchange.com': 'Work',
  'notion.so': 'Work',
  'figma.com': 'Work',
  'trello.com': 'Work',
  'asana.com': 'Work',
  'jira.com': 'Work',
  'atlassian.net': 'Work',
  'confluence.com': 'Work',
  'docker.com': 'Work',
  'npmjs.com': 'Work',
  'pypi.org': 'Work',
  'aws.amazon.com': 'Work',
  'azure.microsoft.com': 'Work',
  'cloud.google.com': 'Work',
  'vercel.com': 'Work',
  'netlify.com': 'Work',
  'heroku.com': 'Work',
  'digitalocean.com': 'Work',
  'amazon.com': 'Shopping',
  'ebay.com': 'Shopping',
  'walmart.com': 'Shopping',
  'target.com': 'Shopping',
  'bestbuy.com': 'Shopping',
  'etsy.com': 'Shopping',
  'aliexpress.com': 'Shopping',
  'shopify.com': 'Shopping',
  'cnn.com': 'News',
  'bbc.com': 'News',
  'nytimes.com': 'News',
  'washingtonpost.com': 'News',
  'theguardian.com': 'News',
  'reuters.com': 'News',
  'apnews.com': 'News',
  'news.ycombinator.com': 'News',
  'bing.com': 'Other',
  'google.com': 'Other',
  'duckduckgo.com': 'Other',
  'yahoo.com': 'Other',
  'wikipedia.org': 'Other',
  'gmail.com': 'Other',
  'mail.google.com': 'Other',
  'outlook.com': 'Other'
};

async function getTagColors() {
  const result = await browser.storage.local.get('tagColors');
  return result.tagColors || DEFAULT_TAGS;
}

async function saveTagColors(tagColors) {
  await browser.storage.local.set({ tagColors });
}

async function getTags() {
  const result = await browser.storage.local.get('tags');
  return result.tags || {};
}

async function saveTags(tags) {
  await browser.storage.local.set({ tags });
}

async function getTimeData() {
  const result = await browser.storage.local.get('timeData');
  return result.timeData || {};
}

async function getTheme() {
  const result = await browser.storage.local.get('theme');
  return result.theme || 'light';
}

async function saveTheme(theme) {
  await browser.storage.local.set({ theme });
}

function applyTheme(theme) {
  isDarkMode = theme === 'dark';
  document.documentElement.setAttribute('data-theme', theme);
  document.getElementById('themeToggle').textContent = isDarkMode ? '☀️' : '🌙';
}

function getAllDomains(timeData) {
  const domains = new Set();
  for (const date of Object.keys(timeData)) {
    for (const domain of Object.keys(timeData[date])) {
      domains.add(domain);
    }
  }
  return Array.from(domains).sort();
}

async function renderTagsList() {
  const tagColors = await getTagColors();
  const list = document.getElementById('tagsList');
  list.innerHTML = '';
  
  for (const [name, color] of Object.entries(tagColors)) {
    const li = document.createElement('li');
    li.innerHTML = `
      <span class="tag-color-preview" style="background: ${color}"></span>
      <span class="tag-name">${name}</span>
      <div class="tag-actions">
        <button class="edit-btn" data-tag="${name}">Edit</button>
        <button class="delete delete-btn" data-tag="${name}">Delete</button>
      </div>
    `;
    list.appendChild(li);
  }
  
  list.querySelectorAll('.edit-btn').forEach(btn => {
    btn.addEventListener('click', () => editTag(btn.dataset.tag));
  });
  
  list.querySelectorAll('.delete-btn').forEach(btn => {
    btn.addEventListener('click', () => deleteTag(btn.dataset.tag));
  });
}

async function addTag() {
  const nameInput = document.getElementById('newTagName');
  const colorInput = document.getElementById('newTagColor');
  
  const name = nameInput.value.trim();
  const color = colorInput.value;
  
  if (!name) {
    alert('Please enter a tag name');
    return;
  }
  
  const tagColors = await getTagColors();
  
  if (tagColors[name]) {
    alert('Tag already exists');
    return;
  }
  
  tagColors[name] = color;
  await saveTagColors(tagColors);
  
  nameInput.value = '';
  await renderTagsList();
  await renderDomainsList();
}

async function editTag(oldName) {
  const tagColors = await getTagColors();
  const oldColor = tagColors[oldName];
  
  const li = event.target.closest('li');
  li.innerHTML = `
    <input type="color" class="edit-color-input" value="${oldColor}">
    <input type="text" class="edit-tag-input" value="${oldName}" maxlength="20">
    <div class="tag-actions">
      <button class="save-btn">Save</button>
      <button class="cancel-btn">Cancel</button>
    </div>
  `;
  
  li.querySelector('.save-btn').addEventListener('click', async () => {
    const newName = li.querySelector('.edit-tag-input').value.trim();
    const newColor = li.querySelector('.edit-color-input').value;
    
    if (!newName) {
      alert('Tag name cannot be empty');
      return;
    }
    
    if (newName !== oldName && tagColors[newName]) {
      alert('Tag already exists');
      return;
    }
    
    delete tagColors[oldName];
    tagColors[newName] = newColor;
    await saveTagColors(tagColors);
    
    if (newName !== oldName) {
      const tags = await getTags();
      for (const domain of Object.keys(tags)) {
        if (tags[domain] === oldName) {
          tags[domain] = newName;
        }
      }
      await saveTags(tags);
    }
    
    await renderTagsList();
    await renderDomainsList();
  });
  
  li.querySelector('.cancel-btn').addEventListener('click', renderTagsList);
}

async function deleteTag(name) {
  const tagColors = await getTagColors();
  
  if (Object.keys(tagColors).length <= 1) {
    alert('Cannot delete the last tag');
    return;
  }
  
  if (!confirm(`Delete tag "${name}"? Domains with this tag will be set to "Other".`)) {
    return;
  }
  
  delete tagColors[name];
  await saveTagColors(tagColors);
  
  const tags = await getTags();
  for (const domain of Object.keys(tags)) {
    if (tags[domain] === name) {
      delete tags[domain];
    }
  }
  await saveTags(tags);
  
  await renderTagsList();
  await renderDomainsList();
}

async function renderDomainsList(filter = '') {
  const timeData = await getTimeData();
  const tags = await getTags();
  const tagColors = await getTagColors();
  const domains = getAllDomains(timeData);
  
  const filtered = filter
    ? domains.filter(d => d.toLowerCase().includes(filter.toLowerCase()))
    : domains;
  
  const list = document.getElementById('domainsList');
  list.innerHTML = '';
  
  if (filtered.length === 0) {
    list.innerHTML = '<li style="color: #999; padding: 20px; text-align: center;">No domains tracked yet</li>';
    return;
  }
  
  for (const domain of filtered) {
    const currentTag = tags[domain] || DEFAULT_DOMAIN_TAGS[domain] || 'Other';
    const li = document.createElement('li');
    
    const select = document.createElement('select');
    select.dataset.domain = domain;
    
    for (const tagName of Object.keys(tagColors)) {
      const option = document.createElement('option');
      option.value = tagName;
      option.textContent = tagName;
      if (tagName === currentTag) {
        option.selected = true;
      }
      select.appendChild(option);
    }
    
    select.addEventListener('change', async (e) => {
      const tags = await getTags();
      tags[e.target.dataset.domain] = e.target.value;
      await saveTags(tags);
    });
    
    li.innerHTML = `<span class="domain-name" title="${domain}">${domain}</span>`;
    li.appendChild(select);
    list.appendChild(li);
  }
}

async function exportData() {
  const timeData = await getTimeData();
  const tags = await getTags();
  const tagColors = await getTagColors();
  
  const data = {
    exportedAt: new Date().toISOString(),
    timeData,
    tags,
    tagColors
  };
  
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `time-tracker-export-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
}

document.getElementById('addTagBtn').addEventListener('click', addTag);

document.getElementById('newTagName').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') addTag();
});

document.getElementById('domainSearch').addEventListener('input', (e) => {
  renderDomainsList(e.target.value);
});

document.getElementById('exportBtn').addEventListener('click', exportData);

document.getElementById('themeToggle').addEventListener('click', async () => {
  const newTheme = isDarkMode ? 'light' : 'dark';
  applyTheme(newTheme);
  await saveTheme(newTheme);
});

document.addEventListener('DOMContentLoaded', async () => {
  const theme = await getTheme();
  applyTheme(theme);
  await renderTagsList();
  await renderDomainsList();
});
