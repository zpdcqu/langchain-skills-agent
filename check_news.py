import requests
import re
import json

url = "https://news.qq.com/rain/a/20260130Q03LXW00"
r = requests.get(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'})

match = re.search(r'window\.DATA\s*=\s*(\{[\s\S]*?\});', r.text)
data = json.loads(match.group(1)) if match else {}

print('Content field:', data.get('content'))
print('Abstract:', data.get('abstract'))
print('Intro:', data.get('intro'))
print()
print('All keys in window.DATA:')
for key in data.keys():
    print(f'  {key}: {type(data[key]).__name__}')

# 检查是否有特定的content相关字段
print('\nChecking for content-related fields:')
for key in data.keys():
    if 'content' in key.lower() or 'article' in key.lower() or 'body' in key.lower():
        value = data.get(key)
        if isinstance(value, str) and len(value) > 50:
            print(f'  {key}: {value[:200]}...')
        else:
            print(f'  {key}: {value}')

# 检查HTML中是否有script标签包含内容
print('\nSearching for other data sources...')
script_matches = re.findall(r'<script[^>]*>([\s\S]*?)</script>', r.text)
print(f'Found {len(script_matches)} script tags')
