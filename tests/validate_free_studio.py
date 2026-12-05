from pathlib import Path
import json
root=Path(__file__).resolve().parents[1]
source=(root/'training-app/src/mm/futurecode/videostudio/MainActivity.java').read_text()
modules=json.loads((root/'training-app/assets/studio/modules.json').read_text())
assert len(modules)==8
for forbidden in ('showLogin(', 'verifySession(', 'student_login', 'student_me', 'video-studio-gate', 'logout('):
    assert forbidden not in source, forbidden
assert 'modulesReady=true;openHome();' in source
assert 'return modulesReady&&IDS!=null&&i>=0&&i<IDS.length;' in source
assert '!allowedAsset(p)' in source and '!downloadsEnabled' in source
assert 'android:versionCode="11"' in (root/'training-app/AndroidManifest.xml').read_text()
print('PASS: public startup, eight modules, no student gate, local asset and export checks retained')
