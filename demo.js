'use strict';

const glyphs = {
  brand:'<rect x="4" y="4" width="13" height="13" rx="3"/><path d="M7 13l3-3 2 2 2-3m5-1v10a2 2 0 0 1-2 2H8"/>',
  arrow:'<path d="M4 12h15m-5-5 5 5-5 5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>',
  reset:'<path d="M5 10a7 7 0 1 1 1 7M5 5v5h5"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  eye:'<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.4"/>',
  expand:'<path d="M14 4h6v6M20 4l-6 6M10 20H4v-6m0 6 6-6"/>',
  up:'<path d="m6 14 6-6 6 6"/>',
  down:'<path d="m6 10 6 6 6-6"/>',
};
const labels = {A:'首图',B:'其他主图',C:'详情图',D:'尺码图'};
const keys = Object.keys(labels);
const catalog = window.demoCatalog;
const $ = id => document.getElementById(id);
const dialog = $('dialog');
const modal = $('dialog-body');
const copyGroups = groups => Object.fromEntries(keys.map(key => [key,[...groups[key]]]));
const arrangements = Object.fromEntries(catalog.map(p => [p.id,copyGroups(p.groups)]));
const state = {active:catalog[0].id, group:'B', source:'', history:[], expanded:null, edges:true};
const current = () => catalog.find(p => p.id === state.active);
const groups = () => arrangements[state.active];
const byId = id => current().assets.find(a => a.id === id);
const name = (key,index) => key === 'A' ? 'a' : key.toLowerCase() + '(' + (index+1) + ')';
const shortName = (key,index) => key === 'A' ? key : key + (index+1);
const esc = value => String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const icon = key => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">' + glyphs[key] + '</svg>';

function iconButton(key,title,attributes,extra = '') {
  return '<button type="button" class="icon-button small ' + extra + '" title="' + esc(title) + '" aria-label="'
    + esc(title) + '" ' + attributes + '>' + icon(key) + '</button>';
}

function image(asset, loading = 'lazy', extra = '') {
  return '<img src="./' + esc(asset.src) + '" width="' + asset.w + '" height="' + asset.h
    + '" alt="' + esc(asset.title) + '" loading="' + loading + '" decoding="async" draggable="false"'
    + (extra ? ' class="' + extra + '"' : '') + '>';
}

function productCard(p, home = false) {
  return '<button type="button" class="' + (home ? 'catalog-card' : 'product-button') + '" data-product="'
    + p.id + '"' + (!home ? ' aria-pressed="' + (p.id === state.active) + '"' : '')
    + '><img src="./' + esc(p.cover) + '" width="43" height="43" alt="" draggable="false"><span><strong>'
    + esc(p.name) + '</strong><small>' + p.assets.length + ' 张素材</small></span></button>';
}

function showView(view) {
  const work = view === 'work';
  $('home').hidden = work;
  $('workspace').hidden = !work;
  $('nav-home').toggleAttribute('aria-current', !work);
  $('nav-work').toggleAttribute('aria-current', work);
  (work ? $('nav-work') : $('nav-home')).setAttribute('aria-current','page');
  if (work) render();
  window.scrollTo(0,0);
}

function selectProduct(id) {
  if (!catalog.some(p => p.id === id) || state.active === id) return;
  state.active = id;
  state.source = '';
  document.querySelector('.library-scroll').scrollTop = 0;
  $('groups').scrollTop = 0;
  render();
}

function render() {
  $('product-list').innerHTML = catalog.map(p => productCard(p)).join('');
  $('product-count').textContent = catalog.length;
  $('asset-title').textContent = current().name;
  const sources = [...new Set(current().assets.map(a => a.source))];
  $('source').innerHTML = '<option value="">全部来源</option>'
    + sources.map(source => '<option>' + esc(source) + '</option>').join('');
  $('source').value = state.source;
  renderSelection();
}

function renderSelection() {
  $('select-note').innerHTML = '<strong>' + state.group + ' · ' + labels[state.group]
    + '</strong>　按展示顺序点击素材，再次点击取消当前引用。';
  renderAssets();
  renderOrders();
}

function renderAssets() {
  const focus = document.activeElement?.dataset.select;
  const active = groups();
  const usage = new Map();
  keys.forEach(key => active[key].forEach((id,index) => {
    if (!usage.has(id)) usage.set(id,[]);
    usage.get(id).push(shortName(key,index));
  }));
  $('assets').innerHTML = current().assets.filter(a => !state.source || a.source === state.source).map(a => {
    const selected = active[state.group].includes(a.id);
    const positions = usage.get(a.id) || [];
    return '<article class="asset-card' + (selected ? ' active' : '') + '" data-asset="' + a.id + '">'
      + '<button type="button" class="asset-select" data-select="' + a.id + '" aria-pressed="' + selected
      + '"><span class="asset-img' + (a.id.endsWith('-cutout') ? ' checker' : '') + '">' + image(a)
      + '</span><span class="asset-meta"><strong>' + esc(a.title) + '</strong><small>' + esc(a.source) + '</small></span></button>'
      + '<div class="usage">' + positions.map(label => '<span>' + label + '</span>').join('') + '</div>'
      + iconButton('eye','预览 ' + a.title,'data-preview="' + a.id + '"','asset-preview') + '</article>';
  }).join('');
  if (focus) $('assets').querySelector('[data-select="' + focus + '"]')?.focus({preventScroll:true});
}

