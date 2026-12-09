from pathlib import Path
import sys
p=Path(sys.argv[1]); s=p.read_text(); js=Path(sys.argv[2]).read_text()
assert '</script' not in js.lower()
a=s.index('<script type="module">'); b=s.index('</script>',a)
p.write_text(s[:a]+'<script>'+js+s[b:])
assert '<script type="module">' not in p.read_text()
print("Chromium 55 compatibility bundle prepared")
