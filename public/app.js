const products = window.ART_PRODUCTS;
const categories = window.ART_CATEGORIES;
const app = document.querySelector('#app');
const overlayRoot = document.querySelector('#overlay-root');
const favoriteKey = 'art-bijoux-favorites-v1';
let catalogSort = 'newest';
let selectedFilter = '';
let searchQuery = '';
let overlayScrollY = 0;
let carouselTimer;
let carouselIndex = 3;
let carouselPaused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let carouselHoverPaused = false;
let carouselAbortController = null;
let carouselResizeObserver = null;
let carouselAnimating = false;
let carouselQueue = [];
let mobileMenuCloseTimer;
let mobileMenuScrollY = 0;
let mobileNavigationTimer;
let languageCloseTimer;
let renderScrollPosition = 0;

const icon = (kind) => {
  const paths = {
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
    heart: '<path d="M20.8 8.8c0 5.1-8.8 11-8.8 11s-8.8-5.9-8.8-11A4.6 4.6 0 0 1 12 6.1a4.6 4.6 0 0 1 8.8 2.7Z"/>',
    menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    close: '<path d="m5 5 14 14M19 5 5 19"/>',
    arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
    left: '<path d="m15 18-6-6 6-6"/>',
    right: '<path d="m9 18 6-6-6-6"/>',
    filter: '<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>',
    pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[kind] || ''}</svg>`;
};

const hrefCategory = (slug) => `/joaillerie/${slug}`;
const productUrl = (p) => `/produit/${p.slug}`;
const findProduct = (slug) => products.find((p) => p.slug === slug);
const readFavorites = () => {
  try { return JSON.parse(localStorage.getItem(favoriteKey) || '[]'); } catch { return []; }
};
const favoriteCount = () => readFavorites().length;
const escapeHtml = (value = '') => String(value).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

function languageSelector(className = '') {
  const current = window.AB_I18N.get();
  return `<div class="language-control ${className}"><button type="button" class="language-trigger" data-action="language-toggle" aria-label="Choisir la langue" aria-expanded="false" aria-haspopup="true"><span class="language-globe">${icon('globe')}</span><span>${current.toUpperCase()}</span><span class="language-chevron" aria-hidden="true">⌄</span></button><div class="language-menu" role="menu" hidden>${[['fr','Français'],['en','English'],['ar','العربية']].map(([code,label])=>`<button type="button" role="menuitemradio" aria-checked="${current===code}" data-action="language-select" data-language="${code}" lang="${code}"><span>${label}</span><span>${code.toUpperCase()}</span></button>`).join('')}</div></div>`;
}

function closeLanguageMenus() {
  clearTimeout(languageCloseTimer);
  const menus=[...document.querySelectorAll('.language-menu:not([hidden])')];
  menus.forEach(menu=>menu.classList.remove('is-open'));
  document.querySelectorAll('.language-trigger').forEach(button=>button.setAttribute('aria-expanded','false'));
  languageCloseTimer=setTimeout(()=>menus.forEach(menu=>{menu.hidden=true;}),window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:210);
}

const creationCount = count => {
  const language = window.AB_I18N.get();
  return language === 'en' ? `${count} ${count === 1 ? 'creation' : 'creations'}` : language === 'ar' ? `${count} تصميم` : `${count} création${count===1?'':'s'}`;
};

function header(active = '', home = false, overlay = false) {
  const savedCount = favoriteCount();
  return `<header class="site-header ${home ? 'header-home' : ''} ${overlay ? 'header-overlay' : ''}" id="site-header">
    ${languageSelector('language-mobile')}
    <button class="icon-button mobile-menu" data-action="menu" aria-label="Ouvrir le menu" aria-expanded="false" aria-controls="mobile-drawer"><span class="mobile-menu-glyph mobile-menu-glyph--menu">${icon('menu')}</span><span class="mobile-menu-glyph mobile-menu-glyph--close">${icon('close')}</span></button>
    <nav class="nav-left" aria-label="Navigation principale">
      <a data-link href="/" class="nav-link ${active === 'home' ? 'active' : ''}" ${active === 'home' ? 'aria-current="page"' : ''}>Accueil</a>
      <a data-link href="/collections" class="nav-link ${active === 'collections' ? 'active' : ''}" ${active === 'collections' ? 'aria-current="page"' : ''}>Collections</a>
      <div class="nav-dropdown"><a data-link href="/joaillerie" class="nav-link ${active === 'joaillerie' ? 'active' : ''}">Joaillerie</a>
        <div class="dropdown-panel">${categories.map((c) => `<a data-link href="${hrefCategory(c.slug)}">${c.label}</a>`).join('')}</div>
      </div>
      <a data-link href="/la-maison" class="nav-link ${active === 'maison' ? 'active' : ''}">La Maison</a>
    </nav>
    <a data-link href="/" class="brand-mark" aria-label="Art Bijoux, accueil"><img src="/images/art-bijoux-logo.png" alt="Art Bijoux" /></a>
    <nav class="nav-right" aria-label="Liens rapides">
      <a data-link href="/sur-mesure" class="nav-link ${active === 'sur-mesure' ? 'active' : ''}" ${active === 'sur-mesure' ? 'aria-current="page"' : ''}>Sur-mesure</a>
      <a data-link href="/boutique" class="nav-link ${active === 'boutique' ? 'active' : ''}">Boutique</a>
      <a data-link href="/contact" class="nav-link ${active === 'contact' ? 'active' : ''}">Contact</a>
      ${languageSelector('language-desktop')}
      <button class="icon-button" data-action="search" aria-label="Rechercher">${icon('search')}</button>
      <a data-link href="/favoris" class="icon-button favorite-nav ${savedCount ? 'has-favorites' : ''}" aria-label="Favoris">${icon('heart')}<span class="favorite-count" aria-live="polite">${savedCount}</span></a>
    </nav>
    <div class="mobile-menu-backdrop" data-action="menu-backdrop" hidden></div>
    <section class="mobile-drawer" id="mobile-drawer" role="dialog" aria-modal="true" aria-label="Menu de navigation" aria-hidden="true" inert hidden>
      <div class="mobile-drawer-header"><a data-link href="/" class="mobile-drawer-logo" aria-label="Art Bijoux, accueil"><img src="/images/art-bijoux-logo.png" alt="Art Bijoux" /></a>${languageSelector('language-drawer')}<button class="mobile-drawer-close" type="button" data-action="menu-close" aria-label="Fermer le menu">${icon('close')}</button></div>
      <nav class="mobile-drawer-links" aria-label="Navigation mobile">
        ${[
          ['/', 'Accueil', 'home'], ['/collections', 'Collections', 'collections'], ['/joaillerie', 'Joaillerie', 'joaillerie'], ['/la-maison', 'La Maison', 'maison'], ['/sur-mesure', 'Sur-mesure', 'sur-mesure'], ['/boutique', 'Boutique', 'boutique'], ['/contact', 'Contact', 'contact']
        ].map(([url, label, key], index) => `<a data-link href="${url}" class="mobile-drawer-link ${active === key ? 'active' : ''}" style="--menu-row-index:${index}" ${active === key ? 'aria-current="page"' : ''}><span class="mobile-drawer-number">${String(index + 1).padStart(2, '0')}</span><span>${label}</span><span class="mobile-drawer-arrow" aria-hidden="true">↗</span></a>`).join('')}
      </nav>
      <a data-link class="mobile-drawer-cta" href="/joaillerie">Découvrir nos créations <span aria-hidden="true">→</span></a>
    </section>
  </header>`;
}

function footer() {
  return `<footer class="site-footer premium-footer">
    <div class="footer-brand">
      <a data-link href="/" class="footer-logo" aria-label="Art Bijoux, accueil"><img src="/images/art-bijoux-logo.png" alt="Art Bijoux" /></a>
      <p class="footer-tagline">Joaillerie à Casablanca depuis 1990.</p>
      <nav class="social-links" aria-label="Réseaux sociaux">
        <a href="https://www.instagram.com/" target="_blank" rel="noreferrer" aria-label="Instagram"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle class="social-icon-fill" cx="17.5" cy="6.7" r="1"/></svg></a>
        <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="social-icon-fill" d="M13.6 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V4c-.3 0-1.4-.1-2.6-.1-2.6 0-4.4 1.6-4.4 4.5V10H7v3h2.9v8z"/></svg></a>
        <a href="https://www.tiktok.com/" target="_blank" rel="noreferrer" aria-label="TikTok"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="social-icon-fill" d="M15.5 3h3.1c.2 1.8 1.2 3.1 3.1 3.8v3.1a9 9 0 0 1-3.1-1.1v5.7a6.2 6.2 0 1 1-6.2-6.2c.4 0 .8 0 1.2.1v3.3a3 3 0 1 0 1.9 2.8z"/></svg></a>
        <a href="https://www.youtube.com/" target="_blank" rel="noreferrer" aria-label="YouTube"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 7.2a2.9 2.9 0 0 0-2-2C18.2 4.7 12 4.7 12 4.7s-6.2 0-8 .5a2.9 2.9 0 0 0-2 2A30 30 0 0 0 1.5 12 30 30 0 0 0 2 16.8a2.9 2.9 0 0 0 2 2c1.8.5 8 .5 8 .5s6.2 0 8-.5a2.9 2.9 0 0 0 2-2 30 30 0 0 0 .5-4.8 30 30 0 0 0-.5-4.8Z"/><path class="social-icon-fill" d="m10 15.5 5.2-3.5L10 8.5z"/></svg></a>
      </nav>
    </div>
    <nav class="footer-group" aria-label="Découvrir"><h2>Découvrir</h2><a data-link href="/">Accueil</a><a data-link href="/collections">Collections</a><a data-link href="/joaillerie">Joaillerie</a><a data-link href="/la-maison">La Maison</a></nav>
    <nav class="footer-group" aria-label="À votre écoute"><h2>À votre écoute</h2><a data-link href="/sur-mesure">Sur-mesure</a><a data-link href="/boutique">Boutique</a><a data-link href="/contact">Contact</a><a data-link href="/confidentialite">Confidentialité</a></nav>
    <div class="footer-boutique"><h2>Notre boutique</h2><address>46 Rue Ibn Nafisse,<br/>Maârif, Casablanca</address><a class="footer-directions" href="https://www.google.com/maps/search/?api=1&amp;query=46%20Rue%20Ibn%20Nafisse%2C%20Ma%C3%A2rif%2C%20Casablanca" target="_blank" rel="noreferrer">Voir l’itinéraire <span aria-hidden="true">⟶</span></a></div>
    <div class="footer-legal"><span>© Art Bijoux — Tous droits réservés.</span></div>
  </footer>`;
}

function productCard(p, index = 0, options = {}) {
  const saved = readFavorites().includes(p.id);
  const image = options.image === 'velvet' ? p.velvetImage : p.whiteImage;
  const imageAlt = options.image === 'velvet' ? `${p.name} sur velours bleu nuit` : `${p.name} sur fond blanc`;
  const imageLink = `<a data-link href="${productUrl(p)}" class="product-image-link" aria-label="Découvrir ${escapeHtml(p.name)}">
      <img class="product-image" src="${image}" alt="${escapeHtml(imageAlt)}" loading="${options.eager ? 'eager' : 'lazy'}" />
    </a>`;
  const favorite = options.showFavorite === false ? '' : `<button type="button" class="product-heart ${saved ? 'is-saved' : ''}" data-action="favorite" data-id="${p.id}" aria-label="${saved ? 'Retirer des' : 'Ajouter aux'} favoris" aria-pressed="${saved}">${icon('heart')}</button>`;
  return `<article class="product-card ${options.catalog ? 'catalog-product-card' : ''}" data-product="${p.id}" style="--card-index:${index}">
    ${options.catalog ? `<div class="catalog-image-wrap">${imageLink}${favorite}</div>` : `${imageLink}${favorite}`}
    <a data-link class="product-meta" href="${productUrl(p)}"><span class="product-name">${escapeHtml(p.name)}</span>${options.showPrice === false ? '' : '<span class="product-price">Prix sur demande</span>'}</a>
  </article>`;
}

function heroBanner(image, title, subtitle = '', className = '') {
  return `<section class="page-hero ${className}" style="--hero-image:url('${image}')"><div class="page-hero-shade"></div><div class="page-hero-copy"><p class="eyebrow">Art Bijoux · Casablanca</p><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}<i class="gold-rule"></i></div></section>`;
}

function homePage() {
  const selected = ['parure-fil-dor','bague-halo-rectangulaire','bracelet-clou','bracelet-chaine-sculptee','bague-double-pavee','creoles-cannelees'].map(findProduct).filter(Boolean);
  const collectionProducts = ['bague-halo-rectangulaire','bracelet-clou','pendentif-medaille','creoles-cannelees','parure-fil-dor'].map(findProduct).filter(Boolean);
  return `${header('home', true)}<main>
    <section class="home-hero" style="--hero-image:url('/images/hero-home.png')">
      <div class="hero-wash"></div><div class="hero-copy"><p class="eyebrow">Joaillerie à Casablanca · Depuis 1990</p><h1>Le précieux,<br />autrement.</h1><a data-link class="button button-outline" href="/collections">Découvrir les collections</a></div>
      <a data-link class="hero-secondary" href="/joaillerie">La sélection Art Bijoux ${icon('arrow')}</a>
    </section>
    <section class="intro-section section-ivory"><div class="intro-copy"><p class="eyebrow dark">Art Bijoux <span class="eyebrow-line"></span></p><h2>Des pièces qui traversent le temps.</h2><p>Haute joaillerie, savoir-faire d’exception et beauté intemporelle. Des créations pensées pour aujourd’hui, imaginées pour toujours.</p><i class="gold-rule"></i></div><div class="intro-images"><a data-link href="/joaillerie"><img src="${selected[2]?.velvetImage}" alt="Bracelet Art Bijoux sur velours bleu" loading="lazy" /></a><a data-link href="/joaillerie"><img src="${selected[1]?.velvetImage}" alt="Bague Art Bijoux sur velours bleu" loading="lazy" /></a></div></section>
    <section class="home-collections section-navy"><div class="section-heading light"><p class="eyebrow">Nos collections</p><i class="gold-rule"></i></div><div class="collection-row">${collectionProducts.map((p) => `<a data-link class="collection-tile" href="${hrefCategory(p.category)}"><img src="${p.velvetImage}" alt="${escapeHtml(p.name)}" loading="lazy" /><span>${categories.find((c)=>c.slug===p.category)?.label || 'Parures'}</span><i class="gold-rule"></i></a>`).join('')}</div></section>
    <section class="selection-section section-ivory"><div class="section-heading dark"><p class="eyebrow">Sélection Art Bijoux</p><i class="gold-rule"></i><h2>Nos créations emblématiques.</h2></div><div class="carousel" id="home-carousel" data-carousel role="region" aria-roledescription="carrousel" aria-label="Nos créations emblématiques"><div class="carousel-window"><div class="carousel-track">${[...selected.slice(-3), ...selected, ...selected.slice(0,3)].map((p,i)=>productCard(p,i,{image:'velvet',showPrice:false,showFavorite:false,eager:true})).join('')}</div></div><div class="carousel-controls"><button class="icon-button" data-action="carousel-prev" aria-label="Créations précédentes">${icon('left')}</button><button class="carousel-pause" data-action="carousel-pause" aria-pressed="${carouselPaused}" aria-label="${carouselPaused?'Relancer':'Mettre en pause'} le carrousel">${carouselPaused?'Lecture':'Pause'}</button><button class="icon-button" data-action="carousel-next" aria-label="Créations suivantes">${icon('right')}</button></div></div><a data-link href="/joaillerie" class="button button-dark-outline">Voir toutes les créations</a></section>
    <section class="campaign-section" style="--hero-image:url('/images/campaign-rayonnement.png')"><div class="campaign-overlay"></div><div class="campaign-copy"><p class="eyebrow">Campagne</p><i class="gold-rule"></i><h2>L’art du<br />rayonnement.</h2><p>Une vision de la joaillerie où l’élégance révèle la personnalité, avec justesse et singularité.</p></div></section>
    <section class="heritage-section section-ivory"><div><h2>Depuis 1990.</h2><p>Une maison marocaine de haute joaillerie, portée par la passion du beau et l’attention au détail.</p></div><div class="heritage-store"><p class="eyebrow dark">Notre boutique</p><address>46 Rue Ibn Nafisse,<br />Maârif, Casablanca</address><a data-link href="/boutique" class="text-link">Découvrir la boutique ${icon('arrow')}</a></div></section>
  </main>${footer()}`;
}

function collectionsPage() {
  const lead = findProduct('bague-halo-rectangulaire');
  return `${header('collections',false,true)}${heroBanner('/images/hero-collections.png','Nos collections.','','collections-hero')}<main><section class="category-discovery section-ivory"><div class="section-heading dark"><p class="eyebrow">Collections</p><i class="gold-rule"></i><h2>Des créations pour<br />chaque instant.</h2></div><div class="category-grid">${categories.map((c) => { const p=findProduct(c.product); return `<a data-link class="category-card" href="${hrefCategory(c.slug)}"><img src="${p?.velvetImage}" alt="${c.label} Art Bijoux" loading="lazy" /><span>${c.label}</span><i class="gold-rule"></i></a>`; }).join('')}</div></section><section class="collections-cta" style="--hero-image:url('${lead?.velvetImage}')"><div><h2>Découvrez toutes nos créations</h2><a data-link class="button button-outline" href="/joaillerie">Voir tous les bijoux</a></div></section></main>${footer()}`;
}

function categoryBar(active) {
  return `<nav class="catalog-categories" aria-label="Catégories de bijoux"><a data-link class="${!active?'current':''}" href="/joaillerie">Tous les bijoux</a>${categories.map(c=>`<a data-link class="${active===c.slug?'current':''}" href="${hrefCategory(c.slug)}">${c.label}</a>`).join('')}</nav>`;
}

function catalogProducts(category = '') {
  const query=new URLSearchParams(location.search).get('q')||'';
  const normalize=value=>value.toLocaleLowerCase(window.AB_I18N.get()).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const normalizedQuery=normalize(query);
  const items = (category ? products.filter(p=>p.category===category) : products).filter(p=>!normalizedQuery||normalize(`${p.name} ${categories.find(c=>c.slug===p.category)?.label||''} ${window.AB_I18N.text(p.name)} ${window.AB_I18N.text(categories.find(c=>c.slug===p.category)?.label||'')}`).includes(normalizedQuery));
  const ordered = [...items];
  if(catalogSort==='az') ordered.sort((a,b)=>window.AB_I18N.text(a.name).localeCompare(window.AB_I18N.text(b.name),window.AB_I18N.get()));
  if(catalogSort==='za') ordered.sort((a,b)=>window.AB_I18N.text(b.name).localeCompare(window.AB_I18N.text(a.name),window.AB_I18N.get()));
  return ordered;
}

function updateCatalogInPlace(path = location.pathname) {
  const category=path==='/joaillerie'?'':path.split('/')[2]||'';
  const ordered=catalogProducts(category);
  const label=category?(categories.find(c=>c.slug===category)?.label||'Joaillerie'):'Joaillerie';
  const nav=document.querySelector('.catalog-categories');
  const grid=document.querySelector('.catalog-page .product-grid');
  const count=document.querySelector('.catalog-toolbar em');
  if(!nav||!grid||!count)return false;

  const scrollY=window.scrollY;
  const scrollLeft=nav.scrollLeft;
  for(const link of nav.querySelectorAll('a[data-link]')){
    const current=new URL(link.href,location.href).pathname===path;
    link.classList.toggle('current',current);
    if(current)link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  const breadcrumb=document.querySelector('.catalog-page .breadcrumbs');
  if(breadcrumb?.lastChild?.nodeType===Node.TEXT_NODE)breadcrumb.lastChild.textContent=label;
  count.textContent=creationCount(ordered.length);
  grid.innerHTML=ordered.map((p,i)=>productCard(p,i,{catalog:true})).join('');
  window.AB_I18N.apply(document.querySelector('.catalog-page'));
  document.title=window.AB_I18N.text('Joaillerie')+' — Art Bijoux';

  // Replacing the result cards can trigger browser scroll anchoring. Restore both
  // positions after layout, clamping only when a shorter result list limits the page.
  requestAnimationFrame(()=>{
    const maxScroll=Math.max(0,document.documentElement.scrollHeight-window.innerHeight);
    window.scrollTo({top:Math.min(scrollY,maxScroll),behavior:'instant'});
    nav.scrollLeft=scrollLeft;
  });
  return true;
}

function catalogPage(category = '') {
  const ordered=catalogProducts(category);
  const label = category ? (categories.find(c=>c.slug===category)?.label || 'Joaillerie') : 'Joaillerie';
  return `${header('joaillerie',false,true)}${heroBanner('/images/hero-joaillerie.png','La joaillerie.','Découvrez toutes nos créations.','catalog-hero')}<main class="catalog-page"><div class="catalog-shell"><p class="breadcrumbs"><a data-link href="/">Accueil</a><span>/</span>${label}</p>${categoryBar(category)}<div class="catalog-toolbar"><p><em>${ordered.length} création${ordered.length===1?'':'s'}</em></p><div class="toolbar-actions"><button class="filter-trigger" data-action="filter">${icon('filter')} Filtrer</button><label class="sort-control"><span>Trier par :</span><select aria-label="Trier les créations" data-sort><option value="newest" ${catalogSort==='newest'?'selected':''}>Nouveautés</option><option value="az" ${catalogSort==='az'?'selected':''}>Nom A à Z</option><option value="za" ${catalogSort==='za'?'selected':''}>Nom Z à A</option></select></label></div></div><div class="product-grid">${ordered.map((p,i)=>productCard(p,i,{catalog:true})).join('')}</div></div></main>${footer()}`;
}

function productPage(slug) {
  const p=findProduct(slug);
  if(!p) return notFoundPage();
  const related=products.filter(x=>x.category===p.category && x.id!==p.id).slice(0,4);
  return `${header('joaillerie')}<main class="product-detail"><p class="breadcrumbs"><a data-link href="/">Accueil</a><span>/</span><a data-link href="/joaillerie">Joaillerie</a><span>/</span>${escapeHtml(p.name)}</p><div class="detail-grid"><div class="detail-gallery"><img class="detail-main-image" src="${p.whiteImage}" alt="${escapeHtml(p.name)} — vue catalogue" fetchpriority="high" /><img class="detail-second-image" src="${p.velvetImage}" alt="${escapeHtml(p.name)} — présentation sur velours" loading="lazy" /></div><div class="detail-copy"><p class="eyebrow dark">${categories.find(c=>c.slug===p.category)?.label || 'Joaillerie'}</p><h1>${escapeHtml(p.name)}</h1><p class="detail-price">Prix sur demande</p><i class="gold-rule"></i><p>${escapeHtml(p.description)}</p><p class="detail-note">Les informations de matière, de dimensions et de disponibilité sont à confirmer auprès de la boutique.</p><a data-link href="/contact" class="button button-dark-outline">Demander des informations</a><button type="button" class="save-detail" data-action="favorite" data-id="${p.id}" aria-pressed="${readFavorites().includes(p.id)}">${icon('heart')} ${readFavorites().includes(p.id) ? 'Retirer des favoris' : 'Ajouter aux favoris'}</button><a data-link class="text-link" href="${hrefCategory(p.category)}">Voir la collection ${categories.find(c=>c.slug===p.category)?.label}</a></div></div>${related.length?`<section class="related-products"><div class="section-heading dark"><p class="eyebrow">À découvrir également</p><h2>Dans la même collection</h2></div><div class="product-grid">${related.map((x,i)=>productCard(x,i)).join('')}</div></section>`:''}</main>${footer()}`;
}

function simplePage(title, eyebrow, body, active = '', heroImage = '/images/hero-collections.png') {
  return `${header(active,false,true)}${heroBanner(heroImage,title,eyebrow,'simple-hero')}<main class="editorial-page section-ivory">${body}</main>${footer()}`;
}

function maisonPage(){
  return simplePage('La Maison.','Une maison marocaine à Casablanca.',`<section class="editorial-block"><p class="eyebrow dark">Depuis 1990</p><h2>Une certaine idée du précieux.</h2><p>Art Bijoux célèbre la joaillerie et les pièces qui accompagnent les moments importants. À Casablanca, la Maison accueille chaque visiteur avec une attention portée au détail et au choix de chaque création.</p></section><section class="editorial-image-block"><img src="/images/hero-collections.png" alt="Créations Art Bijoux sur velours bleu" loading="lazy"/><div><p class="eyebrow dark">Le savoir-faire</p><h2>La beauté dans le détail.</h2><p>Des lignes soignées, des matières lumineuses et une recherche d’équilibre inspirent l’univers Art Bijoux.</p><a data-link class="text-link" href="/collections">Découvrir les collections ${icon('arrow')}</a></div></section>`,'maison','/images/hero-maison.png');
}

function boutiquePage(){
  const map='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent('46 Rue Ibn Nafisse, Maârif, Casablanca');
  return simplePage('Notre boutique.','Casablanca · Maârif',`<section class="editorial-block store-block"><p class="eyebrow dark">Nous rendre visite</p><h2>Art Bijoux à Casablanca.</h2><address>46 Rue Ibn Nafisse,<br />Maârif, Casablanca</address><p>Nous vous accueillons en boutique pour découvrir les créations et obtenir des informations sur leur disponibilité.</p><a class="button button-dark-outline" href="${map}" target="_blank" rel="noreferrer">${icon('pin')} Itinéraire</a></section><div class="map-panel"><iframe title="Carte vers la boutique Art Bijoux à Casablanca" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent('46 Rue Ibn Nafisse, Maârif, Casablanca')}&output=embed"></iframe></div>`,'boutique','/images/hero-boutique.png');
}