function sortAttrs(key,index,id) {
  return ' data-sort-group="' + key + '" data-index="' + index + '" data-image-id="' + id + '"';
}

function renderOrders() {
  const lists = groups();
  const positions = Object.fromEntries([...$('groups').querySelectorAll('[data-list]')].map(el => [el.dataset.list,el.scrollLeft]));
  $('output-count').textContent = keys.reduce((n,key) => n + lists[key].length,0) + ' 张';
  $('groups').innerHTML = keys.map(key => {
    return '<section class="group' + (key === state.group ? ' active' : '') + '"><header class="group-head">'
      + '<button type="button" class="group-pick" data-group="' + key + '" aria-pressed="' + (key === state.group)
      + '"><span>' + key + '</span>' + labels[key] + ' <small>' + lists[key].length + ' 张</small></button>'
      + (key === 'A' ? '' : '<button type="button" class="button secondary small" data-expand="' + key + '"'
        + (lists[key].length ? '' : ' disabled') + '>' + icon('expand') + (key === 'C' ? '连续预览' : '展开') + '</button>')
      + '</header>' + (lists[key].length
        ? '<div class="order-items sort-scope" data-list="' + key + '">' + lists[key].map((id,index) =>
          '<div class="order-card"' + sortAttrs(key,index,id) + '><span class="order-image">' + image(byId(id))
          + '</span>' + iconButton('close','移除 ' + name(key,index),'data-remove="' + key + ':' + index + '"')
          + '<span>' + name(key,index) + '</span></div>').join('') + '</div>'
        : '<p class="group-empty">点击素材加入' + labels[key] + '</p>') + '</section>';
  }).join('');
  $('groups').querySelectorAll('[data-list]').forEach(el => { el.scrollLeft = positions[el.dataset.list] || 0; });
}

function edit(change) {
  state.history.push({id:state.active, before:copyGroups(groups())});
  if (state.history.length > 100) state.history.shift();
  change(groups());
  renderSelection();
  if (state.expanded) renderExpanded();
}

function toggle(id) {
  edit(lists => {
    const key = state.group;
    const index = lists[key].indexOf(id);
    if (index >= 0) lists[key].splice(index,1);
    else if (key === 'A') lists.A = [id];
    else lists[key].push(id);
  });
}

function move(key,from,to) {
  const list = groups()[key];
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return;
  edit(lists => lists[key].splice(to,0,lists[key].splice(from,1)[0]));
}

let noticeTimer;
function notify(text) {
  clearTimeout(noticeTimer);
  $('notice').textContent = text;
  $('notice').hidden = false;
  noticeTimer = setTimeout(() => { $('notice').hidden = true; },2300);
}

function undo() {
  const edit = state.history.pop();
  if (!edit) { notify('还没有可撤销的编排'); return; }
  arrangements[edit.id] = edit.before;
  if (edit.id !== state.active) {
    if (dialog.open) dialog.close();
    state.expanded = null;
    selectProduct(edit.id);
  } else {
    renderSelection();
    if (state.expanded) renderExpanded();
  }
  if (!dialog.open) notify('已撤销上一步');
}

function showDialog(kicker,title,body,compact = false) {
  state.expanded = null;
  dialog.classList.toggle('compact',compact);
  $('dialog-kicker').textContent = kicker;
  $('dialog-title').textContent = title;
  modal.innerHTML = body;
  modal.scrollTop = 0;
  if (!dialog.open) dialog.showModal();
}

function openExpanded(key) {
  if (key === 'C') {
    showDialog('C · 详情图','详情连续预览',
      '<div class="detail-layout"><div class="detail-stream"><div class="detail-strip sort-scope" id="detail-strip"></div></div>'
      + '<aside class="detail-side"><label class="detail-toggle"><input type="checkbox" id="edges"'
      + (state.edges ? ' checked' : '') + '> 显示切片边界</label><div class="sort-scope" id="detail-order"></div></aside></div>');
    $('edges').onchange = event => { state.edges = event.target.checked; renderExpanded(); };
  } else {
    showDialog(key + ' · 编排视图',labels[key] + ' · 展开编排',
      '<p>拖动图片或用卡片上的上下箭头调整显示顺序。</p><div class="large-grid sort-scope" id="large-grid"></div>');
  }
  state.expanded = key;
  renderExpanded();
}

function moveButtons(key,index,count) {
  return '<span class="move-buttons">'
    + (index ? iconButton('up','向前移','data-move="' + key + ':' + index + ':-1"') : '')
    + (index < count-1 ? iconButton('down','向后移','data-move="' + key + ':' + index + ':1"') : '') + '</span>';
}

