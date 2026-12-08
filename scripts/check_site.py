from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
import json
import re
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / '.vitepress/dist'
ORIGIN = 'https://kakobuyspreadsheet-archive.com'
REMOVED_ROUTES = {'/archive', '/status'}
REMOVED_PAGE_COPY = [
    'Kakobuy Spreadsheet Archive — Browse Source Dossiers',
    'Source Check Status | Kakobuy Spreadsheet Archive',
    'Source accessions',
    'Source check status',
    'The source accessions',
    'Search the record, not just the product name.',
    'Browse by the kind of evidence',
    'Read a result in context',
    'What has actually been checked?',
    'These totals are computed from the published accession records, not from the size of anyone else’s catalog.',
    'The dated checks concern readable source pages.',
    'Product-link availability has not been sampled, and no whole-inventory success rate is claimed.',
    'Interpret the date as an observation',
    'A check date records when the cited material was read.',
    'It is not a guarantee that the page is unchanged today, a promise of daily maintenance or the last time the original publisher updated its inventory.',
    'Open the dossier’s Audit Scope for the pages and exclusions behind that particular record.',
    'A future report of a changed destination does not silently alter these counters.',
    'It needs evidence and a dated local record update.',
    # The pre-existing /submit-source heading is shared, not migrated status-page content.
    'A temporary access block should be described as such, not automatically reported as a permanently dead resource.',
    'MEASUREMENT BOUNDARY',
    'A readable source is not a verified inventory.',
    'No automated or continuous monitoring runs here.',
    'availability rate: not measured',
]
REMOVED_STATUS_CLASSES = [
    'status-board', 'status-detailed', 'stats-strip', 'status-caption',
    'scope-notice', 'audit-ledger', 'status-legend',
]
VOID = {'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'}


class Node:
    def __init__(self, tag='', attrs=(), parent=None):
        self.tag, self.attrs, self.parent, self.children = tag, dict(attrs), parent, []

    def all(self, tag=None):
        result = []
        for child in self.children:
            if isinstance(child, Node):
                if tag is None or child.tag == tag:
                    result.append(child)
                result.extend(child.all(tag))
        return result

    def text(self):
        # Parsed content includes CSS-hidden labels/panels; this is not rendered visibility.
        return ' '.join(' '.join(c.text() if isinstance(c, Node) else c for c in self.children).split())

    def has_class(self, name):
        return name in self.attrs.get('class', '').split()


class Document(HTMLParser):
    def __init__(self, source):
        super().__init__(convert_charrefs=True)
        self.root = Node()
        self.current = self.root
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        node = Node(tag, attrs, self.current)
        self.current.children.append(node)
        if tag not in VOID:
            self.current = node

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        node = self.current
        while node.parent:
            if node.tag == tag:
                self.current = node.parent
                return
            node = node.parent

    def handle_data(self, data):
        self.current.children.append(data)


def page_file(route):
    return DIST / ('index.html' if route == '/' else route[1:] + '.html')


def meta(doc, name, attr='name'):
    entries = [n.attrs.get('content', '') for n in doc.all('meta') if n.attrs.get(attr) == name]
    assert len(entries) == 1, (name, entries)
    return entries[0]


def by_class(doc, cls):
    return [node for node in doc.all() if node.has_class(cls)]


def navigation_label(node):
    return re.sub(r'\s*[⌄↗](?:\s*\(external, new tab\))?\s*$', '', node.text())


def check_navigation_data(model):
    assert model['browseLinks'] == [
        {'label': 'Master sheets', 'href': '/types/master-sheets'},
        {'label': 'Category indexes', 'href': '/types/category-indexes'},
        {'label': 'Batch logs', 'href': '/types/batch-logs'},
        {'label': 'Community curations', 'href': '/types/community-curations'},
    ]
    assert model['helpLinks'] == [
        {'label': 'Methodology', 'href': '/methodology'},
        {'label': 'Changelog', 'href': '/changelog'},
        {'label': 'Submit a source', 'href': '/submit-source'},
    ]
    categories = model['footerCategories']
    assert len(categories) == len({item['value'] for item in categories}) == 10
    assert model['productRel'] == 'nofollow sponsored noopener noreferrer'
    assert model['communityRel'] == 'noopener noreferrer'
    expected = [
        {'key': 'categories', 'label': 'Explore categories', 'shortLabel': 'Categories', 'links': [
            {'label': item['label'], 'href': model['headerCategoryLinks'][item['value']],
             'target': '_blank', 'rel': model['productRel']}
            for item in categories
        ]},
        {'key': 'archive', 'label': 'Browse the archive', 'shortLabel': 'Archive', 'links': model['browseLinks']},
        {'key': 'help', 'label': 'Help & contribute', 'shortLabel': 'Help', 'links': model['helpLinks'] + [
            {'label': 'Submit a source / report a dead link', 'href': model['discord'],
             'target': '_blank', 'rel': model['communityRel']},
        ]},
    ]
    assert model['headerMenuGroups'] == expected
    for item, link in zip(categories, expected[0]['links']):
        parsed = urlsplit(link['href'])
        assert parsed.scheme == 'https' and parsed.netloc == 'productsite-8wf.pages.dev' and parsed.path == '/'
        assert not parsed.fragment
        assert parse_qs(parsed.query, keep_blank_values=True) == {
            'view': ['styles'], 'platform': ['kakobuy'], 'category': [item['value']],
            'utm_source': ['kakobuy_archive'], 'utm_medium': ['referral'],
            'utm_campaign': ['nav_category'],
        }