function requestPage(){
  return simplePage('Le sur-mesure.','Une création pensée avec vous.',`<section class="editorial-block request-intro"><p class="eyebrow dark">Sur mesure</p><h2>Une pièce singulière.</h2><p>Partagez votre idée avec la Maison. Préparez votre demande ci-dessous, puis copiez-la pour la transmettre à Art Bijoux lors d’une visite en boutique.</p></section><form class="request-form" data-request-form><label>Votre nom<input name="name" autocomplete="name" required /></label><label>Votre adresse e-mail<input type="email" name="email" autocomplete="email" required /></label><label>Votre projet<textarea name="message" rows="5" required placeholder="Décrivez votre idée…"></textarea></label><button class="button button-dark-outline" type="submit">Préparer ma demande</button><p class="form-status" aria-live="polite"></p></form>`,'sur-mesure','/images/hero-sur-mesure.png');
}

function contactPage(){
  return simplePage('Contact.','La Maison Art Bijoux, Casablanca.',`<section class="editorial-block"><p class="eyebrow dark">Nous rencontrer</p><h2>Parlons de votre projet.</h2><address>46 Rue Ibn Nafisse,<br />Maârif, Casablanca</address><p>Pour toute question concernant une création, rendez-vous à la boutique Art Bijoux. Les informations de contact à distance ne sont pas publiées ici.</p><a data-link class="button button-dark-outline" href="/boutique">Voir la boutique</a></section>`,'contact','/images/hero-contact.png');
}

