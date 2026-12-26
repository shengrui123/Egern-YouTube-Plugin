from pathlib import Path
import re
import yaml

here = Path(__file__).resolve().parent
module = yaml.safe_load((here.parent / 'ChinaMobile.SplashAds.Egern.yaml').read_text())
source = (here / 'upstream/NoAds.js').read_text().split('*/', 1)[0]
hosts = re.search(r'^hostname = (.+)$', source, re.M)[1].split(', ')
assert module['mitm']['hostnames']['includes'] == hosts
script, = [item['http_response'] for item in module['scriptings']]
rewrite, = module['url_rewrites']
assert rewrite['location'] == 'http://reject-200/'
assert script['body_required'] and script['update_interval'] == 86400
assert script['script_url'].split('?')[0].endswith('/main/scripts/chinamobile.yuheng.response.js')
assert (here.parent / 'scripts/chinamobile.yuheng.response.js').is_file()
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
