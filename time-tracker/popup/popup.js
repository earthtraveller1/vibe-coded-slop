let chart = null;
let chartMode = 'tags';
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

const CHART_COLORS = [
  '#4285f4', '#ea4335', '#fbbc04', '#34a853', '#9c27b0', '#00bcd4',
  '#ff5722', '#795548', '#607d8b', '#e91e63', '#009688', '#ff9800',
  '#673ab7', '#03a9f4', '#8bc34a', '#cddc39', '#ffc107', '#ffeb3b'
];

function formatTime(seconds) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  const hours = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  return `${hours}h ${mins}m`;
}

function getDateRange(range) {
  const now = new Date();
  const dates = [];
  
  if (range === 'today') {
    dates.push(now.toISOString().split('T')[0]);
  } else if (range === 'week') {
    for (let i = 0; i < 7; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }
  } else if (range === 'month') {
    for (let i = 0; i < 30; i++) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      dates.push(d.toISOString().split('T')[0]);
    }
  } else {
    return null;
  }
  
  return dates;
}

async function getTimeData() {
  const result = await browser.storage.local.get('timeData');
  return result.timeData || {};
}

async function getTags() {
  const result = await browser.storage.local.get('tags');
  return result.tags || {};
}

async function getTagColors() {
  const result = await browser.storage.local.get('tagColors');
  return result.tagColors || {};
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

async function getCurrentTab() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  if (tabs.length > 0) {
    try {
      const url = new URL(tabs[0].url);
      return url.hostname.replace('www.', '');
    } catch (e) {
      return null;
    }
  }
  return null;
}

async function aggregateData(range) {
  const timeData = await getTimeData();
  const tags = await getTags();
  const dates = getDateRange(range);
  
  const aggregated = {};
  
  const processDate = (date) => {
    if (!timeData[date]) return;
    for (const [domain, seconds] of Object.entries(timeData[date])) {
      if (!aggregated[domain]) {
        aggregated[domain] = 0;
      }
      aggregated[domain] += seconds;
    }
  };
  
  if (dates) {
    dates.forEach(processDate);
  } else {
    Object.keys(timeData).forEach(processDate);
  }
  
  return { aggregated, tags };
}

async function renderChart(range) {
  const { aggregated, tags } = await aggregateData(range);
  const tagColors = await getTagColors();
  
  let chartData = [];
  
  if (chartMode === 'tags') {
    const tagTotals = {};
    
    for (const [domain, seconds] of Object.entries(aggregated)) {
      const tag = tags[domain] || DEFAULT_DOMAIN_TAGS[domain] || 'Other';
      if (!tagTotals[tag]) {
        tagTotals[tag] = 0;
      }
      tagTotals[tag] += seconds;
    }
    
    chartData = Object.entries(tagTotals)
      .sort((a, b) => b[1] - a[1])
      .map(([tag, time], i) => ({
        label: tag,
        time,
        color: tagColors[tag] || CHART_COLORS[i % CHART_COLORS.length]
      }));
  } else {
    chartData = Object.entries(aggregated)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([domain, time], i) => ({
        label: domain.length > 20 ? domain.substring(0, 18) + '...' : domain,
        time,
        color: CHART_COLORS[i % CHART_COLORS.length]
      }));
  }
  
  const noDataEl = document.getElementById('noData');
  const chartCanvas = document.getElementById('timeChart');
  
  if (chartData.length === 0) {
    noDataEl.style.display = 'block';
    chartCanvas.style.display = 'none';
    return;
  }
  
  noDataEl.style.display = 'none';
  chartCanvas.style.display = 'block';
  
  const data = {
    labels: chartData.map(d => d.label),
    datasets: [{
      data: chartData.map(d => d.time),
      backgroundColor: chartData.map(d => d.color),
      borderWidth: 0
    }]
  };
  
  if (chart) {
    chart.destroy();
  }
  
  const textColor = isDarkMode ? '#e8e8e8' : '#333';
  
  chart = new Chart(chartCanvas, {
    type: 'pie',
    data: data,
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            boxWidth: 12,
            padding: 8,
            font: { size: 11 },
            color: textColor
          }
        },
        tooltip: {
          callbacks: {
            label: function(context) {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((context.raw / total) * 100).toFixed(1);
              return `${formatTime(context.raw)} (${percentage}%)`;
            }
          }
        }
      }
    }
  });
}