function favoritesPage(){
  const saved=readFavorites().map(findProduct).filter(Boolean);
  return `${header()}<main class="favorites-page"><div class="section-heading dark"><p class="eyebrow">Votre sélection</p><i class="gold-rule"></i><h1>Mes favoris.</h1></div>${saved.length?`<div class="product-grid">${saved.map((p,i)=>productCard(p,i)).join('')}</div>`:`<div class="empty-state"><p>Votre sélection est encore vide.</p><a data-link class="button button-dark-outline" href="/joaillerie">Découvrir les créations</a></div>`}</main>${footer()}`;
}

function notFoundPage(){return `${header()}<main class="not-found"><p class="eyebrow dark">404</p><h1>Cette page est introuvable.</h1><a data-link class="button button-dark-outline" href="/">Retour à l’accueil</a></main>${footer()}`;}

function pageForPath(path=location.pathname){
  if(path==='/') return homePage();
  if(path==='/collections') return collectionsPage();
  if(path==='/joaillerie') return catalogPage();
  if(path.startsWith('/joaillerie/')) return catalogPage(path.split('/')[2]);
  if(path.startsWith('/produit/')) return productPage(path.split('/')[2]);
  if(path==='/la-maison') return maisonPage();
  if(path==='/boutique') return boutiquePage();
  if(path==='/sur-mesure') return requestPage();
  if(path==='/contact') return contactPage();
  if(path==='/favoris') return favoritesPage();
  return notFoundPage();
}

