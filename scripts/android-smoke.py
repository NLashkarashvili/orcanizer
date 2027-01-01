#!/usr/bin/env python3
"""Uses the Android app on a simulated phone with no internet, the way a new person would:
opens it, leaves with Back, sets it up, types a task, and saves a copy. Screenshots go to phone-screens/."""
import base64, json, re, struct, subprocess, sys, time, zlib
import xml.etree.ElementTree as ET

APP = 'malistudio.orcanizer'
OUT = 'phone-screens'


def adb(*args, check=True, text=True):
    return subprocess.run(['adb', *args], check=check, capture_output=True, text=text).stdout


def picture():
    """A small picture of the screen as text, so the log alone shows what went wrong."""
    raw = adb('exec-out', 'screencap', text=False)
    w, h = struct.unpack('<II', raw[:8])
    px, step = raw[len(raw) - w * h * 4:], 6
    rows = b''.join(b'\0' + b''.join(px[(y * w + x) * 4:(y * w + x) * 4 + 3] for x in range(0, w, step)) for y in range(0, h, step))
    def part(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))
    size = struct.pack('>IIBBBBB', len(range(0, w, step)), len(range(0, h, step)), 8, 2, 0, 0, 0)
    return base64.b64encode(b'\x89PNG\r\n\x1a\n' + part(b'IHDR', size) + part(b'IDAT', zlib.compress(rows, 9)) + part(b'IEND', b'')).decode()


def fail(why):
    shot('failed')
    print('On the screen:', [label(n) for n in nodes() if label(n)])
    print('Reading the screen:', subprocess.run(['adb', 'shell', 'uiautomator', 'dump', '/sdcard/screen.xml'], capture_output=True, text=True))
    print('PICTURE', picture())
    print('In front:', [l.strip() for l in adb('shell', 'dumpsys', 'window', check=False).splitlines() if 'mCurrentFocus' in l or 'mFocusedApp' in l])
    print('Crashes:', adb('logcat', '-d', '-b', 'crash', check=False)[-3000:])
    print('Not responding:', [l for l in adb('logcat', '-d', check=False).splitlines() if 'ANR in' in l])
    sys.exit(f'FAILED: {why}')


def shot(name):
    with open(f'{OUT}/{name}.png', 'wb') as f:
        f.write(adb('exec-out', 'screencap', '-p', text=False))


def nodes():
    adb('shell', 'uiautomator', 'dump', '/sdcard/screen.xml', check=False)
    try:
        return [n for n in ET.fromstring(adb('exec-out', 'cat', '/sdcard/screen.xml')).iter('node') if n.get('package') == APP]
    except ET.ParseError:
        return []


def find(what, match, seconds=60):
    end = time.time() + seconds
    while time.time() < end:
        for n in nodes():
            if match(n):
                return n
        time.sleep(1)
    fail(f'{what} never appeared')


def label(n):
    return (n.get('text') or n.get('content-desc') or '').strip()


def says(text):
    return lambda n: label(n).startswith(text)


def field(n):
    return n.get('class') == 'android.widget.EditText'