def check_navigation_links(container, expected, location):
    anchors = container.all('a')
    assert len(anchors) == len(expected), (location, 'Navigation link count')
    for anchor, item in zip(anchors, expected):
        assert navigation_label(anchor) == item['label'], (location, anchor.text(), item['label'])
        assert anchor.attrs.get('href') == item['href'], (location, item['label'], 'href')
        assert anchor.attrs.get('target') == item.get('target'), (location, item['label'], 'target')
        assert set(anchor.attrs.get('rel', '').split()) == set(item.get('rel', '').split()), (location, item['label'], 'rel')
        assert not is_removed_route(anchor.attrs['href']), (location, 'Removed navigation route')
    return anchors


def check_header_navigation(doc, model, location):
    headers = by_class(doc, 'site-header')
    assert len(headers) == 1 and headers[0].tag == 'header', (location, 'Site header')
    inner = by_class(headers[0], 'header-inner')
    assert len(inner) == 1
    navigation = by_class(doc, 'primary-navigation')
    assert len(navigation) == 1, (location, 'Primary navigation')
    navigation = navigation[0]
    assert navigation.tag == 'nav' and navigation.attrs.get('id') == 'primary-navigation'
    assert navigation.attrs.get('aria-label') == 'Primary navigation'
    assert navigation.parent is inner[0], (location, 'Outer navigation stays in the header flow')
    for node in [headers[0], inner[0], navigation]:
        assert 'hidden' not in node.attrs and node.attrs.get('aria-hidden') != 'true'
        assert not re.search(r'(?:^|;)\s*display\s*:\s*none\b', node.attrs.get('style', ''))
        assert not node.has_class('is-open'), (location, 'No outer drawer state')
    assert not by_class(doc, 'menu-toggle'), (location, 'No outer Menu/Close toggle')
    wordmarks = by_class(headers[0], 'site-wordmark')
    catalogs = by_class(doc, 'header-catalog')
    assert len(wordmarks) == len(catalogs) == 1
    assert wordmarks[0].parent is catalogs[0].parent is inner[0]
    assert catalogs[0].tag == 'a' and not by_class(navigation, 'header-catalog')
    assert [node for node in inner[0].children if isinstance(node, Node)] == [wordmarks[0], navigation, catalogs[0]], (location, 'Wordmark, navigation and sibling catalog CTA')
    assert 'Open catalog' in catalogs[0].text()
    assert parse_qs(urlsplit(catalogs[0].attrs['href']).query).get('utm_campaign') == ['nav']
    menus = by_class(navigation, 'header-menu-groups')
    assert len(menus) == 1, (location, 'Header menu container')
    assert menus[0].parent is navigation
    assert [node for node in navigation.children if isinstance(node, Node)] == menus
    groups = by_class(menus[0], 'header-menu-group')
    assert len(groups) == len(model['headerMenuGroups']) == 3, (location, 'Header menu groups')
    assert all(group.parent is menus[0] for group in groups), (location, 'Three root groups')
    assert len(by_class(doc, 'header-menu-trigger')) == len(by_class(doc, 'header-menu-panel')) == 3
    assert headers[0].all('button') == by_class(headers[0], 'header-menu-trigger')
    footer = doc.all('footer')
    assert len(footer) == 1
    for group, expected in zip(groups, model['headerMenuGroups']):
        key = expected['key']
        triggers = by_class(group, 'header-menu-trigger')
        panels = by_class(group, 'header-menu-panel')
        assert len(triggers) == len(panels) == 1, (location, key, 'Trigger/panel pairing')
        trigger, panel = triggers[0], panels[0]
        assert trigger.tag == 'button' and trigger.attrs.get('type') == 'button'
        assert trigger.attrs.get('aria-label') == expected['label'], (location, key, 'Full accessible label')
        full_labels = by_class(trigger, 'header-menu-label-full')
        short_labels = by_class(trigger, 'header-menu-label-short')
        chevrons = by_class(trigger, 'header-menu-chevron')
        assert len(full_labels) == len(short_labels) == len(chevrons) == 1
        assert full_labels[0].tag == short_labels[0].tag == chevrons[0].tag == 'span'
        assert full_labels[0].text() == expected['label'], (location, key, 'Wide label')
        assert short_labels[0].text() == expected['shortLabel'], (location, key, 'Phone label')
        assert short_labels[0].attrs.get('aria-hidden') == 'true'
        assert chevrons[0].text() == '⌄' and chevrons[0].attrs.get('aria-hidden') == 'true'
        assert trigger.attrs.get('id') == 'header-trigger-' + key
        assert trigger.attrs.get('aria-controls') == panel.attrs.get('id') == 'header-panel-' + key
        assert panel.attrs.get('aria-labelledby') == trigger.attrs['id']
        assert trigger.attrs.get('aria-expanded') == 'false', (location, key, 'Initially collapsed')
        assert 'hidden' in panel.attrs, (location, key, 'Initially hidden panel')
        assert re.search(r'(?:^|;)\s*display\s*:\s*none\s*(?:;|$)', panel.attrs.get('style', '')), (location, key, 'Initial v-show state')
        assert len(panel.all('ul')) == 1 and len(panel.all('li')) == len(expected['links'])
        anchors = check_navigation_links(panel, expected['links'], (location, key, 'header'))
        assert all(anchor.parent.tag == 'li' and anchor.parent.parent.tag == 'ul' for anchor in anchors)
        footer_key = 'browse' if key == 'archive' else key
        footer_groups = [node for node in footer[0].all('nav')
                         if node.attrs.get('aria-labelledby') == 'archive-footer-' + footer_key]
        assert len(footer_groups) == 1, (location, key, 'Matching footer group')
        footer_expected = expected['links']
        if key == 'categories':
            footer_expected = [{**link, 'href': model['footerCategoryLinks'][item['value']]}
                               for item, link in zip(model['footerCategories'], expected['links'])]
        footer_anchors = check_navigation_links(footer_groups[0], footer_expected, (location, key, 'footer'))
        assert len(footer_groups[0].all('h2')) == 1
        assert footer_groups[0].all('h2')[0].text() == expected['label']
        if key == 'categories':
            for header_anchor, footer_anchor in zip(anchors, footer_anchors):
                header_query = parse_qs(urlsplit(header_anchor.attrs['href']).query, keep_blank_values=True)
                footer_query = parse_qs(urlsplit(footer_anchor.attrs['href']).query, keep_blank_values=True)
                assert header_query.pop('utm_campaign') == ['nav_category']
                assert footer_query.pop('utm_campaign') == ['footer_category']
                assert header_query == footer_query, (location, 'Header/footer category filter parity')


