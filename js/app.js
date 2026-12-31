var startCardsData = [];
var submissionCardsData = [];
var characterCardsData = [];
var modCardsData = [];
var startCollectionData = [];
var submissionCollectionData = [];
var modCollectionData = [];
var characterMap = {};
var currentCardData = null;
var bindWorldbook = true;
var detailEditMode = false;
var associatedItems = [];
var showWbName = false;
var currentWbStatusTable = '';
var currentCreatedWbList = [];
var currentMountedWbList = [];

function isExtendedZoneView() {
    return hubView.type === 'mod' || hubView.type === 'char_profile';
}

function getActiveFavType() {
    if (hubView.type === 'mod') return 'mods';
    if (hubView.type === 'char_profile') return 'chars';
    if (hubView.type === 'theme' && hubView.key === '特殊风格' && hubView.sub === '社区二创') return 'subs';
    return 'starts';
}

function syncHeaderActionButtons() {
    var activeTab = document.querySelector('.tab-content.active');
    var inOpeningHub = Boolean(activeTab && activeTab.id === 'tab3');
    var detailTrigger = document.getElementById('detail-edit-trigger');
    var allowDetail = inOpeningHub && isExtendedZoneView();
    if (detailTrigger) detailTrigger.style.display = allowDetail ? '' : 'none';
    if (!allowDetail && detailEditMode) {
        detailEditMode = false;
        if (detailTrigger) detailTrigger.classList.remove('active');
    }
}

function switchTab(tabId) {
    var target = document.getElementById(tabId);
    if (!target) return;
    document.querySelectorAll('.tab-content').forEach(function(tab) { tab.classList.remove('active'); });
    document.querySelectorAll('.tab-btn').forEach(function(btn) { btn.classList.remove('active'); });
    target.classList.add('active');
    var buttons = document.querySelectorAll('.tab-btn');
    var activeBtn = null;
    buttons.forEach(function(btn) {
        if (btn.getAttribute('onclick') === "switchTab('" + tabId + "')") {
            btn.classList.add('active');
            activeBtn = btn;
        }
    });
    if (activeBtn) {
        var nav = activeBtn.closest('.tabs-nav');
        if (nav) {
            var btnLeft = activeBtn.offsetLeft;
            var btnWidth = activeBtn.offsetWidth;
            var navWidth = nav.offsetWidth;
            nav.scrollTo({ left: btnLeft - (navWidth - btnWidth) / 2, behavior: 'smooth' });
        }
    }

    var isCardTab = (tabId === 'tab3');
    if (!isCardTab) {
        closeModal('start-modal');
    }
    syncHeaderActionButtons();

    if (tabId === 'tab8') {
        refreshCreatedWorldbooks();
        refreshGlobalWorldbooks();
    }
    if (tabId === 'tab9') Worldview.open();
    if (isCardTab) {
        syncActiveFavButton();
        renderStartCards('start-cards-grid');
        if (hubView.type === 'home') {
            if (!hubSearchQuery) {
                applyTab3Scroll(getOpeningDefaultScrollTop());
            }
        } else {
            applyTab3Scroll(0);
        }
    }
}

function extractFilename(path) {
    var parts = path.split('/');
    var name = parts[parts.length - 1];
    name = name.replace(/\.json$/i, '');
    if (/^[a-z]+\d+-/.test(name)) {
        name = name.replace(/^[a-z]+\d+-/, '');
    }
    return name;
}

function resolveCollectionItems(collection) {
    var items = [];
    if (!collection.items) return items;
    collection.items.forEach(function(item) {
        var found = null;
        if (item.type === 'start') {
            found = startCardsData.find(function(c) { return c.id === item.id; });
        } else if (item.type === 'submission') {
            found = submissionCardsData.find(function(c) { return c.id === item.id; });
        } else if (item.type === 'mod') {
            found = modCardsData.find(function(c) { return c.id === item.id; });
        }
        if (found) items.push(found);
    });
    return items;
}

function getCollectionsForTab() {
    if (hubView.type === 'mod') return modCollectionData;
    if (hubView.type === 'char_profile') return [];
    return startCollectionData;
}

function toggleCollection(collectionEl) {
    var itemsDiv = collectionEl.querySelector('.collection-items');
    if (!itemsDiv) return;
    var isExpanded = itemsDiv.style.display !== 'none';
    if (isExpanded) {
        itemsDiv.style.display = 'none';
        collectionEl.classList.remove('expanded');
        var icon = collectionEl.querySelector('.collection-icon');
        if (icon) icon.textContent = '\uD83D\uDCC2';
    } else {
        itemsDiv.style.display = '';
        collectionEl.classList.add('expanded');
        var icon = collectionEl.querySelector('.collection-icon');
        if (icon) icon.textContent = '\uD83D\uDCC1';
    }
}

function renderCollectionCard(collection, idx, tabId) {
    var bgClass = collection.color ? 'card-bg-' + collection.color : 'card-bg-soft-rose';
    var resolvedItems = resolveCollectionItems(collection);
    var itemCount = resolvedItems.length;
    var collectionId = 'collection-' + tabId + '-' + idx;

    var html = '<div class="start-card collection-card ' + bgClass + '" data-collection-id="' + collectionId + '">';
    html += '<div class="card-filename">' + escapeHtml(collection.name) + '</div>';
    html += '<div class="collection-info">';
    html += '<span class="collection-icon">\uD83D\uDCC2</span>';
    html += '<span class="collection-count">' + itemCount + '\u9879</span>';
    html += '</div>';
    if (collection.tags && collection.tags.length > 0) {
        html += '<div class="card-tags">';
        collection.tags.forEach(function(tag) {
            html += '<span class="card-tag">#' + escapeHtml(tag) + '</span>';
        });
        html += '</div>';
    } else {
        html += '<div class="card-tags"></div>';
    }
    html += '<div class="collection-items" style="display:none">';
    resolvedItems.forEach(function(item) {
        var itemBgClass = item.color ? 'card-bg-' + item.color : 'card-bg-soft-green';
        var imgClass = item.image ? ' has-image' : '';
        html += '<div class="start-card collection-item ' + itemBgClass + imgClass + '" data-id="' + item.id + '">';
        html += '<div class="card-filename">' + escapeHtml(item._filename) + '</div>';
        if (item.image) {
            html += '<div class="card-image"><img src="' + escapeHtml(item.image) + '" alt="" loading="lazy"></div>';
        }
        if (item.tags && item.tags.length > 0) {
            html += '<div class="card-tags">';
            item.tags.forEach(function(tag) {
                html += '<span class="card-tag">#' + escapeHtml(tag) + '</span>';
            });
            html += '</div>';
        } else {
            html += '<div class="card-tags"></div>';
        }
        html += '</div>';
    });
    html += '</div>';
    html += '</div>';
    return html;
}

async function loadCards(mode, files) {
    return Promise.all(files.map(async function(file) {
        var path = mode.root + file;
        var response = await fetch(path);
        if (!response.ok) throw new Error(path + ' HTTP ' + response.status);
        var data = await response.json();
        data._filename = extractFilename(file);
        return data;
    }));
}

/* ==================== 开局页：自动轮播横幅 + 影视站式索引 + 首页橱窗 + 二级全量页 ==================== */
var SHOW_PREVIEW_PLACEHOLDERS = false;
var START_FEATURED_IDS = [1, 2, 3, 4];
var hubView = { type: 'home', key: 'all', sub: 'all' };
var homeFeaturedChars = [];
var startHeroTimer = null;
var startHeroIndex = 0;

var START_DEFAULT_META = {
    1:   { themes: ['新人推荐', '花园日常'], characters: [], region: '日本' },
    2:   { themes: ['新人推荐', '花园日常'], characters: [], region: '日本' },
    3:   { themes: ['新人推荐', '花园日常'], characters: [], region: '日本' },
    4:   { themes: ['新人推荐', '无脑姦姦姦'], characters: [], region: '日本' },
    5:   { themes: ['花园日常'], characters: ['千奈', '桔梗'], region: '日本' },
    9:   { themes: ['花园日常'], characters: ['夜樱优香'], region: '日本' },
    10:  { themes: ['长线剧情'], characters: [], region: '日本' },
    11:  { themes: ['长线剧情', '特殊风格'], characters: [], region: '日本', specialTag: '特色玩法与异色' },
    12:  { themes: ['花园日常', '特殊风格'], characters: ['社沫爱', '夜樱优香'], region: '日本', specialTag: '特色玩法与异色' },
    13:  { themes: ['花园日常'], characters: ['星宫琉璃'], region: '日本' },
    14:  { themes: ['花园日常'], characters: ['星宫琉璃'], region: '日本' },
    16:  { themes: ['花园日常'], characters: ['千岛巫依', '噩恋'], region: '日本' },
    18:  { themes: ['花园日常'], characters: [], region: '日本' },
    20:  { themes: ['无脑姦姦姦', '特殊风格'], characters: [], region: '日本', specialTag: '特色玩法与异色' },
    22:  { themes: ['无脑姦姦姦'], characters: ['神崎澪'], region: '日本' },
    23:  { themes: ['无脑姦姦姦'], characters: ['夜央伶'], region: '美国' },
    44:  { themes: ['无脑姦姦姦'], characters: ['夜央悠'], region: '其他' },
    67:  { themes: ['无脑姦姦姦', '特殊风格'], characters: ['彩花', '白雪'], region: '日本', specialTag: '特色玩法与异色' },
    68:  { themes: ['无脑姦姦姦', '特殊风格'], characters: ['彩花'], region: '日本', specialTag: '特色玩法与异色' },
    101: { themes: ['长线剧情', '特殊风格'], characters: [], region: '日本', specialTag: '特色玩法与异色' },
    102: { themes: ['花园日常'], characters: ['彩花', '白雪'], region: '日本' },
    103: { themes: ['无脑姦姦姦'], characters: ['彩花', '白雪'], region: '日本' },
    104: { themes: ['花园日常'], characters: ['星宫琉璃', '焰', '千奈'], region: '日本' },
    105: { themes: ['无脑姦姦姦'], characters: [], region: '日本' },
    106: { themes: ['无脑姦姦姦'], characters: [], region: '日本' }
};

var CHARACTER_ROSTER_INFO = [
    { name: '彩花', role: '雏菊总部 · 基层巡防官（B栋4023室）' },
    { name: '白雪', role: '雏菊总部 · 基层巡防官（B栋4023室）' },
    { name: '星宫琉璃', role: '星宫财阀 · 国民偶像 / 民间引欲人' },
    { name: '社沫爱', role: '雏菊总部 · 内务巡防长官 / 娱乐区管理者' },
    { name: '焰', role: '雏菊总部 · 讨伐部队王牌 / 巡防长官' },
    { name: '神崎澪', role: '雏菊总部 · 最高指挥官 / 巡防员' },
    { name: '千奈', role: '雏菊总部 · 网络信息部部长 / 巡防长官' },
    { name: '桔梗', role: '雏菊总部 · 后勤部主管 / 巡防长官' },
    { name: '夜樱优香', role: '东大周边 · 爆菊网顶流博主 / 民间引欲人' },
    { name: '千岛巫依', role: '日本影都 · 影子市场元老 / 顶级黑客' },
    { name: '噩恋', role: '日本影都 · 影子市场元老会成员' },
    { name: '黑蔷薇', role: '雏菊总部 · 情报分析部档案管理科科长' },
    { name: '千叶', role: '雏菊总部 · 外勤巡防官（B栋4023室）' },
    { name: '夜央伶', role: '北美 · 枯萎教会美洲区主教' },
    { name: '夜央悠', role: '北美 · 枯萎教会加拿大区主教' }
];

var PORTAL_INDEX_CHARS = ['彩花', '白雪', '星宫琉璃', '社沫爱', '焰', '神崎澪', '夜樱优香', '千岛巫依'];

var CHARACTER_ALIAS_MAP = {
    '巫依': '千岛巫依',
    '深红': '焰',
    '爱': '社沫爱'
};

var GARDEN_SUB_THEMES = [
    { id: '无脑姦姦姦', icon: '🔥', label: '无脑姦姦姦', sub: '30 秒入戏 · 高浓度感官与直给爽感' },
    { id: '花园日常', icon: '🌿', label: '花园日常', sub: '轻松烟火气 · 角色互动与沙盒自由生活' },
    { id: '长线剧情', icon: '🧭', label: '长线剧情', sub: '强戏剧钩子 · 重大抉择与动态任务线' }
];

var PREVIEW_PLACEHOLDER_STARTS = [];

var PREVIEW_PLACEHOLDER_MODS = [];

var PREVIEW_PLACEHOLDER_CHARS = [
    {
        id: -301,
        _kind: 'character',
        isPlaceholder: true,
        _filename: '[占位] 扩展角色设定卡 · 雏菊总部示例',
        author: '筹备中',
        color: 'soft-peach',
        tags: ['雏菊总部', '扩展角色'],
        summary: '占位预览 · 用于展示「人物设定区」中可独立创建与全局挂载的扩展角色世界书卡片。',
        content: '【布局占位角色设定】正式扩展角色设定编写中，实际角色卡点击后支持一键创建并全局挂载对应世界书。'
    },
    {
        id: -302,
        _kind: 'character',
        isPlaceholder: true,
        _filename: '[占位] 扩展角色设定卡 · 民间/影都示例',
        author: '筹备中',
        color: 'soft-lavender',
        tags: ['影子市场', '扩展角色'],
        summary: '占位预览 · 民间引欲人或影子市场阵营的社区/扩展人物设定卡排版示例。',
        content: '【布局占位角色设定】正式扩展角色设定编写中，用于展示人物设定区的多卡网格排版。'
    }
];

function stopStartHeroTimer() {
    if (startHeroTimer) {
        clearInterval(startHeroTimer);
        startHeroTimer = null;
    }
}

function getCardToneClass(color) {
    var map = {
        'soft-lavender': 'tone-lavender',
        'soft-rose': 'tone-rose',
        'soft-blue': 'tone-blue',
        'soft-peach': 'tone-peach',
        'soft-mint': 'tone-mint'
    };
    return map[color] || '';
}

