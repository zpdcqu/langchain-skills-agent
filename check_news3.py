import requests
import re

url = "https://news.qq.com/rain/a/20260130Q03LXW00"
r = requests.get(url, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36'})

# 保存完整HTML用于调试
print('Saving full HTML...')
with open('D:\\code\\skills-agent-proto\\page.html', 'w', encoding='utf-8') as f:
    f.write(r.text)
print('Saved to D:\\code\\skills-agent-proto\\page.html')

# 查找所有div标签及其class
print('\nSearching for div tags with class containing "content", "article", "detail", "answer"...')
div_pattern = r'<div[^>]*class="([^"]*)"'
matches = re.findall(div_pattern, r.text)
print(f'Total divs with class: {len(matches)}')

for i, class_attr in enumerate(matches[:50]):  # 只显示前50个
    if any(keyword in class_attr.lower() for keyword in ['content', 'article', 'detail', 'answer', 'question', 'text']):
        print(f'  {i}: class="{class_attr}"')

# 检查是否有数据注入的script
print('\n\nSearching for window.content or similar...')
data_patterns = [
    r'window\.content\s*=\s*',
    r'window\.articleContent\s*=\s*',
    r'var content\s*=\s*',
    r'articleContent\s*=\s*',
]
for pattern in data_patterns:
    if re.search(pattern, r.text):
        print(f'Found pattern: {pattern}')
        match = re.search(pattern + r'([^;]+);', r.text)
        if match:
            print(f'  Value: {match.group(1)[:200]}...')
