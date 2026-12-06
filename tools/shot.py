import sys
from PIL import ImageGrab
name=sys.argv[1]
im=ImageGrab.grab(xdisplay=':0').crop((446,94,836,894))
import os; os.makedirs('/home/user/forma/docs/screens', exist_ok=True)
im.save(f'/home/user/forma/docs/screens/{name}.webp', 'WEBP', quality=82, method=6)
print(name, im.size)