function extractCardSummary(card) {
    if (card && card.summary && String(card.summary).trim()) {
        return String(card.summary).trim();
    }
    var raw = String((card && (card.content || card.content_raw)) || '');
    raw = raw
        .replace(/<[^>]+>/g, ' ')
        .replace(/[#>*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();
    if (!raw) return '';
    return raw.length > 62 ? raw.slice(0, 62) + '…' : raw;
}

function getCardTags(card) {
    return Array.isArray(card && card.tags) ? card.tags : [];
}

function normalizeCharacterName(name) {
    return CHARACTER_ALIAS_MAP[name] || name;
}

function resolveStartThemes(card) {
    if (!card) return [];
    if (Array.isArray(card.themes) && card.themes.length > 0) {
        return card.themes.slice();
    }
    var def = START_DEFAULT_META[card.id];
    if (def && Array.isArray(def.themes)) {
        return def.themes.slice();
    }
    var res = [];
    var tags = getCardTags(card);
    if (card.section === 'newbie' || card.newbie === true || tags.indexOf('初入花园') >= 0 || tags.indexOf('新人必玩') >= 0) {
        res.push('新人推荐');
    }
    if (tags.indexOf('多阶段任务') >= 0 || tags.indexOf('长线剧情') >= 0 || tags.indexOf('长线任务') >= 0) {
        res.push('长线剧情');
    } else if (tags.indexOf('涩涩') >= 0) {
        res.push('无脑姦姦姦');
    } else {
        res.push('花园日常');
    }
    return res;
}

function isIntoGardenCard(card) {
    if (!card || card._kind !== 'start') return false;
    var t = resolveStartThemes(card);
    return t.indexOf('无脑姦姦姦') >= 0 || t.indexOf('花园日常') >= 0 || t.indexOf('长线剧情') >= 0;
}

function getSpecialSubTag(card) {
    if (!card) return '';
    if (card._kind === 'submission') return '社区二创';
    if (card.specialTag) return card.specialTag;
    var def = START_DEFAULT_META[card.id];
    if (def && def.specialTag) return def.specialTag;
    if (resolveStartThemes(card).indexOf('特殊风格') >= 0) return '特色玩法与异色';
    return '';
}

function resolveStartRegion(card) {
    if (!card) return '日本';
    if (card.region) return card.region;
    var def = START_DEFAULT_META[card.id];
    if (def && def.region) return def.region;
    var head = String(card.content || '').slice(0, 120);
    if (head.indexOf('纽约') >= 0 || head.indexOf('美国') >= 0 || head.indexOf('曼哈顿') >= 0 || head.indexOf('哈德逊') >= 0) {
        return '美国';
    }
    if (head.indexOf('加拿大') >= 0) return '其他';
    return '日本';
}

function resolveStartCharacters(card) {
    if (!card) return [];
    var hits = [];
    function addChar(n) {
        if (!n) return;
        var norm = normalizeCharacterName(String(n).trim());
        if (norm && hits.indexOf(norm) < 0) hits.push(norm);
    }
    if (Array.isArray(card.characters) && card.characters.length > 0) {
        card.characters.forEach(addChar);
        return hits;
    }
    var def = START_DEFAULT_META[card.id];
    if (def && Array.isArray(def.characters)) {
        def.characters.forEach(addChar);
        return hits;
    }
    var known = CHARACTER_ROSTER_INFO.map(function(c) { return c.name; });
    getCardTags(card).forEach(function(t) {
        var norm = normalizeCharacterName(t);
        if (known.indexOf(norm) >= 0) addChar(norm);
    });
    if (card.character) {
        var normC = normalizeCharacterName(card.character);
        if (known.indexOf(normC) >= 0) addChar(normC);
    }
    return hits;
}

function getModSubTopic(card) {
    if (!card) return '规则与场景';
    if (card.modCategory) return card.modCategory;
    var name = String(card._filename || '');
    var tags = getCardTags(card);
    if (tags.indexOf('身份') >= 0 || name.indexOf('用户的设定') >= 0 || name.indexOf('身份') >= 0 || name.indexOf('彩花的妈妈') >= 0) {
        return '用户身份设定';
    }
    return '规则与场景';
}

function getStartsPool() {
    var list = startCardsData.slice();
    if (SHOW_PREVIEW_PLACEHOLDERS && activeMode === 'patrol') {
        list = list.concat(PREVIEW_PLACEHOLDER_STARTS);
    }
    return list;
}

function getSpecialStylePool() {
    var starts = getStartsPool().filter(function(c) { return Boolean(getSpecialSubTag(c)); });
    return starts.concat(submissionCardsData.slice());
}

function getModsPool() {
    var list = modCardsData.slice();
    if (SHOW_PREVIEW_PLACEHOLDERS && activeMode === 'patrol') {
        list = list.concat(PREVIEW_PLACEHOLDER_MODS);
    }
    return list;
}

function getCharsPool() {
    var list = characterCardsData.slice();
    if (SHOW_PREVIEW_PLACEHOLDERS && activeMode === 'patrol') {
        list = list.concat(PREVIEW_PLACEHOLDER_CHARS);
    }
    return list;
}

function getThemeChipMeta(themeName) {
    if (themeName === '新人推荐') return { cls: 'theme-newbie', text: '🌱 新人推荐' };
    if (themeName === '无脑姦姦姦') return { cls: 'theme-nsfw', text: '🔥 无脑姦姦姦' };
    if (themeName === '花园日常') return { cls: 'theme-daily', text: '🌿 花园日常' };
    if (themeName === '长线剧情') return { cls: 'theme-story', text: '🧭 长线剧情' };
    if (themeName === '特殊风格') return { cls: 'theme-special', text: '🎭 特殊风格' };
    return { cls: 'theme-daily', text: themeName };
}

function getHeroBadgeText(card) {
    var themes = resolveStartThemes(card);
    if (themes.length > 0) {
        return themes.slice(0, 2).map(function(t) { return getThemeChipMeta(t).text; }).join(' · ');
    }
    return '✨ 精选推荐';
}

function pickFeaturedStarts(dataArray) {
    var realOnly = dataArray.filter(function(c) { return c && !c.isPlaceholder; });
    var picked = [];
    realOnly.forEach(function(card) {
        if (card.featured === true) picked.push(card);
    });
    START_FEATURED_IDS.forEach(function(id) {
        var found = realOnly.find(function(c) { return c.id === id; });
        if (found && picked.indexOf(found) < 0) picked.push(found);
    });
    realOnly.forEach(function(card) {
        if (picked.length < 4 && picked.indexOf(card) < 0) picked.push(card);
    });
    return picked.slice(0, 5);
}

function pickGardenPreview(list) {
    var picked = [];
    ['无脑姦姦姦', '花园日常', '长线剧情'].forEach(function(sub) {
        var found = list.find(function(c) { return !c.isPlaceholder && resolveStartThemes(c).indexOf(sub) >= 0 && picked.indexOf(c) < 0; });
        if (!found) found = list.find(function(c) { return resolveStartThemes(c).indexOf(sub) >= 0 && picked.indexOf(c) < 0; });
        if (found) picked.push(found);
    });
    list.forEach(function(c) {
        if (picked.length < 3 && picked.indexOf(c) < 0) picked.push(c);
    });
    return picked.slice(0, 3);
}

function buildGardenCarouselList(gardenList) {
    var ordered = pickGardenPreview(gardenList);
    gardenList.forEach(function(c) {
        if (ordered.indexOf(c) < 0) ordered.push(c);
    });
    return ordered;
}

function pickRandomHomeCharacters(charBuckets, forceReshuffle) {
    var available = [];
    CHARACTER_ROSTER_INFO.forEach(function(info) {
        if (charBuckets[info.name] && charBuckets[info.name].length > 0) available.push(info.name);
    });
    Object.keys(charBuckets).forEach(function(n) {
        if (available.indexOf(n) < 0 && charBuckets[n].length > 0) available.push(n);
    });
    if (available.length <= 3) {
        homeFeaturedChars = available.slice();
        return homeFeaturedChars;
    }
    if (!forceReshuffle && homeFeaturedChars.length === 3 &&
        homeFeaturedChars.every(function(n) { return available.indexOf(n) >= 0; })) {
        return homeFeaturedChars;
    }
    var prev = homeFeaturedChars.slice();
    var others = available.filter(function(n) { return prev.indexOf(n) < 0; });
    function shuffle(arr) {
        var copy = arr.slice();
        for (var i = copy.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = copy[i]; copy[i] = copy[j]; copy[j] = tmp;
        }
        return copy;
    }
    var picked = shuffle(others).slice(0, 3);
    if (picked.length < 3) {
        var rest = shuffle(prev);
        rest.forEach(function(n) {
            if (picked.length < 3 && picked.indexOf(n) < 0) picked.push(n);
        });
    }
    homeFeaturedChars = picked;
    return homeFeaturedChars;
}

function buildCompactCardHtml(card, options) {
    options = options || {};
    var tone = getCardToneClass(card.color);
    var isPlaceholder = Boolean(card.isPlaceholder);
    var kind = card._kind || 'start';
    var title = escapeHtml(card._filename || '未命名');
    var summary = escapeHtml(extractCardSummary(card));
    var tags = getCardTags(card);

    var html = '<div class="sc-card ' + tone + (isPlaceholder ? ' is-placeholder' : '') + '" data-id="' + card.id + '" data-kind="' + escapeHtml(kind) + '">';
    html += '<div class="sc-body">';
    html += '<div class="sc-title-row">';
    html += '<div class="sc-title">' + title + '</div>';
    if (isPlaceholder) {
        html += '<span class="sc-placeholder-badge">占位预览</span>';
    }
    html += '</div>';
    if (summary) html += '<div class="sc-desc">' + summary + '</div>';
    html += '<div class="sc-meta">';

    if (kind === 'start') {
        var themes = resolveStartThemes(card);
        themes.slice(0, 2).forEach(function(t) {
            var meta = getThemeChipMeta(t);
            html += '<span class="sc-theme-chip ' + meta.cls + '">' + escapeHtml(meta.text) + '</span>';
        });
        if (options.showRegion) {
            html += '<span class="sc-theme-chip theme-region">📍 ' + escapeHtml(resolveStartRegion(card)) + '</span>';
        }
        var chars = resolveStartCharacters(card);
        if (options.showChars !== false && chars.length > 0) {
            html += '<span class="sc-tag">⭐ ' + escapeHtml(chars[0]) + '</span>';
        }
    } else if (kind === 'submission') {
        html += '<span class="sc-theme-chip theme-fanwork">✨ 社区二创</span>';
        if (card.author) {
            html += '<span class="sc-author-chip">✎ ' + escapeHtml(card.author) + '</span>';
        }
    } else if (kind === 'mod') {
        html += '<span class="sc-theme-chip theme-mod">🧩 ' + escapeHtml(getModSubTopic(card)) + '</span>';
        if (card.author) {
            html += '<span class="sc-author-chip">✎ ' + escapeHtml(card.author) + '</span>';
        }
    } else if (kind === 'character') {
        html += '<span class="sc-theme-chip theme-char">📋 人物设定</span>';
        if (card.author) {
            html += '<span class="sc-author-chip">✎ ' + escapeHtml(card.author) + '</span>';
        }
    }

    var maxTags = kind === 'start' ? 1 : 2;
    tags.slice(0, maxTags).forEach(function(tag) {
        html += '<span class="sc-tag">#' + escapeHtml(tag) + '</span>';
    });
    html += '</div></div>';

    if (card.image) {
        html += '<div class="sc-thumb"><img src="' + escapeHtml(card.image) + '" alt="" loading="lazy" onload="this.parentElement.style.display=\'block\'" onerror="this.parentElement.style.display=\'none\'"></div>';
    }
    html += '</div>';
    return html;
}

function buildStartsSectionHtml(title, subtitle, bodyHtml) {
    return '<section class="starts-section">' +
        '<div class="starts-section-head">' +
            '<h3 class="starts-section-title">' + title + '</h3>' +
            (subtitle ? '<span class="starts-section-sub">' + subtitle + '</span>' : '') +
        '</div>' +
        bodyHtml +
    '</section>';
}

function applySearchFilter(list, searchText) {
    var q = (searchText || '').trim().toLowerCase();
    if (!q) return list.slice();
    return list.filter(function(c) {
        if (c._filename && c._filename.toLowerCase().indexOf(q) >= 0) return true;
        if (c.summary && c.summary.toLowerCase().indexOf(q) >= 0) return true;
        if (c.author && c.author.toLowerCase().indexOf(q) >= 0) return true;
        if (c.content && c.content.toLowerCase().indexOf(q) >= 0) return true;
        var tags = getCardTags(c);
        if (tags.some(function(t) { return t.toLowerCase().indexOf(q) >= 0; })) return true;
        if (c._kind === 'start') {
            if (resolveStartRegion(c).toLowerCase().indexOf(q) >= 0) return true;
            if (resolveStartCharacters(c).some(function(ch) { return ch.toLowerCase().indexOf(q) >= 0; })) return true;
        }
        return false;
    });
}

var savedHomeScrollTop = null;
var savedHomeCarouselScrolls = {};

function syncPortalToolbarVisibility() {
    var toolbar = document.getElementById('portal-toolbar');
    if (!toolbar) return;
    toolbar.style.display = hubView.type === 'home' ? '' : 'none';
}

function getOpeningDefaultScrollTop() {
    var tab3 = document.getElementById('tab3');
    var toolbar = document.getElementById('portal-toolbar');
    if (!tab3 || !toolbar) return 0;
    var tabRect = tab3.getBoundingClientRect();
    var barRect = toolbar.getBoundingClientRect();
    if (!barRect.height) return 0;
    return Math.max(0, Math.round((barRect.bottom - tabRect.top) + tab3.scrollTop + 4));
}

function applyTab3Scroll(targetTop) {
    var tab3 = document.getElementById('tab3');
    if (!tab3) return;
    var y = Math.max(0, Math.round(targetTop || 0));
    tab3.scrollTop = y;
    requestAnimationFrame(function() {
        var el = document.getElementById('tab3');
        if (el) el.scrollTop = y;
    });
}

function captureHomeCarouselScrolls() {
    var grid = document.getElementById('start-cards-grid');
    if (!grid) return;
    grid.querySelectorAll('.portal-subblock[data-carousel-key]').forEach(function(blk) {
        var k = blk.getAttribute('data-carousel-key');
        var tr = blk.querySelector('.portal-carousel-track');
        if (k && tr) savedHomeCarouselScrolls[k] = tr.scrollLeft;
    });
}

function restoreHomeCarouselScrolls(container) {
    if (!container) return;
    container.querySelectorAll('.portal-subblock[data-carousel-key]').forEach(function(blk) {
        var k = blk.getAttribute('data-carousel-key');
        var tr = blk.querySelector('.portal-carousel-track');
        if (k && tr && typeof savedHomeCarouselScrolls[k] === 'number') {
            var prevBehavior = tr.style.scrollBehavior;
            tr.style.scrollBehavior = 'auto';
            tr.scrollLeft = savedHomeCarouselScrolls[k];
            tr.style.scrollBehavior = prevBehavior;
        }
    });
}

function saveHomeScrollState() {
    var tab3 = document.getElementById('tab3');
    if (tab3) savedHomeScrollTop = tab3.scrollTop;
    captureHomeCarouselScrolls();
}

function navigateHub(type, key, sub) {
    var prevType = hubView.type;
    var nextType = type || 'home';
    if (prevType === 'home' && nextType !== 'home') {
        saveHomeScrollState();
    }
    if (nextType !== prevType && hubSearchQuery) {
        hubSearchQuery = '';
        var input = document.getElementById('portal-search-input');
        var clearBtn = document.getElementById('portal-search-clear');
        if (input) input.value = '';
        if (clearBtn) clearBtn.style.display = 'none';
    }
    hubView = {
        type: nextType,
        key: key || 'all',
        sub: sub || 'all'
    };
    syncHeaderActionButtons();
    syncActiveFavButton();
    var container = document.getElementById('start-cards-grid');
    if (container) {
        renderUnifiedOpeningHub(container);
        if (prevType !== 'home' && nextType === 'home') {
            restoreHomeCarouselScrolls(container);
            var restoreTop = savedHomeScrollTop !== null ? savedHomeScrollTop : getOpeningDefaultScrollTop();
            applyTab3Scroll(restoreTop);
        } else if (nextType === 'home') {
            applyTab3Scroll(getOpeningDefaultScrollTop());
        } else {
            applyTab3Scroll(0);
        }
    }
}

function buildPortalHeroHtml(featured) {
    if (!featured || featured.length === 0) return '';
    if (startHeroIndex >= featured.length) startHeroIndex = 0;
    var html = '<div class="starts-hero" id="starts-hero">';
    html += '<div class="starts-hero-track" id="starts-hero-track" style="transform:translateX(-' + (startHeroIndex * 100) + '%)">';
    featured.forEach(function(card) {
        var tone = getCardToneClass(card.color);
        var summary = escapeHtml(extractCardSummary(card));
        var tags = getCardTags(card).slice(0, 3);
        html += '<div class="starts-hero-slide ' + tone + '" data-id="' + card.id + '" data-kind="start">';
        if (card.image) {
            html += '<img class="starts-hero-bg" src="' + escapeHtml(card.image) + '" alt="">';
        }
        html += '<span class="starts-hero-badge">' + escapeHtml(getHeroBadgeText(card)) + '</span>';
        html += '<div class="starts-hero-title">' + escapeHtml(card._filename || '未命名') + '</div>';
        if (summary) html += '<div class="starts-hero-desc">' + summary + '</div>';
        html += '<div class="starts-hero-footer">';
        html += '<div class="starts-hero-tags">';
        tags.forEach(function(t) {
            html += '<span class="starts-hero-tag">#' + escapeHtml(t) + '</span>';
        });
        html += '</div>';
        html += '<span class="starts-hero-cta">查看开局 →</span>';
        html += '</div></div>';
    });
    html += '</div>';
    if (featured.length > 1) {
        html += '<button type="button" class="starts-hero-nav starts-hero-prev" aria-label="上一张">‹</button>';
        html += '<button type="button" class="starts-hero-nav starts-hero-next" aria-label="下一张">›</button>';
        html += '<div class="starts-hero-dots">';
        featured.forEach(function(_, i) {
            html += '<button type="button" class="starts-hero-dot' + (i === startHeroIndex ? ' active' : '') + '" data-slide="' + i + '" aria-label="第 ' + (i + 1) + ' 张"></button>';
        });
        html += '</div>';
    }
    html += '</div>';
    return html;
}

function buildPortalIndexHtml() {
    var html = '<nav class="portal-index" aria-label="分类索引">';

    // 列 1：主题
    html += '<div class="portal-index-col">';
    html += '<div class="portal-index-head">';
    html += '<h3 class="portal-index-title">主题</h3>';
    html += '<button type="button" class="portal-index-all" data-nav-type="theme" data-nav-key="all" data-nav-sub="all">全部 ›</button>';
    html += '</div>';
    html += '<div class="portal-index-links cols-theme">';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="theme" data-nav-key="新人推荐" data-nav-sub="all">新人推荐</button>';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="all">初入花园</button>';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="theme" data-nav-key="特殊风格" data-nav-sub="all">特殊风格</button>';
    html += '<button type="button" class="portal-index-link" data-nav-type="theme" data-nav-key="特殊风格" data-nav-sub="社区二创">二创投稿</button>';
    html += '<button type="button" class="portal-index-link" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="无脑姦姦姦">无脑姦姦姦</button>';
    html += '<button type="button" class="portal-index-link" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="花园日常">花园日常</button>';
    html += '<button type="button" class="portal-index-link" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="长线剧情">长线剧情</button>';
    html += '</div>';
    html += '</div>';

    // 列 2：角色
    html += '<div class="portal-index-col">';
    html += '<div class="portal-index-head">';
    html += '<h3 class="portal-index-title">角色</h3>';
    html += '<button type="button" class="portal-index-all" data-nav-type="character" data-nav-key="all" data-nav-sub="all">全部 ›</button>';
    html += '</div>';
    html += '<div class="portal-index-links cols-char">';
    PORTAL_INDEX_CHARS.forEach(function(name) {
        html += '<button type="button" class="portal-index-link" data-nav-type="character" data-nav-key="' + escapeHtml(name) + '" data-nav-sub="all">' + escapeHtml(name) + '</button>';
    });
    html += '</div>';
    html += '</div>';

    // 列 3：地区
    html += '<div class="portal-index-col">';
    html += '<div class="portal-index-head">';
    html += '<h3 class="portal-index-title">地区</h3>';
    html += '<button type="button" class="portal-index-all" data-nav-type="region" data-nav-key="all" data-nav-sub="all">全部 ›</button>';
    html += '</div>';
    html += '<div class="portal-index-links cols-region">';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="region" data-nav-key="日本" data-nav-sub="all">日本</button>';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="region" data-nav-key="美国" data-nav-sub="all">美国</button>';
    html += '</div>';
    html += '</div>';

    // 列 4：额外内容
    html += '<div class="portal-index-col">';
    html += '<div class="portal-index-head">';
    html += '<h3 class="portal-index-title">额外内容</h3>';
    html += '</div>';
    html += '<div class="portal-index-links cols-extra">';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="char_profile" data-nav-key="all" data-nav-sub="all">人物设定</button>';
    html += '<button type="button" class="portal-index-link is-major" data-nav-type="mod" data-nav-key="all" data-nav-sub="all">Mod</button>';
    html += '</div>';
    html += '</div>';

    html += '</nav>';
    return html;
}

function buildSubHeaderHtml(title, desc, countText, isZone) {
    return '<div class="portal-sub-header' + (isZone ? ' is-zone' : '') + '">' +
        '<div class="portal-sub-left">' +
            '<button type="button" class="portal-back-btn" id="portal-back-home">‹ 返回开局大厅</button>' +
            '<div class="portal-sub-title-wrap">' +
                '<h3 class="portal-sub-title">' + title + '</h3>' +
                (desc ? '<span class="portal-sub-desc">' + escapeHtml(desc) + '</span>' : '') +
            '</div>' +
        '</div>' +
        (countText ? '<span class="portal-sub-count">' + escapeHtml(countText) + '</span>' : '') +
    '</div>';
}

function renderUnifiedOpeningHub(container) {
    stopStartHeroTimer();
    container.classList.add('starts-showcase');
    bindPortalToolbar();
    syncPortalToolbarVisibility();
    syncActiveFavButton();

    var startsPool = getStartsPool();
    var subsPool = submissionCardsData.slice();
    var specialPool = getSpecialStylePool();
    var modsPool = getModsPool();
    var charsPool = getCharsPool();

    var charBucketsAll = {};
    startsPool.forEach(function(c) {
        resolveStartCharacters(c).forEach(function(ch) {
            if (!charBucketsAll[ch]) charBucketsAll[ch] = [];
            charBucketsAll[ch].push(c);
        });
    });

    var searchText = (hubSearchQuery || '').trim();
    var hasActiveSearch = Boolean(searchText);

    var html = '';

    if (hubView.type === 'home') {
        // 1. 顶部自动轮播横幅（搜索时收起让位给搜索结果）
        var featured = pickFeaturedStarts(startCardsData);
        if (!hasActiveSearch) {
            html += buildPortalHeroHtml(featured);
        }

        // 2. 四列分类索引
        html += buildPortalIndexHtml();

        // 若首页开启了搜索，展示全站四类联合检索结果
        if (hasActiveSearch) {
            var matchedStarts = applySearchFilter(startsPool.concat(subsPool), searchText);
            var matchedChars = applySearchFilter(charsPool, searchText);
            var matchedMods = applySearchFilter(modsPool, searchText);
            var totalMatched = matchedStarts.length + matchedChars.length + matchedMods.length;

            html += '<div class="starts-filter-bar">' +
                '<span>🔍 搜索「' + escapeHtml(searchText) + '」：共 <b>' + totalMatched + '</b> 项</span>' +
                '<button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button>' +
            '</div>';

            if (totalMatched === 0) {
                html += '<div class="starts-empty-box">未找到匹配的开局、人物设定或 Mod，换个关键词试试。</div>';
            } else {
                if (matchedStarts.length > 0) {
                    html += buildStartsSectionHtml('📖 开局与投稿', '共 ' + matchedStarts.length + ' 篇', '<div class="starts-section-grid">' + matchedStarts.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>');
                }
                if (matchedChars.length > 0) {
                    html += buildStartsSectionHtml('📋 人物设定', '共 ' + matchedChars.length + ' 项', '<div class="starts-section-grid">' + matchedChars.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>');
                }
                if (matchedMods.length > 0) {
                    html += buildStartsSectionHtml('🧩 Mod', '共 ' + matchedMods.length + ' 项', '<div class="starts-section-grid">' + matchedMods.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>');
                }
            }
        } else {
            // 3. 主题区（新人推荐 / 初入花园 / 特殊风格，支持左右轮换与拖动）
            var newbieList = startsPool.filter(function(c) { return resolveStartThemes(c).indexOf('新人推荐') >= 0; });
            var gardenList = startsPool.filter(isIntoGardenCard);
            var gardenCarousel = buildGardenCarouselList(gardenList);

            html += '<section class="portal-block">';
            html += '<div class="portal-block-head">' +
                '<div class="portal-block-title-wrap">' +
                    '<h2 class="portal-block-title">📂 主题区</h2>' +
                '</div>' +
                '<button type="button" class="portal-more-btn" data-nav-type="theme" data-nav-key="all" data-nav-sub="all">全部主题 ›</button>' +
            '</div>';

            var themeShowcases = [
                { key: '新人推荐', title: '🌱 新人推荐', total: newbieList.length, items: newbieList },
                { key: '初入花园', title: '🌸 初入花园', total: gardenList.length, items: gardenCarousel },
                { key: '特殊风格', title: '🎭 特殊风格', total: specialPool.length, items: specialPool }
            ];
            themeShowcases.forEach(function(sec) {
                html += '<div class="portal-subblock" data-carousel="1" data-carousel-key="' + escapeHtml(sec.key) + '">';
                html += '<div class="portal-subblock-head">' +
                    '<div class="portal-subblock-title-wrap">' +
                        '<h3 class="portal-subblock-title">' + sec.title + '</h3>' +
                    '</div>' +
                    '<div class="portal-subblock-actions">' +
                        '<div class="portal-carousel-controls">' +
                            '<button type="button" class="portal-scroll-btn" data-scroll-dir="-1" aria-label="向左滚动">‹</button>' +
                            '<button type="button" class="portal-scroll-btn" data-scroll-dir="1" aria-label="向右滚动">›</button>' +
                        '</div>' +
                        '<button type="button" class="portal-more-btn" data-nav-type="theme" data-nav-key="' + sec.key + '" data-nav-sub="all">查看全部 (' + sec.total + ') ›</button>' +
                    '</div>' +
                '</div>';
                if (sec.items.length > 0) {
                    html += '<div class="portal-carousel-track">' + sec.items.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>';
                } else {
                    html += '<div class="starts-empty-box">该主题开局筹备中。</div>';
                }
                html += '</div>';
            });
            html += '</section>';

            // 4. 人物区（竖向展示：上面放人物，下面放开局，一横排最多 3 位角色）
            var randomChars = pickRandomHomeCharacters(charBucketsAll, false);
            var charTones = ['tone-green', 'tone-lavender', 'tone-peach', 'tone-blue', 'tone-rose'];
            html += '<section class="portal-block">';
            html += '<div class="portal-block-head">' +
                '<div class="portal-block-title-wrap">' +
                    '<h2 class="portal-block-title">⭐ 人物区</h2>' +
                '</div>' +
                '<div class="portal-block-actions">' +
                    '<button type="button" class="portal-shuffle-btn" id="portal-shuffle-chars">🎲 换一批</button>' +
                    '<button type="button" class="portal-more-btn" data-nav-type="character" data-nav-key="all" data-nav-sub="all">全部角色 ›</button>' +
                '</div>' +
            '</div>';
            if (randomChars.length > 0) {
                html += '<div class="portal-char-columns">';
                randomChars.slice(0, 3).forEach(function(name, idx) {
                    var list = charBucketsAll[name] || [];
                    var toneCls = charTones[idx % charTones.length];
                    var glyph = name ? name.charAt(0) : '★';
                    html += '<div class="portal-char-col">';
                    html += '<button type="button" class="portal-char-col-head" data-nav-type="character" data-nav-key="' + escapeHtml(name) + '" data-nav-sub="all">' +
                        '<span class="portal-char-col-main">' +
                            '<span class="portal-char-avatar ' + toneCls + '">' + escapeHtml(glyph) + '</span>' +
                            '<span class="portal-char-name">' + escapeHtml(name) + '</span>' +
                        '</span>' +
                        '<span class="portal-char-more">专栏 (' + list.length + ') ›</span>' +
                    '</button>';
                    html += '<div class="portal-char-col-list">' +
                        list.slice(0, 3).map(function(c) { return buildCompactCardHtml(c, { showChars: false }); }).join('') +
                    '</div>';
                    html += '</div>';
                });
                html += '</div>';
            } else {
                html += '<div class="starts-empty-box">暂无人物专栏开局。</div>';
            }
            html += '</section>';
        }
    } else if (hubView.type === 'favorites') {
        var activeFavKey = hubView.key || 'all';
        var favStarts = applySearchFilter(startsPool.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'starts'); }), searchText);
        var favSubs = applySearchFilter(subsPool.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'subs'); }), searchText);
        var favChars = applySearchFilter(charsPool.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'chars'); }), searchText);
        var favMods = applySearchFilter(modsPool.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'mods'); }), searchText);
        var favTotal = favStarts.length + favSubs.length + favChars.length + favMods.length;

        html += buildSubHeaderHtml('⭐ 我的收藏', '', '共 ' + favTotal + ' 项', false);
        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 收藏内搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }
        html += '<div class="starts-topic-bar"><div class="starts-topic-row">';
        [
            { k: 'all', label: '全部收藏', count: favTotal },
            { k: 'starts', label: '📖 开局', count: favStarts.length },
            { k: 'subs', label: '✨ 二创投稿', count: favSubs.length },
            { k: 'chars', label: '📋 人物设定', count: favChars.length },
            { k: 'mods', label: '🧩 Mod', count: favMods.length }
        ].forEach(function(it) {
            var act = activeFavKey === it.k ? ' active' : '';
            html += '<button type="button" class="starts-topic-pill' + act + '" data-nav-type="favorites" data-nav-key="' + it.k + '" data-nav-sub="all">' +
                it.label + ' <span class="starts-topic-count">' + it.count + '</span></button>';
        });
        html += '</div></div>';

        var favGroups = [
            { k: 'starts', title: '📖 已收藏开局', items: favStarts, unit: '篇' },
            { k: 'subs', title: '✨ 已收藏二创投稿', items: favSubs, unit: '篇' },
            { k: 'chars', title: '📋 已收藏人物设定', items: favChars, unit: '项' },
            { k: 'mods', title: '🧩 已收藏 Mod', items: favMods, unit: '项' }
        ];
        if (activeFavKey === 'all') {
            if (favTotal === 0) {
                html += '<div class="starts-empty-box">' +
                    (hasActiveSearch ? '收藏中未找到匹配项，换个关键词试试。' : '还没有收藏任何内容，点击任意开局、人物设定或 Mod 卡片中的「⭐ 收藏」按钮即可加入这里。') +
                '</div>';
            } else {
                favGroups.forEach(function(g) {
                    if (g.items.length > 0) {
                        html += buildStartsSectionHtml(g.title, '共 ' + g.items.length + ' ' + g.unit, '<div class="starts-section-grid">' + g.items.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>');
                    }
                });
            }
        } else {
            var targetGroup = favGroups.find(function(g) { return g.k === activeFavKey; }) || favGroups[0];
            html += targetGroup.items.length > 0
                ? '<div class="starts-section-grid">' + targetGroup.items.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>'
                : '<div class="starts-empty-box">该分类下暂无收藏内容。</div>';
        }
    } else if (hubView.type === 'theme') {
        var activeTheme = hubView.key || 'all';
        var activeSub = hubView.sub || 'all';
        var themePoolStarts = applySearchFilter(startsPool, searchText);
        var themePoolSpecial = applySearchFilter(specialPool, searchText);

        var newbieAll = themePoolStarts.filter(function(c) { return resolveStartThemes(c).indexOf('新人推荐') >= 0; });
        var gardenAll = themePoolStarts.filter(isIntoGardenCard);

        var titleMap = {
            'all': { t: '📂 全部主题', d: '新人推荐 · 初入花园 · 特殊风格', n: themePoolStarts.length + subsPool.length },
            '新人推荐': { t: '🌱 新人推荐', d: '精选最适合首次体验《花园巡防官》的入门开局', n: newbieAll.length },
            '初入花园': { t: '🌸 初入花园', d: '无脑姦姦姦 · 花园日常 · 长线剧情三大主力风格', n: gardenAll.length },
            '特殊风格': { t: '🎭 特殊风格', d: '特色 XP、异色玩法与社区二创投稿合集', n: themePoolSpecial.length }
        };
        var curMeta = titleMap[activeTheme] || titleMap['all'];
        html += buildSubHeaderHtml(curMeta.t, curMeta.d, '共 ' + curMeta.n + ' 篇', false);

        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 当前搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }

        html += '<div class="starts-topic-bar">';
        html += '<div class="starts-topic-row">';
        [
            { k: 'all', label: '全部主题' },
            { k: '新人推荐', label: '🌱 新人推荐', count: newbieAll.length },
            { k: '初入花园', label: '🌸 初入花园', count: gardenAll.length },
            { k: '特殊风格', label: '🎭 特殊风格', count: themePoolSpecial.length }
        ].forEach(function(it) {
            var act = activeTheme === it.k ? ' active' : '';
            html += '<button type="button" class="starts-topic-pill' + act + '" data-nav-type="theme" data-nav-key="' + it.k + '" data-nav-sub="all">' +
                it.label + (typeof it.count === 'number' ? ' <span class="starts-topic-count">' + it.count + '</span>' : '') + '</button>';
        });
        html += '</div>';

        if (activeTheme === '初入花园') {
            html += '<div class="starts-topic-subrow">';
            html += '<span class="starts-topic-sublabel">子风格：</span>';
            html += '<button type="button" class="starts-topic-pill' + (activeSub === 'all' ? ' active' : '') + '" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="all">全部 <span class="starts-topic-count">' + gardenAll.length + '</span></button>';
            GARDEN_SUB_THEMES.forEach(function(st) {
                var cnt = gardenAll.filter(function(c) { return resolveStartThemes(c).indexOf(st.id) >= 0; }).length;
                html += '<button type="button" class="starts-topic-pill' + (activeSub === st.id ? ' active' : '') + '" data-nav-type="theme" data-nav-key="初入花园" data-nav-sub="' + st.id + '">' + st.icon + ' ' + st.label + ' <span class="starts-topic-count">' + cnt + '</span></button>';
            });
            html += '</div>';
        } else if (activeTheme === '特殊风格') {
            var spTags = ['特色玩法与异色', '社区二创', '特殊世界观'];
            html += '<div class="starts-topic-subrow">';
            html += '<span class="starts-topic-sublabel">细分：</span>';
            html += '<button type="button" class="starts-topic-pill' + (activeSub === 'all' ? ' active' : '') + '" data-nav-type="theme" data-nav-key="特殊风格" data-nav-sub="all">全部 <span class="starts-topic-count">' + themePoolSpecial.length + '</span></button>';
            spTags.forEach(function(st) {
                var cnt = themePoolSpecial.filter(function(c) { return getSpecialSubTag(c) === st; }).length;
                html += '<button type="button" class="starts-topic-pill' + (activeSub === st ? ' active' : '') + '" data-nav-type="theme" data-nav-key="特殊风格" data-nav-sub="' + st + '">' + st + ' <span class="starts-topic-count">' + cnt + '</span></button>';
            });
            html += '</div>';
        }
        html += '</div>';

        if (activeTheme === 'all') {
            html += buildStartsSectionHtml('🌱 新人推荐', '共 ' + newbieAll.length + ' 篇', newbieAll.length ? '<div class="starts-section-grid">' + newbieAll.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>' : '<div class="starts-empty-box">暂无开局。</div>');
            html += buildStartsSectionHtml('🌸 初入花园', '共 ' + gardenAll.length + ' 篇', gardenAll.length ? '<div class="starts-section-grid">' + gardenAll.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>' : '<div class="starts-empty-box">暂无开局。</div>');
            html += buildStartsSectionHtml('🎭 特殊风格', '共 ' + themePoolSpecial.length + ' 篇', themePoolSpecial.length ? '<div class="starts-section-grid">' + themePoolSpecial.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>' : '<div class="starts-empty-box">暂无开局。</div>');
        } else if (activeTheme === '新人推荐') {
            html += newbieAll.length
                ? '<div class="starts-section-grid">' + newbieAll.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>'
                : '<div class="starts-empty-box">暂无符合条件的新人推荐开局。</div>';
        } else if (activeTheme === '初入花园') {
            if (activeSub === 'all') {
                GARDEN_SUB_THEMES.forEach(function(st) {
                    var items = gardenAll.filter(function(c) { return resolveStartThemes(c).indexOf(st.id) >= 0; });
                    var body = items.length ? '<div class="starts-section-grid">' + items.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>' : '<div class="starts-empty-box">暂无该子风格开局。</div>';
                    html += buildStartsSectionHtml(st.icon + ' ' + st.label, st.sub + ' · ' + items.length + ' 篇', body);
                });
            } else {
                var subItems = gardenAll.filter(function(c) { return resolveStartThemes(c).indexOf(activeSub) >= 0; });
                html += subItems.length
                    ? '<div class="starts-section-grid">' + subItems.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>'
                    : '<div class="starts-empty-box">暂无该子风格开局。</div>';
            }
        } else if (activeTheme === '特殊风格') {
            var spShow = activeSub === 'all' ? themePoolSpecial : themePoolSpecial.filter(function(c) { return getSpecialSubTag(c) === activeSub; });
            html += spShow.length
                ? '<div class="starts-section-grid">' + spShow.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>'
                : '<div class="starts-empty-box">暂无符合条件的特殊风格开局。</div>';
        }
    } else if (hubView.type === 'character') {
        var charStarts = applySearchFilter(startsPool, searchText);
        var charBuckets = {};
        charStarts.forEach(function(c) {
            resolveStartCharacters(c).forEach(function(ch) {
                if (!charBuckets[ch]) charBuckets[ch] = [];
                charBuckets[ch].push(c);
            });
        });
        var orderedNames = [];
        CHARACTER_ROSTER_INFO.forEach(function(info) {
            if (charBuckets[info.name] && charBuckets[info.name].length > 0) orderedNames.push(info.name);
        });
        Object.keys(charBuckets).forEach(function(n) {
            if (orderedNames.indexOf(n) < 0) orderedNames.push(n);
        });
        var activeChar = hubView.key || 'all';
        if (activeChar !== 'all' && orderedNames.indexOf(activeChar) < 0) activeChar = 'all';

        var activeCharInfo = CHARACTER_ROSTER_INFO.find(function(x) { return x.name === activeChar; });
        var hdrTitle = activeChar === 'all' ? '⭐ 全部角色专栏' : ('⭐ ' + activeChar + ' 专栏');
        var hdrDesc = activeChar === 'all' ? '按出场核心角色聚合，支持多角色交叉归属' : (activeCharInfo ? activeCharInfo.role : '');
        var hdrCount = activeChar === 'all' ? ('覆盖 ' + orderedNames.length + ' 位角色') : ('共 ' + (charBuckets[activeChar] || []).length + ' 篇');
        html += buildSubHeaderHtml(hdrTitle, hdrDesc, hdrCount, false);

        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 当前搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }

        html += '<div class="starts-topic-bar"><div class="starts-topic-row">';
        html += '<button type="button" class="starts-topic-pill' + (activeChar === 'all' ? ' active' : '') + '" data-nav-type="character" data-nav-key="all" data-nav-sub="all">全部角色 <span class="starts-topic-count">' + orderedNames.length + '位</span></button>';
        orderedNames.forEach(function(name) {
            var act = activeChar === name ? ' active' : '';
            html += '<button type="button" class="starts-topic-pill' + act + '" data-nav-type="character" data-nav-key="' + escapeHtml(name) + '" data-nav-sub="all">⭐ ' + escapeHtml(name) + ' <span class="starts-topic-count">' + charBuckets[name].length + '</span></button>';
        });
        html += '</div></div>';

        if (orderedNames.length === 0) {
            html += '<div class="starts-empty-box">暂无符合条件的角色专栏开局。</div>';
        } else if (activeChar === 'all') {
            orderedNames.forEach(function(name) {
                var info = CHARACTER_ROSTER_INFO.find(function(x) { return x.name === name; });
                var roleHint = info ? '<span class="starts-char-role-hint">· ' + escapeHtml(info.role) + '</span>' : '';
                html += '<div class="starts-char-group">';
                html += '<div class="starts-char-label">⭐ ' + escapeHtml(name) + ' · ' + charBuckets[name].length + ' 篇 ' + roleHint + '</div>';
                html += '<div class="starts-section-grid">' + charBuckets[name].map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>';
                html += '</div>';
            });
        } else {
            var selList = charBuckets[activeChar] || [];
            html += '<div class="starts-section-grid">' + selList.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>';
        }
    } else if (hubView.type === 'region') {
        var regPool = applySearchFilter(startsPool, searchText);
        var activeReg = hubView.key || 'all';
        var jpList = regPool.filter(function(c) { return resolveStartRegion(c) === '日本'; });
        var usList = regPool.filter(function(c) { return resolveStartRegion(c) === '美国'; });

        var regTitle = activeReg === '日本' ? '🇯🇵 日本地区' : activeReg === '美国' ? '🇺🇸 美国地区' : '🗺️ 全部地区';
        var regDesc = activeReg === '日本' ? '东京 · 雏菊总部 · 神奈川 · 日本影都' : activeReg === '美国' ? '纽约玫瑰分部 · 曼哈顿 · 哈德逊河谷（持续扩充中）' : '按故事发生国家与地区筛选（目前开放日本、美国）';
        var regCount = activeReg === '日本' ? jpList.length : activeReg === '美国' ? usList.length : (jpList.length + usList.length);
        html += buildSubHeaderHtml(regTitle, regDesc, '共 ' + regCount + ' 篇', false);

        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 当前搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }

        html += '<div class="starts-topic-bar"><div class="starts-topic-row">';
        html += '<button type="button" class="starts-topic-pill' + (activeReg === 'all' ? ' active' : '') + '" data-nav-type="region" data-nav-key="all" data-nav-sub="all">全部地区 <span class="starts-topic-count">' + (jpList.length + usList.length) + '</span></button>';
        html += '<button type="button" class="starts-topic-pill' + (activeReg === '日本' ? ' active' : '') + '" data-nav-type="region" data-nav-key="日本" data-nav-sub="all">🇯🇵 日本 <span class="starts-topic-count">' + jpList.length + '</span></button>';
        html += '<button type="button" class="starts-topic-pill' + (activeReg === '美国' ? ' active' : '') + '" data-nav-type="region" data-nav-key="美国" data-nav-sub="all">🇺🇸 美国 <span class="starts-topic-count">' + usList.length + '</span></button>';
        html += '</div></div>';

        if (activeReg === 'all') {
            html += buildStartsSectionHtml('🇯🇵 日本', '东京 · 雏菊总部 · 神奈川 · 日本影都 · ' + jpList.length + ' 篇', jpList.length ? '<div class="starts-section-grid">' + jpList.map(function(c) { return buildCompactCardHtml(c, { showRegion: true }); }).join('') + '</div>' : '<div class="starts-empty-box">暂无日本地区开局。</div>');
            html += buildStartsSectionHtml('🇺🇸 美国', '纽约玫瑰分部 · 哈德逊河谷 · ' + usList.length + ' 篇', usList.length ? '<div class="starts-section-grid">' + usList.map(function(c) { return buildCompactCardHtml(c, { showRegion: true }); }).join('') + '</div>' : '<div class="starts-empty-box">暂无美国地区开局。</div>');
        } else {
            var regItems = activeReg === '美国' ? usList : jpList;
            html += regItems.length
                ? '<div class="starts-section-grid">' + regItems.map(function(c) { return buildCompactCardHtml(c, { showRegion: true }); }).join('') + '</div>'
                : '<div class="starts-empty-box">该地区开局筹备中。</div>';
        }
    } else if (hubView.type === 'mod') {
        var modFiltered = applySearchFilter(modsPool, searchText);
        var activeModSub = hubView.key || 'all';
        var modTopics = [
            { id: '用户身份设定', label: '👤 用户身份设定' },
            { id: '规则与场景', label: '⚙️ 规则与场景' }
        ];
        html += buildSubHeaderHtml('🧩 Mod 区', '点击卡片可创建独立世界书或挂载全局，右上角可开启「📝 细致编辑」', '共 ' + modFiltered.length + ' 项', true);
        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 当前搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }
        html += '<div class="starts-topic-bar is-zone"><div class="starts-topic-row">';
        html += '<button type="button" class="starts-topic-pill' + (activeModSub === 'all' ? ' active' : '') + '" data-nav-type="mod" data-nav-key="all" data-nav-sub="all">全部 Mod <span class="starts-topic-count">' + modFiltered.length + '</span></button>';
        modTopics.forEach(function(tp) {
            var cnt = modFiltered.filter(function(c) { return getModSubTopic(c) === tp.id; }).length;
            html += '<button type="button" class="starts-topic-pill' + (activeModSub === tp.id ? ' active' : '') + '" data-nav-type="mod" data-nav-key="' + tp.id + '" data-nav-sub="all">' + tp.label + ' <span class="starts-topic-count">' + cnt + '</span></button>';
        });
        html += '</div></div>';

        modTopics.forEach(function(tp) {
            if (activeModSub !== 'all' && activeModSub !== tp.id) return;
            var items = modFiltered.filter(function(c) { return getModSubTopic(c) === tp.id; });
            var body = items.length ? '<div class="starts-section-grid">' + items.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>' : '<div class="starts-empty-box">该分类下暂无 Mod。</div>';
            html += buildStartsSectionHtml(tp.label, '共 ' + items.length + ' 项', body);
        });
    } else if (hubView.type === 'char_profile') {
        var cpFiltered = applySearchFilter(charsPool, searchText);
        html += buildSubHeaderHtml('📋 人物设定区', '可扩展挂载的角色世界书档案，右上角支持「📝 细致编辑」', '共 ' + cpFiltered.length + ' 项', true);
        if (hasActiveSearch) {
            html += '<div class="starts-filter-bar"><span>🔍 当前搜索「' + escapeHtml(searchText) + '」</span><button type="button" class="starts-filter-clear" id="starts-filter-clear">清除搜索</button></div>';
        }
        html += cpFiltered.length
            ? '<div class="starts-section-grid">' + cpFiltered.map(function(c) { return buildCompactCardHtml(c); }).join('') + '</div>'
            : '<div class="starts-empty-box">暂无符合条件的人物设定。</div>';
    }

    container.innerHTML = html;

    // 绑定轮播横幅交互
    var heroEl = container.querySelector('#starts-hero');
    var trackEl = container.querySelector('#starts-hero-track');
    var heroFeatured = pickFeaturedStarts(startCardsData);
    if (heroEl && trackEl && heroFeatured.length > 1) {
        var dots = Array.prototype.slice.call(heroEl.querySelectorAll('.starts-hero-dot'));
        function goTo(index) {
            startHeroIndex = (index + heroFeatured.length) % heroFeatured.length;
            trackEl.style.transform = 'translateX(-' + (startHeroIndex * 100) + '%)';
            dots.forEach(function(dot, i) {
                dot.classList.toggle('active', i === startHeroIndex);
            });
        }
        function startAuto() {
            stopStartHeroTimer();
            startHeroTimer = setInterval(function() {
                if (!document.body.contains(heroEl)) { stopStartHeroTimer(); return; }
                goTo(startHeroIndex + 1);
            }, 5000);
        }
        var prevBtn = heroEl.querySelector('.starts-hero-prev');
        var nextBtn = heroEl.querySelector('.starts-hero-next');
        if (prevBtn) prevBtn.addEventListener('click', function(e) { e.stopPropagation(); goTo(startHeroIndex - 1); startAuto(); });
        if (nextBtn) nextBtn.addEventListener('click', function(e) { e.stopPropagation(); goTo(startHeroIndex + 1); startAuto(); });
        dots.forEach(function(dot) {
            dot.addEventListener('click', function(e) {
                e.stopPropagation();
                goTo(parseInt(dot.getAttribute('data-slide'), 10) || 0);
                startAuto();
            });
        });
        heroEl.addEventListener('mouseenter', stopStartHeroTimer);
        heroEl.addEventListener('mouseleave', startAuto);

        var touchStartX = null;
        heroEl.addEventListener('touchstart', function(e) {
            touchStartX = e.touches && e.touches[0] ? e.touches[0].clientX : null;
            stopStartHeroTimer();
        }, { passive: true });
        heroEl.addEventListener('touchend', function(e) {
            if (touchStartX !== null && e.changedTouches && e.changedTouches[0]) {
                var dx = e.changedTouches[0].clientX - touchStartX;
                if (Math.abs(dx) > 40) goTo(dx < 0 ? startHeroIndex + 1 : startHeroIndex - 1);
            }
            touchStartX = null;
            startAuto();
        }, { passive: true });

        startAuto();
    }

    // 绑定所有导航按钮（分类索引、首页查看全部、二级胶囊）
    container.querySelectorAll('[data-nav-type]').forEach(function(btn) {
        btn.addEventListener('click', function() {
            var nType = btn.getAttribute('data-nav-type') || 'home';
            var nKey = btn.getAttribute('data-nav-key') || 'all';
            var nSub = btn.getAttribute('data-nav-sub') || 'all';
            navigateHub(nType, nKey, nSub);
        });
    });

    // 绑定返回首页
    var backBtn = container.querySelector('#portal-back-home');
    if (backBtn) {
        backBtn.addEventListener('click', function() {
            navigateHub('home', 'all', 'all');
        });
    }

    // 绑定人物区随机换一批（原地刷新不跳顶）
    var shuffleBtn = container.querySelector('#portal-shuffle-chars');
    if (shuffleBtn) {
        shuffleBtn.addEventListener('click', function() {
            var tab3 = document.getElementById('tab3');
            var prevTop = tab3 ? tab3.scrollTop : 0;
            captureHomeCarouselScrolls();
            pickRandomHomeCharacters(charBucketsAll, true);
            renderUnifiedOpeningHub(container);
            restoreHomeCarouselScrolls(container);
            if (tab3) tab3.scrollTop = prevTop;
        });
    }

    // 绑定清除搜索
    var clearBtn = container.querySelector('#starts-filter-clear');
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            clearHubSearch();
        });
    }

    // 绑定主题区横向轮播按钮与拖动滚动
    bindPortalCarousels(container);

    // 绑定横幅与卡片点击
    container.querySelectorAll('.starts-hero-slide, .sc-card').forEach(function(el) {
        el.addEventListener('click', function() {
            var parentTrack = this.closest('.portal-carousel-track');
            if (parentTrack && Number(parentTrack.dataset.suppressClickUntil || 0) > Date.now()) return;
            var cardId = parseInt(this.getAttribute('data-id'), 10);
            var kind = this.getAttribute('data-kind') || 'start';
            var foundCard = null;
            if (kind === 'submission') {
                foundCard = subsPool.find(function(c) { return c.id === cardId; });
                if (foundCard) openModal(foundCard);
            } else if (kind === 'mod') {
                foundCard = modsPool.find(function(c) { return c.id === cardId; });
                if (foundCard) openModModal(foundCard);
            } else if (kind === 'character') {
                foundCard = charsPool.find(function(c) { return c.id === cardId; });
                if (foundCard) openCharacterModal(foundCard);
            } else {
                foundCard = startsPool.find(function(c) { return c.id === cardId; });
                if (foundCard) openModal(foundCard);
            }
        });
    });
}