function updateDocument(path){
  const name=path==='/'?'Accueil':path==='/collections'?'Collections':path.startsWith('/joaillerie')?'Joaillerie':path.startsWith('/produit/')?(findProduct(path.split('/')[2])?.name||'Création'):path==='/la-maison'?'La Maison':path==='/boutique'?'Boutique':path==='/favoris'?'Favoris':path==='/sur-mesure'?'Sur mesure':'Contact';
  document.title=`${window.AB_I18N.text(name)} — Art Bijoux`;
  const desc=document.querySelector('meta[name="description"]');
  if(desc) desc.content=window.AB_I18N.text(`${name} · Découvrez l’univers Art Bijoux, maison de joaillerie à Casablanca.`);
  window.scrollTo({top:0,behavior:'instant'});
}

function render({keepScroll=false}={}){
  cleanupCarousel();
  renderScrollPosition=window.scrollY;
  const path=location.pathname;
  app.innerHTML=pageForPath(path);
  window.AB_I18N.apply(app);
  updateDocument(path);
  updateOverlays();
  attachCarousel();
  if(keepScroll) requestAnimationFrame(()=>window.scrollTo({top:renderScrollPosition,behavior:'instant'}));
}

function cleanupCarousel(){
  clearInterval(carouselTimer);
  carouselTimer=undefined;
  carouselAbortController?.abort();
  carouselAbortController=null;
  carouselResizeObserver?.disconnect();
  carouselResizeObserver=null;
  carouselHoverPaused=false;
  carouselAnimating=false;
  carouselQueue=[];
}