def css_rules(source, media=()):
    """Read flat rule declarations and media ancestry, not browser-computed CSS."""
    source = re.sub(r'/\*.*?\*/', '', source, flags=re.S)
    cursor = 0
    while (opening := source.find('{', cursor)) != -1:
        selector = source[cursor:opening].rsplit(';', 1)[-1].strip()
        closing, depth = opening + 1, 1
        while closing < len(source) and depth:
            depth += (source[closing] == '{') - (source[closing] == '}')
            closing += 1
        assert depth == 0, 'Unbalanced stylesheet block'
        body = source[opening + 1:closing - 1]
        if selector.startswith('@media'):
            yield from css_rules(body, media + (selector,))
        elif not selector.startswith('@'):
            declarations = dict(part.strip().split(':', 1) for part in body.split(';') if ':' in part)
            declarations = {key.strip(): re.sub(r'\s+', ' ', value.strip()) for key, value in declarations.items()}
            yield media, [item.strip() for item in selector.split(',')], declarations
        cursor = closing


def check_header_sources(layout_source):
    navigation_source = (ROOT / '.vitepress/theme/HeaderNavigation.vue').read_text()
    custom_css = (ROOT / '.vitepress/theme/custom.css').read_text()
    navigation_css = (ROOT / '.vitepress/theme/navigation.css').read_text()
    for obsolete in ['menuOpen', 'mobileOpen', 'menu-toggle', 'is-open']:
        assert obsolete not in layout_source + navigation_source + custom_css + navigation_css, ('Deprecated outer menu state/rules', obsolete)
    component = re.findall(r'<HeaderNavigation\b([^>]*)\s*/>', layout_source)
    assert len(component) == 1
    assert component[0].strip() == ':current-path="route.path"', 'HeaderNavigation receives only the current route'
    assert re.search(r'watch\(\s*\(\)\s*=>\s*props\.currentPath\b', navigation_source), 'Keep route-change close behavior'
    assert re.search(r':aria-label\s*=\s*"group\.label"', navigation_source)
    assert '@import "./navigation.css";' in custom_css
    rules = list(css_rules(navigation_css + '\n' + custom_css))

    def declarations(selector, max_width=None):
        result = {}
        for media, selectors, values in rules:
            expected_media = () if max_width is None else (f'@media (max-width: {max_width}px)',)
            if media == expected_media and any(item in {selector, '.site-header ' + selector} for item in selectors):
                result.update(values)
        return result

    def require(selector, expected, max_width=None):
        actual = declarations(selector, max_width)
        for key, value in expected.items():
            assert actual.get(key) == value, ('Header CSS source', max_width, selector, key, actual.get(key), value)

    # Source contracts supplement, but do not replace, the parent's viewport screenshots.
    for media, selectors, values in rules:
        for selector in selectors:
            if selector.removeprefix('.site-header ') in {'.primary-navigation', '.header-menu-groups'}:
                assert values.get('display') != 'none', ('Always-visible root navigation', media, selector)
                assert values.get('flex-direction') not in {'column', 'column-reverse'}, ('Horizontal root groups', media, selector)
            if selector.removeprefix('.site-header ') == '.primary-navigation':
                assert values.get('position') not in {'absolute', 'fixed'}, ('No outer navigation drawer', media)
    require('.header-inner', {'display': 'grid', 'grid-template-columns': 'auto minmax(0, 1fr) auto'})
    require('.primary-navigation', {'display': 'flex'})
    require('.header-menu-groups', {'display': 'flex'})
    require('.header-menu-panel', {'position': 'absolute'})
    require('.header-menu-label-short', {'display': 'none'})
    assert declarations('.header-menu-label-full').get('display') != 'none', 'Full labels remain visible on wide screens'
    require('.header-inner', {'grid-template-columns': 'minmax(0, 1fr) auto'}, 1050)
    require('.primary-navigation', {'grid-column': '1 / -1', 'grid-row': '2', 'width': '100%'}, 1050)
    require('.header-catalog', {'grid-column': '2', 'grid-row': '1'}, 1050)
    require('.header-menu-groups', {'width': '100%', 'justify-content': 'space-between'}, 1050)
    require('.header-menu-groups', {'display': 'grid', 'position': 'relative', 'grid-template-columns': 'repeat(3, minmax(0, 1fr))'}, 600)
    require('.header-menu-group', {'position': 'static'}, 600)
    require('.header-menu-trigger', {'width': '100%'}, 600)
    require('.header-menu-label-full', {'display': 'none'}, 600)
    require('.header-menu-label-short', {'display': 'inline'}, 600)
    require('.header-menu-group .header-menu-panel', {'top': 'calc(100% + 8px)', 'left': '0', 'right': '0', 'width': '100%', 'max-width': '100%'}, 600)