function bindPortalCarousels(container) {
    container.querySelectorAll('.portal-subblock[data-carousel]').forEach(function(block) {
        var track = block.querySelector('.portal-carousel-track');
        var prevBtn = block.querySelector('[data-scroll-dir="-1"]');
        var nextBtn = block.querySelector('[data-scroll-dir="1"]');
        if (!track) return;

        var rafId = 0;
        function syncButtons() {
            rafId = 0;
            if (prevBtn) prevBtn.disabled = track.scrollLeft <= 2;
            if (nextBtn) nextBtn.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
        }
        function scheduleSync() {
            if (!rafId) rafId = requestAnimationFrame(syncButtons);
        }

        function scrollByPage(dir) {
            var firstCard = track.querySelector('.sc-card');
            var gap = 11;
            var cardStep = firstCard ? (firstCard.offsetWidth + gap) : track.clientWidth;
            var perView = Math.max(1, Math.floor((track.clientWidth + gap + 4) / cardStep));
            track.scrollBy({ left: dir * perView * cardStep, behavior: 'smooth' });
        }

        if (prevBtn) prevBtn.addEventListener('click', function() { scrollByPage(-1); });
        if (nextBtn) nextBtn.addEventListener('click', function() { scrollByPage(1); });
        track.addEventListener('scroll', scheduleSync, { passive: true });
        track.addEventListener('dragstart', function(e) { e.preventDefault(); });

        track.addEventListener('mousedown', function(e) {
            if (e.button !== 0) return;
            var startX = e.clientX;
            var startScrollLeft = track.scrollLeft;
            var hasDragged = false;

            function onMouseMove(ev) {
                var dx = ev.clientX - startX;
                if (!hasDragged && Math.abs(dx) > 6) {
                    hasDragged = true;
                    track.classList.add('is-dragging');
                }
                if (hasDragged) {
                    track.scrollLeft = startScrollLeft - dx;
                }
            }

            function onMouseUp() {
                window.removeEventListener('mousemove', onMouseMove);
                window.removeEventListener('mouseup', onMouseUp);
                if (hasDragged) {
                    track.classList.remove('is-dragging');
                    track.dataset.suppressClickUntil = String(Date.now() + 200);
                    scheduleSync();
                }
            }

            window.addEventListener('mousemove', onMouseMove);
            window.addEventListener('mouseup', onMouseUp);
        });

        syncButtons();
        requestAnimationFrame(syncButtons);
    });
}