async function renderSitesList(range) {
  const { aggregated, tags } = await aggregateData(range);
  const tagColors = await getTagColors();
  
  const sorted = Object.entries(aggregated).sort((a, b) => b[1] - a[1]).slice(0, 10);
  
  const list = document.getElementById('sitesList');
  list.innerHTML = '';
  
  for (const [domain, seconds] of sorted) {
    const li = document.createElement('li');
    const tag = tags[domain] || DEFAULT_DOMAIN_TAGS[domain] || 'Other';
    const color = tagColors[tag] || '#607d8b';
    
    li.innerHTML = `
      <div class="site-name">
        <span class="site-domain" title="${domain}">${domain}</span>
        <span class="tag-badge" style="background: ${color}">${tag}</span>
      </div>
      <span class="site-time">${formatTime(seconds)}</span>
    `;
    
    list.appendChild(li);
  }
}

async function populateTagSelect() {
  const tagColors = await getTagColors();
  const select = document.getElementById('currentTag');
  
  select.innerHTML = '';
  
  for (const tag of Object.keys(tagColors)) {
    const option = document.createElement('option');
    option.value = tag;
    option.textContent = tag;
    select.appendChild(option);
  }
}

async function init() {
  const theme = await getTheme();
  applyTheme(theme);
  
  const currentDomain = await getCurrentTab();
  document.getElementById('currentDomain').textContent = currentDomain || 'N/A';
  
  await populateTagSelect();
  
  if (currentDomain) {
    const tags = await getTags();
    const currentTag = tags[currentDomain] || DEFAULT_DOMAIN_TAGS[currentDomain] || 'Other';
    document.getElementById('currentTag').value = currentTag;
  }
  
  await renderChart('today');
  await renderSitesList('today');
}

document.getElementById('timeRange').addEventListener('change', async (e) => {
  await renderChart(e.target.value);
  await renderSitesList(e.target.value);
});

document.getElementById('currentTag').addEventListener('change', async (e) => {
  const domain = document.getElementById('currentDomain').textContent;
  if (domain && domain !== 'N/A') {
    const tags = await getTags();
    tags[domain] = e.target.value;
    await browser.storage.local.set({ tags });
    
    const range = document.getElementById('timeRange').value;
    await renderChart(range);
    await renderSitesList(range);
  }
});

document.getElementById('themeToggle').addEventListener('click', async () => {
  const newTheme = isDarkMode ? 'light' : 'dark';
  applyTheme(newTheme);
  await saveTheme(newTheme);
  
  const range = document.getElementById('timeRange').value;
  await renderChart(range);
});

document.getElementById('byTagsBtn').addEventListener('click', async () => {
  chartMode = 'tags';
  document.getElementById('byTagsBtn').classList.add('active');
  document.getElementById('bySitesBtn').classList.remove('active');
  await renderChart(document.getElementById('timeRange').value);
});

document.getElementById('bySitesBtn').addEventListener('click', async () => {
  chartMode = 'sites';
  document.getElementById('bySitesBtn').classList.add('active');
  document.getElementById('byTagsBtn').classList.remove('active');
  await renderChart(document.getElementById('timeRange').value);
});

document.getElementById('optionsBtn').addEventListener('click', () => {
  browser.runtime.openOptionsPage();
});

document.getElementById('clearDataBtn').addEventListener('click', async () => {
  if (confirm('Clear all time tracking data? This cannot be undone.')) {
    await browser.storage.local.set({ timeData: {} });
    const range = document.getElementById('timeRange').value;
    await renderChart(range);
    await renderSitesList(range);
  }
});

document.addEventListener('DOMContentLoaded', init);
