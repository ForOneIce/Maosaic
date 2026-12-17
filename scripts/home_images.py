"""Regenerate the two homepage images from local originals using Pillow."""
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]


def generate_home_images():
    for source, target, width in (
        ('src/secret-paw.webp', 'src/home-paw.webp', 400),
        ('public/sample.jpg', 'src/sample-thumb.webp', 80),
    ):
        with Image.open(root / source) as image:
            image.thumbnail((width, width), Image.Resampling.LANCZOS)
            image.info.clear()
            image.save(root / target, quality=78, method=6, alpha_quality=80)


if __name__ == '__main__':
    generate_home_images()