function renderStartCards(containerId) {
    var container = document.getElementById(containerId || 'start-cards-grid');
    if (!container) return;
    renderUnifiedOpeningHub(container);
}

function openModal(cardData) {
    currentCardData = cardData;

    document.getElementById('modal-title').textContent = cardData._filename || '未命名';

    var authorEl = document.getElementById('modal-author');
    if (cardData.author) {
        authorEl.textContent = '✎ ' + cardData.author;
        authorEl.style.display = 'inline';
    } else {
        authorEl.style.display = 'none';
    }

    var timeEl = document.getElementById('modal-time');
    if (cardData.time) {
        timeEl.textContent = cardData.time;
        timeEl.style.display = 'inline';
    } else {
        timeEl.style.display = 'none';
    }

    var tagsContainer = document.getElementById('modal-tags');
    if (cardData.tags && cardData.tags.length > 0) {
        tagsContainer.innerHTML = cardData.tags.map(function(tag) {
            return '<span class="modal-tag">#' + escapeHtml(tag) + '</span>';
        }).join('');
        tagsContainer.style.display = 'flex';
    } else {
        tagsContainer.innerHTML = '';
        tagsContainer.style.display = 'none';
    }

    var previewEl = document.getElementById('modal-preview');
    previewEl.textContent = cardData.content || '暂无内容';

    var isPlaceholder = Boolean(cardData.isPlaceholder);
    var favBtn = document.getElementById('modal-fav-btn');
    if (favBtn) favBtn.style.display = isPlaceholder ? 'none' : '';
    var modalActions = document.querySelectorAll('#start-modal .modal-actions .btn');
    modalActions.forEach(function(btn) {
        var oc = btn.getAttribute('onclick') || '';
        if (oc.indexOf('loadStart') >= 0 || oc.indexOf('openViewStartModal') >= 0) {
            btn.style.display = isPlaceholder ? 'none' : '';
        }
    });

    if (isPlaceholder) {
        document.getElementById('modal-associated-title').style.display = 'none';
        document.getElementById('modal-associated-table').style.display = 'none';
        document.getElementById('modal-associated-batch').style.display = 'none';
        associatedItems = [];
    } else {
        renderAssociatedContent(cardData);
    }

    var charLink = document.getElementById('modal-character-link');
    var charName = document.getElementById('modal-character-name');
    var wbRow = document.getElementById('modal-worldbook-row');
    if (!isPlaceholder && cardData.character && characterMap[cardData.character]) {
        charLink.style.display = '';
        charName.textContent = cardData.character;
        var ch = characterMap[cardData.character];
        if (ch.worldbook) {
            wbRow.style.display = '';
            document.getElementById('modal-bind-worldbook').checked = bindWorldbook;
        } else {
            wbRow.style.display = 'none';
        }
    } else {
        charLink.style.display = 'none';
        wbRow.style.display = 'none';
    }

    showModalOverlay('start-modal');
    if (!isPlaceholder) updateFavButton();
}

function resetModalOverlayPosition(overlay) {
    if (!overlay) return;
    overlay.style.paddingTop = '';
    overlay.style.paddingBottom = '';
    overlay.style.alignItems = '';
    var content = overlay.querySelector('.modal-content');
    if (content) {
        content.style.maxHeight = '';
        content.style.height = '';
    }
}

function positionModalInHostViewport(overlay) {
    if (!overlay) return;
    resetModalOverlayPosition(overlay);
    try {
        var frameEl = window.frameElement;
        var parentWin = window.parent;
        if (!frameEl || !parentWin || parentWin === window) return;

        var frameRect = frameEl.getBoundingClientRect();
        var iframeH = window.innerHeight || document.documentElement.clientHeight || frameRect.height;
        if (!iframeH || iframeH <= 0) return;

        var vv = parentWin.visualViewport;
        var visTop = vv ? vv.offsetTop : 0;
        var visBottom = vv ? (vv.offsetTop + vv.height) : parentWin.innerHeight;

        var chatEl = typeof frameEl.closest === 'function' ? frameEl.closest('#chat') : null;
        if (chatEl) {
            var chatRect = chatEl.getBoundingClientRect();
            visTop = Math.max(visTop, chatRect.top);
            visBottom = Math.min(visBottom, chatRect.bottom);
        }

        if (visBottom <= visTop + 80) return;

        var inTop = Math.max(0, Math.min(iframeH, visTop - frameRect.top));
        var inBottom = Math.max(inTop + 120, Math.min(iframeH, visBottom - frameRect.top));
        var visH = inBottom - inTop;

        if (inTop > 4 || (iframeH - inBottom) > 4) {
            var pad = window.innerWidth <= 768 ? 12 : 16;
            overlay.style.paddingTop = Math.round(inTop + pad) + 'px';
            overlay.style.paddingBottom = Math.round(Math.max(0, iframeH - inBottom) + pad) + 'px';
            overlay.style.alignItems = 'center';

            var content = overlay.querySelector('.modal-content');
            if (content) {
                var maxH = Math.max(220, Math.floor(visH * 0.86));
                content.style.maxHeight = maxH + 'px';
                if (overlay.id === 'view-start-modal') {
                    content.style.height = maxH + 'px';
                }
            }
        }
    } catch (_) {}
}

function showModalOverlay(modalId) {
    var overlay = document.getElementById(modalId);
    if (!overlay) return;
    if (overlay.classList.contains('opening-detail-pane')) {
        overlay.classList.add('show');
        var body = overlay.querySelector('.detail-pane-body');
        if (body) body.scrollTop = 0;
        return;
    }
    positionModalInHostViewport(overlay);
    overlay.classList.add('show');
    overlay.scrollTop = 0;
}

function closeModal(modalId) {
    var overlay = document.getElementById(modalId);
    if (!overlay) return;
    overlay.classList.remove('show');
    if (!overlay.classList.contains('opening-detail-pane')) {
        resetModalOverlayPosition(overlay);
    }
}

function openCharacterModal(cardData) {
    currentCardData = cardData;

    document.getElementById('character-modal-title').textContent = cardData._filename || '未命名';

    var authorEl = document.getElementById('character-modal-author');
    if (cardData.author) {
        authorEl.textContent = '✎ ' + cardData.author;
        authorEl.style.display = 'inline';
    } else {
        authorEl.style.display = 'none';
    }

    var tagsContainer = document.getElementById('character-modal-tags');
    if (cardData.tags && cardData.tags.length > 0) {
        tagsContainer.innerHTML = cardData.tags.map(function(tag) {
            return '<span class="modal-tag">#' + escapeHtml(tag) + '</span>';
        }).join('');
        tagsContainer.style.display = 'flex';
    } else {
        tagsContainer.innerHTML = '';
        tagsContainer.style.display = 'none';
    }

    document.getElementById('character-modal-preview').textContent = cardData.content || '暂无简介';

    var isPlaceholder = Boolean(cardData.isPlaceholder);
    var favBtn = document.getElementById('character-modal-fav-btn');
    if (favBtn) favBtn.style.display = isPlaceholder ? 'none' : '';
    var assocTable = document.getElementById('character-associated-table');
    if (assocTable) assocTable.style.display = isPlaceholder ? 'none' : '';
    document.querySelectorAll('#character-modal .modal-actions .btn').forEach(function(btn) {
        var oc = btn.getAttribute('onclick') || '';
        if (oc.indexOf('mountCharacterGlobal') >= 0) {
            btn.style.display = isPlaceholder ? 'none' : '';
        }
    });

    if (!isPlaceholder) {
        renderSingleWorldbookStatus(cardData, 'character-associated-table', 'character');
    }

    var wbRow = document.getElementById('character-wb-name-row');
    wbRow.style.display = (!isPlaceholder && showWbName) ? '' : 'none';
    if (!isPlaceholder && showWbName) {
        var wbInput = document.getElementById('character-wb-name');
        wbInput.value = cardData.worldbook || '';
    }

    var detailSection = document.getElementById('character-detail-edit');
    if (!isPlaceholder && detailEditMode) {
        detailSection.style.display = '';
        var posType = (cardData.position && cardData.position.type) || 'before_char';
        if (posType === 'before_character_definition') posType = 'before_char';
        if (posType === 'after_character_definition') posType = 'after_char';
        document.getElementById('detail-position-type').value = posType;
        document.getElementById('detail-role').value = (cardData.position && cardData.position.role) || 'system';
        document.getElementById('detail-depth').value = (cardData.position && cardData.position.depth) || 4;
        document.getElementById('detail-order').value = (cardData.position && cardData.position.order) || 0;
        document.getElementById('detail-depth-fields').style.display = (posType === 'at_depth') ? '' : 'none';
    } else {
        detailSection.style.display = 'none';
    }

    showModalOverlay('character-modal');
    if (!isPlaceholder) updateCharacterFavButton();
}

async function renderSingleWorldbookStatus(cardData, tableId, type) {
    var wbName = cardData.worldbook || defaultBookName(cardData._filename);
    var tableEl = document.getElementById(tableId);
    if (!tableEl) return;

    currentWbStatusTable = tableId;

    var exists = await checkSingleWorldbook(wbName);
    if (currentCardData !== cardData) return;
    var indicatorClass = exists ? 'green' : 'red';
    var indicatorTitle = exists ? '世界书已存在' : '世界书不存在';
    var createBtn = !exists
        ? '<button class="row-create-btn" onclick="createWorldbookFromStatus()">📝 创建</button>'
        : '';

    var html = '<div class="associated-row">';
    html += '<span class="row-type row-type-char">世界书</span>';
    html += '<span class="row-name">' + escapeHtml(wbName) + '</span>';
    html += '<span class="row-indicator ' + indicatorClass + '" title="' + indicatorTitle + '"></span>';
    html += createBtn;
    html += '</div>';
    tableEl.innerHTML = html;
}

async function checkSingleWorldbook(wbName) {
    var helper = resolveHelperAPI();
    if (typeof helper.getLorebooks === 'function') {
        try {
            var result = await helper.getLorebooks();
            if (result) return result.indexOf(wbName) >= 0;
        } catch(e) {}
    }
    return false;
}

function createWorldbookFromStatus() {
    var card = currentCardData;
    if (!card) return;
    var wbName = card.worldbook || defaultBookName(card._filename);
    var tableId = currentWbStatusTable;
    ensureWorldbookCreated(wbName).then(async function(ok) {
        if (ok) {
            if (tableId.indexOf('character') >= 0) {
                await addCharacterEntry(card, wbName);
            } else if (tableId.indexOf('mod') >= 0) {
                await addModEntry(card, wbName);
            }
            showToast('花园', '世界书 "' + wbName + '" 已创建');
            if (tableId && card === currentCardData) {
                renderSingleWorldbookStatus(card, tableId, '');
            }
        } else {
            showToast('花园', '创建失败: ' + wbName);
        }
    });
}

function openModModal(cardData) {
    currentCardData = cardData;

    document.getElementById('mod-modal-title').textContent = cardData._filename || '未命名';

    var authorEl = document.getElementById('mod-modal-author');
    if (cardData.author) {
        authorEl.textContent = '✎ ' + cardData.author;
        authorEl.style.display = 'inline';
    } else {
        authorEl.style.display = 'none';
    }

    var tagsContainer = document.getElementById('mod-modal-tags');
    if (cardData.tags && cardData.tags.length > 0) {
        tagsContainer.innerHTML = cardData.tags.map(function(tag) {
            return '<span class="modal-tag">#' + escapeHtml(tag) + '</span>';
        }).join('');
        tagsContainer.style.display = 'flex';
    } else {
        tagsContainer.innerHTML = '';
        tagsContainer.style.display = 'none';
    }

    document.getElementById('mod-modal-preview').textContent = cardData.content || '暂无描述';

    var isPlaceholder = Boolean(cardData.isPlaceholder);
    var favBtn = document.getElementById('mod-modal-fav-btn');
    if (favBtn) favBtn.style.display = isPlaceholder ? 'none' : '';
    var assocTable = document.getElementById('mod-associated-table');
    if (assocTable) assocTable.style.display = isPlaceholder ? 'none' : '';
    document.querySelectorAll('#mod-modal .modal-actions .btn').forEach(function(btn) {
        var oc = btn.getAttribute('onclick') || '';
        if (oc.indexOf('mountModGlobal') >= 0) {
            btn.style.display = isPlaceholder ? 'none' : '';
        }
    });

    if (!isPlaceholder) {
        renderSingleWorldbookStatus(cardData, 'mod-associated-table', 'mod');
    }

    var wbRow = document.getElementById('mod-wb-name-row');
    wbRow.style.display = (!isPlaceholder && showWbName) ? '' : 'none';
    if (!isPlaceholder && showWbName) {
        document.getElementById('mod-wb-name').value = cardData.worldbook || '';
    }

    var detailSection = document.getElementById('mod-detail-edit');
    if (!isPlaceholder && detailEditMode) {
        detailSection.style.display = '';
        var defaultModPos = getModSubTopic(cardData) === '规则与场景' ? 'before_char' : 'at_depth';
        var posType = (cardData.position && cardData.position.type) || defaultModPos;
        if (posType === 'before_character_definition') posType = 'before_char';
        if (posType === 'after_character_definition') posType = 'after_char';
        document.getElementById('mod-detail-position-type').value = posType;
        document.getElementById('mod-detail-role').value = (cardData.position && cardData.position.role) || 'system';
        document.getElementById('mod-detail-depth').value = (cardData.position && cardData.position.depth) || 4;
        document.getElementById('mod-detail-order').value = (cardData.position && cardData.position.order) || 0;
        document.getElementById('mod-detail-depth-fields').style.display = (posType === 'at_depth') ? '' : 'none';
    } else {
        detailSection.style.display = 'none';
    }

    showModalOverlay('mod-modal');
    if (!isPlaceholder) updateModFavButton();
}