function updateOverlays(){
  overlayRoot.innerHTML=`<div class="overlay-backdrop" data-action="close-overlays" hidden></div><section class="search-panel" role="dialog" aria-modal="true" aria-label="Recherche" hidden><div class="overlay-heading"><p class="eyebrow dark">Recherche</p><button class="icon-button" data-action="close-overlays" aria-label="Fermer">${icon('close')}</button></div><div class="search-input-wrap">${icon('search')}<input id="site-search" type="search" placeholder="Rechercher une création…" autocomplete="off" /></div><p class="search-results-label">Résultats</p><div class="search-results" id="search-results"></div><button class="button button-dark-outline search-all" data-action="search-all" hidden>Voir tous les résultats</button></section><aside class="filter-drawer" role="dialog" aria-modal="true" aria-label="Filtrer les créations" hidden><div class="overlay-heading"><p class="eyebrow dark">Filtrer</p><button class="icon-button" data-action="close-overlays" aria-label="Fermer">${icon('close')}</button></div><p class="filter-title">Catégories</p><div class="filter-options">${categories.map(c=>`<button data-action="filter-category" data-category="${c.slug}" class="filter-option ${selectedFilter===c.slug?'chosen':''}">${c.label}<span>${products.filter(p=>p.category===c.slug).length}</span></button>`).join('')}</div><button class="filter-reset" data-action="filter-reset">Réinitialiser les filtres</button><button class="button button-dark-outline filter-apply" data-action="filter-apply">Afficher les créations</button></aside>`;
  window.AB_I18N.apply(overlayRoot);
}