def is_removed_route(value):
    parsed = urlsplit(value)
    if parsed.netloc and parsed.netloc != urlsplit(ORIGIN).netloc:
        return False
    path = '/' + unquote(parsed.path).lstrip('/').rstrip('/')
    if path.endswith('.html'):
        path = path[:-5]
    return path in REMOVED_ROUTES


def check_removed_content(doc, location):
    content = doc.text().casefold()
    for copy in REMOVED_PAGE_COPY:
        assert copy.casefold() not in content, (location, 'Removed page copy', copy)
    for name in REMOVED_STATUS_CLASSES:
        assert not by_class(doc, name), (location, 'Removed status layout', name)
    for node in doc.all():
        for attr in ['href', 'action']:
            if node.attrs.get(attr):
                assert not is_removed_route(node.attrs[attr]), (location, 'Removed route reference', node.attrs[attr])


def check_home_catalog(doc, model):
    categories = model['catalogCategories']
    assert len(categories) == len({item['key'] for item in categories}) == 8
    sections = by_class(doc, 'category-section')
    assert len(sections) == 1 and sections[0].attrs.get('id') == 'categories'
    cards = by_class(sections[0], 'category-card')
    assert len(cards) == len(by_class(doc, 'category-card')) == len(categories)
    assert len(sections[0].all('img')) == len(categories)
    for card, item in zip(cards, categories):
        for field in ['key', 'label', 'category', 'image', 'alt', 'note']:
            assert isinstance(item[field], str) and item[field].strip(), (item['key'], field)
        assert card.tag == 'a'
        assert card.attrs.get('href') == model['categoryLinks'][item['key']]
        parsed = urlsplit(card.attrs['href'])
        assert parsed.scheme == 'https' and parsed.netloc == 'productsite-8wf.pages.dev' and parsed.path == '/'
        assert not parsed.fragment
        assert parse_qs(parsed.query, keep_blank_values=True) == {
            'view': ['styles'], 'platform': ['kakobuy'], 'category': [item['category']],
            'utm_source': ['kakobuy_archive'], 'utm_medium': ['referral'],
            'utm_campaign': ['category_' + item['key']],
        }
        assert card.attrs.get('target') == '_blank'
        assert set(card.attrs.get('rel', '').split()) == {'nofollow', 'sponsored', 'noopener', 'noreferrer'}
        titles = by_class(card, 'category-title')
        notes = by_class(card, 'category-note')
        assert len(titles) == len(notes) == 1
        assert titles[0].text() == item['label'] and notes[0].text() == item['note']
        assert 'Open catalog' in card.text() and '(new tab)' in card.text()
        images = card.all('img')
        assert len(images) == 1
        image = images[0]
        assert image.attrs.get('src') == item['image'] == '/images/categories/' + item['key'] + '.webp'
        assert image.attrs.get('alt') == item['alt'] and item['alt'].strip()
        assert 'original unbranded editorial illustration' in item['alt'].lower()
        assert 'not an actual product or qc photo' in item['alt'].lower()
        assert image.attrs.get('width') == image.attrs.get('height') == '512'
        assert image.attrs.get('loading') == 'lazy' and image.attrs.get('decoding') == 'async'
        image_file = DIST / item['image'].lstrip('/')
        assert image_file.is_file() and image_file.stat().st_size > 0, item['image']
    disclosure = sections[0].text()
    assert 'EXTERNAL CATALOG / NOT ARCHIVE FILTERS' in disclosure
    assert 'editorial illustrations represent categories, not photographed products' in disclosure
    assert 'quality-control (QC) photos, or stock' in disclosure
    assert "External catalog links are separate from the archive's source records" in disclosure
    category_heading = by_class(sections[0], 'category-heading')
    assert len(category_heading) == 1
    assert category_heading[0].all('p')[-1].text().endswith('Compare the original link and your own order QC before committing.')
    assert 'Inspect source context in the archive' not in disclosure

    summaries = by_class(doc, 'summary-board')
    assert len(summaries) == 1
    summary_cards = by_class(summaries[0], 'summary-card')
    assert len(summary_cards) == len(by_class(doc, 'summary-card')) == 3
    expected = [
        ('div', None, str(model['stats']['total']), 'Source dossiers'),
        ('a', '#categories', str(len(categories)), 'Category shortcuts'),
        ('div', None, model['lastCheckLabel'], 'Last source check'),
    ]
    for card, (tag, href, value, label) in zip(summary_cards, expected):
        assert card.tag == tag and card.attrs.get('href') == href
        if href is None:
            assert 'href' not in card.attrs and not card.all('a')
        values, labels = by_class(card, 'summary-value'), by_class(card, 'summary-label')
        assert len(values) == len(labels) == 1
        assert values[0].text() == value and labels[0].text() == label

    removed_ids = {'accessions', 'accessions-title', 'editorial-title', 'recent-title'}
    assert not [node for node in doc.all() if node.attrs.get('id') in removed_ids]
    for name in ['accessions-section', 'archive-finder', 'type-index', 'editorial-section',
                 'editorial-panel', 'recent-section', 'revision-log', 'revision-entry', 'revision-evidence']:
        assert not by_class(doc, name), ('Removed homepage class', name)
    removed_copy = [
        'THE SOURCE LIBRARY',
        'Less guesswork about the source.',
        'Search local source records by ID, publisher or keyword. These are resource dossiers—not product search results.',
        'SEARCH THE ACCESSIONS',
        'BROWSE SOURCE FORMATS',
        'WHAT MAKES THIS AN ARCHIVE?',
        'The notes matter as much as the link.',
        'A resource may call itself a spreadsheet while actually being a catalog or a page of category links. We record the format we could inspect, the source we read and the questions still open.',
        f"The current collection contains {len(model['records'])} dossiers. Direct master sheets, batch logs and original community curations remain coverage gaps—not invitations to invent a record.",
        'Why this index exists',
        'IN EVERY SOURCE DOSSIER',
        'Provenance',
        'Where the resource came from.',
        'Inclusion Rationale',
        'Why it belongs in this collection.',
        'Audit Scope',
        'What was—and was not—checked.',
        'Curator Note',
        'How to read it without overreaching.',
        'Read a complete source dossier',
        'ACTUAL ACCESSION NOTES',
        'What was added, and why.',
        'All revision notes',
        'Inspect record evidence',
        'These are first local accessions. No earlier source versions, product migrations or continuous monitoring are implied.',
    ]
    for record in model['records']:
        removed_copy.extend([record['title'], record['summary']])
        for revision in record['revisions']:
            removed_copy.extend([revision['title'], revision['note']])
    # Inspect all parsed content, including hidden nodes: the modules must be removed, not concealed.
    for copy in removed_copy:
        assert copy not in doc.text(), ('Removed homepage copy', copy)
    assert not by_class(doc, 'record-row') and not doc.all('input') and not doc.all('select')

    heroes = by_class(doc, 'hero')
    assert len(heroes) == 1
    source_links = [anchor for anchor in heroes[0].all('a') if anchor.text().startswith('Explore source records')]
    assert not source_links and 'Explore source records' not in doc.text()
    assert len(heroes[0].all('a')) == 1
    assert 'Browse Kakobuy catalog' in heroes[0].all('a')[0].text()
    assert not [anchor for anchor in doc.all('a') if anchor.attrs.get('href') == '#accessions']
    reading = by_class(doc, 'reading-section')
    assert len(reading) == 1
    reading_cards = by_class(reading[0], 'reading-card')
    assert len(reading_cards) == len(by_class(doc, 'reading-card')) == 3
    assert [card.all('h3')[0].text() for card in reading_cards] == [
        'Keep the original product link', 'Read QC in the right context', 'Plan for both payment stages',
    ]
    scope = by_class(doc, 'scope-banner')
    assert len(scope) == 1 and 'A checked source is not a checked inventory.' in scope[0].text()
    assert model['lastCheckLabel'] in scope[0].text()
    assert str(model['stats']['sampled']) + ' product links sampled.' in scope[0].text()
    scope_links = scope[0].all('a')
    assert len(scope_links) == 1 and scope_links[0].attrs.get('href') == '/methodology'
    assert scope_links[0].text() == 'See check scope →'
    community = by_class(doc, 'community-section')
    assert len(community) == 1 and 'Have a source we should read?' in community[0].text()
    assert 'Submit a source / report a dead link' in community[0].text()
    assert len([anchor for anchor in community[0].all('a') if anchor.attrs.get('href') == '/submit-source']) == 1
    assert len(by_class(doc, 'faq-section')) == 1


