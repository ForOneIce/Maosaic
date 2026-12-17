"""Optional: regenerate bundled demo photo and title font. Requires Pillow, fonttools, brotli."""
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from PIL import Image, ImageOps, TiffImagePlugin
from fontTools import subset
from home_images import generate_home_images

root = Path(__file__).resolve().parents[1]
fonts = root / 'node_modules/@fontsource/zcool-kuaile'
font = subset.load_font(fonts / 'files/zcool-kuaile-chinese-simplified-400-normal.woff2', subset.Options())
sub = subset.Subsetter()
sub.populate(text='给照片打个猫塞克吧')
sub.subset(font)
font.flavor = 'woff2'
font.save(root / 'public/title.woff2')
(root / 'public/OFL.txt').write_bytes((fonts / 'LICENSE').read_bytes())

# Unsplash demo, with synthetic EXIF for trying the privacy settings.
url = 'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=1200&h=1200&fit=crop&q=88'
with urlopen(url, timeout=25) as response:
    image = ImageOps.exif_transpose(Image.open(BytesIO(response.read()))).convert('RGB')
image.info.clear()
exif = Image.Exif()
exif[271], exif[272], exif[315] = 'Meow', 'CatCam 01', 'Mimi'
ratio = TiffImagePlugin.IFDRational
exif[34853] = {1: 'N', 2: tuple(map(ratio, [31, 14, 0])), 3: 'E', 4: tuple(map(ratio, [121, 28, 0]))}
exif[34665] = {36867: '2025:03:06 16:35:00', 34855: 200, 33437: ratio(18, 10)}
image.save(root / 'public/sample.jpg', exif=exif, quality=90)
generate_home_images()