function openOverlay(kind){
  closeMobileMenu();
  const backdrop=overlayRoot.querySelector('.overlay-backdrop');
  const panel=overlayRoot.querySelector(kind==='search'?'.search-panel':'.filter-drawer');
  if(!document.body.classList.contains('overlay-open')){
    overlayScrollY=window.scrollY;
    document.body.style.setProperty('--overlay-scroll-offset',`-${overlayScrollY}px`);
    document.body.classList.add('overlay-open');
  }
  backdrop.hidden=false; panel.hidden=false;
  if(kind==='search'){
    const field=overlayRoot.querySelector('#site-search');
    if(field)field.placeholder=window.AB_I18N.text(window.matchMedia('(min-width: 901px)').matches?'Rechercher un bijou...':'Rechercher une création…');
    setTimeout(()=>field?.focus(),30);
  }
}
function closeOverlay(){
  const wasOpen=document.body.classList.contains('overlay-open');
  const menuIsClosing=document.querySelector('#mobile-drawer.is-closing');
  overlayRoot.querySelectorAll('.overlay-backdrop,.search-panel,.filter-drawer').forEach(el=>el.hidden=true);
  if(menuIsClosing)return;
  document.body.classList.remove('overlay-open');
  document.body.style.removeProperty('--overlay-scroll-offset');
  if(wasOpen)window.scrollTo({top:overlayScrollY,behavior:'instant'});
}

function openMobileMenu(){
  const drawer=document.querySelector('#mobile-drawer');
  const backdrop=document.querySelector('.mobile-menu-backdrop');
  const toggle=document.querySelector('.mobile-menu');
  if(!drawer||!backdrop)return;
  const reopening=drawer.classList.contains('is-closing')&&document.body.classList.contains('mobile-menu-closing');
  if(document.body.classList.contains('overlay-open')&&!reopening)closeOverlay();
  clearTimeout(mobileMenuCloseTimer);
  if(!document.body.classList.contains('mobile-menu-open')&&!reopening)mobileMenuScrollY=window.scrollY;
  document.body.style.setProperty('--overlay-scroll-offset',`-${mobileMenuScrollY}px`);
  document.body.classList.remove('mobile-menu-closing');
  document.body.classList.add('overlay-open','mobile-menu-open');
  drawer.hidden=false;drawer.inert=false;drawer.setAttribute('aria-hidden','false');
  backdrop.hidden=false;
  toggle?.setAttribute('aria-expanded','true');
  toggle?.setAttribute('aria-label',window.AB_I18N.text('Fermer le menu'));
  drawer.classList.remove('is-closing');backdrop.classList.remove('is-closing');
  requestAnimationFrame(()=>{drawer.classList.add('is-open');backdrop.classList.add('is-open');});
  requestAnimationFrame(()=>drawer.querySelector('.mobile-drawer-close')?.focus({preventScroll:true}));
}

function closeMobileMenu({restoreFocus=false}={}){
  const drawer=document.querySelector('#mobile-drawer');
  const backdrop=document.querySelector('.mobile-menu-backdrop');
  const toggle=document.querySelector('.mobile-menu');
  if(!drawer||!document.body.classList.contains('mobile-menu-open'))return;
  clearTimeout(mobileMenuCloseTimer);
  drawer.classList.remove('is-open');drawer.classList.add('is-closing');
  backdrop?.classList.remove('is-open');backdrop?.classList.add('is-closing');
  drawer.setAttribute('aria-hidden','true');drawer.inert=true;
  toggle?.setAttribute('aria-expanded','false');toggle?.setAttribute('aria-label',window.AB_I18N.text('Ouvrir le menu'));
  document.body.classList.add('mobile-menu-closing');
  document.body.classList.remove('mobile-menu-open');
  if(restoreFocus)toggle?.focus({preventScroll:true});
  const closeDelay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:280;
  mobileMenuCloseTimer=setTimeout(()=>{
    drawer.hidden=true;drawer.classList.remove('is-closing');
    if(backdrop){backdrop.hidden=true;backdrop.classList.remove('is-closing');}
    document.body.classList.remove('mobile-menu-closing','overlay-open');
    document.body.style.removeProperty('--overlay-scroll-offset');
    window.scrollTo({top:mobileMenuScrollY,behavior:'instant'});
  },closeDelay);
}

