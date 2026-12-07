from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.request import urlopen, Request
from urllib.error import HTTPError, URLError
import subprocess
import time
import os
import signal
import json

ROOT = Path(__file__).resolve().parents[1]
BASE = 'http://127.0.0.1:4173'
ROUTES = json.loads((ROOT / 'public/manus-routes.json').read_text())['routes']
assert len(ROUTES) == len({route['path'] for route in ROUTES}) == 16
assert not {'/archive', '/status'}.intersection(route['path'] for route in ROUTES)
log = open('/tmp/kakobuy-archive-preview-check.log', 'w')
process = subprocess.Popen(['pnpm', 'run', 'preview', '--host', '127.0.0.1', '--port', '4173'], cwd=ROOT, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)


def request(path, agent='Mozilla/5.0 archive-check'):
    try:
        with urlopen(Request(BASE + path, headers={'User-Agent': agent}), timeout=15) as response:
            return response.status, response.read().decode()
    except HTTPError as error:
        return error.code, error.read().decode()


try:
    for attempt in range(40):
        try:
            if request('/manus-routes.json')[0] == 200:
                break
        except URLError:
            time.sleep(0.2)
    else:
        raise RuntimeError('Static preview did not become ready')
    def check_route(route):
        status, body = request(route['path'])
        assert status == 200, (route['path'], status)
        assert '<h1' in body and 'Kakobuy' in body, route['path']
        assert 'rel="canonical"' in body and 'application/ld+json' in body
        if route['path'].startswith('/records/'):
            for heading in ['Provenance', 'Inclusion Rationale', 'Audit Scope', 'Curator Note']:
                assert heading in body
        return route['path']
    with ThreadPoolExecutor(max_workers=4) as pool:
        checked = list(pool.map(check_route, ROUTES))
    for agent in ['Googlebot', 'facebookexternalhit/1.1']:
        status, body = request('/records/arch-2026-001', agent)
        assert status == 200 and 'Inclusion Rationale' in body
        assert 'og:url' in body
    status, body = request('/this-accession-does-not-exist')
    assert status == 404, status
    removed_paths = ['/archive', '/archive/', '/status', '/status/']
    for path in removed_paths:
        status, body = request(path)
        assert status == 404, (path, 'Removed route must return a real HTTP 404', status)
        for title in ['Kakobuy Spreadsheet Archive — Browse Source Dossiers', 'Source Check Status | Kakobuy Spreadsheet Archive', 'What has actually been checked?']:
            assert title not in body, (path, 'Removed page content returned', title)
    assets = ['/sitemap.xml', '/robots.txt', '/favicon.png', '/images/archive-mark.png', '/fonts/ibm-plex-sans.ttf', '/fonts/ibm-plex-mono/IBMPlexMono-Regular.ttf']
    assets += ['/images/categories/' + image.name for image in sorted((ROOT / 'public/images/categories').glob('*.webp'))]
    for path in assets:
        with urlopen(BASE + path, timeout=15) as response:
            assert response.status == 200 and response.read(), path
            if path.endswith('.webp'):
                assert response.headers.get_content_type() == 'image/webp', path
    status, body = request('/manus-routes.json')
    assert status == 200 and json.loads(body)['routes'] == ROUTES
    print(f'PASS HTTP: {len(checked)} real200 routes with static body and metadata; crawler/social-agent detail; unknown route and {len(removed_paths)} removed-route/slash variants real404; {len(assets)} sitemap/robots/font/mark/category-image responses; exact sixteen-route JSON manifest without removed routes.')
finally:
    os.killpg(process.pid, signal.SIGTERM)
    process.wait(timeout=10)
    log.close()
