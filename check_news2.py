import requests
import re
from lxml import html

url = "https://news.qq.com/rain/a/20260130Q03LXW00"
r = requests.get(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'})

tree = html.fromstring(r.text)

# 查找所有包含"content"类名的div
print('Searching for content divs...')
for div in tree.xpath('//div[contains(@class, "content")]'):
    classes = div.get('class', '')
    text_content = div.text_content().strip()[:200]
    if text_content:
        print(f'\nClass: {classes}')
        print(f'Content: {text_content}...')

# 查找article标签
print('\n\nSearching for article tags...')
articles = tree.xpath('//article')
print(f'Found {len(articles)} article tags')

# 查找可能的正文容器
print('\n\nSearching for common content container patterns...')
patterns = [
    '//div[@id="article-content"]',
    '//div[@id="content"]',
    '//div[@class="article-content"]',
    '//div[@class="article_body"]',
    '//div[contains(@class, "article")]',
    '//div[contains(@class, "detail")]',
]
for pattern in patterns:
    elements = tree.xpath(pattern)
    if elements:
        print(f'\nPattern: {pattern}')
        print(f'Found {len(elements)} elements')
        for elem in elements[:3]:
            print(f'  Text preview: {elem.text_content().strip()[:150]}...')

# 检查是否有答案列表（因为这是一个问答页面）
print('\n\nChecking for answer lists (question/answer page)...')
answers = tree.xpath('//div[contains(@class, "answer")]')
print(f'Found {len(answers)} answer elements')
for ans in answers[:2]:
    print(f'\nAnswer preview: {ans.text_content().strip()[:200]}...')
