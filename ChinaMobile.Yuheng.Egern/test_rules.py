from pathlib import Path
import re
import yaml

here = Path(__file__).resolve().parent
module = yaml.safe_load((here.parent / 'ChinaMobile.SplashAds.Egern.yaml').read_text())
source = (here / 'upstream/NoAds.js').read_text().split('*/', 1)[0]
hosts = re.search(r'^hostname = (.+)$', source, re.M)[1].split(', ')
assert module['mitm']['hostnames']['includes'] == hosts + ['apm.app.coc.10086.cn','ad.mcloud.139.com','fintech.12580life.com','dev.coc.10086.cn']
script, = [item['http_response'] for item in module['scriptings'] if 'http_response' in item]
rewrite, = module['url_rewrites']
assert rewrite['location'] == 'http://reject-200/'
assert script['body_required'] and script['update_interval'] == 86400
assert script['script_url'].split('?')[0].endswith('/main/scripts/chinamobile.v6.js')
assert (here.parent / 'scripts/chinamobile.v6.js').is_file()
rules = re.findall(r'^([^ ]+) url (script-response-body|reject-200)\b', source, re.M)
assert len(rules) == 7
for pattern, kind in rules:
    path = pattern.removeprefix('^https?:').rstrip('$').replace('\\', '')
    for scheme in ('https:', 'http:'):
        url = scheme + path
        for suffix in ('', '/', '?foo=1', '/?foo=1'):
            assert bool(re.fullmatch(script['match'], url + suffix)) == (kind == 'script-response-body')
            assert bool(re.fullmatch(rewrite['match'], url + suffix)) == (kind == 'reject-200')
        for bad in (url + 'Other', url.replace('10086.cn', '10086.cn.example.org')):
            assert not any(re.search(item['match'], bad) for item in (rewrite, script))
print('All 7 upstream routes, host restrictions and subscription path passed')

dd = (here / 'upstream/ChinaMobileAds.conf').read_text()
local, = module['map_locals']
patterns = [x['match'] for x in (script, rewrite, local)]
def hits(url):
    return [i for i, pat in enumerate(patterns) if re.search(pat, url)]

routes = re.findall(r'^(\S+) url (?:script-response-body|jsonjq-response-body)', dd, re.M)
assert len(routes) == 14
for pattern in routes:
    url = pattern[1:].replace('\\', '')
    assert hits(url) == hits(url + '/?a=1') == [0], url
    assert hits(url + 'Other') == []
    assert url.split('/')[2] in module['mitm']['hostnames']['includes']
dev = 'https://dev.coc.10086.cn/'
for slug in ['aigou', 'entertainment']:
    assert hits(dev + '__egern_chinamobile_blank__/' + slug) == [2]
home = dev + 'coc3/canvas/rightsmarket-h5-canvas/online/home?'
assert hits(home + 'channelCode=P00000008211') == [2]
assert hits(home + 'x=1&channelCode=P00000008211&y=2') == [2]
assert hits(home + 'channelCode=P000000082110') == []
assert hits(home + 'otherchannelCode=P00000008211') == []
print('All 16 ddgksf2013 routes including local pages passed')

probe = module['scriptings'][0]['http_request']
assert probe['script_url'] == script['script_url']
assert re.fullmatch(probe['match'], 'https://client.app.coc.10086.cn/__egern_cmcc_v6__')
assert hits('https://client.app.coc.10086.cn:443/biz-orange/DN/init/startInit') == [0]