def check_type_finder(doc, model, kind):
    finders = by_class(doc, 'archive-finder')
    assert len(finders) == 1
    finder = finders[0]
    expected_records = [record for record in model['records'] if record['type'] == kind['key']]
    rows = by_class(finder, 'record-row')
    assert len(rows) == len(expected_records), (kind['key'], 'Type finder must retain its original scope')
    if kind['slug'] == 'catalog-viewers':
        assert len(rows) == 3
    assert len(finder.all('input')) == 1 and finder.all('input')[0].attrs.get('type') == 'search'
    selects = finder.all('select')
    assert len(selects) == 2
    assert [option.attrs.get('value') for option in selects[0].all('option')] == ['all'] + [kind['key'] for kind in model['types']]
    assert [option.attrs.get('value') for option in selects[1].all('option')] == ['all'] + [status['key'] for status in model['statuses']]
    assert any('Reset filters' in button.text() for button in finder.all('button'))
    for row, record in zip(rows, expected_records):
        assert len([anchor for anchor in row.all('a') if anchor.attrs.get('href') == '/records/' + record['slug'] and anchor.text() == record['id']]) == 1
        assert record['title'] in row.text() and record['summary'] in row.text()
        assert record['publisher'] in row.text()
        assert str(record['productLinksTested']) + ' product links sampled' in row.text()