def tap(what, match):
    n = find(what, match)
    x1, y1, x2, y2 = map(int, re.findall(r'\d+', n.get('bounds')))
    adb('shell', 'input', 'tap', str((x1 + x2) // 2), str((y1 + y2) // 2))
    time.sleep(1.5)


def to_bottom():
    for _ in range(3):
        adb('shell', 'input', 'swipe', '540', '1700', '540', '500', '200')
    time.sleep(1)


def in_front():
    return any(APP in line for line in adb('shell', 'dumpsys', 'activity', 'activities').splitlines() if 'ResumedActivity' in line)


def left(why):
    """Back was pressed: the app should go away. A busy phone can take a while to show its home screen."""
    end = time.time() + 30
    while time.time() < end:
        if not in_front():
            return
        time.sleep(1)
    fail(why)


def ready():
    """A phone that has just started can have a frozen home screen for a while. Waits until it answers, twice in a row."""
    adb('shell', 'settings', 'put', 'global', 'hide_error_dialogs', '1')
    adb('shell', 'input', 'keyevent', 'KEYCODE_HOME')
    good, end = 0, time.time() + 180
    while good < 2 and time.time() < end:
        done = subprocess.run(['adb', 'shell', 'uiautomator', 'dump', '/sdcard/home.xml'], capture_output=True, text=True)
        home = 'launcher' in adb('shell', 'cat', '/sdcard/home.xml', check=False) if 'dumped to' in done.stdout else False
        good = good + 1 if home else 0
        time.sleep(3)
    print('The phone is ready' if good == 2 else 'The home screen never settled; trying anyway')


def start():
    adb('shell', 'am', 'start', '-W', '-n', f'{APP}/.MainActivity')


ready()
start()
find('The welcome screen', lambda n: n.get('class') == 'android.widget.Button')
shot('1-welcome')

adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
left('Back did not leave the app')
start()

tap('The first button', says("Let's Get You Orcanized"))
tap('The name field', field)
adb('shell', 'input', 'text', 'Tester')
time.sleep(1)
shot('2-typing-name')
adb('shell', 'input', 'keyevent', 'KEYCODE_ENTER')
find('The weekdays step', says('Continue'))
to_bottom()
tap('Continue', says('Continue'))
find('The last step', says('Start Orcanizing'))
to_bottom()
tap('Start', says('Start Orcanizing'))

find('Today', field)
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')
left('Back did not leave the app from Today, after setting up')
start()

def bottom(n):
    return int(re.findall(r'\d+', n.get('bounds'))[3])


def keyboard_top():
    """Where the keyboard starts on the screen, from the phone itself."""
    lines = [l.strip() for l in adb('shell', 'dumpsys', 'window').splitlines() if re.search(r'type=(ITYPE_)?ime\b', l, re.I)]
    tops = [int(m[1]) for l in lines if 'visible=true' in l and (m := re.search(r'frame=\[\d+,(\d+)\]\[\d+,(\d+)\]', l)) and m[1] != m[2]]
    if not tops:
        fail(f'The phone did not say where the keyboard is: {lines[:5]}')
    return min(tops)


def movement(on):
    for scale in ('window_animation_scale', 'transition_animation_scale', 'animator_duration_scale'):
        adb('shell', 'settings', 'put', 'global', scale, '1' if on else '0')


resting = bottom(find('The add bar', field))
movement(True)    # the keyboard slides up, as on a real phone (the simulated one starts with movement turned off)
tap('The add bar', field)
time.sleep(2)   # long enough for anything that would wrongly close the keyboard
if 'mInputShown=true' not in adb('shell', 'dumpsys', 'input_method'):
    fail('The keyboard did not stay up after tapping the add bar')
keyboard, typing = keyboard_top(), bottom(find('The add bar', field))
print(f'The add bar ends at {resting}, and at {typing} while typing; the keyboard starts at {keyboard}')
if not typing <= keyboard < resting:
    fail('The add bar is not above the keyboard')
# While the keyboard slides up, the bar goes with it: it has to be sent to where it ends up, or it would jump at the end
sent = re.findall(r'Keyboard up (\d+), bar rising: (\w+)', adb('logcat', '-d', check=False))
print(f'The bar was sent up {sent}, and went up {resting - typing}')
if not sent or sent[-1][1] != 'true' or abs(int(sent[-1][0]) - (resting - typing)) > 12:
    fail('The add bar does not go up together with the keyboard')
movement(False)   # Orca never stops swimming otherwise, and the screen can only be read while it's still
adb('shell', 'input', 'text', 'Essay')
time.sleep(1)
shot('3-typing-task')
adb('shell', 'input', 'keyevent', 'KEYCODE_ENTER')
time.sleep(1)
adb('shell', 'input', 'keyevent', 'KEYCODE_BACK')   # puts the keyboard away
time.sleep(2)
screen, end = nodes(), time.time() + 60
while not any(field(n) for n in screen) and time.time() < end:   # a screen that couldn't be read says nothing about the suggestions
    time.sleep(1)
    screen = nodes()
if not any(field(n) for n in screen):
    fail('Today could not be read after the keyboard went away')
if any(label(n) == 'Suggested' for n in screen):
    fail('The suggestions stayed after the keyboard went away')
shot('4-today')
if not in_front():
    fail('Back with the keyboard open left the app')

tap('Your Orca', says('Your Orca'))
tap('Save a Copy', says('Save a Copy'))
time.sleep(3)
shot('5-saved')
saved = adb('shell', 'ls /sdcard/Documents/orcanizer-*.json', check=False).split()
if len(saved) != 1:
    fail(f'Save a Copy did not leave one file in Documents: {saved}')
state = json.loads(adb('exec-out', 'cat', saved[0]))['state']
if state['profile']['name'] != 'Tester' or [t['title'] for t in state['tasks']] != ['Essay']:
    fail(f"The copy is missing something: {state['profile']}, {state['tasks']}")

adb('shell', 'am', 'force-stop', APP)
start()
find('The task, after closing the app', says('Essay'))
shot('6-reopened')
print('Opens offline, Back leaves it, typing works, a copy is saved, and plans are still there after closing.')