function toggleFavoriteMod() {
    if (!currentCardData || currentCardData.isPlaceholder) return;
    var favs = getFavorites('mods');
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites('mods', favs);
    updateModFavButton();
    syncActiveFavButton();
    refreshCurrentCards();
}

function updateModFavButton() {
    if (!currentCardData) return;
    var btn = document.getElementById('mod-modal-fav-btn');
    if (isFavorited(currentCardData.id, 'mods')) {
        btn.classList.add('favorited');
    } else {
        btn.classList.remove('favorited');
    }
}

async function createModWorldbook() {
    var card = currentCardData;
    if (!card) return;
    var wbName = showWbName ? document.getElementById('mod-wb-name').value.trim() : '';
    if (!wbName) { wbName = card.worldbook || defaultBookName(card._filename); }
    closeModal('mod-modal');

    var ok = await ensureWorldbookCreated(wbName);
    if (!ok) {
        var helper = resolveHelperAPI();
        if (typeof helper.createLorebook !== 'function') {
            showToast('花园', '前端助手插件未安装，无法创建独立世界书。请在ST中安装"前端助手"插件。');
        } else {
            showToast('花园', '创建失败: ' + wbName);
        }
        return;
    }
    await addModEntry(card, wbName);
    showToast('花园', '世界书 "' + wbName + '" 已创建并写入Mod ' + card._filename);
}

async function mountModGlobal() {
    if (!currentCardData) return;
    var wbName = showWbName ? document.getElementById('mod-wb-name').value.trim() : '';
    if (!wbName) { wbName = currentCardData.worldbook || defaultBookName(currentCardData._filename); }
    closeModal('mod-modal');
    var exists = await checkSingleWorldbook(wbName);
    if (!exists) {
        showToast('花园', '未找到世界书 "' + wbName + '"，请先创建世界书');
        return;
    }
    if (getModSubTopic(currentCardData) === '规则与场景') {
        await ensureModRuleBookOrderInRange(wbName);
    }
    globallyActivate(wbName);
    showToast('花园', '世界书 "' + wbName + '" 已挂载到全局');
}

function toggleModDepthFields() {
    var type = document.getElementById('mod-detail-position-type').value;
    var div = document.getElementById('mod-detail-depth-fields');
    div.style.display = (type === 'at_depth') ? '' : 'none';
}

async function addModEntry(cardData, wbName) {
    var entryName = '[花园Mod]' + cardData._filename;
    var content = cardData.content || cardData._filename;
    var isRuleSceneMod = getModSubTopic(cardData) === '规则与场景';
    var posType = isRuleSceneMod
        ? 'before_character_definition'
        : normalizePosTypeForUpdateWB((cardData.position && cardData.position.type) || 'at_depth');
    var posRole = (cardData.position && cardData.position.role) || 'system';
    var posDepth = (cardData.position && cardData.position.depth) || 4;
    var posOrder = (cardData.position && cardData.position.order) || 0;
    if (isRuleSceneMod && !detailEditMode) {
        var modAlloc = await inspectModRuleOrderRange();
        posOrder = modAlloc.order;
        console.log('[花园] 添加规则与场景Mod:', entryName, '→', wbName, 'pos=' + posType, 'order=' + posOrder, '(作者指导尾=' + modAlloc.guidanceEnd + ', 人物头=' + modAlloc.charStart + ')');
    }
    if (detailEditMode) {
        posType = normalizePosTypeForUpdateWB(document.getElementById('mod-detail-position-type').value || (isRuleSceneMod ? 'before_char' : 'at_depth'));
        posRole = document.getElementById('mod-detail-role').value || 'system';
        posDepth = parseInt(document.getElementById('mod-detail-depth').value) || 4;
        var manualOrder = parseInt(document.getElementById('mod-detail-order').value, 10);
        if (Number.isFinite(manualOrder) && manualOrder > 0) {
            posOrder = manualOrder;
        } else if (isRuleSceneMod && posType === 'before_character_definition') {
            posOrder = (await inspectModRuleOrderRange()).order;
        } else {
            posOrder = 0;
        }
    }

    var apis = resolveWorldbookAPI();
    if (typeof apis.updateWB === 'function') {
        var positionObj = { type: posType, order: posOrder };
        if (posType === 'at_depth') { positionObj.role = posRole; positionObj.depth = posDepth; }
        try {
            await apis.updateWB(wbName, function(entries) {
                var entry = {
                    name: entryName, enabled: true, content: content,
                    strategy: { type: 'constant', keys: [entryName, cardData._filename], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
                    position: positionObj, probability: 100
                };
                var found = false;
                for (var i = 0; i < entries.length; i++) {
                    if (entries[i].name === entryName) { entries[i] = entry; found = true; break; }
                }
                if (!found) entries.push(entry);
                return entries;
            });
            return;
        } catch(e) { console.log('[花园] updateWB mod失败:', e); }
    }

    var helper = resolveHelperAPI();
    if (typeof helper.createEntry === 'function') {
        try {
            await helper.createEntry(wbName, {
                comment: entryName,
                content: content,
                key: [entryName, cardData._filename],
                enabled: true,
                type: 'constant',
                order: posOrder,
                position: posType,
                depth: posType === 'at_depth' ? posDepth : undefined,
                role: posType === 'at_depth' ? posRole : undefined
            });
            return;
        } catch(e) { console.log('[花园] createLorebookEntry mod失败:', e); }
    }

    var escapedContent = content.replace(/"/g, '\\"').replace(/\n/g, '\\n');
    executeSTCommand('/createentry file="' + wbName + '" key="' + entryName + '" "' + escapedContent + '"');
}

function toggleShowWbName(checked) {
    showWbName = checked;
    localStorage.setItem('garden-show-wb-name', checked ? '1' : '0');
}

// ==================== 额外内容管理 ====================

async function refreshCreatedWorldbooks() {
    var listEl = document.getElementById('wb-created-list');
    if (!listEl) return;
    listEl.innerHTML = '<div class="wb-manage-empty">⏳ 加载中...</div>';

    var helper = resolveHelperAPI();
    var allNames = [];
    if (typeof helper.getLorebooks === 'function') {
        try {
            var result = await helper.getLorebooks();
            if (result && Array.isArray(result)) allNames = result;
        } catch(e) { console.log('[花园] getLorebooks 失败:', e); }
    }

    var filtered = allNames.filter(function(name) {
        return name && name.indexOf('的世界书') >= 0 && name.indexOf('的世界书') === name.length - 4;
    });

    currentCreatedWbList = filtered;

    if (filtered.length === 0) {
        listEl.innerHTML = '<div class="wb-manage-empty">📭 暂无匹配"XX的世界书"格式的世界书</div>';
        return;
    }

    var html = '';
    filtered.forEach(function(name, i) {
        html += '<div class="wb-manage-row">';
        html += '<span class="wb-manage-name">📖 ' + escapeHtml(name) + '</span>';
        html += '<div class="wb-manage-row-actions">';
        html += '<button class="btn btn-success btn-xs" onclick="mountCreatedWbByIndex(' + i + ')">🌐 挂载</button>';
        html += '<button class="btn btn-danger btn-xs" onclick="deleteCreatedWbByIndex(' + i + ')">🗑 删除</button>';
        html += '</div>';
        html += '</div>';
    });
    listEl.innerHTML = html;
}

async function mountCreatedWbByIndex(index) {
    var name = currentCreatedWbList[index];
    if (!name) return;
    var entries = await readWorldbookEntriesSafe(name);
    if (entries.some(function(e) { return getEntryNameText(e).indexOf('[花园角色]') === 0; })) {
        await ensureCharacterBookOrderInRange(name);
    } else if (entries.some(function(e) {
        var t = getEntryNameText(e);
        if (t.indexOf('[花园Mod]') !== 0) return false;
        var modName = t.slice('[花园Mod]'.length);
        var modCard = modCardsData.find(function(m) { return m._filename === modName; });
        return getModSubTopic(modCard || { _filename: modName }) === '规则与场景';
    })) {
        await ensureModRuleBookOrderInRange(name);
    }
    globallyActivate(name);
    showToast('花园', '已挂载到全局: ' + name);
    setTimeout(function() { refreshGlobalWorldbooks(); }, 500);
}

function deleteCreatedWbByIndex(index) {
    var name = currentCreatedWbList[index];
    if (!name) return;
    if (!confirm('确定要删除世界书 "' + name + '" 吗？此操作不可撤销。')) return;

    var helper = resolveHelperAPI();
    if (typeof helper.deleteLorebook === 'function') {
        helper.deleteLorebook(name).then(function() {
            showToast('花园', '已删除: ' + name);
            refreshCreatedWorldbooks();
            refreshGlobalWorldbooks();
        }).catch(function() {
            showToast('花园', '删除失败: ' + name);
        });
    } else {
        showToast('花园', '前端助手插件未安装或不支持删除功能');
        refreshCreatedWorldbooks();
    }
}

function getMountedWbStoreKey() {
    return 'garden-mounted-wbs';
}

function getMountedWorldbooksFromStore() {
    try {
        return JSON.parse(localStorage.getItem(getMountedWbStoreKey()) || '[]');
    } catch(e) { return []; }
}

function saveMountedWorldbooksToStore(list) {
    localStorage.setItem(getMountedWbStoreKey(), JSON.stringify(list));
}

function addMountedWb(name) {
    if (!name) return;
    var list = getMountedWorldbooksFromStore();
    if (list.indexOf(name) < 0) {
        list.push(name);
        saveMountedWorldbooksToStore(list);
    }
}

function removeMountedWb(name) {
    if (!name) return;
    var list = getMountedWorldbooksFromStore();
    var idx = list.indexOf(name);
    if (idx >= 0) {
        list.splice(idx, 1);
        saveMountedWorldbooksToStore(list);
    }
}

function clearAllMountedWbs() {
    saveMountedWorldbooksToStore([]);
}

async function refreshGlobalWorldbooks() {
    var listEl = document.getElementById('wb-global-list');
    if (!listEl) return;

    var trackedNames = getMountedWorldbooksFromStore();

    var allNames = [];
    var helper = resolveHelperAPI();
    if (typeof helper.getLorebooks === 'function') {
        try {
            var result = await helper.getLorebooks();
            if (result && Array.isArray(result)) allNames = result;
        } catch(e) {}
    }

    var validTracked = trackedNames.filter(function(name) {
        return allNames.indexOf(name) >= 0;
    });
    if (validTracked.length !== trackedNames.length) {
        saveMountedWorldbooksToStore(validTracked);
    }

    currentMountedWbList = validTracked;

    if (validTracked.length === 0) {
        listEl.innerHTML = '<div class="wb-manage-empty">📭 当前没有全局挂载的世界书</div>';
        return;
    }

    var html = '';
    validTracked.forEach(function(name, i) {
        html += '<div class="wb-manage-row">';
        html += '<span class="wb-manage-name">🌐 ' + escapeHtml(name) + '</span>';
        html += '<button class="btn btn-secondary btn-xs" onclick="unmountGlobalWbByIndex(' + i + ')">✕ 关闭</button>';
        html += '</div>';
    });
    listEl.innerHTML = html;
}

function unmountGlobalWbByIndex(index) {
    var name = currentMountedWbList[index];
    if (!name) return;
    var ctx = getSTContext();
    if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        try { ctx.executeSlashCommandsWithOptions('/world state=off ' + name, { handleParserErrors: false }); } catch(e) {}
    }
    executeSTCommand('/world state=off ' + name);
    removeMountedWb(name);
    showToast('花园', '已关闭: ' + name);
    setTimeout(function() { refreshGlobalWorldbooks(); }, 500);
}

function clearAllGlobalWorldbooks() {
    if (!confirm('确定要清空所有全局挂载的世界书吗？')) return;

    var list = getMountedWorldbooksFromStore();
    list.forEach(function(name) {
        var ctx = getSTContext();
        if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
            try { ctx.executeSlashCommandsWithOptions('/world state=off ' + name, { handleParserErrors: false }); } catch(e) {}
        }
        executeSTCommand('/world state=off ' + name);
    });
    clearAllMountedWbs();
    showToast('花园', '已清空所有全局挂载的世界书');
    setTimeout(function() { refreshGlobalWorldbooks(); }, 500);
}

function openViewStartModal() {
    if (!currentCardData) return;

    document.getElementById('view-modal-title').textContent = currentCardData._filename || '未命名';
    document.getElementById('view-full-content').textContent = currentCardData.content || '暂无内容';

    showModalOverlay('view-start-modal');
}

function collectSlashRunners() {
    var runners = [];
    var seen = [];
    function addRunner(label, fn) {
        if (typeof fn !== 'function' || seen.indexOf(fn) >= 0) return;
        seen.push(fn);
        runners.push({ label: label, run: fn });
    }
    var frames = [window];
    try {
        if (window.parent && window.parent !== window) frames.push(window.parent);
    } catch (e) {}
    frames.forEach(function(frame, idx) {
        var prefix = idx === 0 ? 'window' : 'parent';
        try { addRunner(prefix + '.triggerSlash', frame.triggerSlash); } catch (e) {}
        try {
            var bridge = frame.__LP_OPENING_BRIDGE__;
            if (bridge && typeof bridge.triggerSlash === 'function') {
                addRunner(prefix + '.__LP_OPENING_BRIDGE__.triggerSlash', bridge.triggerSlash.bind(bridge));
            }
        } catch (e) {}
        try {
            var helper = frame.TavernHelper;
            if (helper && typeof helper.triggerSlash === 'function') {
                addRunner(prefix + '.TavernHelper.triggerSlash', helper.triggerSlash.bind(helper));
            }
        } catch (e) {}
    });
    var ctx = getSTContext();
    if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        addRunner('SillyTavern.executeSlashCommandsWithOptions', function(cmd) {
            return ctx.executeSlashCommandsWithOptions(cmd, { handleParserErrors: true });
        });
    }
    return runners;
}

async function sendSlashAsGarden(sendText, label) {
    var text = String(sendText || '');
    if (!text.trim()) {
        alert(label + '内容为空，无法发送。');
        return false;
    }
    var cmd = '/sendas name="花园" ' + text;
    var runners = collectSlashRunners();
    if (runners.length === 0) {
        console.warn('[花园] 未检测到可用发送接口，预览内容:', text);
        alert('未检测到酒馆发送接口（请在 SillyTavern 或小手机开局面板内打开）。\n\n内容（前50字）：' + text.substring(0, 50) + '...');
        return false;
    }
    var lastErr = null;
    for (var i = 0; i < runners.length; i++) {
        try {
            await runners[i].run(cmd);
            console.log('[花园] 已通过 ' + runners[i].label + ' 发送' + label + '，字符数:', text.length);
            return true;
        } catch (err) {
            lastErr = err;
            console.warn('[花园] 通过 ' + runners[i].label + ' 发送失败:', err);
        }
    }
    alert('发送' + label + '失败：' + ((lastErr && lastErr.message) || String(lastErr || '未知错误')));
    return false;
}

function resolveOpeningVariableHelpers() {
    var frames = [window];
    try {
        if (window.parent && window.parent !== window) frames.push(window.parent);
    } catch (e) {}
    var res = { Mvu: null, getVariables: null, insertOrAssignVariables: null, getCharWorldbookNames: null, updateWorldbookWith: null, userName: '' };
    frames.forEach(function(f) {
        try { if (!res.Mvu && f.Mvu) res.Mvu = f.Mvu; } catch (e) {}
        try { if (!res.getVariables && typeof f.getVariables === 'function') res.getVariables = f.getVariables.bind(f); } catch (e) {}
        try { if (!res.getVariables && f.TavernHelper && typeof f.TavernHelper.getVariables === 'function') res.getVariables = f.TavernHelper.getVariables.bind(f.TavernHelper); } catch (e) {}
        try { if (!res.insertOrAssignVariables && typeof f.insertOrAssignVariables === 'function') res.insertOrAssignVariables = f.insertOrAssignVariables.bind(f); } catch (e) {}
        try { if (!res.insertOrAssignVariables && f.TavernHelper && typeof f.TavernHelper.insertOrAssignVariables === 'function') res.insertOrAssignVariables = f.TavernHelper.insertOrAssignVariables.bind(f.TavernHelper); } catch (e) {}
        try { if (!res.getCharWorldbookNames && typeof f.getCharWorldbookNames === 'function') res.getCharWorldbookNames = f.getCharWorldbookNames.bind(f); } catch (e) {}
        try { if (!res.getCharWorldbookNames && f.TavernHelper && typeof f.TavernHelper.getCharWorldbookNames === 'function') res.getCharWorldbookNames = f.TavernHelper.getCharWorldbookNames.bind(f.TavernHelper); } catch (e) {}
        try { if (!res.updateWorldbookWith && typeof f.updateWorldbookWith === 'function') res.updateWorldbookWith = f.updateWorldbookWith.bind(f); } catch (e) {}
        try { if (!res.updateWorldbookWith && f.TavernHelper && typeof f.TavernHelper.updateWorldbookWith === 'function') res.updateWorldbookWith = f.TavernHelper.updateWorldbookWith.bind(f.TavernHelper); } catch (e) {}
        try {
            if (!res.userName && f.SillyTavern && typeof f.SillyTavern.getContext === 'function') {
                var c = f.SillyTavern.getContext();
                if (c && c.name1) res.userName = String(c.name1);
            }
        } catch (e) {}
    });
    return res;
}

function deepMergeOpeningVars(target, source) {
    var out = (target && typeof target === 'object' && !Array.isArray(target)) ? Object.assign({}, target) : {};
    if (!source || typeof source !== 'object') return out;
    Object.keys(source).forEach(function(k) {
        var sv = source[k];
        if (sv && typeof sv === 'object' && !Array.isArray(sv)) {
            out[k] = deepMergeOpeningVars(out[k], sv);
        } else {
            out[k] = Array.isArray(sv) ? sv.slice() : sv;
        }
    });
    return out;
}

function replaceUserPlaceholderDeep(val, userName) {
    if (!userName) return val;
    if (typeof val === 'string') return val.replace(/\{\{user\}\}/g, userName);
    if (Array.isArray(val)) return val.map(function(v) { return replaceUserPlaceholderDeep(v, userName); });
    if (val && typeof val === 'object') {
        var out = {};
        Object.keys(val).forEach(function(k) { out[k] = replaceUserPlaceholderDeep(val[k], userName); });
        return out;
    }
    return val;
}

function broadcastOpeningStatUpdated(statData) {
    var payload = statData ? { stat_data: statData } : undefined;
    var frames = [window];
    try { if (window.parent && window.parent !== window) frames.push(window.parent); } catch (e) {}
    frames.forEach(function(f) {
        try {
            var emitFn = typeof f.eventEmit === 'function'
                ? f.eventEmit.bind(f)
                : (f.TavernHelper && typeof f.TavernHelper.eventEmit === 'function' ? f.TavernHelper.eventEmit.bind(f.TavernHelper) : null);
            if (emitFn) {
                emitFn('garden:stat_data_updated', payload);
                if (f.Mvu && f.Mvu.events && f.Mvu.events.VARIABLE_UPDATE_ENDED) {
                    emitFn(f.Mvu.events.VARIABLE_UPDATE_ENDED, payload);
                }
            }
        } catch (e) {}
        try {
            var iframes = f.document ? f.document.querySelectorAll('iframe') : [];
            for (var i = 0; i < iframes.length; i++) {
                try {
                    if (iframes[i].contentWindow) {
                        iframes[i].contentWindow.postMessage({ type: 'garden:stat_data_updated', payload: payload }, '*');
                    }
                } catch (e2) {}
            }
        } catch (e) {}
    });
}

async function applyOpeningInitVars(card) {
    if (!card || !card.init_vars || typeof card.init_vars !== 'object') return false;
    var api = resolveOpeningVariableHelpers();
    var initVars = replaceUserPlaceholderDeep(JSON.parse(JSON.stringify(card.init_vars)), api.userName);
    try {
        if (api.Mvu && typeof api.Mvu.getMvuData === 'function' && typeof api.Mvu.replaceMvuData === 'function') {
            var existing = api.Mvu.getMvuData({ type: 'message', message_id: 'latest' }) || {};
            var merged = deepMergeOpeningVars(existing.stat_data || {}, initVars);
            await api.Mvu.replaceMvuData(Object.assign({}, existing, { stat_data: merged }), { type: 'message', message_id: 'latest' });
            console.log('[花园] 已通过 Mvu.replaceMvuData 写入开局 init_vars 到最新楼层');
            broadcastOpeningStatUpdated(merged);
            return true;
        }
        if (api.insertOrAssignVariables) {
            var curVars = api.getVariables ? (api.getVariables({ type: 'message', message_id: 'latest' }) || {}) : {};
            var merged2 = deepMergeOpeningVars(curVars.stat_data || {}, initVars);
            await api.insertOrAssignVariables({ stat_data: merged2 }, { type: 'message', message_id: 'latest' });
            console.log('[花园] 已通过 insertOrAssignVariables 写入开局 init_vars 到最新楼层');
            broadcastOpeningStatUpdated(merged2);
            return true;
        }
    } catch (e) {
        console.warn('[花园] 写入开局 init_vars 失败:', e);
    }
    return false;
}