def main():
    assert DIST.is_dir(), 'Run pnpm run build first'
    for name in ['archive', 'status']:
        assert not (ROOT / (name + '.md')).exists(), (name, 'Removed source page remains')
        assert not (DIST / (name + '.html')).exists(), (name, 'Removed built page remains')
        assert not (DIST / name).exists(), (name, 'Removed route directory remains')
    board_source = (ROOT / '.vitepress/theme/StatusBoard.vue').read_text()
    assert 'defineProps' not in board_source, 'StatusBoard must not retain summary/detailed props'
    for name in REMOVED_STATUS_CLASSES:
        assert name not in board_source, ('Removed StatusBoard layout', name)
    home_source = (ROOT / '.vitepress/theme/HomePage.vue').read_text()
    assert re.search(r'<StatusBoard\s*/>', home_source), 'Home must use the unqualified three-card StatusBoard'
    layout_source = (ROOT / '.vitepress/theme/Layout.vue').read_text()
    check_header_sources(layout_source)
    normal_error_match = re.search(r'<div v-if="page\.isNotFound"[^>]*>(.*?)</div>', layout_source, re.S)
    assert normal_error_match, 'Normal client-rendered 404 view must remain'
    normal_error = Document(normal_error_match.group(1)).root
    assert [(anchor.attrs.get('href'), anchor.text()) for anchor in normal_error.all('a')] == [('/', 'Return to the homepage →')]
    check_removed_content(normal_error, 'Normal client-rendered 404')
    routes = [entry['path'] for entry in json.loads((DIST / 'manus-routes.json').read_text())['routes']]
    source_manifest = json.loads((ROOT / 'public/manus-routes.json').read_text())
    assert source_manifest == json.loads((DIST / 'manus-routes.json').read_text())
    assert not REMOVED_ROUTES.intersection(routes)
    model = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import {records,types,statuses,faq,footerCategories,discord} from './.vitepress/theme/site-data.js';
        import {catalogCategories} from './.vitepress/theme/catalog-data.js';
        import {catalog,archiveStats,dateLabel,productRel,communityRel} from './.vitepress/theme/logic.mjs';
        import {browseLinks,helpLinks,headerMenuGroups} from './.vitepress/theme/navigation-data.js';
        const stats = archiveStats(records);
        const categoryLinks = Object.fromEntries(catalogCategories.map(item =>
            [item.key, catalog({category: item.category}, 'category_' + item.key)]));
        const headerCategoryLinks = Object.fromEntries(footerCategories.map(item =>
            [item.value, catalog({category: item.value}, 'nav_category')]));
        const footerCategoryLinks = Object.fromEntries(footerCategories.map(item =>
            [item.value, catalog({category: item.value}, 'footer_category')]));
        console.log(JSON.stringify({records,types,statuses,faq,catalogCategories,categoryLinks,
            footerCategories,discord,productRel,communityRel,browseLinks,helpLinks,headerMenuGroups,
            headerCategoryLinks,footerCategoryLinks,
            stats,lastCheckLabel: dateLabel(stats.lastCheck)}));
    """], cwd=ROOT))
    check_navigation_data(model)
    records = model['records']
    expected_routes = {'/', '/methodology', '/changelog', '/submit-source', '/about', '/privacy-policy'} | {'/records/' + r['slug'] for r in records} | {'/types/' + t['slug'] for t in model['types']}
    assert len(routes) == len(set(routes)) == 16 and set(routes) == expected_routes
    assert len(records) == len({r['id'] for r in records})
    for record in records:
        assert record['sourceUrl'] in record['evidenceUrls']
        assert record['status'] in {s['key'] for s in model['statuses']}
        assert record['type'] in {t['key'] for t in model['types']}
        assert isinstance(record['productLinksTested'], int) and record['productLinksTested'] >= 0
        assert record['revisions'], (record['id'], 'revision evidence required')
        for revision in record['revisions']:
            assert revision['at'] and revision['evidenceUrls']
            assert isinstance(revision['changes'], list)
            if revision['kind'] == 'accession':
                assert not revision['changes'], 'Initial accessions cannot claim earlier-field differences'
        for field in ['provenance', 'inclusionRationale', 'auditScope', 'curatorNote']:
            assert len(record[field]) > 200, (record['id'], field)
        if record.get('replacementId'):
            assert record['replacementId'] != record['id']
            assert record['replacementId'] in {r['id'] for r in records}
            assert record.get('replacementEvidence', '').strip(), 'A successor requires recorded evidence'
            assert record['status'] in {'superseded', 'dead'}
    docs = {route: Document(page_file(route).read_text()).root for route in routes}
    ids = {route: {n.attrs['id'] for n in doc.all() if 'id' in n.attrs} for route, doc in docs.items()}
    titles, descriptions = [], []
    product_count = 0
    for route, doc in docs.items():
        check_removed_content(doc, route)
        check_header_navigation(doc, model, route)
        assert doc.all('html')[0].attrs.get('lang') == 'en'
        assert len(doc.all('title')) == 1
        title = doc.all('title')[0].text()
        description = meta(doc, 'description')
        assert 30 <= len(title) <= 60, (route, 'title', len(title))
        assert 80 <= len(description) <= 160, (route, 'description', len(description))
        titles.append(title)
        descriptions.append(description)
        assert len(doc.all('h1')) == 1, (route, 'H1')
        assert doc.all('h2'), (route, 'H2')
        assert [n.attrs.get('href') for n in doc.all('link') if n.attrs.get('rel') == 'canonical'] == [ORIGIN + route]
        assert meta(doc, 'og:title', 'property') == title
        assert meta(doc, 'og:description', 'property') == description
        assert meta(doc, 'og:url', 'property') == ORIGIN + route
        assert meta(doc, 'twitter:title') == title and meta(doc, 'twitter:description') == description
        assert meta(doc, 'og:image', 'property') == ORIGIN + '/images/archive-mark.png'
        verification = [n for n in doc.all('meta') if n.attrs.get('name') == 'google-site-verification']
        if route == '/':
            assert len(verification) == 1, (route, 'verification count', len(verification))
            assert verification[0].attrs.get('content') == 'S41krA66FJtpTTS42m5-aWxuN69MKYBp7R0sWuZBWg4'
            assert verification[0].parent.tag == 'head', 'Verification must be inside head'
            html = page_file(route).read_text()
            assert html.index('name="google-site-verification"') < html.index('</head>') < html.index('<body')
        else:
            assert not verification, (route, 'homepage-only verification leaked to inner page')
        assert len(doc.all('main')) == 1 and len(doc.all('main')[0].text().split()) >= 130, (route, 'static substantive body')
        page_ids = [n.attrs['id'] for n in doc.all() if 'id' in n.attrs]
        assert not [key for key, count in Counter(page_ids).items() if count > 1], (route, 'duplicate IDs')
        for button in doc.all('button'):
            if button.attrs.get('aria-controls'):
                assert button.attrs['aria-controls'] in ids[route], (route, 'missing controlled panel')
        footer = doc.all('footer')
        assert len(footer) == 1
        disclosure = by_class(footer[0], 'archive-footer__disclosures')
        assert len(disclosure) == 1 and len(disclosure[0].all('p')) == 2
        assert 'Submit a source / report a dead link' in footer[0].text()
        assert not {'Complete archive', 'Source status'}.intersection(anchor.text() for anchor in footer[0].all('a'))
        navigation = by_class(doc, 'primary-navigation')
        assert len(navigation) == 1
        assert not {'Source archive', 'Check scope'}.intersection(anchor.text() for anchor in navigation[0].all('a'))
        for image in doc.all('img'):
            assert image.attrs.get('alt', '').strip()
            source = image.attrs.get('src', '')
            assert source.startswith('/') and (DIST / unquote(urlsplit(source).path).lstrip('/')).is_file(), (route, source)
        for link in doc.all('link'):
            href = link.attrs.get('href', '')
            if href.startswith('/'):
                assert (DIST / urlsplit(href).path.lstrip('/')).is_file(), (route, href)
        for anchor in doc.all('a'):
            href = anchor.attrs.get('href', '')
            assert href and not href.startswith('javascript:'), (route, href)
            parsed = urlsplit(href)
            if parsed.hostname == 'productsite-8wf.pages.dev':
                query = parse_qs(parsed.query)
                assert query.get('view') == ['styles'] and query.get('platform') == ['kakobuy']
                assert query.get('utm_source') == ['kakobuy_archive'] and query.get('utm_medium') == ['referral']
                assert len(query.get('utm_campaign', [])) == 1
                assert set(query) <= {'view', 'platform', 'category', 'brand', 'utm_source', 'utm_medium', 'utm_campaign'}
                assert anchor.attrs.get('target') == '_blank'
                assert set(anchor.attrs.get('rel', '').split()) == {'nofollow', 'sponsored', 'noopener', 'noreferrer'}
                product_count += 1
            elif parsed.scheme in {'https', 'http'}:
                assert anchor.attrs.get('target') == '_blank', (route, href, 'new tab')
                assert {'noopener', 'noreferrer'} <= set(anchor.attrs.get('rel', '').split())
            elif not parsed.scheme and not parsed.netloc:
                target = unquote(parsed.path) or route
                assert target in routes, (route, 'unknown internal route', href)
                if parsed.fragment:
                    assert unquote(parsed.fragment) in ids[target], (route, 'missing anchor', href)
        scripts = [n for n in doc.all('script') if n.attrs.get('type') == 'application/ld+json']
        assert len(scripts) == 1
        schema = json.loads(''.join(c for c in scripts[0].children if isinstance(c, str)))
        if route == '/':
            assert 'Kakobuy Spreadsheet Archive' in doc.all('h1')[0].text().replace('.', '')
            check_home_catalog(doc, model)
            assert schema['@type'] == 'FAQPage'
            details = doc.all('details')
            assert len(details) == len(model['faq']) == len(schema['mainEntity'])
            for detail, faq, item in zip(details, model['faq'], schema['mainEntity']):
                assert detail.all('summary')[0].text().rstrip(' +') == faq['question'] == item['name']
                assert detail.all('p')[0].text() == faq['answer'] == item['acceptedAnswer']['text']
        else:
            assert schema['@type'] == 'BreadcrumbList' and schema['itemListElement'][-1]['item'] == ORIGIN + route
            assert not [item for item in schema['itemListElement'] if is_removed_route(item['item'])]
            assert [item['item'] for item in schema['itemListElement']] == [ORIGIN + '/', ORIGIN + route]
        if route.startswith(('/records/', '/types/')):
            breadcrumbs = by_class(doc, 'breadcrumbs')
            assert len(breadcrumbs) == 1
            assert [anchor.attrs.get('href') for anchor in breadcrumbs[0].all('a')] == ['/']
        if route.startswith('/records/'):
            record = next(r for r in records if route.endswith(r['slug']))
            for heading in ['Provenance', 'Inclusion Rationale', 'Audit Scope', 'Curator Note']:
                assert heading in [h.text() for h in doc.all('h2')]
            assert record['provenance'] in doc.all('main')[0].text()
        if route.startswith('/types/'):
            kind = next(t for t in model['types'] if route.endswith(t['slug']))
            check_type_finder(doc, model, kind)
        print(f'PASS {route}: static body, metadata, source context, links, footer and schema')
    assert len(set(titles)) == len(routes) and len(set(descriptions)) == len(routes)
    locations = [n.text for n in ET.parse(DIST / 'sitemap.xml').getroot().iter() if n.tag.endswith('}loc')]
    assert set(locations) == {ORIGIN + route for route in routes}
    assert not [location for location in locations if is_removed_route(location)]
    for location in [ROOT / 'public/_redirects', DIST / '_redirects']:
        for line in location.read_text().splitlines():
            if line.strip() and not line.lstrip().startswith('#'):
                assert not any(is_removed_route(value) for value in line.split()[:2]), (location, line)
    for path in DIST.rglob('*.html'):
        check_removed_content(Document(path.read_text()).root, str(path.relative_to(DIST)))
    for name in ['README', 'plan', 'TODO', 'DEVELOPMENT-CONSTRAINTS']:
        assert not (DIST / (name + '.html')).exists()
    assert not (DIST / 'scripts').exists()
    error = Document((DIST / '404.html').read_text()).root
    assert meta(error, 'robots') == 'noindex, follow' and len(error.all('h1')) == 1
    assert 'This shelf is empty.' in error.text()
    recovery = [anchor for anchor in error.all('a') if anchor.text() == 'Return to the homepage →']
    assert len(recovery) == 1 and recovery[0].attrs.get('href') == '/', 'Static 404 recovery must return home'
    assert len(error.all('noscript')) == 1
    assert len([anchor for anchor in error.all('noscript')[0].all('a') if anchor.text() == 'Return to the homepage →' and anchor.attrs.get('href') == '/']) == 1
    for resource in ['favicon.png', 'favicon.ico', 'images/archive-mark.png', 'fonts/ibm-plex-sans.ttf', 'fonts/newsreader/Newsreader.ttf', 'fonts/newsreader/OFL.txt', 'fonts/ibm-plex-mono/IBMPlexMono-Regular.ttf', 'fonts/ibm-plex-mono/OFL.txt', 'robots.txt', '_headers', '_redirects']:
        assert (DIST / resource).is_file(), resource
    headers = (DIST / '_headers').read_text()
    assert 'X-Frame-Options' not in headers and 'frame-ancestors' not in headers
    assert ORIGIN + '/sitemap.xml' in (DIST / 'robots.txt').read_text()
    css = (ROOT / '.vitepress/theme/custom.css').read_text()
    assert 'prefers-reduced-motion' in css and '@media' in css
    print(f"PASS header: all {len(routes)} rendered routes retain always-visible outer navigation, a sibling catalog CTA, three full accessible/short phone labels and initially closed groups with valid ARIA controls; desktop single row, tablet two rows, phone three-column strip-contained dropdown CSS; no outer drawer/toggle state; ten exact catalog filters/nav_category campaigns and shared browse/help/Discord footer destinations.")
    print(f"PASS homepage: removed modules/copy and secondary hero CTA; {len(model['catalogCategories'])} original illustrated category cards, exact filters/campaigns, disclosures, computed nonlinked summary cards and retained reading/scope/community/FAQ with methodology scope link.")
    print(f"PASS removal: /archive and /status source/build pages, routes, links, schema breadcrumbs, redirect entries, original titles and status-only content absent; normal/noscript 404 returns home; all {len(model['types'])} type pages retain complete, originally scoped finders.")
    print(f'PASS: {len(routes)} routes; {len(records)} real source records; {product_count} compliant catalog anchors; exact sitemap and self-hosted resources.')


if __name__ == '__main__':
    main()
