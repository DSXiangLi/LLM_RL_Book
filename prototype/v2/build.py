# -*- coding: utf-8 -*-
"""把 sandbox.css / sandbox.js / pages.js / engine.js 内联进 ch01.html"""
import io, os, sys

base = os.path.dirname(os.path.abspath(__file__))
html = io.open(os.path.join(base, 'ch01.html'), encoding='utf-8').read()

def rd(f):
    return io.open(os.path.join(base, f), encoding='utf-8').read()

# CSS
css_tag = '<link rel="stylesheet" href="sandbox.css">'
if css_tag in html:
    html = html.replace(css_tag, '<style>\n' + rd('sandbox.css') + '\n</style>')

# JS（按顺序）
for name in ['sandbox.js', 'pages.js', 'engine.js']:
    tag = '<script src="%s"></script>' % name
    if tag not in html:
        sys.exit('缺少标记: ' + tag)
    html = html.replace(tag, '<script>\n' + rd(name) + '\n</script>')

dst = os.path.join(base, 'ch01.standalone.html')
io.open(dst, 'w', encoding='utf-8').write(html)
print('OK ->', dst, len(html), 'bytes')
