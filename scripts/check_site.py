from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlsplit
import json
import subprocess
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / '.vitepress/dist'
ORIGIN = 'https://kakobuyspreadsheet-archive.com'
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

    summaries = by_class(doc, 'summary-board')
    assert len(summaries) == 1
    summary_cards = by_class(summaries[0], 'summary-card')
    assert len(summary_cards) == len(by_class(doc, 'summary-card')) == 3
    expected = [
        ('/archive', str(model['stats']['total']), 'Source dossiers'),
        ('#categories', str(len(categories)), 'Category shortcuts'),
        ('/status', model['lastCheckLabel'], 'Last source check'),
    ]
    for card, (href, value, label) in zip(summary_cards, expected):
        assert card.tag == 'a' and card.attrs.get('href') == href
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
    assert len(source_links) == 1 and source_links[0].attrs.get('href') == '/archive'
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
    assert len([anchor for anchor in scope[0].all('a') if anchor.attrs.get('href') == '/status']) == 1
    community = by_class(doc, 'community-section')
    assert len(community) == 1 and 'Have a source we should read?' in community[0].text()
    assert 'Submit a source / report a dead link' in community[0].text()
    assert len([anchor for anchor in community[0].all('a') if anchor.attrs.get('href') == '/submit-source']) == 1
    assert len(by_class(doc, 'faq-section')) == 1


def check_archive_finder(doc, model):
    finders = by_class(doc, 'archive-finder')
    assert len(finders) == 1
    finder = finders[0]
    rows = by_class(finder, 'record-row')
    assert len(rows) == len(model['records']), '/archive must render the complete archive finder'
    assert len(finder.all('input')) == 1 and finder.all('input')[0].attrs.get('type') == 'search'
    selects = finder.all('select')
    assert len(selects) == 2
    assert [option.attrs.get('value') for option in selects[0].all('option')] == ['all'] + [kind['key'] for kind in model['types']]
    assert [option.attrs.get('value') for option in selects[1].all('option')] == ['all'] + [status['key'] for status in model['statuses']]
    assert any('Reset filters' in button.text() for button in finder.all('button'))
    for row, record in zip(rows, model['records']):
        assert len([anchor for anchor in row.all('a') if anchor.attrs.get('href') == '/records/' + record['slug'] and anchor.text() == record['id']]) == 1
        assert record['title'] in row.text() and record['summary'] in row.text()
        assert record['publisher'] in row.text()
        assert str(record['productLinksTested']) + ' product links sampled' in row.text()


def main():
    assert DIST.is_dir(), 'Run pnpm run build first'
    routes = [entry['path'] for entry in json.loads((DIST / 'manus-routes.json').read_text())['routes']]
    model = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import {records,types,statuses,faq} from './.vitepress/theme/site-data.js';
        import {catalogCategories} from './.vitepress/theme/catalog-data.js';
        import {catalog,archiveStats,dateLabel} from './.vitepress/theme/logic.mjs';
        const stats = archiveStats(records);
        const categoryLinks = Object.fromEntries(catalogCategories.map(item =>
            [item.key, catalog({category: item.category}, 'category_' + item.key)]));
        console.log(JSON.stringify({records,types,statuses,faq,catalogCategories,categoryLinks,
            stats,lastCheckLabel: dateLabel(stats.lastCheck)}));
    """], cwd=ROOT))
    records = model['records']
    expected_routes = {'/', '/archive', '/methodology', '/status', '/changelog', '/submit-source', '/about', '/privacy-policy'} | {'/records/' + r['slug'] for r in records} | {'/types/' + t['slug'] for t in model['types']}
    assert len(routes) == len(set(routes)) and set(routes) == expected_routes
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
        assert not [n for n in doc.all('meta') if n.attrs.get('name') == 'google-site-verification']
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
        if route == '/archive':
            check_archive_finder(doc, model)
        if route.startswith('/records/'):
            record = next(r for r in records if route.endswith(r['slug']))
            for heading in ['Provenance', 'Inclusion Rationale', 'Audit Scope', 'Curator Note']:
                assert heading in [h.text() for h in doc.all('h2')]
            assert record['provenance'] in doc.all('main')[0].text()
        if route.startswith('/types/'):
            kind = next(t for t in model['types'] if route.endswith(t['slug']))
            assert len(by_class(doc, 'record-row')) == len([r for r in records if r['type'] == kind['key']])
        print(f'PASS {route}: static body, metadata, source context, links, footer and schema')
    assert len(set(titles)) == len(routes) and len(set(descriptions)) == len(routes)
    locations = [n.text for n in ET.parse(DIST / 'sitemap.xml').getroot().iter() if n.tag.endswith('}loc')]
    assert set(locations) == {ORIGIN + route for route in routes}
    for name in ['README', 'plan', 'TODO', 'DEVELOPMENT-CONSTRAINTS']:
        assert not (DIST / (name + '.html')).exists()
    assert not (DIST / 'scripts').exists()
    error = Document((DIST / '404.html').read_text()).root
    assert meta(error, 'robots') == 'noindex, follow' and len(error.all('h1')) == 1
    assert 'This shelf is empty.' in error.text()
    for resource in ['favicon.png', 'favicon.ico', 'images/archive-mark.png', 'fonts/ibm-plex-sans.ttf', 'fonts/newsreader/Newsreader.ttf', 'fonts/newsreader/OFL.txt', 'fonts/ibm-plex-mono/IBMPlexMono-Regular.ttf', 'fonts/ibm-plex-mono/OFL.txt', 'robots.txt', '_headers', '_redirects']:
        assert (DIST / resource).is_file(), resource
    headers = (DIST / '_headers').read_text()
    assert 'X-Frame-Options' not in headers and 'frame-ancestors' not in headers
    assert ORIGIN + '/sitemap.xml' in (DIST / 'robots.txt').read_text()
    css = (ROOT / '.vitepress/theme/custom.css').read_text()
    assert 'prefers-reduced-motion' in css and '@media' in css
    print(f"PASS homepage: removed modules/copy with no hidden replacement; hero /archive link; {len(model['catalogCategories'])} original illustrated category cards, exact filters/campaigns, disclosures, computed three-card summary and retained reading/scope/community/FAQ.")
    print(f"PASS /archive: complete finder with {len(records)} source dossiers, search, type/status options and reset control.")
    print(f'PASS: {len(routes)} routes; {len(records)} real source records; {product_count} compliant catalog anchors; exact sitemap and self-hosted resources.')


if __name__ == '__main__':
    main()
