import urllib.request
import re
html = urllib.request.urlopen('https://symbiotec.com').read().decode('utf-8')
matches = re.findall(r'src=["\']([^"\']+\.mp4)["\']', html)
print(matches)