async function syncOpeningTaskEjs(card) {
    return false;
}

async function sendStartContent() {
    if (!currentCardData) return false;

    var rawContent = currentCardData.content_raw || currentCardData.content || '';
    var ok = await sendSlashAsGarden(rawContent, '开局');
    if (ok) {
        // 同步动态任务线 EJS（若开局自带）
        await syncOpeningTaskEjs(currentCardData);
        // 等待新楼层落定后将开局初始变量写入最新楼层 stat_data（绝不污染第 0 楼，删楼自动回退）
        if (currentCardData.init_vars) {
            await new Promise(function(r) { setTimeout(r, 380); });
            await applyOpeningInitVars(currentCardData);
        }
    }
    return ok;
}

async function bindWorldbookIfNeeded() {
    if (!currentCardData || !currentCardData.character) return;
    if (!bindWorldbook) return;
    var ch = characterMap[currentCardData.character];
    if (!ch) return;
    var wbName = ch.worldbook || defaultBookName(ch._filename);
    var ok = await ensureWorldbookCreated(wbName);
    if (!ok) { showToast('花园', '世界书创建失败: ' + wbName); return; }
    await addCharacterEntry(ch, wbName);
    globallyActivate(wbName);
    showToast('花园', ch._filename + ' 已创建并挂载到全局');
}

function resolveHelperAPI() {
    var createLB = typeof createLorebook === 'function' ? createLorebook : null;
    var createEntry = typeof createLorebookEntry === 'function' ? createLorebookEntry : null;
    var setEntries = typeof setLorebookEntries === 'function' ? setLorebookEntries : null;
    var getLBs = typeof getLorebooks === 'function' ? getLorebooks : null;
    var deleteLB = typeof deleteLorebook === 'function' ? deleteLorebook : null;
    console.log('[花园] 前端助手API: createLorebook=' + !!createLB + ' createEntry=' + !!createEntry + ' setEntries=' + !!setEntries + ' getLBs=' + !!getLBs + ' deleteLB=' + !!deleteLB);
    return { createLorebook: createLB, createEntry: createEntry, setEntries: setEntries, getLorebooks: getLBs, deleteLorebook: deleteLB };
}

var DEFAULT_CHAR_RANGE_MIN = 330;
var DEFAULT_CHAR_RANGE_MAX = 1328;

function resolveOpeningHostFn(name) {
    var frames = [window];
    try { if (window.parent && window.parent !== window) frames.push(window.parent); } catch (e) {}
    for (var i = 0; i < frames.length; i++) {
        var f = frames[i];
        var hosts = [];
        try { hosts.push(f); } catch (e) {}
        try { if (f.TavernHelper) hosts.push(f.TavernHelper); } catch (e) {}
        try { if (f.__LP_OPENING_BRIDGE__) hosts.push(f.__LP_OPENING_BRIDGE__); } catch (e) {}
        for (var j = 0; j < hosts.length; j++) {
            try {
                if (hosts[j] && typeof hosts[j][name] === 'function') {
                    return hosts[j][name].bind(hosts[j]);
                }
            } catch (e) {}
        }
    }
    return null;
}

function getEntryNameText(entry) {
    if (!entry || typeof entry !== 'object') return '';
    return String(entry.name || entry.comment || '').trim();
}

function getEntryOrderNum(entry) {
    if (!entry || typeof entry !== 'object') return null;
    var raw = (entry.position && typeof entry.position === 'object' && entry.position.order != null)
        ? entry.position.order
        : entry.order;
    var num = Number(raw);
    return Number.isFinite(num) ? Math.trunc(num) : null;
}

function isBeforeCharEntry(entry) {
    if (!entry || typeof entry !== 'object') return false;
    var pos = entry.position;
    if (pos == null) return true;
    if (typeof pos === 'number') return pos === 0;
    if (typeof pos === 'string') return pos === 'before_character_definition' || pos === 'before_char';
    if (typeof pos === 'object') {
        var t = pos.type;
        return t === 0 || t === 'before_character_definition' || t === 'before_char';
    }
    return false;
}

function normalizePosTypeForUpdateWB(posType) {
    if (posType === 'before_char') return 'before_character_definition';
    if (posType === 'after_char') return 'after_character_definition';
    return posType || 'before_character_definition';
}

async function readWorldbookEntriesSafe(bookName) {
    if (!bookName) return [];
    var getWB = resolveOpeningHostFn('getWorldbook');
    if (getWB) {
        try {
            var res = await getWB(bookName);
            if (Array.isArray(res)) return res;
        } catch (e) {}
    }
    var getLB = resolveOpeningHostFn('getLorebookEntries');
    if (getLB) {
        try {
            var res2 = await getLB(bookName);
            if (Array.isArray(res2)) return res2;
        } catch (e) {}
    }
    return [];
}

async function listAllWorldbookNamesSafe() {
    var names = [];
    var seen = {};
    function pushList(arr) {
        if (!Array.isArray(arr)) return;
        arr.forEach(function(n) {
            var s = String(n || '').trim();
            if (s && !seen[s]) { seen[s] = true; names.push(s); }
        });
    }
    var getWBN = resolveOpeningHostFn('getWorldbookNames');
    if (getWBN) { try { pushList(await getWBN()); } catch (e) {} }
    var getLBs = resolveOpeningHostFn('getLorebooks');
    if (getLBs) { try { pushList(await getLBs()); } catch (e) {} }
    return names;
}

function collectMountedWorldbookNames(excludeBook) {
    var out = [];
    var seen = {};
    function add(n) {
        var s = String(n || '').trim();
        if (!s || s === excludeBook || seen[s]) return;
        seen[s] = true;
        out.push(s);
    }
    getMountedWorldbooksFromStore().forEach(add);
    var getCharWB = resolveOpeningHostFn('getCharWorldbookNames');
    if (getCharWB) {
        try {
            var charBooks = getCharWB('current');
            if (charBooks && Array.isArray(charBooks.additional)) {
                charBooks.additional.forEach(add);
            }
        } catch (e) {}
    }
    var ctx = getSTContext();
    if (ctx) {
        var wi = ctx.world_info || ctx.worldInfo || (ctx.chatMetadata && ctx.chatMetadata.world_info);
        if (Array.isArray(wi)) wi.forEach(add);
        else if (typeof wi === 'string') add(wi);
        var swi = ctx.selected_world_info;
        if (Array.isArray(swi)) swi.forEach(add);
    }
    try {
        if (window.parent && Array.isArray(window.parent.selected_world_info)) {
            window.parent.selected_world_info.forEach(add);
        }
    } catch (e) {}
    return out;
}

async function inspectCharacterOrderRange(excludeBook, excludeEntryName) {
    var allNames = await listAllWorldbookNamesSafe();
    var getCharWB = resolveOpeningHostFn('getCharWorldbookNames');
    var charBind = null;
    if (getCharWB) {
        try { charBind = getCharWB('current'); } catch (e) {}
    }

    // 1. 检查主世界书的 <---人物---> 范围
    var mainCandidates = ['花园巡防官'];
    if (charBind && charBind.primary) mainCandidates.push(charBind.primary);
    if (charBind && Array.isArray(charBind.additional)) {
        charBind.additional.forEach(function(n) { mainCandidates.push(n); });
    }
    allNames.forEach(function(n) {
        if (n.indexOf('花园巡防官') >= 0 && n.indexOf('角色世界书') < 0 && n.indexOf('角色设定') < 0) {
            mainCandidates.push(n);
        }
    });
    var mainBook = null;
    var mainEntries = [];
    var seenMain = {};
    for (var i = 0; i < mainCandidates.length; i++) {
        var cand = String(mainCandidates[i] || '').trim();
        if (!cand || seenMain[cand]) continue;
        seenMain[cand] = true;
        var entries = await readWorldbookEntriesSafe(cand);
        if (!entries.length) continue;
        var markers = entries.filter(function(e) {
            return /^<---\s*人物\s*--->$/.test(getEntryNameText(e)) && getEntryOrderNum(e) !== null;
        });
        if (markers.length >= 2) {
            mainBook = cand;
            mainEntries = entries;
            break;
        }
        if (!mainBook) {
            mainBook = cand;
            mainEntries = entries;
        }
    }

    var rangeMin = DEFAULT_CHAR_RANGE_MIN;
    var rangeMax = DEFAULT_CHAR_RANGE_MAX;
    var markerOrders = mainEntries
        .filter(function(e) { return /^<---\s*人物\s*--->$/.test(getEntryNameText(e)); })
        .map(getEntryOrderNum)
        .filter(function(n) { return n !== null; });
    if (markerOrders.length >= 2) {
        var minM = Math.min.apply(null, markerOrders);
        var maxM = Math.max.apply(null, markerOrders);
        if (maxM - minM >= 2) {
            rangeMin = minM + 1;
            rangeMax = maxM - 1;
        }
    }

    var exactOccupied = {};
    var spanOccupied = {};
    function markExact(order) {
        if (order !== null && order >= rangeMin && order <= rangeMax) {
            exactOccupied[order] = true;
            spanOccupied[order] = true;
        }
    }

    mainEntries.forEach(function(e) {
        if (!isBeforeCharEntry(e)) return;
        markExact(getEntryOrderNum(e));
    });

    // 2. 检查「花园巡防官角色世界书」的 order 范围
    var charBookCandidates = ['花园巡防官角色世界书'];
    if (charBind && Array.isArray(charBind.additional)) {
        charBind.additional.forEach(function(n) {
            if (String(n || '').indexOf('角色世界书') >= 0) charBookCandidates.push(n);
        });
    }
    allNames.forEach(function(n) {
        if (n.indexOf('花园巡防官角色世界书') >= 0) charBookCandidates.push(n);
    });
    var charBookName = null;
    var charBookOrders = [];
    var seenChar = {};
    for (var j = 0; j < charBookCandidates.length; j++) {
        var cb = String(charBookCandidates[j] || '').trim();
        if (!cb || seenChar[cb]) continue;
        seenChar[cb] = true;
        var cbEntries = await readWorldbookEntriesSafe(cb);
        if (!cbEntries.length) continue;
        charBookName = cb;
        cbEntries.forEach(function(e) {
            if (!isBeforeCharEntry(e)) return;
            var ord = getEntryOrderNum(e);
            if (ord !== null && ord >= rangeMin && ord <= rangeMax) {
                charBookOrders.push(ord);
                markExact(ord);
            }
        });
        break;
    }
    var charBookRange = null;
    if (charBookOrders.length > 0) {
        var cbMin = Math.min.apply(null, charBookOrders);
        var cbMax = Math.max.apply(null, charBookOrders);
        charBookRange = [cbMin, cbMax];
        for (var o = cbMin; o <= cbMax; o++) {
            spanOccupied[o] = true;
        }
    }

    // 3. 检查已挂载的世界书在人物区间内的 order 占用
    var mountedNames = collectMountedWorldbookNames(null);
    for (var m = 0; m < mountedNames.length; m++) {
        var mb = mountedNames[m];
        if (mb === mainBook || mb === charBookName) continue;
        var mbEntries = await readWorldbookEntriesSafe(mb);
        mbEntries.forEach(function(e) {
            if (!isBeforeCharEntry(e)) return;
            if (mb === excludeBook && excludeEntryName && getEntryNameText(e) === excludeEntryName) return;
            markExact(getEntryOrderNum(e));
        });
    }

    // 4. 在 [rangeMin, rangeMax] 内随机选取一个无条目的 order
    var freeOrders = [];
    for (var k = rangeMin; k <= rangeMax; k++) {
        if (!spanOccupied[k]) freeOrders.push(k);
    }
    if (freeOrders.length === 0) {
        for (var k2 = rangeMin; k2 <= rangeMax; k2++) {
            if (!exactOccupied[k2]) freeOrders.push(k2);
        }
    }
    var pickedOrder = freeOrders.length > 0
        ? freeOrders[Math.floor(Math.random() * freeOrders.length)]
        : rangeMin;

    return {
        mainBook: mainBook,
        charBook: charBookName,
        charBookRange: charBookRange,
        mountedBooks: mountedNames,
        rangeMin: rangeMin,
        rangeMax: rangeMax,
        exactOccupied: exactOccupied,
        spanOccupied: spanOccupied,
        availableCount: freeOrders.length,
        order: pickedOrder
    };
}

async function ensureCharacterBookOrderInRange(wbName) {
    if (!wbName) return null;
    var entries = await readWorldbookEntriesSafe(wbName);
    if (!entries.length) return null;
    var apis = resolveWorldbookAPI();
    if (typeof apis.updateWB !== 'function') return null;

    var changed = false;
    var lastOrder = null;
    for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var eName = getEntryNameText(e);
        if (!eName) continue;
        var info = await inspectCharacterOrderRange(wbName, eName);
        var curOrder = getEntryOrderNum(e);
        var valid = isBeforeCharEntry(e)
            && curOrder !== null
            && curOrder >= info.rangeMin
            && curOrder <= info.rangeMax
            && !info.spanOccupied[curOrder];
        if (!valid) {
            var newOrder = info.order;
            await apis.updateWB(wbName, function(list) {
                return list.map(function(item) {
                    if (getEntryNameText(item) !== eName) return item;
                    var next = Object.assign({}, item);
                    next.position = { type: 'before_character_definition', order: newOrder };
                    return next;
                });
            });
            changed = true;
            lastOrder = newOrder;
        }
    }
    return { changed: changed, order: lastOrder };
}

var DEFAULT_MOD_RULE_GUIDANCE_END = 328;
var DEFAULT_MOD_RULE_CHAR_START = 329;

async function inspectModRuleOrderRange() {
    var allNames = await listAllWorldbookNamesSafe();
    var getCharWB = resolveOpeningHostFn('getCharWorldbookNames');
    var charBind = null;
    if (getCharWB) {
        try { charBind = getCharWB('current'); } catch (e) {}
    }

    var mainCandidates = ['花园巡防官'];
    if (charBind && charBind.primary) mainCandidates.push(charBind.primary);
    if (charBind && Array.isArray(charBind.additional)) {
        charBind.additional.forEach(function(n) { mainCandidates.push(n); });
    }
    allNames.forEach(function(n) {
        if (n.indexOf('花园巡防官') >= 0 && n.indexOf('角色世界书') < 0 && n.indexOf('角色设定') < 0) {
            mainCandidates.push(n);
        }
    });

    var mainBook = null;
    var mainEntries = [];
    var seenMain = {};
    for (var i = 0; i < mainCandidates.length; i++) {
        var cand = String(mainCandidates[i] || '').trim();
        if (!cand || seenMain[cand]) continue;
        seenMain[cand] = true;
        var entries = await readWorldbookEntriesSafe(cand);
        if (!entries.length) continue;
        var hasMarkers = entries.some(function(e) {
            var n = getEntryNameText(e);
            return /^<---\s*人物\s*--->$/.test(n) || /^AI演绎指导/.test(n) || /^<---\s*作者指导\s*--->$/.test(n);
        });
        if (hasMarkers) {
            mainBook = cand;
            mainEntries = entries;
            break;
        }
        if (!mainBook) {
            mainBook = cand;
            mainEntries = entries;
        }
    }

    var charStart = DEFAULT_MOD_RULE_CHAR_START;
    var charMarkers = mainEntries
        .filter(function(e) { return isBeforeCharEntry(e) && /^<---\s*人物\s*--->$/.test(getEntryNameText(e)); })
        .map(getEntryOrderNum)
        .filter(function(n) { return n !== null; });
    if (charMarkers.length > 0) {
        charStart = Math.min.apply(null, charMarkers);
    }

    var guidanceEnd = DEFAULT_MOD_RULE_GUIDANCE_END;
    var guidanceOrders = mainEntries
        .filter(function(e) {
            if (!isBeforeCharEntry(e)) return false;
            var ord = getEntryOrderNum(e);
            if (ord === null || ord >= charStart) return false;
            var name = getEntryNameText(e);
            return /^AI演绎指导/.test(name) || /作者指导/.test(name);
        })
        .map(getEntryOrderNum);
    if (guidanceOrders.length > 0) {
        guidanceEnd = Math.max.apply(null, guidanceOrders);
    } else {
        var beforeCharOrders = mainEntries
            .filter(function(e) {
                if (!isBeforeCharEntry(e)) return false;
                var ord = getEntryOrderNum(e);
                return ord !== null && ord < charStart;
            })
            .map(getEntryOrderNum);
        if (beforeCharOrders.length > 0) {
            guidanceEnd = Math.max.apply(null, beforeCharOrders);
        }
    }

    var minOrder = guidanceEnd;
    var maxOrder = charStart - 1;
    if (charStart - guidanceEnd >= 2) {
        minOrder = guidanceEnd + 1;
        maxOrder = charStart - 1;
    } else {
        minOrder = guidanceEnd;
        maxOrder = guidanceEnd;
    }
    var pickedOrder = minOrder === maxOrder
        ? minOrder
        : minOrder + Math.floor(Math.random() * (maxOrder - minOrder + 1));

    return {
        mainBook: mainBook,
        guidanceEnd: guidanceEnd,
        charStart: charStart,
        minOrder: minOrder,
        maxOrder: maxOrder,
        order: pickedOrder
    };
}

async function ensureModRuleBookOrderInRange(wbName) {
    if (!wbName) return null;
    var entries = await readWorldbookEntriesSafe(wbName);
    if (!entries.length) return null;
    var apis = resolveWorldbookAPI();
    if (typeof apis.updateWB !== 'function') return null;

    var info = await inspectModRuleOrderRange();
    var changed = false;
    var lastOrder = null;
    for (var i = 0; i < entries.length; i++) {
        var e = entries[i];
        var eName = getEntryNameText(e);
        if (!eName) continue;
        var curOrder = getEntryOrderNum(e);
        var valid = isBeforeCharEntry(e)
            && curOrder !== null
            && curOrder >= info.minOrder
            && curOrder <= info.maxOrder;
        if (!valid) {
            var newOrder = info.minOrder === info.maxOrder
                ? info.minOrder
                : info.minOrder + Math.floor(Math.random() * (info.maxOrder - info.minOrder + 1));
            await apis.updateWB(wbName, function(list) {
                return list.map(function(item) {
                    if (getEntryNameText(item) !== eName) return item;
                    var next = Object.assign({}, item);
                    next.position = { type: 'before_character_definition', order: newOrder };
                    return next;
                });
            });
            changed = true;
            lastOrder = newOrder;
        }
    }
    return { changed: changed, order: lastOrder };
}

function resolveWorldbookAPI() {
    var result = {
        updateWB: resolveOpeningHostFn('updateWorldbookWith'),
        getOrCreateWB: resolveOpeningHostFn('getOrCreateChatWorldbook') || resolveOpeningHostFn('getOrCreateChatLorebook')
    };
    return result;
}

async function ensureWorldbookCreated(wbName) {
    var helper = resolveHelperAPI();
    if (typeof helper.createLorebook === 'function') {
        try {
            if (typeof helper.getLorebooks === 'function') {
                var existing = await helper.getLorebooks();
                if (existing && existing.indexOf(wbName) >= 0) {
                    console.log('[花园] 世界书已存在:', wbName);
                    return true;
                }
            }
            var ok = await helper.createLorebook(wbName);
            if (ok) { console.log('[花园] createLorebook 成功:', wbName); return true; }
            console.log('[花园] createLorebook 返回 false:', wbName);
        } catch(e) { console.log('[花园] createLorebook 异常:', e); }
    }
    var apis = resolveWorldbookAPI();
    if (typeof apis.getOrCreateWB === 'function') {
        try { await apis.getOrCreateWB(wbName); console.log('[花园] getOrCreate 完成:', wbName); return true; } catch(e) { console.log('[花园] getOrCreate 失败:', e); }
    }
    return false;
}

function globallyActivate(wbName) {
    addMountedWb(wbName);
    var ctx = getSTContext();
    if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        try { ctx.executeSlashCommandsWithOptions('/world state=on ' + wbName, { handleParserErrors: false }); return; } catch(e) {}
    }
    executeSTCommand('/world state=on ' + wbName);
}

