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

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(function(tab) { tab.classList.remove('active'); });
    document.querySelectorAll('.tab-btn').forEach(function(btn) { btn.classList.remove('active'); });
    document.getElementById(tabId).classList.add('active');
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

    var isCardTab = (tabId === 'tab3' || tabId === 'tab4' || tabId === 'tab6' || tabId === 'tab7');
    var trigger = document.getElementById('filter-trigger');
    trigger.style.display = isCardTab ? '' : 'none';
    var detailTrigger = document.getElementById('detail-edit-trigger');
    detailTrigger.style.display = (tabId === 'tab6' || tabId === 'tab7') ? '' : 'none';
    if (tabId !== 'tab6' && tabId !== 'tab7' && detailEditMode) {
        detailEditMode = false;
        detailTrigger.classList.remove('active');
    }

    if (!isCardTab && filterOpen) {
        closeFilter();
    }
    if (tabId === 'tab8') {
        refreshCreatedWorldbooks();
        refreshGlobalWorldbooks();
    }
    if (tabId === 'tab9') Worldview.open();
    if (isCardTab) {
        if (tabId === 'tab3') {
            updateFavToggleCount('starts');
            if (favModeStarts) refreshCurrentCards();
        } else if (tabId === 'tab4') {
            updateFavToggleCount('subs');
            if (favModeSubs) refreshCurrentCards();
        } else if (tabId === 'tab7') {
            updateFavToggleCount('mods');
            if (favModeMods) refreshCurrentCards();
        } else {
            updateFavToggleCount('chars');
            if (favModeChars) refreshCurrentCards();
        }
        if (filterOpen) {
            document.getElementById('filter-search').value = filterSearches[tabId] || '';
            buildTagCloud();
            applyFilter();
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

function getCollectionsForTab(tabId) {
    if (tabId === 'tab3') return startCollectionData;
    if (tabId === 'tab4') return submissionCollectionData;
    if (tabId === 'tab7') return modCollectionData;
    return [];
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

function renderStartCards(containerId, dataArray, collectionData) {
    var container = document.getElementById(containerId);
    if (!container) return;

    var tabId = '';
    if (containerId === 'start-cards-grid') tabId = 'tab3';
    else if (containerId === 'submission-cards-grid') tabId = 'tab4';
    else if (containerId === 'mod-cards-grid') tabId = 'tab7';
    else if (containerId === 'character-cards-grid') tabId = 'tab6';

    var html = '';

    if (collectionData && collectionData.length > 0) {
        collectionData.forEach(function(collection, idx) {
            html += renderCollectionCard(collection, idx, tabId);
        });
    }

    dataArray.forEach(function(card) {
        var bgClass = card.color ? 'card-bg-' + card.color : 'card-bg-soft-green';
        var imgClass = card.image ? ' has-image' : '';
        html += '<div class="start-card ' + bgClass + imgClass + '" data-id="' + card.id + '">';

        html += '<div class="card-filename">' + escapeHtml(card._filename) + '</div>';

        if (card.image) {
            html += '<div class="card-image"><img src="' + escapeHtml(card.image) + '" alt="" loading="lazy"></div>';
        }

        if (card.tags && card.tags.length > 0) {
            html += '<div class="card-tags">';
            card.tags.forEach(function(tag) {
                html += '<span class="card-tag">#' + escapeHtml(tag) + '</span>';
            });
            html += '</div>';
        } else {
            html += '<div class="card-tags"></div>';
        }

        html += '</div>';
    });
    if (!html) html = '<div class="empty-hint">敬请期待</div>';
    container.innerHTML = html;

    container.querySelectorAll('.collection-card').forEach(function(cardEl) {
        cardEl.addEventListener('click', function(e) {
            if (e.target.closest('.collection-item')) return;
            toggleCollection(cardEl);
        });
    });

    container.querySelectorAll('.start-card:not(.collection-card)').forEach(function(cardEl) {
        cardEl.addEventListener('click', function(e) {
            if (e.target.closest('.collection-card')) return;
            var cardId = parseInt(this.getAttribute('data-id'));
            var foundCard = dataArray.find(function(c) { return c.id === cardId; });
            if (!foundCard && collectionData) {
                collectionData.forEach(function(col) {
                    var items = resolveCollectionItems(col);
                    var item = items.find(function(c) { return c.id === cardId; });
                    if (item) foundCard = item;
                });
            }
            if (foundCard) {
                if (containerId === 'character-cards-grid') {
                    openCharacterModal(foundCard);
                } else if (containerId === 'mod-cards-grid') {
                    openModModal(foundCard);
                } else {
                    openModal(foundCard);
                }
            }
        });
    });

    container.querySelectorAll('.collection-item').forEach(function(cardEl) {
        cardEl.addEventListener('click', function(e) {
            e.stopPropagation();
            var cardId = parseInt(this.getAttribute('data-id'));
            var foundCard = null;
            if (collectionData) {
                collectionData.forEach(function(col) {
                    var items = resolveCollectionItems(col);
                    var item = items.find(function(c) { return c.id === cardId; });
                    if (item) foundCard = item;
                });
            }
            if (!foundCard) {
                foundCard = dataArray.find(function(c) { return c.id === cardId; });
            }
            if (foundCard) {
                if (containerId === 'character-cards-grid') {
                    openCharacterModal(foundCard);
                } else if (containerId === 'mod-cards-grid') {
                    openModModal(foundCard);
                } else {
                    openModal(foundCard);
                }
            }
        });
    });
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

    renderAssociatedContent(cardData);

    var charLink = document.getElementById('modal-character-link');
    var charName = document.getElementById('modal-character-name');
    var wbRow = document.getElementById('modal-worldbook-row');
    if (cardData.character && characterMap[cardData.character]) {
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

    document.getElementById('start-modal').classList.add('show');
    updateFavButton();
}

function closeModal(modalId) {
    document.getElementById(modalId).classList.remove('show');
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

    renderSingleWorldbookStatus(cardData, 'character-associated-table', 'character');

    var wbRow = document.getElementById('character-wb-name-row');
    wbRow.style.display = showWbName ? '' : 'none';
    if (showWbName) {
        var wbInput = document.getElementById('character-wb-name');
        wbInput.value = cardData.worldbook || '';
    }

    var detailSection = document.getElementById('character-detail-edit');
    if (detailEditMode) {
        detailSection.style.display = '';
        var posType = (cardData.position && cardData.position.type) || 'at_depth';
        document.getElementById('detail-position-type').value = posType;
        document.getElementById('detail-role').value = (cardData.position && cardData.position.role) || 'system';
        document.getElementById('detail-depth').value = (cardData.position && cardData.position.depth) || 4;
        document.getElementById('detail-order').value = (cardData.position && cardData.position.order) || 0;
        document.getElementById('detail-depth-fields').style.display = (posType === 'at_depth') ? '' : 'none';
    } else {
        detailSection.style.display = 'none';
    }

    document.getElementById('character-modal').classList.add('show');
    updateCharacterFavButton();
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

    renderSingleWorldbookStatus(cardData, 'mod-associated-table', 'mod');

    var wbRow = document.getElementById('mod-wb-name-row');
    wbRow.style.display = showWbName ? '' : 'none';
    if (showWbName) {
        document.getElementById('mod-wb-name').value = cardData.worldbook || '';
    }

    var detailSection = document.getElementById('mod-detail-edit');
    if (detailEditMode) {
        detailSection.style.display = '';
        var posType = (cardData.position && cardData.position.type) || 'at_depth';
        document.getElementById('mod-detail-position-type').value = posType;
        document.getElementById('mod-detail-role').value = (cardData.position && cardData.position.role) || 'system';
        document.getElementById('mod-detail-depth').value = (cardData.position && cardData.position.depth) || 4;
        document.getElementById('mod-detail-order').value = (cardData.position && cardData.position.order) || 0;
        document.getElementById('mod-detail-depth-fields').style.display = (posType === 'at_depth') ? '' : 'none';
    } else {
        detailSection.style.display = 'none';
    }

    document.getElementById('mod-modal').classList.add('show');
    updateModFavButton();
}

function toggleFavoriteMod() {
    if (!currentCardData) return;
    var favs = getFavorites('mods');
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites('mods', favs);
    updateModFavButton();
    updateFavToggleCount('mods');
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
    var posType = (cardData.position && cardData.position.type) || 'at_depth';
    var posRole = (cardData.position && cardData.position.role) || 'system';
    var posDepth = (cardData.position && cardData.position.depth) || 4;
    var posOrder = (cardData.position && cardData.position.order) || 0;
    if (detailEditMode) {
        posType = document.getElementById('mod-detail-position-type').value || 'at_depth';
        posRole = document.getElementById('mod-detail-role').value || 'system';
        posDepth = parseInt(document.getElementById('mod-detail-depth').value) || 4;
        posOrder = parseInt(document.getElementById('mod-detail-order').value) || 0;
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

function mountCreatedWbByIndex(index) {
    var name = currentCreatedWbList[index];
    if (!name) return;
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

    document.getElementById('view-start-modal').classList.add('show');
}

function sendStartContent() {
    if (!currentCardData) return;

    var rawContent = currentCardData.content_raw || currentCardData.content || '';
    var sendText = rawContent;

    if (typeof triggerSlash !== 'undefined') {
        triggerSlash('/sendas name="花园" ' + sendText);
    } else {
        console.log('发送开局内容:', sendText);
        alert('已尝试以花园名称发送开局内容。\n\n内容（前50字）：' + rawContent.substring(0, 50) + '...');
    }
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

function resolveWorldbookAPI() {
    var result = { updateWB: null, getOrCreateWB: null };
    if (typeof updateWorldbookWith === 'function') result.updateWB = updateWorldbookWith;
    if (!result.updateWB) { try { if (window.parent && typeof window.parent.updateWorldbookWith === 'function') result.updateWB = window.parent.updateWorldbookWith; } catch(e) {} }
    if (typeof getOrCreateChatWorldbook === 'function') result.getOrCreateWB = getOrCreateChatWorldbook;
    if (typeof getOrCreateChatLorebook === 'function' && !result.getOrCreateWB) result.getOrCreateWB = getOrCreateChatLorebook;
    if (!result.getOrCreateWB) {
        try {
            if (window.parent) {
                if (typeof window.parent.getOrCreateChatWorldbook === 'function') result.getOrCreateWB = window.parent.getOrCreateChatWorldbook;
                else if (typeof window.parent.getOrCreateChatLorebook === 'function') result.getOrCreateWB = window.parent.getOrCreateChatLorebook;
            }
        } catch(e) {}
    }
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
    var posType = (ch.position && ch.position.type) || 'at_depth';
    var posRole = (ch.position && ch.position.role) || 'system';
    var posDepth = (ch.position && ch.position.depth) || 4;
    var posOrder = (ch.position && ch.position.order) || 0;
    if (detailEditMode) {
        posType = document.getElementById('detail-position-type').value || 'at_depth';
        posRole = document.getElementById('detail-role').value || 'system';
        posDepth = parseInt(document.getElementById('detail-depth').value) || 4;
        posOrder = parseInt(document.getElementById('detail-order').value) || 0;
    }
    console.log('[花园] 添加角色条目:', entryName, '→', wbName);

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
    sendStartContent();
    await bindWorldbookIfNeeded();
    await mountAssociatedWorldbooks();
}

async function loadStartFromView() {
    sendStartContent();
    await bindWorldbookIfNeeded();
    await mountAssociatedWorldbooks();
    closeModal('view-start-modal');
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
                document.getElementById('detail-position-type').value = currentCardData.position.type || 'at_depth';
                document.getElementById('detail-role').value = currentCardData.position.role || 'system';
                document.getElementById('detail-depth').value = currentCardData.position.depth || 4;
                document.getElementById('detail-order').value = currentCardData.position.order || 0;
                document.getElementById('detail-depth-fields').style.display = (currentCardData.position.type === 'at_depth') ? '' : 'none';
            } else if (isModModal) {
                var modSection = document.getElementById('mod-detail-edit');
                if (modSection) modSection.style.display = '';
                document.getElementById('mod-detail-position-type').value = currentCardData.position.type || 'at_depth';
                document.getElementById('mod-detail-role').value = currentCardData.position.role || 'system';
                document.getElementById('mod-detail-depth').value = currentCardData.position.depth || 4;
                document.getElementById('mod-detail-order').value = currentCardData.position.order || 0;
                document.getElementById('mod-detail-depth-fields').style.display = (currentCardData.position.type === 'at_depth') ? '' : 'none';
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

function sendOpeningGeneration() {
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

    if (typeof triggerSlash !== 'undefined') {
        triggerSlash('/sendas name="花园" ' + sendText);
    } else {
        console.log('发送开局生成请求:', sendText);
        alert('开局生成请求：\n\n' + sendText);
    }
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

var filterTags = {};
var filterSearches = {};
var filterOpen = false;

function getFilterKey() {
    var activeTab = document.querySelector('.tab-content.active');
    if (activeTab && (activeTab.id === 'tab3' || activeTab.id === 'tab4' || activeTab.id === 'tab6' || activeTab.id === 'tab7')) return activeTab.id;
    return 'tab3';
}

function toggleFilter() {
    filterOpen = !filterOpen;
    var panel = document.getElementById('filter-panel');
    var trigger = document.getElementById('filter-trigger');
    if (filterOpen) {
        panel.classList.add('show');
        trigger.classList.add('active');
        var key = getFilterKey();
        document.getElementById('filter-search').value = filterSearches[key] || '';
        buildTagCloud();
        applyFilter();
    } else {
        closeFilter();
    }
}

function closeFilter() {
    filterOpen = false;
    var key = getFilterKey();
    filterTags[key] = null;
    filterSearches[key] = '';
    document.getElementById('filter-panel').classList.remove('show');
    document.getElementById('filter-trigger').classList.remove('active');
    document.getElementById('filter-search').value = '';
    refreshCurrentCards();
}

function buildTagCloud() {
    var dataArray = getActiveTabCards();
    var tagMap = {};
    dataArray.forEach(function(card) {
        if (card.tags && card.tags.length > 0) {
            card.tags.forEach(function(tag) {
                tagMap[tag] = (tagMap[tag] || 0) + 1;
            });
        }
    });
    var activeTab = document.querySelector('.tab-content.active');
    var collData = getCollectionsForTab(activeTab ? activeTab.id : 'tab3');
    if (collData) {
        collData.forEach(function(col) {
            if (col.tags && col.tags.length > 0) {
                col.tags.forEach(function(tag) {
                    tagMap[tag] = (tagMap[tag] || 0) + 1;
                });
            }
            var resolved = resolveCollectionItems(col);
            resolved.forEach(function(item) {
                if (item.tags && item.tags.length > 0) {
                    item.tags.forEach(function(tag) {
                        tagMap[tag] = (tagMap[tag] || 0) + 1;
                    });
                }
            });
        });
    }
    var sorted = Object.keys(tagMap).sort(function(a, b) { return tagMap[b] - tagMap[a]; });

    var key = getFilterKey();
    var currentTag = filterTags[key] || null;
    var container = document.getElementById('filter-tags');
    var html = '';
    sorted.forEach(function(tag) {
        var active = (currentTag === tag) ? ' active' : '';
        html += '<span class="filter-tag-badge' + active + '" onclick="selectTag(\'' + escapeHtml(tag) + '\')">#' + escapeHtml(tag) + '<span class="tag-count">' + tagMap[tag] + '</span></span>';
    });
    container.innerHTML = html;
}

function selectTag(tag) {
    var key = getFilterKey();
    if (filterTags[key] === tag) {
        filterTags[key] = null;
    } else {
        filterTags[key] = tag;
    }
    buildTagCloud();
    applyFilter();
}

function getActiveTabCards() {
    var activeTab = document.querySelector('.tab-content.active');
    if (activeTab && activeTab.id === 'tab3') return startCardsData;
    if (activeTab && activeTab.id === 'tab4') return submissionCardsData;
    if (activeTab && activeTab.id === 'tab6') return characterCardsData;
    if (activeTab && activeTab.id === 'tab7') return modCardsData;
    return [];
}

function getActiveContainerId() {
    var activeTab = document.querySelector('.tab-content.active');
    if (activeTab && activeTab.id === 'tab3') return 'start-cards-grid';
    if (activeTab && activeTab.id === 'tab4') return 'submission-cards-grid';
    if (activeTab && activeTab.id === 'tab6') return 'character-cards-grid';
    if (activeTab && activeTab.id === 'tab7') return 'mod-cards-grid';
    return null;
}

function applyFilter() {
    if (!filterOpen) return;
    var key = getFilterKey();
    var searchText = (document.getElementById('filter-search').value || '').toLowerCase();
    filterSearches[key] = searchText;
    var dataArray = getActiveTabCards();
    var containerId = getActiveContainerId();
    if (!containerId || !dataArray.length) return;

    var activeTab = document.querySelector('.tab-content.active');
    if (activeTab && activeTab.id === 'tab3' && favModeStarts) {
        var favIds = getFavorites('starts');
        dataArray = dataArray.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
    } else if (activeTab && activeTab.id === 'tab4' && favModeSubs) {
        var favIds = getFavorites('subs');
        dataArray = dataArray.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
    } else if (activeTab && activeTab.id === 'tab6' && favModeChars) {
        var favIds = getFavorites('chars');
        dataArray = dataArray.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
    } else if (activeTab && activeTab.id === 'tab7' && favModeMods) {
        var favIds = getFavorites('mods');
        dataArray = dataArray.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
    }

    var currentTag = filterTags[key] || null;
    var filtered = dataArray.filter(function(card) {
        var matchTag = !currentTag || (card.tags && card.tags.indexOf(currentTag) >= 0);
        var matchSearch = !searchText ||
            (card._filename && card._filename.toLowerCase().indexOf(searchText) >= 0) ||
            (card.content && card.content.toLowerCase().indexOf(searchText) >= 0);
        return matchTag && matchSearch;
    });

    var collData = getCollectionsForTab(activeTab ? activeTab.id : 'tab3');
    if (collData && collData.length > 0) {
        collData = collData.filter(function(col) {
            var matchTag = true;
            var matchSearch = !searchText ||
                (col.name && col.name.toLowerCase().indexOf(searchText) >= 0);
            if (currentTag) {
                matchTag = (col.tags && col.tags.indexOf(currentTag) >= 0);
                if (!matchTag) {
                    var resolved = resolveCollectionItems(col);
                    matchTag = resolved.some(function(item) {
                        return item.tags && item.tags.indexOf(currentTag) >= 0;
                    });
                }
            }
            if (!matchSearch) {
                var resolved = resolveCollectionItems(col);
                matchSearch = resolved.some(function(item) {
                    return (item._filename && item._filename.toLowerCase().indexOf(searchText) >= 0) ||
                        (item.content && item.content.toLowerCase().indexOf(searchText) >= 0);
                });
            }
            if (favModeStarts || favModeSubs || favModeMods) {
                var resolved = resolveCollectionItems(col);
                var hasFav = resolved.some(function(item) {
                    var favType = activeTab.id === 'tab3' ? 'starts' : activeTab.id === 'tab4' ? 'subs' : 'mods';
                    return isFavorited(item.id, favType);
                });
                if (!hasFav) return false;
            }
            return matchTag && matchSearch;
        });
    }

    renderStartCards(containerId, filtered, collData);
}

function resetAllCards() {
    renderStartCards('start-cards-grid', startCardsData, startCollectionData);
    renderStartCards('submission-cards-grid', submissionCardsData, submissionCollectionData);
    renderStartCards('character-cards-grid', characterCardsData, null);
    renderStartCards('mod-cards-grid', modCardsData, modCollectionData);
}

var favModeStarts = false;
var favModeSubs = false;
var favModeChars = false;
var favModeMods = false;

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
    if (!currentCardData) return;
    var activeTab = document.querySelector('.tab-content.active');
    var type = 'starts';
    if (activeTab && activeTab.id === 'tab4') type = 'subs';
    if (activeTab && activeTab.id === 'tab6') type = 'chars';
    if (activeTab && activeTab.id === 'tab7') type = 'mods';
    var favs = getFavorites(type);
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites(type, favs);
    updateFavButton();
    updateFavToggleCount(type);
    refreshCurrentCards();
}

function toggleFavoriteCharacter() {
    if (!currentCardData) return;
    var favs = getFavorites('chars');
    var idx = favs.indexOf(currentCardData.id);
    if (idx >= 0) {
        favs.splice(idx, 1);
    } else {
        favs.push(currentCardData.id);
    }
    saveFavorites('chars', favs);
    updateCharacterFavButton();
    updateFavToggleCount('chars');
    refreshCurrentCards();
}

function updateFavButton() {
    if (!currentCardData) return;
    var activeTab = document.querySelector('.tab-content.active');
    var type = 'starts';
    if (activeTab && activeTab.id === 'tab4') type = 'subs';
    if (activeTab && activeTab.id === 'tab6') type = 'chars';
    if (activeTab && activeTab.id === 'tab7') type = 'mods';
    var btn = document.getElementById('modal-fav-btn');
    if (isFavorited(currentCardData.id, type)) {
        btn.classList.add('favorited');
    } else {
        btn.classList.remove('favorited');
    }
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

function updateFavToggleCount(type) {
    var btn = document.getElementById('fav-toggle-' + type);
    if (!btn) return;
    var count = getFavorites(type).length;
    var existing = btn.querySelector('.fav-count');
    if (existing) existing.remove();
    if (count > 0) {
        var span = document.createElement('span');
        span.className = 'fav-count';
        span.textContent = count;
        btn.appendChild(span);
    }
}

function toggleFavoritesView(type) {
    if (type === 'starts') {
        favModeStarts = !favModeStarts;
    } else if (type === 'subs') {
        favModeSubs = !favModeSubs;
    } else if (type === 'mods') {
        favModeMods = !favModeMods;
    } else {
        favModeChars = !favModeChars;
    }
    var active = (type === 'starts') ? favModeStarts : (type === 'subs') ? favModeSubs : (type === 'mods') ? favModeMods : favModeChars;
    var btn = document.getElementById('fav-toggle-' + type);
    if (active) {
        btn.classList.add('active');
        btn.childNodes[0].textContent = '🌼 收藏中';
    } else {
        btn.classList.remove('active');
        btn.childNodes[0].textContent = '📁 收藏夹';
    }
    updateFavToggleCount(type);
    refreshCurrentCards();
}

function refreshCurrentCards() {
    var activeTab = document.querySelector('.tab-content.active');
    if (!activeTab) return;
    if (activeTab.id === 'tab3') {
        var data = startCardsData;
        if (favModeStarts) {
            var favIds = getFavorites('starts');
            data = data.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
        }
        renderStartCards('start-cards-grid', data, startCollectionData);
    } else if (activeTab.id === 'tab4') {
        var data = submissionCardsData;
        if (favModeSubs) {
            var favIds = getFavorites('subs');
            data = data.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
        }
        renderStartCards('submission-cards-grid', data, submissionCollectionData);
    } else if (activeTab.id === 'tab6') {
        var data = characterCardsData;
        if (favModeChars) {
            var favIds = getFavorites('chars');
            data = data.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
        }
        renderStartCards('character-cards-grid', data, null);
    } else if (activeTab.id === 'tab7') {
        var data = modCardsData;
        if (favModeMods) {
            var favIds = getFavorites('mods');
            data = data.filter(function(c) { return favIds.indexOf(c.id) >= 0; });
        }
        renderStartCards('mod-cards-grid', data, modCollectionData);
    }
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
    document.querySelectorAll('.modal-overlay').forEach(function(el) { el.classList.remove('show'); });
    filterTags = {};
    filterSearches = {};
    filterOpen = false;
    document.getElementById('filter-panel').classList.remove('show');
    document.getElementById('filter-trigger').classList.remove('active');
    document.getElementById('filter-search').value = '';
    document.getElementById('filter-tags').textContent = '';
    favModeStarts = favModeSubs = favModeChars = favModeMods = false;
    ['starts', 'subs', 'chars', 'mods'].forEach(function(type) {
        var button = document.getElementById('fav-toggle-' + type);
        button.classList.remove('active');
        button.textContent = '📁 收藏夹';
        updateFavToggleCount(type);
    });
    resetAllCards();
    document.querySelectorAll('.card-grid').forEach(function(grid) { grid.parentElement.scrollTop = 0; });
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
