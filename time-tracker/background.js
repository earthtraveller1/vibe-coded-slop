let currentTab = null;
let startTime = null;
let isWindowFocused = true;

const DEFAULT_TAGS = {
  'Work': '#4285f4',
  'Social': '#ea4335',
  'Entertainment': '#fbbc04',
  'Shopping': '#34a853',
  'News': '#9c27b0',
  'Other': '#607d8b'
};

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

function extractDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch (e) {
    return null;
  }
}

function getDateKey() {
  return new Date().toISOString().split('T')[0];
}

async function getTimeData() {
  const result = await browser.storage.local.get('timeData');
  return result.timeData || {};
}

async function saveTimeData(timeData) {
  await browser.storage.local.set({ timeData });
}

async function getTags() {
  const result = await browser.storage.local.get('tags');
  return result.tags || {};
}

async function saveTags(tags) {
  await browser.storage.local.set({ tags });
}

async function getTagColors() {
  const result = await browser.storage.local.get('tagColors');
  if (!result.tagColors) {
    await browser.storage.local.set({ tagColors: DEFAULT_TAGS });
    return DEFAULT_TAGS;
  }
  return result.tagColors;
}

async function initializeDefaultTags() {
  const existing = await browser.storage.local.get('tagColors');
  if (!existing.tagColors) {
    await browser.storage.local.set({ tagColors: DEFAULT_TAGS });
  }
}

async function initializeDomainTag(domain) {
  const tags = await getTags();
  if (tags[domain]) return;
  
  if (DEFAULT_DOMAIN_TAGS[domain]) {
    tags[domain] = DEFAULT_DOMAIN_TAGS[domain];
    await saveTags(tags);
  }
}

async function recordTime(domain, seconds) {
  if (!domain || seconds <= 0) return;
  
  const timeData = await getTimeData();
  const dateKey = getDateKey();
  
  if (!timeData[dateKey]) {
    timeData[dateKey] = {};
  }
  
  if (!timeData[dateKey][domain]) {
    timeData[dateKey][domain] = 0;
  }
  
  timeData[dateKey][domain] += seconds;
  await saveTimeData(timeData);
}

async function updateTracking() {
  if (currentTab && startTime && isWindowFocused) {
    const elapsed = Math.floor((Date.now() - startTime) / 1000);
    if (elapsed > 0) {
      await recordTime(currentTab, elapsed);
    }
  }
}

async function startTracking(url) {
  await updateTracking();
  
  const domain = extractDomain(url);
  if (domain) {
    currentTab = domain;
    startTime = Date.now();
    await initializeDomainTag(domain);
  } else {
    currentTab = null;
    startTime = null;
  }
}

async function stopTracking() {
  await updateTracking();
  currentTab = null;
  startTime = null;
}

browser.tabs.onActivated.addListener(async (activeInfo) => {
  const tab = await browser.tabs.get(activeInfo.tabId);
  if (tab.url) {
    await startTracking(tab.url);
  }
});

browser.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  if (changeInfo.url && tab.active) {
    await startTracking(changeInfo.url);
  }
});

browser.windows.onFocusChanged.addListener(async (windowId) => {
  if (windowId === browser.windows.WINDOW_ID_NONE) {
    isWindowFocused = false;
    await stopTracking();
  } else {
    isWindowFocused = true;
    const tabs = await browser.tabs.query({ active: true, windowId });
    if (tabs.length > 0 && tabs[0].url) {
      await startTracking(tabs[0].url);
    }
  }
});

setInterval(updateTracking, 5000);

initializeDefaultTags();