function updateFavoriteState(id, saved){
  document.querySelectorAll(`[data-action="favorite"][data-id="${CSS.escape(id)}"]`).forEach(button=>{
    const isDetail=button.classList.contains('save-detail');
    button.setAttribute('aria-pressed',String(saved));
    if(isDetail){
      button.classList.toggle('is-saved',saved);
      button.innerHTML=`${icon('heart')} ${window.AB_I18N.text(saved?'Retirer des favoris':'Ajouter aux favoris')}`;
    }else{
      button.classList.toggle('is-saved',saved);
      button.setAttribute('aria-label',window.AB_I18N.text(`${saved?'Retirer des':'Ajouter aux'} favoris`));
    }
  });
  const savedCount=readFavorites().length;
  document.querySelectorAll('.favorite-count').forEach(count=>{
    count.textContent=String(savedCount);
    count.closest('.favorite-nav')?.classList.toggle('has-favorites',savedCount>0);
  });
}

function attachCarousel(){
  cleanupCarousel();
  const root=document.querySelector('[data-carousel]');
  if(!root) return;
  carouselAbortController?.abort();
  carouselAbortController=new AbortController();
  const {signal}=carouselAbortController;
  carouselHoverPaused=false;
  const track=root.querySelector('.carousel-track');
  const cloneCount=3;
  const originalCount=track.children.length-cloneCount*2;
  carouselIndex=cloneCount;
  carouselAnimating=false;
  carouselQueue=[];
  const move=(animate=true)=>{
    if(!track.children[0]||originalCount<1) return;
    if(!animate) track.style.transition='none';
    const first=track.children[0];
    const gap=parseFloat(getComputedStyle(track).columnGap)||0;
    const step=first.getBoundingClientRect().width+gap;
    track.style.transform=`translate3d(${-carouselIndex*step}px,0,0)`;
    if(!animate){void track.offsetHeight;track.style.removeProperty('transition');}
  };
  const normalize=(nextIndex)=>{carouselIndex=nextIndex;move(false);};
  move(false);
  track.addEventListener('transitionend',(event)=>{
    if(event.target!==track||event.propertyName!=='transform')return;
    if(carouselIndex>=originalCount+cloneCount)normalize(carouselIndex-originalCount);
    else if(carouselIndex<cloneCount)normalize(carouselIndex+originalCount);
    carouselAnimating=false;
    if(carouselQueue.length)requestAnimationFrame(()=>nudge(carouselQueue.shift()));
  },{signal});
  const nudge=(delta)=>{
    if(carouselAnimating){carouselQueue.push(delta);return;}
    carouselIndex+=delta;
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      move(false);
      if(carouselIndex>=originalCount+cloneCount)normalize(carouselIndex-originalCount);
      else if(carouselIndex<cloneCount)normalize(carouselIndex+originalCount);
      if(carouselQueue.length)requestAnimationFrame(()=>nudge(carouselQueue.shift()));
      return;
    }
    carouselAnimating=true;
    move(true);
  };
  root.querySelector('[data-action="carousel-prev"]')?.addEventListener('click',()=>nudge(-1),{signal});
  root.querySelector('[data-action="carousel-next"]')?.addEventListener('click',()=>nudge(1),{signal});
  const pause=root.querySelector('[data-action="carousel-pause"]');
  const updatePauseLabel=()=>{if(pause){pause.textContent=window.AB_I18N.text(carouselPaused?'Lecture':'Pause');pause.setAttribute('aria-label',window.AB_I18N.text(carouselPaused?'Relancer le carrousel':'Mettre en pause le carrousel'));pause.setAttribute('aria-pressed',String(carouselPaused));}};
  pause?.addEventListener('click',()=>{carouselPaused=!carouselPaused;updatePauseLabel();},{signal});
  root.querySelectorAll('.product-image-link').forEach((image)=>{
    image.addEventListener('pointerenter',(event)=>{if(event.pointerType==='mouse')carouselHoverPaused=true;},{signal});
    image.addEventListener('pointerleave',(event)=>{if(event.pointerType==='mouse')carouselHoverPaused=false;},{signal});
  });
  let touchStartX=0;
  root.addEventListener('touchstart',(event)=>{touchStartX=event.changedTouches[0].clientX;},{passive:true,signal});
  root.addEventListener('touchend',(event)=>{const dx=event.changedTouches[0].clientX-touchStartX;if(Math.abs(dx)>38){event.preventDefault();nudge(dx<0?1:-1);}},{passive:false,signal});
  carouselResizeObserver?.disconnect();
  carouselResizeObserver=new ResizeObserver(()=>{
    const resumeQueue=carouselAnimating;
    carouselAnimating=false;
    if(carouselIndex>=originalCount+cloneCount)carouselIndex-=originalCount;
    else if(carouselIndex<cloneCount)carouselIndex+=originalCount;
    move(false);
    if(resumeQueue&&carouselQueue.length)requestAnimationFrame(()=>nudge(carouselQueue.shift()));
  });
  carouselResizeObserver.observe(root);
  carouselResizeObserver.observe(track.children[cloneCount]);
  carouselTimer=setInterval(()=>{if(!carouselPaused&&!carouselHoverPaused)nudge(1);},4000);
}