function renderExpanded() {
  const key = state.expanded;
  const list = groups()[key];
  if (!list.length) {
    state.expanded = null;
    dialog.close();
    return;
  }
  if (key === 'C') {
    const scroll = document.querySelector('.detail-stream');
    const top = scroll.scrollTop;
    $('detail-strip').innerHTML = list.map((id,index) => '<div class="slice' + (state.edges ? ' marked' : '') + '"'
      + sortAttrs(key,index,id) + '>' + image(byId(id),index < 3 ? 'eager' : 'lazy')
      + (state.edges ? '<span class="slice-label">' + name(key,index) + '</span>' : '') + '</div>').join('');
    $('detail-order').innerHTML = list.map((id,index) => '<div class="slice-control"' + sortAttrs(key,index,id)
      + '>' + image(byId(id)) + '<strong>' + name(key,index) + '</strong>'
      + moveButtons(key,index,list.length) + '</div>').join('');
    scroll.scrollTop = top;
  } else {
    $('large-grid').innerHTML = list.map((id,index) => {
      const asset = byId(id);
      return '<article class="large-card"' + sortAttrs(key,index,id) + '><span class="large-image">' + image(asset) + '</span>'
        + '<div class="large-caption"><strong>' + name(key,index) + '</strong><span>' + esc(asset.title) + '</span>'
        + moveButtons(key,index,list.length) + '</div></article>';
    }).join('');
  }
}

function setupDrag() {
  let gesture = null;
  let suppress = false;

  function reset() {
    gesture?.from.classList.remove('dragging');
    gesture?.to?.classList.remove('drag-target');
    gesture = null;
  }

  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.pointerType === 'touch' || event.target.closest('button')) return;
    const from = event.target.closest('[data-sort-group]');
    if (!from || from.dataset.sortGroup === 'A') return;
    gesture = {x:event.clientX,y:event.clientY,pointer:event.pointerId,from,scope:from.closest('.sort-scope'),moving:false};
  });
  document.addEventListener('pointermove', event => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    if (!(event.buttons & 1)) { reset(); return; }
    if (!gesture.moving) {
      if (Math.hypot(event.clientX-gesture.x,event.clientY-gesture.y) < 6) return;
      gesture.moving = true;
      gesture.from.classList.add('dragging');
    }
    event.preventDefault();
    const item = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-sort-group]');
    gesture.to?.classList.remove('drag-target');
    gesture.to = item?.closest('.sort-scope') === gesture.scope ? item : null;
    gesture.to?.classList.add('drag-target');
  });
  document.addEventListener('pointerup', event => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    const {from,to,moving} = gesture;
    reset();
    if (!moving) return;
    suppress = true;
    setTimeout(() => { suppress = false; },0);
    if (to) move(from.dataset.sortGroup,Number(from.dataset.index),Number(to.dataset.index));
  });
  window.addEventListener('blur',reset);
  document.addEventListener('pointercancel',reset);
  document.addEventListener('click', event => {
    if (suppress) { event.preventDefault(); event.stopImmediatePropagation(); }
  },true);
}

function connect() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
  $('home-catalog').innerHTML = catalog.map(p => productCard(p,true)).join('');
  $('demo-count').textContent = catalog.length + ' 个合成商品';
  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const {view,product,group,select,preview,remove,expand} = button.dataset;
    if (view) showView(view);
    if (product) { if ($('workspace').hidden) showView('work'); selectProduct(product); }
    if (group) { state.group = group; renderSelection(); }
    if (select) toggle(select);
    if (preview) {
      const asset = byId(preview);
      showDialog(asset.source,asset.title,image(asset,'eager','preview-image'));
    }
    if (remove) {
      const [key,index] = remove.split(':');
      edit(lists => lists[key].splice(Number(index),1));
    }
    if (expand) openExpanded(expand);
    if (button.dataset.move) {
      const [key,index,delta] = button.dataset.move.split(':');
      move(key,Number(index),Number(index)+Number(delta));
    }
  });
  $('source').onchange = event => { state.source = event.target.value; renderAssets(); };
  $('dialog-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => { if (!dialog.open) state.expanded = null; });
  $('reset').onclick = () => {
    showDialog('示例项目','恢复当前商品的示例编排？',
      '<p>当前商品将恢复初始选图与顺序。</p><div class="dialog-actions"><button type="button" class="button secondary" id="cancel-reset">取消</button>'
      + '<button type="button" class="button primary" id="confirm-reset">恢复编排</button></div>',true);
    $('cancel-reset').onclick = () => dialog.close();
    $('confirm-reset').onclick = () => {
      edit(lists => Object.assign(lists,copyGroups(current().groups)));
      dialog.close();
      notify('已恢复示例编排');
    };
  };
  document.addEventListener('keydown', event => {
    if ($('workspace').hidden || event.target.matches('input,select,textarea')) return;
    const key = event.key.toUpperCase();
    if ((event.ctrlKey || event.metaKey) && key === 'Z' && (!dialog.open || state.expanded)) {
      event.preventDefault();
      undo();
    } else if (!dialog.open && !event.ctrlKey && !event.metaKey && !event.altKey && keys.includes(key)) {
      event.preventDefault();
      state.group = key;
      renderSelection();
    }
  });
  setupDrag();
}

connect();
