import io
import os
import tempfile
import unittest
from pathlib import Path
from PIL import Image
from still_choices import prepare, select


class StillsTest(unittest.TestCase):
    def test_selection(self):
        original = os.getcwd()
        with tempfile.TemporaryDirectory() as folder:
            try:
                os.chdir(folder)
                def download(size, path):
                    image = Image.new('RGB', (300, 168), (int(path[1])*40, 50, 90))
                    buffer = io.BytesIO()
                    image.save(buffer, format='JPEG')
                    return buffer.getvalue()
                prepare('example', 12, [{'file_path': f'/{i}.jpg'} for i in range(6)], download)
                self.assertFalse(Path('assets/img/stills').exists())
                selected = select('example', 12, {'stills':'[5, 2, 4, 1, 3]', 'wide_art':'[6]'}, download)
                self.assertEqual(len(selected['stills']),5)
                self.assertEqual(len(selected['wide_art']),1)
                with Image.open(selected['stills'][0][1:]) as im:
                    self.assertAlmostEqual(im.getpixel((0,0))[0],160,delta=3)
                for movie, picks in [(13,'[1]'),(12,'[1,1]'),(12,'[7]')]:
                    with self.assertRaises(ValueError):
                        select('example',movie,{'stills':picks},download)
            finally:
                os.chdir(original)


if __name__ == '__main__':
    unittest.main()