async function getCurrentWorldbookName() {
    var apis = resolveWorldbookAPI();
    if (typeof apis.getOrCreateWB === 'function') {
        try { var name = await apis.getOrCreateWB('current'); if (name) return name; } catch(e) {}
    }
    return 'current';
}

function getSTContext() {
    try {
        var ctx = window.parent && window.parent.SillyTavern && window.parent.SillyTavern.getContext && window.parent.SillyTavern.getContext();
        if (ctx) return ctx;
    } catch(e) {}
    return null;
}

function executeSTCommand(cmd) {
    var ctx = getSTContext();
    if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        try { ctx.executeSlashCommandsWithOptions(cmd, { handleParserErrors: false }); return true; } catch(e) {}
    }
    if (typeof triggerSlash !== 'undefined') {
        try { triggerSlash(cmd); return true; } catch(e) {}
    }
    return false;
}

function showToast(title, text) {
    var ctx = getSTContext();
    if (ctx && typeof ctx.executeSlashCommandsWithOptions === 'function') {
        try { ctx.executeSlashCommandsWithOptions('/echo title="' + title + '" severity=success ' + text, { handleParserErrors: false }); return; } catch(e) {}
    }
    if (typeof triggerSlash !== 'undefined') {
        try { triggerSlash('/echo title="' + title + '" severity=success ' + text); } catch(e) {}
    }
}

async function addCharacterEntry(ch, wbName) {
    var entryName = '[花园角色]' + ch._filename;
    var content = ch.content || ch._filename;
    var alloc = await inspectCharacterOrderRange(wbName, entryName);
    var posType = 'before_character_definition';
    var posRole = (ch.position && ch.position.role) || 'system';
    var posDepth = (ch.position && ch.position.depth) || 4;
    var posOrder = alloc.order;
    if (detailEditMode) {
        posType = normalizePosTypeForUpdateWB(document.getElementById('detail-position-type').value || 'before_char');
        posRole = document.getElementById('detail-role').value || 'system';
        posDepth = parseInt(document.getElementById('detail-depth').value) || 4;
        var manualOrder = parseInt(document.getElementById('detail-order').value, 10);
        if (Number.isFinite(manualOrder) && manualOrder > 0) {
            posOrder = manualOrder;
        }
    }
    console.log('[花园] 添加角色条目:', entryName, '→', wbName, 'pos=' + posType, 'order=' + posOrder, '(人物区间 ' + alloc.rangeMin + '-' + alloc.rangeMax + ', 角色书范围=' + JSON.stringify(alloc.charBookRange) + ', 可用槽位=' + alloc.availableCount + ')');

    var apis = resolveWorldbookAPI();
    if (typeof apis.updateWB === 'function') {
        var positionObj = { type: posType, order: posOrder };
        if (posType === 'at_depth') { positionObj.role = posRole; positionObj.depth = posDepth; }
        try {
            await apis.updateWB(wbName, function(entries) {
                var entry = {
                    name: entryName, enabled: true, content: content,
                    strategy: { type: 'constant', keys: [entryName, ch._filename], keys_secondary: { logic: 'and_any', keys: [] }, scan_depth: 'same_as_global' },
                    position: positionObj, probability: 100
                };
                var found = false;
                for (var i = 0; i < entries.length; i++) {
                    if (entries[i].name === entryName) { entries[i] = entry; found = true; break; }
                }
                if (!found) entries.push(entry);
                return entries;
            });
            console.log('[花园] updateWB 完成:', ch._filename);
            return;
        } catch(e) { console.log('[花园] updateWB 失败:', e); }
    }

    var helper = resolveHelperAPI();
    if (typeof helper.createEntry === 'function') {
        try {
            await helper.createEntry(wbName, {
                comment: entryName,
                content: content,
                key: [entryName, ch._filename],
                enabled: true,
                type: 'constant',
                order: posOrder,
                position: posType,
                depth: posType === 'at_depth' ? posDepth : undefined,
                role: posType === 'at_depth' ? posRole : undefined
            });
            console.log('[花园] createLorebookEntry 完成:', ch._filename);
            return;
        } catch(e) { console.log('[花园] createLorebookEntry 失败:', e); }
    }

    var escapedContent = content.replace(/"/g, '\\"').replace(/\n/g, '\\n');
    executeSTCommand('/createentry file="' + wbName + '" key="' + entryName + '" "' + escapedContent + '"');
}

async function loadStart() {
    var ok = await sendStartContent();
    await bindWorldbookIfNeeded();
    await mountAssociatedWorldbooks();
    return ok;
}

async function loadStartFromView() {
    var ok = await sendStartContent();
    await bindWorldbookIfNeeded();
    await mountAssociatedWorldbooks();
    if (ok) closeModal('view-start-modal');
    return ok;
}

function updateBindWorldbook() {
    bindWorldbook = document.getElementById('modal-bind-worldbook').checked;
}

function toggleDetailEdit() {
    detailEditMode = !detailEditMode;
    var btn = document.getElementById('detail-edit-trigger');
    if (detailEditMode) {
        btn.classList.add('active');
        if (currentCardData && currentCardData.position) {
            var isCharModal = document.getElementById('character-modal').classList.contains('show');
            var isModModal = document.getElementById('mod-modal').classList.contains('show');
            if (isCharModal) {
                var charSection = document.getElementById('character-detail-edit');
                if (charSection) charSection.style.display = '';
                var cPosType = currentCardData.position.type || 'before_char';
                if (cPosType === 'before_character_definition') cPosType = 'before_char';
                if (cPosType === 'after_character_definition') cPosType = 'after_char';
                document.getElementById('detail-position-type').value = cPosType;
                document.getElementById('detail-role').value = currentCardData.position.role || 'system';
                document.getElementById('detail-depth').value = currentCardData.position.depth || 4;
                document.getElementById('detail-order').value = currentCardData.position.order || 0;
                document.getElementById('detail-depth-fields').style.display = (cPosType === 'at_depth') ? '' : 'none';
            } else if (isModModal) {
                var modSection = document.getElementById('mod-detail-edit');
                if (modSection) modSection.style.display = '';
                var mPosType = currentCardData.position.type || (getModSubTopic(currentCardData) === '规则与场景' ? 'before_char' : 'at_depth');
                if (mPosType === 'before_character_definition') mPosType = 'before_char';
                if (mPosType === 'after_character_definition') mPosType = 'after_char';
                document.getElementById('mod-detail-position-type').value = mPosType;
                document.getElementById('mod-detail-role').value = currentCardData.position.role || 'system';
                document.getElementById('mod-detail-depth').value = currentCardData.position.depth || 4;
                document.getElementById('mod-detail-order').value = currentCardData.position.order || 0;
                document.getElementById('mod-detail-depth-fields').style.display = (mPosType === 'at_depth') ? '' : 'none';
            }
        }
    } else {
        btn.classList.remove('active');
    }
}

function toggleDepthFields() {
    var type = document.getElementById('detail-position-type').value;
    var div = document.getElementById('detail-depth-fields');
    div.style.display = (type === 'at_depth') ? '' : 'none';
}

async function createCharacterWorldbook() {
    var card = currentCardData;
    if (!card) { console.log('[花园] createCharacterWorldbook: card 为空'); return; }
    var wbName = showWbName ? document.getElementById('character-wb-name').value.trim() : '';
    if (!wbName) { wbName = card.worldbook || defaultBookName(card._filename); }
    console.log('[花园] 创建世界书:', wbName, '角色:', card._filename);
    closeModal('character-modal');

    var ok = await ensureWorldbookCreated(wbName);
    if (!ok) {
        var helper = resolveHelperAPI();
        if (typeof helper.createLorebook !== 'function') {
            showToast('花园', '前端助手插件未安装，无法创建独立世界书。请在ST中安装"前端助手"插件。');
        } else {
            showToast('花园', '创建失败: ' + wbName);
        }
        return;
    }
    await addCharacterEntry(card, wbName);
    showToast('花园', '世界书 "' + wbName + '" 已创建并写入角色 ' + card._filename);
}

async function mountCharacterGlobal() {
    if (!currentCardData) { console.log('[花园] mountCharacterGlobal: currentCardData 为空'); return; }
    var wbName = showWbName ? document.getElementById('character-wb-name').value.trim() : '';
    if (!wbName) { wbName = currentCardData.worldbook || defaultBookName(currentCardData._filename); }
    console.log('[花园] 挂载到全局:', wbName);
    closeModal('character-modal');
    var exists = await checkSingleWorldbook(wbName);
    if (!exists) {
        showToast('花园', '未找到世界书 "' + wbName + '"，请先创建世界书');
        return;
    }
    await ensureCharacterBookOrderInRange(wbName);
    globallyActivate(wbName);
    showToast('花园', '世界书 "' + wbName + '" 已挂载到全局');
}

async function addCharacterToExtra() {
    var card = currentCardData;
    if (!card) return;
    closeModal('character-modal');
    var wbName = await getCurrentWorldbookName();
    await addCharacterEntry(card, wbName);
    showToast('花园', card._filename + ' 已加入当前世界书');
}

function escapeHtml(str) {
    var div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

function collectAssociatedItems(cardData) {
    var items = [];
    if (cardData.related_characters && Array.isArray(cardData.related_characters)) {
        cardData.related_characters.forEach(function(name) {
            items.push({type: 'character', name: name});
        });
    }
    if (cardData.related_mod && Array.isArray(cardData.related_mod)) {
        cardData.related_mod.forEach(function(name) {
            items.push({type: 'mod', name: name});
        });
    }
    return items;
}

function getWorldbookNameForItem(item) {
    var card = item.type === 'character' ? characterMap[item.name] :
        modCardsData.find(function(mod) { return mod._filename === item.name; });
    return (card && card.worldbook) || defaultBookName(item.name);
}

function defaultBookName(name) {
    var prefix = activeMode === 'patrol' ? '' : '【' + GARDEN_MODES[activeMode].name + '】';
    return prefix + name + '的世界书';
}

async function renderAssociatedContent(cardData) {
    var items = collectAssociatedItems(cardData);
    var titleEl = document.getElementById('modal-associated-title');
    var tableEl = document.getElementById('modal-associated-table');
    var batchEl = document.getElementById('modal-associated-batch');

    if (items.length === 0) {
        titleEl.style.display = 'none';
        tableEl.style.display = 'none';
        batchEl.style.display = 'none';
        associatedItems = [];
        return;
    }

    titleEl.style.display = '';
    tableEl.style.display = '';
    batchEl.style.display = '';

    associatedItems = items.map(function(item) {
        return {
            type: item.type,
            name: item.name,
            worldbookName: getWorldbookNameForItem(item),
            hasWorldbook: false,
            checked: true
        };
    });

    renderAssociatedTable();
    await checkAllWorldbooks(associatedItems);
    if (currentCardData === cardData) renderAssociatedTable();
}

function renderAssociatedTable() {
    var tableEl = document.getElementById('modal-associated-table');
    var hasMissing = false;
    var html = '';
    associatedItems.forEach(function(item, index) {
        var typeClass = '';
        var typeLabel = '';
        if (item.type === 'character') {
            typeClass = 'row-type-char';
            typeLabel = '人物';
        } else {
            typeClass = 'row-type-mod';
            typeLabel = 'Mod';
        }

        var indicatorClass = item.hasWorldbook ? 'green' : 'red';
        if (!item.hasWorldbook) hasMissing = true;
        var checked = item.checked ? ' checked' : '';
        var createBtn = !item.hasWorldbook
            ? '<button class="row-create-btn" onclick="createAssociatedWorldbook(' + index + ')">📝 创建</button>'
            : '';

        html += '<div class="associated-row">';
        html += '<input type="checkbox" class="row-checkbox" ' + checked + ' onchange="toggleAssociatedCheck(' + index + ', this.checked)">';
        html += '<span class="row-type ' + typeClass + '">' + typeLabel + '</span>';
        html += '<span class="row-name">' + escapeHtml(item.name) + '</span>';
        html += '<span class="row-indicator ' + indicatorClass + '" title="' + (item.hasWorldbook ? '世界书已存在' : '世界书不存在，请创建') + '"></span>';
        html += createBtn;
        html += '</div>';
    });
    tableEl.innerHTML = html;

    var batchEl = document.getElementById('modal-associated-batch');
    batchEl.style.display = hasMissing ? '' : 'none';
}

async function checkAllWorldbooks(items) {
    var helper = resolveHelperAPI();
    var worldbookList = [];
    if (typeof helper.getLorebooks === 'function') {
        try {
            var result = await helper.getLorebooks();
            if (result) worldbookList = result;
        } catch(e) {}
    }

    items.forEach(function(item) {
        item.hasWorldbook = worldbookList.indexOf(item.worldbookName) >= 0;
    });
}

function toggleAssociatedCheck(index, checked) {
    associatedItems[index].checked = checked;
}

async function createAssociatedWorldbook(index) {
    var item = associatedItems[index];
    if (!item) return;
    var ok = await ensureWorldbookCreated(item.worldbookName);
    if (associatedItems[index] !== item) return;
    if (!ok) {
        var helper = resolveHelperAPI();
        if (typeof helper.createLorebook !== 'function') {
            showToast('花园', '前端助手插件未安装，无法创建世界书。请在ST中安装"前端助手"插件。');
        } else {
            showToast('花园', '创建失败: ' + item.worldbookName);
        }
        return;
    }

    if (item.type === 'character' && characterMap[item.name]) {
        var ch = characterMap[item.name];
        await addCharacterEntry(ch, item.worldbookName);
    }
    if (item.type === 'mod') {
        var mod = modCardsData.find(function(m) { return m._filename === item.name; });
        if (mod) {
            await addModEntry(mod, item.worldbookName);
        }
    }

    item.hasWorldbook = true;
    if (associatedItems[index] === item) renderAssociatedTable();
    showToast('花园', '世界书 "' + item.worldbookName + '" 已创建');
}

async function batchCreateAssociatedWorldbooks() {
    var items = associatedItems;
    var toCreate = [];
    associatedItems.forEach(function(item, i) {
        if (item.checked && !item.hasWorldbook) {
            toCreate.push(i);
        }
    });
    if (toCreate.length === 0) {
        showToast('花园', '无需创建，所选内容均已拥有世界书');
        return;
    }

    showToast('花园', '正在依次创建 ' + toCreate.length + ' 个世界书...');
    for (var j = 0; j < toCreate.length; j++) {
        await createAssociatedWorldbook(toCreate[j]);
        if (associatedItems !== items) return;
    }
    renderAssociatedTable();
    showToast('花园', '批量创建完成！共创建 ' + toCreate.length + ' 个世界书');
}

async function mountAssociatedWorldbooks() {
    var mounted = 0;
    for (var i = 0; i < associatedItems.length; i++) {
        var item = associatedItems[i];
        if (item.checked && item.hasWorldbook) {
            if (item.type === 'character') {
                await ensureCharacterBookOrderInRange(item.worldbookName);
            } else if (item.type === 'mod') {
                var modCard = modCardsData.find(function(m) { return m._filename === item.name; });
                if (getModSubTopic(modCard || { _filename: item.name }) === '规则与场景') {
                    await ensureModRuleBookOrderInRange(item.worldbookName);
                }
            }
            globallyActivate(item.worldbookName);
            mounted++;
        }
    }
    if (mounted > 0) {
        showToast('花园', '已挂载 ' + mounted + ' 个关联世界书到全局');
    }
}

function setColumns(n) {
    document.querySelectorAll('.card-grid').forEach(function(grid) {
        grid.style.columnCount = n;
        grid.style.setProperty('--starts-grid-cols', Math.max(1, Math.min(4, n)));
    });
    localStorage.setItem('garden-columns', n);
    document.querySelectorAll('.col-btn').forEach(function(btn) {
        btn.classList.remove('active');
        if (parseInt(btn.textContent) === n) {
            btn.classList.add('active');
        }
    });
}

function initSettings() {
    var saved = parseInt(localStorage.getItem('garden-columns'));
    if (saved >= 1 && saved <= 5) {
        setColumns(saved);
    }
    var savedSizeUI = parseInt(localStorage.getItem('garden-fontsize-ui'));
    if (savedSizeUI) {
        setFontSizeUI(savedSizeUI);
    }
    var savedSizeCards = parseInt(localStorage.getItem('garden-fontsize-cards'));
    if (savedSizeCards) {
        setFontSizeCards(savedSizeCards);
    }
    var savedFont = localStorage.getItem('garden-font');
    if (savedFont) {
        setFontFamily(savedFont);
    }
    var savedShowWbName = localStorage.getItem('garden-show-wb-name');
    showWbName = (savedShowWbName === '1');
    var cb = document.getElementById('setting-show-wb-name');
    if (cb) cb.checked = showWbName;
    initDevMode();
}

function initDevMode() {
    var savedDevMode = localStorage.getItem('garden-dev-mode');
    devMode = (savedDevMode === '1');
    var cb = document.getElementById('setting-dev-mode');
    if (cb) cb.checked = devMode;
    var devTabBtn = document.getElementById('dev-tab-btn');
    if (devTabBtn) devTabBtn.style.display = devMode ? '' : 'none';
    var devTabBtn2 = document.getElementById('dev-tab-btn2');
    if (devTabBtn2) devTabBtn2.style.display = devMode ? '' : 'none';
    var savedReqs = localStorage.getItem('garden-dev-requirements');
    if (savedReqs) {
        try { devRequirements = JSON.parse(savedReqs); } catch(e) { devRequirements = DEFAULT_REQUIREMENTS.slice(); }
    } else {
        devRequirements = DEFAULT_REQUIREMENTS.slice();
    }
    renderRequirements();
}

function toggleDevMode(checked) {
    devMode = checked;
    localStorage.setItem('garden-dev-mode', checked ? '1' : '0');
    var devTabBtn = document.getElementById('dev-tab-btn');
    if (devTabBtn) devTabBtn.style.display = checked ? '' : 'none';
    var devTabBtn2 = document.getElementById('dev-tab-btn2');
    if (devTabBtn2) devTabBtn2.style.display = checked ? '' : 'none';
}

function renderRequirements() {
    var container = document.getElementById('dev-requirements');
    if (!container) return;
    var html = '';
    devRequirements.forEach(function(req, i) {
        html += '<div class="dev-req-item">';
        html += '<span class="dev-req-num">' + (i + 1) + '.</span>';
        html += '<input type="text" class="dev-req-input" value="' + escapeHtml(req) + '" oninput="updateRequirement(' + i + ', this.value)">';
        html += '<button class="dev-req-delete" onclick="deleteRequirement(' + i + ')" title="删除">✕</button>';
        html += '</div>';
    });
    container.innerHTML = html;
}

function addRequirement() {
    devRequirements.push('');
    saveRequirements();
    renderRequirements();
}

function updateRequirement(index, value) {
    devRequirements[index] = value;
    saveRequirements();
}

function deleteRequirement(index) {
    devRequirements.splice(index, 1);
    saveRequirements();
    renderRequirements();
}

function saveRequirements() {
    localStorage.setItem('garden-dev-requirements', JSON.stringify(devRequirements));
}

async function sendOpeningGeneration() {
    var lines = [];
    lines.push('生成开场白');
    var reqs = devRequirements.filter(function(r) { return r.trim() !== ''; });
    if (reqs.length > 0) {
        lines.push('要求：');
        reqs.forEach(function(req, i) {
            lines.push((i + 1) + '. ' + req);
        });
    }
    var plot = document.getElementById('dev-plot');
    if (plot && plot.value.trim()) {
        lines.push('剧情：');
        lines.push(plot.value.trim());
    }
    var sendText = lines.join('\n');

    return await sendSlashAsGarden(sendText, '开局生成请求');
}

var parsedContentRaw = '';
var parsedContent = '';
var procType = 'start';

function setProcType(type) {
    procType = type;
    var startBtn = document.getElementById('proc-type-start');
    var subBtn = document.getElementById('proc-type-sub');
    var modBtn = document.getElementById('proc-type-mod');
    if (startBtn) startBtn.classList.toggle('active', type === 'start');
    if (subBtn) subBtn.classList.toggle('active', type === 'sub');
    if (modBtn) modBtn.classList.toggle('active', type === 'mod');
    var posSection = document.getElementById('proc-position-section');
    if (posSection) posSection.style.display = (type === 'mod') ? '' : 'none';
}

function toggleProcDepthFields() {
    var typeEl = document.getElementById('proc-position-type');
    var depthDiv = document.getElementById('proc-depth-fields');
    if (typeEl && depthDiv) {
        depthDiv.style.display = (typeEl.value === 'at_depth') ? '' : 'none';
    }
}

function parseQyText() {
    var input = document.getElementById('proc-raw-input');
    var preview = document.getElementById('proc-preview-content');
    if (!input || !preview) return;

    var raw = input.value.trim();
    if (!raw) {
        preview.innerHTML = '<span class="proc-preview-hint">请先粘贴文本</span>';
        return;
    }

    if (procType === 'mod') {
        parsedContent = raw;
        parsedContentRaw = raw;
    } else {
        var qyRegex = /<qy>\s*([\s\S]*?)\s*<\/qy>/i;
        var match = raw.match(qyRegex);
        if (match) {
            parsedContentRaw = raw;
            parsedContent = match[1];
        } else {
            parsedContentRaw = '<qy>\n' + raw + '\n</qy>';
            parsedContent = raw;
        }
    }

    var lines = [];
    lines.push('--- content（纯文本，已去标签）---');
    lines.push(parsedContent.substring(0, 500) + (parsedContent.length > 500 ? '\n...（截断预览）' : ''));
    if (procType !== 'mod') {
        lines.push('');
        lines.push('--- content_raw（保留标签）---');
        lines.push(parsedContentRaw.substring(0, 300) + (parsedContentRaw.length > 300 ? '\n...（截断预览）' : ''));
    }
    preview.textContent = lines.join('\n');
}

function exportStartJson() {
    var idEl = document.getElementById('proc-id');
    var nameEl = document.getElementById('proc-name');
    var colorEl = document.getElementById('proc-color');
    var tagsEl = document.getElementById('proc-tags');
    var authorEl = document.getElementById('proc-author');
    var timeEl = document.getElementById('proc-time');
    var imageEl = document.getElementById('proc-image');
    var charsEl = document.getElementById('proc-related-chars');
    var modsEl = document.getElementById('proc-related-mods');

    var id = parseInt(idEl.value) || 0;
    var name = (nameEl.value || '').trim();
    var color = colorEl.value || 'soft-green';
    var tagsRaw = (tagsEl.value || '').trim();
    var author = (authorEl.value || '').trim();
    var time = (timeEl.value || '').trim();
    var image = (imageEl.value || '').trim();
    var charsRaw = (charsEl.value || '').trim();
    var modsRaw = (modsEl.value || '').trim();

    if (!id) { alert('请填写编号'); return; }
    if (!name) { alert('请填写故事名称'); return; }
    if (!parsedContent) { alert('请先解析文本'); return; }

    var tags = tagsRaw ? tagsRaw.split(',').map(function(t) { return t.trim(); }).filter(Boolean) : [];
    var relatedChars = charsRaw ? charsRaw.split(',').map(function(c) { return c.trim(); }).filter(Boolean) : [];
    var relatedMods = modsRaw ? modsRaw.split(',').map(function(m) { return m.trim(); }).filter(Boolean) : [];

    var content = parsedContent;
    var contentRaw = parsedContentRaw;

    var obj = { id: id, color: color };
    if (tags.length > 0) obj.tags = tags;
    if (image) obj.image = image;
    if (author) obj.author = author;
    if (time) obj.time = time;
    obj.content = content;
    if (procType === 'mod') {
        var posType = document.getElementById('proc-position-type');
        var posOrder = document.getElementById('proc-position-order');
        var posRole = document.getElementById('proc-position-role');
        var posDepth = document.getElementById('proc-position-depth');
        var position = { type: posType ? posType.value : 'at_depth', order: parseInt(posOrder ? posOrder.value : 0) || 0 };
        if (position.type === 'at_depth') {
            position.role = posRole ? posRole.value : 'system';
            position.depth = parseInt(posDepth ? posDepth.value : 4) || 4;
        }
        obj.position = position;
    } else {
        obj.content_raw = contentRaw;
    }
    if (relatedChars.length > 0) obj.related_characters = relatedChars;
    if (relatedMods.length > 0) obj.related_mod = relatedMods;

    var jsonStr = JSON.stringify(obj, null, 2);

    var paddedId = String(id).padStart(4, '0');
    var prefix = procType === 'sub' ? 'sub' : procType === 'mod' ? 'mod' : 's';
    var filename = prefix + paddedId + '-' + name + '.json';

    var blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function resetDevGeneration() {
    devRequirements = DEFAULT_REQUIREMENTS.slice();
    saveRequirements();
    renderRequirements();
    var plot = document.getElementById('dev-plot');
    if (plot) plot.value = '';
}

function resetProcPanel() {
    var rawInput = document.getElementById('proc-raw-input');
    if (rawInput) rawInput.value = '';
    document.getElementById('proc-id').value = '';
    document.getElementById('proc-name').value = '';
    document.getElementById('proc-color').value = 'soft-green';
    document.getElementById('proc-tags').value = '';
    document.getElementById('proc-author').value = '';
    document.getElementById('proc-time').value = '';
    document.getElementById('proc-image').value = '';
    document.getElementById('proc-related-chars').value = '';
    document.getElementById('proc-related-mods').value = '';
    var posType = document.getElementById('proc-position-type');
    if (posType) { posType.value = 'at_depth'; }
    var posOrder = document.getElementById('proc-position-order');
    if (posOrder) posOrder.value = '0';
    var posRole = document.getElementById('proc-position-role');
    if (posRole) posRole.value = 'system';
    var posDepth = document.getElementById('proc-position-depth');
    if (posDepth) posDepth.value = '4';
    var depthFields = document.getElementById('proc-depth-fields');
    if (depthFields) depthFields.style.display = '';
    parsedContentRaw = '';
    parsedContent = '';
    var preview = document.getElementById('proc-preview-content');
    if (preview) preview.innerHTML = '<span class="proc-preview-hint">点击「解析文本」后在此预览</span>';
    setProcType('start');
}

var FONT_MAP = {
    kuaile: "'ZCOOL KuaiLe', cursive",
    serif: "'Noto Serif SC', serif",
    sans: "'Noto Sans SC', sans-serif",
    mashan: "'Ma Shan Zheng', cursive"
};

var hubSearchQuery = '';

function bindPortalToolbar() {
    var input = document.getElementById('portal-search-input');
    var clearBtn = document.getElementById('portal-search-clear');
    var searchBtn = document.getElementById('portal-search-btn');
    if (!input || input.dataset.bound === '1') return;
    input.dataset.bound = '1';

    function runSearch() {
        hubSearchQuery = (input.value || '').trim();
        if (clearBtn) clearBtn.style.display = hubSearchQuery ? 'inline-flex' : 'none';
        refreshCurrentCards();
    }

    input.addEventListener('input', runSearch);
    input.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            e.preventDefault();
            runSearch();
        }
    });
    if (searchBtn) {
        searchBtn.addEventListener('click', function() {
            if (!(input.value || '').trim()) {
                input.focus();
            } else {
                runSearch();
            }
        });
    }
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            clearHubSearch();
            input.focus();
        });
    }
}

