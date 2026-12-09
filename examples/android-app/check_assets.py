from pathlib import Path
import sys
s=Path(sys.argv[1]).read_text()
for marker in ['id="slideNav"','id="offlinePanel"','function initApp','function drawTransitionDemo','function saveOffline']:
 assert marker in s, marker
Path(sys.argv[2]).write_text(s.split('<script type="module">',1)[1].split('</script>',1)[0])
assert 'window.ustozStartupReady' in s
assert 'id="startupRetry"' in s
print("App asset structure verified")
