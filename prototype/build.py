# -*- coding: utf-8 -*-
"""把 pages.js 内联进 ch01.html，产出单文件版 ch01.standalone.html"""
import io, os, re, sys

base = os.path.dirname(os.path.abspath(__file__))
html = io.open(os.path.join(base, 'ch01.html'), encoding='utf-8').read()
pages = io.open(os.path.join(base, 'pages.js'), encoding='utf-8').read()

marker = '<script src="pages.js"></script>'
if marker not in html:
    sys.exit('找不到 <script src="pages.js"></script> 标记')

out = html.replace(marker, '<script>\n' + pages + '\n</script>')
dst = os.path.join(base, 'ch01.standalone.html')
io.open(dst, 'w', encoding='utf-8').write(out)
print('OK ->', dst, len(out), 'bytes')