function clearHubSearch() {
    hubSearchQuery = '';
    var input = document.getElementById('portal-search-input');
    var clearBtn = document.getElementById('portal-search-clear');
    if (input) input.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    refreshCurrentCards();
}

function closeFilter() {
    clearHubSearch();
}

function openFavoritesHub() {
    if (hubView.type === 'favorites') {
        navigateHub('home', 'all', 'all');
    } else {
        navigateHub('favorites', 'all', 'all');
    }
}

function getActiveContainerId() {
    var activeTab = document.querySelector('.tab-content.active');
    if (activeTab && activeTab.id === 'tab3') return 'start-cards-grid';
    return null;
}

function resetAllCards() {
    renderStartCards('start-cards-grid');
}

var DEFAULT_REQUIREMENTS = [
    '使用{{user}}指代{{user}}，不描写{{user}}的外貌',
    '以...为结尾',
    '不低于1500字'
];
var devRequirements = [];
var devMode = false;

function getFavKey(type) {
    // 沿用原收藏键，保证巡防官模式升级前的收藏仍可读取。
    return (activeMode === 'patrol' ? 'garden-fav-' : 'garden-' + activeMode + '-fav-') + type;
}

function getFavorites(type) {
    try {
        return JSON.parse(localStorage.getItem(getFavKey(type)) || '[]');
    } catch (e) { return []; }
}

function saveFavorites(type, arr) {
    localStorage.setItem(getFavKey(type), JSON.stringify(arr));
}

function isFavorited(cardId, type) {
    return getFavorites(type).indexOf(cardId) >= 0;
}

function toggleFavoriteCard() {
    if (!currentCardData || currentCardData.isPlaceholder) return;
    var type = currentCardData._kind === 'submission' ? 'subs' : 'starts';
    var favs = getFavorites(type);
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites(type, favs);
    updateFavButton();
    syncActiveFavButton();
    refreshCurrentCards();
}

function toggleFavoriteCharacter() {
    if (!currentCardData || currentCardData.isPlaceholder) return;
    var favs = getFavorites('chars');
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites('chars', favs);
    updateCharacterFavButton();
    syncActiveFavButton();
    refreshCurrentCards();
}

function updateFavButton() {
    if (!currentCardData) return;
    var type = currentCardData._kind === 'submission' ? 'subs' : 'starts';
    var btn = document.getElementById('modal-fav-btn');
    if (!btn) return;
    var faved = isFavorited(currentCardData.id, type);
    btn.classList.toggle('favorited', faved);
    btn.setAttribute('aria-pressed', faved ? 'true' : 'false');
    btn.setAttribute('title', faved ? '已收藏（点击取消）' : '收藏');
    btn.setAttribute('aria-label', faved ? '取消收藏' : '收藏');
}

function updateCharacterFavButton() {
    if (!currentCardData) return;
    var btn = document.getElementById('character-modal-fav-btn');
    if (isFavorited(currentCardData.id, 'chars')) {
        btn.classList.add('favorited');
    } else {
        btn.classList.remove('favorited');
    }
}

function getTotalFavoritesCount() {
    var startsCnt = startCardsData.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'starts'); }).length;
    var subsCnt = submissionCardsData.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'subs'); }).length;
    var charsCnt = characterCardsData.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'chars'); }).length;
    var modsCnt = modCardsData.filter(function(c) { return !c.isPlaceholder && isFavorited(c.id, 'mods'); }).length;
    return startsCnt + subsCnt + charsCnt + modsCnt;
}

function syncActiveFavButton() {
    var btn = document.getElementById('portal-fav-btn');
    var badge = document.getElementById('portal-fav-badge');
    if (!btn) return;
    var active = hubView.type === 'favorites';
    var count = getTotalFavoritesCount();
    btn.classList.toggle('active', active);
    if (badge) {
        badge.textContent = String(count);
        badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
}

function updateFavToggleCount() {
    syncActiveFavButton();
}

function toggleFavoritesView() {
    openFavoritesHub();
}

function refreshCurrentCards() {
    var tab3 = document.getElementById('tab3');
    var prevTop = tab3 ? tab3.scrollTop : null;
    var wasHome = hubView.type === 'home';
    if (wasHome) captureHomeCarouselScrolls();
    renderStartCards('start-cards-grid');
    if (wasHome) {
        var grid = document.getElementById('start-cards-grid');
        restoreHomeCarouselScrolls(grid);
    }
    if (tab3 && prevTop !== null) tab3.scrollTop = prevTop;
}

function setFontSizeUI(n) {
    document.body.style.setProperty('--font-size-base', n + 'px');
    localStorage.setItem('garden-fontsize-ui', n);
    var sizeIdx = { 12: 0, 16: 1, 20: 2, 24: 3, 28: 4, 32: 5 };
    var btns = document.querySelectorAll('.settings-row:nth-of-type(2) .col-btn');
    btns.forEach(function(btn, i) {
        btn.classList.toggle('active', i === sizeIdx[n]);
    });
}

function setFontSizeCards(n) {
    document.body.style.setProperty('--font-size-cards', n + 'px');
    localStorage.setItem('garden-fontsize-cards', n);
    var sizeIdx = { 12: 0, 14: 1, 18: 2, 22: 3, 26: 4, 30: 5 };
    var btns = document.querySelectorAll('.settings-row:nth-of-type(3) .col-btn');
    btns.forEach(function(btn, i) {
        btn.classList.toggle('active', i === sizeIdx[n]);
    });
}

function setFontFamily(key) {
    var font = FONT_MAP[key] || FONT_MAP.kuaile;
    document.body.style.setProperty('--font-main', font);
    localStorage.setItem('garden-font', key);
    document.querySelectorAll('.font-btn').forEach(function(btn) {
        btn.classList.remove('active');
    });
    var btn = document.querySelector('.font-btn[onclick*=\"' + key + '\"]');
    if (btn) btn.classList.add('active');
}

async function loadPreface() {
    var response = await fetch(GARDEN_MODES.patrol.root + 'preface.html');
    if (!response.ok) throw new Error(GARDEN_MODES.patrol.root + 'preface.html HTTP ' + response.status);
    return response.text();
}

async function loadHistory() {
    var historyEl = document.getElementById('history-content');
    try {
        var resp = await fetch(GARDEN_MODES.patrol.root + 'history.html');
        if (resp.ok) {
            var text = await resp.text();
            if (text.trim()) {
                historyEl.innerHTML = text;
                historyEl.classList.remove('history-placeholder');
                historyEl.classList.add('history-content');
                return;
            }
        }
    } catch (e) {
        console.error('加载花园历史失败:', e);
    }
    historyEl.textContent = '📝 此处填写花园历史，稍后填入';
}

// ==================== 开局模式切换 ====================
var activeMode = 'patrol';
var modeRequest = 0;

function resetModeViews() {
    currentCardData = null;
    associatedItems = [];
    currentWbStatusTable = '';
    document.getElementById('character-wb-name').value = '';
    document.getElementById('mod-wb-name').value = '';
    document.querySelectorAll('.modal-overlay').forEach(function(el) {
        el.classList.remove('show');
        resetModalOverlayPosition(el);
    });
    closeModal('start-modal');
    hubSearchQuery = '';
    var pInput = document.getElementById('portal-search-input');
    var pClear = document.getElementById('portal-search-clear');
    if (pInput) pInput.value = '';
    if (pClear) pClear.style.display = 'none';
    hubView = { type: 'home', key: 'all', sub: 'all' };
    savedHomeScrollTop = null;
    savedHomeCarouselScrolls = {};
    homeFeaturedChars = [];
    syncHeaderActionButtons();
    syncActiveFavButton();
    resetAllCards();
    document.querySelectorAll('.card-grid').forEach(function(grid) { grid.parentElement.scrollTop = 0; });
    var tab3El = document.getElementById('tab3');
    if (tab3El && tab3El.classList.contains('active')) {
        applyTab3Scroll(getOpeningDefaultScrollTop());
    }
}

async function switchMode(key) {
    var mode = GARDEN_MODES[key];
    if (!mode) return;
    var request = ++modeRequest;
    var status = document.getElementById('mode-status');
    status.textContent = '正在加载' + mode.name + '…';

    // 先完整读取新模式，再一起更新。快速切换时只应用最后一次选择。
    var result;
    try {
        result = await Promise.all([
            loadCards(mode, mode.starts), loadCards(mode, mode.submissions),
            loadCards(mode, mode.characters), loadCards(mode, mode.mods),
            loadCards(mode, mode.startCollections), loadCards(mode, mode.submissionCollections),
            loadCards(mode, mode.modCollections), loadPreface()
        ]);
    } catch (error) {
        if (request !== modeRequest) return;
        console.error('加载模式失败', error);
        if (key !== 'patrol' && !document.getElementById('preface-content').dataset.loaded) {
            return switchMode('patrol');
        }
        document.querySelector('input[name="garden-mode"][value="' + activeMode + '"]').checked = true;
        status.textContent = mode.name + '加载失败，请检查数据文件。';
        if (!document.getElementById('preface-content').dataset.loaded) {
            document.getElementById('preface-content').textContent = '加载失败，请通过本地 HTTP 服务打开页面，并检查数据文件。';
        }
        return;
    }
    if (request !== modeRequest) return;

    activeMode = key;
    [startCardsData, submissionCardsData, characterCardsData, modCardsData,
        startCollectionData, submissionCollectionData, modCollectionData] = result;
    startCardsData.forEach(function(c) { c._kind = 'start'; });
    submissionCardsData.forEach(function(c) { c._kind = 'submission'; });
    characterCardsData.forEach(function(c) { c._kind = 'character'; });
    modCardsData.forEach(function(c) { c._kind = 'mod'; });
    characterMap = Object.create(null);
    characterCardsData.forEach(function(ch) { characterMap[ch._filename] = ch; });
    document.title = mode.name;
    document.getElementById('mode-title').textContent = mode.name;
    document.querySelector('input[name="garden-mode"][value="' + key + '"]').checked = true;
    var preface = document.getElementById('preface-content');
    preface.innerHTML = result[7];
    preface.dataset.loaded = 'true';
    resetModeViews();
    status.textContent = '开局、投稿开局、角色、Mod 和收藏随模式切换。';
    try {
        localStorage.setItem('garden-mode', key);
    } catch (e) {
        status.textContent += '当前浏览器无法保存模式选择。';
    }
}

document.addEventListener('DOMContentLoaded', function() {
    initSettings();
    loadHistory();
    var saved = localStorage.getItem('garden-mode');
    document.querySelectorAll('input[name="garden-mode"]').forEach(function(input) {
        input.addEventListener('change', function() { switchMode(input.value); });
    });
    switchMode(Object.prototype.hasOwnProperty.call(GARDEN_MODES, saved) ? saved : 'patrol');
});

document.addEventListener('click', function(e) {
    if (e.target.classList.contains('modal-overlay')) {
        closeModal(e.target.id);
    }
});

// iOS can latch a vertical drag to an embedded tab even at its scroll boundary.
(function installOpeningScroll() {
    var box = document.querySelector('.container');
    if (!box || !(/iPad|iPhone|iPod/.test(navigator.userAgent) ||
        (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))) return;

    // Only use a real ancestor of this message. An unrelated #chat (e.g. behind
    // a full-screen phone), an isolated iframe or a standalone page stays native.
    function findHost() {
        var win = window, node = box;
        try {
            while (node) {
                var chat = node.closest('#chat');
                if (chat) return { chat: chat, frame: node };
                node = win.frameElement;
                win = win.parent;
            }
        } catch (_) {}
        return null;
    }

    function scrollByPixels(el, dy) {
        var before = el.scrollTop;
        el.scrollTop = before + dy;
        return dy - (el.scrollTop - before);
    }

    function move(g, dy) {
        var chat = g.host.chat;
        // Bring a partly visible message into view before scrolling its text.
        if (dy > 0 && g.inner.length) {
            var offset = g.host.frame.getBoundingClientRect().top - chat.getBoundingClientRect().top;
            if (offset > 0) {
                var amount = Math.min(dy, offset);
                dy = dy - amount + scrollByPixels(chat, amount);
            }
        }
        for (var i = 0; i < g.inner.length && Math.abs(dy) > 0.5; i++) {
            dy = scrollByPixels(g.inner[i], dy);
        }
        if (Math.abs(dy) > 0.5) scrollByPixels(chat, dy);
    }

    var drag = null;
    function reset() { drag = null; }
    box.addEventListener('touchstart', function(e) {
        reset();
        if (e.touches.length !== 1 || e.target.closest('input, textarea, select, [contenteditable], .modal-overlay') ||
            document.querySelector('.modal-overlay.show')) return;
        var host = findHost();
        if (!host || host.chat.scrollHeight <= host.chat.clientHeight) return;
        var inner = [];
        for (var el = e.target; el && el !== box; el = el.parentElement) {
            if (el.scrollHeight > el.clientHeight + 1 && /^(auto|scroll)$/.test(getComputedStyle(el).overflowY)) {
                inner.push(el);
            }
        }
        var t = e.touches[0];
        drag = { x: t.clientX, y: t.clientY, host: host, inner: inner, vertical: false };
    }, { passive: true });

    box.addEventListener('touchmove', function(e) {
        if (!drag) return;
        if (e.touches.length !== 1 || !e.cancelable || e.defaultPrevented) return reset();
        var t = e.touches[0], dy = drag.y - t.clientY;
        if (!drag.vertical) {
            var dx = Math.abs(t.clientX - drag.x);
            if (Math.max(dx, Math.abs(dy)) < 4) return;
            if (dx >= Math.abs(dy)) return reset();
            drag.vertical = true;
        }
        e.preventDefault();
        drag.y = t.clientY;
        move(drag, dy);
    }, { passive: false });
    box.addEventListener('touchend', reset, { passive: true });
    box.addEventListener('touchcancel', reset, { passive: true });
})();