document.addEventListener('click',(event)=>{
  if(!event.target.closest('.language-control')) closeLanguageMenus();
  const link=event.target.closest('a[data-link]');
  if(link){event.preventDefault();const url=link.getAttribute('href');if(url){
    const destination=new URL(url,location.href);
    if(link.closest('.catalog-categories')&&destination.origin===location.origin&&/^\/joaillerie(?:\/[^/]+)?$/.test(destination.pathname)&&document.querySelector('.catalog-page')){
      if(destination.pathname!==location.pathname||destination.search!==location.search)history.pushState({},'',destination.pathname+destination.search);
      updateCatalogInPlace(destination.pathname);
    }else{
      history.pushState({},'',url);
      const selectingMobileRoute=Boolean(link.closest('#mobile-drawer'));
      closeMobileMenu();closeOverlay();
      if(selectingMobileRoute){
        clearTimeout(mobileNavigationTimer);
        const transitionDelay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:300;
        mobileNavigationTimer=setTimeout(()=>{mobileNavigationTimer=undefined;render();},transitionDelay);
      }else render();
    }
  }return;}
  const button=event.target.closest('[data-action]');
  if(!button)return;
  const action=button.dataset.action;
  if(action==='language-toggle'){
    const menu=button.parentElement.querySelector('.language-menu');
    if(!menu)return;
    if(!menu.hidden){closeLanguageMenus();return;}
    closeLanguageMenus();clearTimeout(languageCloseTimer);
    document.querySelectorAll('.language-menu').forEach(item=>{item.hidden=true;item.classList.remove('is-open');});
    menu.hidden=false;requestAnimationFrame(()=>menu.classList.add('is-open'));
    button.setAttribute('aria-expanded','true');return;
  }
  if(action==='language-select'){
    localStorage.setItem(window.AB_I18N.key,button.dataset.language);
    closeLanguageMenus();
    render({keepScroll:true});
    return;
  }
  if(action==='search'){openOverlay('search');return;}
  if(action==='search-all'){const value=overlayRoot.querySelector('#site-search')?.value.trim();if(value){history.pushState({},'',`/joaillerie?q=${encodeURIComponent(value)}`);closeOverlay();render();}return;}
  if(action==='filter'){selectedFilter='';openOverlay('filter');return;}
  if(action==='close-overlays'){closeOverlay();return;}
  if(action==='menu'){document.body.classList.contains('mobile-menu-open')?closeMobileMenu({restoreFocus:true}):openMobileMenu();return;}
  if(action==='menu-close'||action==='menu-backdrop'){closeMobileMenu({restoreFocus:true});return;}
  if(action==='favorite'){
    const set=new Set(readFavorites());const id=button.dataset.id;
    if(set.has(id))set.delete(id);else set.add(id);
    localStorage.setItem(favoriteKey,JSON.stringify([...set]));
    updateFavoriteState(id,set.has(id));
    if(location.pathname==='/favoris'&&!set.has(id)){
      button.closest('.product-card')?.remove();
      if(!document.querySelector('.favorites-page .product-card')){
        const heading=document.querySelector('.favorites-page .section-heading');
        heading?.insertAdjacentHTML('afterend','<div class="empty-state"><p>Votre sélection est encore vide.</p><a data-link class="button button-dark-outline" href="/joaillerie">Découvrir les créations</a></div>');
      }
    }
    return;
  }
  if(action==='filter-category'){selectedFilter=selectedFilter===button.dataset.category?'':button.dataset.category;updateOverlays();openOverlay('filter');return;}
  if(action==='filter-reset'){selectedFilter='';updateOverlays();openOverlay('filter');return;}
  if(action==='filter-apply'){const next=selectedFilter?hrefCategory(selectedFilter):'/joaillerie';history.pushState({},'',next);closeOverlay();render();return;}
});

document.addEventListener('change',(event)=>{
  if(event.target.matches('[data-sort]')){catalogSort=event.target.value;if(document.querySelector('.catalog-page'))updateCatalogInPlace();else render();}
});

document.addEventListener('input',(event)=>{
  if(event.target.id!=='site-search')return;
  searchQuery=event.target.value.trim();
  const normalize=(value)=>value.toLocaleLowerCase(window.AB_I18N.get()).normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const query=normalize(searchQuery);
  const box=overlayRoot.querySelector('#search-results');
  const found=query?products.filter(p=>normalize(`${p.name} ${categories.find(c=>c.slug===p.category)?.label||''} ${window.AB_I18N.text(p.name)} ${window.AB_I18N.text(categories.find(c=>c.slug===p.category)?.label||'')}`).includes(query)).slice(0,7):[];
  const showAll=overlayRoot.querySelector('.search-all');
  if(showAll)showAll.hidden=!query;
  const desktop=window.matchMedia('(min-width: 901px)').matches;
  box.innerHTML=query?(found.length?found.map(p=>`<a data-link class="search-result" href="${productUrl(p)}"><img src="${p.whiteImage}" alt=""/><span class="search-result-info"><span class="search-result-name">${escapeHtml(p.name)}</span><small>${categories.find(c=>c.slug===p.category)?.label||'Joaillerie'}</small>${desktop?'<small class="search-result-price">Prix sur demande</small>':''}</span><span class="result-chevron" aria-hidden="true">${icon('right')}</span></a>`).join(''):'<p class="no-results">Aucune création ne correspond à cette recherche. Essayez un autre terme.</p>'):'<p class="search-hint">Bagues, bracelets, pendentifs…</p>';
  window.AB_I18N.apply(box);
});

document.addEventListener('keydown',(event)=>{
  if(event.key==='Escape') closeLanguageMenus();
  if(event.key==='Escape'){
    if(document.body.classList.contains('mobile-menu-open'))closeMobileMenu({restoreFocus:true});
    else closeOverlay();
  }
  if(event.key==='Tab'&&document.body.classList.contains('mobile-menu-open')){
    const drawer=document.querySelector('#mobile-drawer');
    const items=[...drawer.querySelectorAll('a[href],button:not([disabled])')];
    const first=items[0],last=items[items.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
});
document.addEventListener('submit',async(event)=>{
  const form=event.target.closest('[data-request-form]');if(!form)return;
  event.preventDefault();const values=new FormData(form);
  const text=`${window.AB_I18N.text('Demande sur mesure — Art Bijoux')}\n${window.AB_I18N.text('Nom :')} ${values.get('name')}\n${window.AB_I18N.text('E-mail :')} ${values.get('email')}\n${window.AB_I18N.text('Projet :')} ${values.get('message')}`;
  try{await navigator.clipboard.writeText(text);form.querySelector('.form-status').textContent=window.AB_I18N.text('Votre demande a été copiée. Vous pourrez la transmettre à la boutique lors de votre visite.');}
  catch{form.querySelector('.form-status').textContent=window.AB_I18N.text('Votre demande est prête. Vous pourrez la transmettre à la boutique lors de votre visite.');}
});

window.addEventListener('popstate',()=>{
  clearTimeout(mobileNavigationTimer);
  if(document.querySelector('.catalog-page')&&/^\/joaillerie(?:\/[^/]+)?$/.test(location.pathname))updateCatalogInPlace();
  else render();
});
render();
