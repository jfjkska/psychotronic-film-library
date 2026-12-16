"""Keep TMDB suggestions separate from the editor's published gallery."""
import hashlib
import io
import json
import re
from pathlib import Path
from PIL import Image, ImageDraw, ImageOps


def prepare(slug, movie_id, backdrops, download):
    folder = Path('_poster_candidates')
    folder.mkdir(exist_ok=True)
    sheet = Image.new('RGB', (960, 6 * 165), '#190917')
    pen = ImageDraw.Draw(sheet)
    paths = []
    for item in sorted(backdrops, key=lambda b: b.get('vote_count', 0), reverse=True):
        path = item['file_path']
        if path in paths or not re.fullmatch(r'/[A-Za-z0-9_-]+\.jpg', path):
            continue
        try:
            with Image.open(io.BytesIO(download('w300', path))) as original:
                thumb = ImageOps.contain(original.convert('RGB'), (236, 140))
        except Exception as error:
            print(f'Skip still {path}: {error}')
            continue
        x, y = len(paths) % 4 * 240, len(paths) // 4 * 165
        sheet.paste(thumb, (x, y))
        paths.append(path)
        pen.text((x + 3, y + 142), str(len(paths)), fill='white')
        if len(paths) == 24:
            break
    if not paths:
        print(f'::warning::No stills available for {slug}')
        return
    sheet.crop((0, 0, 960, ((len(paths)+3)//4)*165)).save(folder/f'{slug}-stills.jpg', quality=90)
    (folder/f'{slug}-stills.json').write_text(json.dumps({'movie':movie_id,'paths':paths},indent=2)+'\n')
    print(f'::notice::Choose stills from _poster_candidates/{slug}-stills.jpg')


def select(slug, movie_id, fields, download):
    manifest = json.loads(Path(f'_poster_candidates/{slug}-stills.json').read_text())
    if str(manifest['movie']) != str(movie_id):
        raise ValueError('Stills sheet is for a different film')
    picks, used = {}, set()
    for field, value in fields.items():
        numbers = [int(v) for v in value.strip('[] ').replace(',', ' ').split()]
        for number in numbers:
            if not 1 <= number <= len(manifest['paths']) or number in used:
                raise ValueError(f'Invalid or repeated still {number}')
            used.add(number)
        picks[field] = numbers
    if not picks.get('stills'):
        raise ValueError('Pick at least one film frame')
    dest = Path('assets/img/stills')
    dest.mkdir(parents=True, exist_ok=True)
    result = {}
    for field, numbers in picks.items():
        result[field] = []
        for number in numbers:
            path = manifest['paths'][number-1]
            if not re.fullmatch(r'/[A-Za-z0-9_-]+\.jpg', path):
                raise ValueError('Invalid TMDB image path')
            im = Image.open(io.BytesIO(download('original', path))).convert('RGB')
            im.thumbnail((1280,1280), Image.Resampling.LANCZOS)
            name = dest / (slug+'-'+hashlib.sha256(path.encode()).hexdigest()[:12]+'.jpg')
            im.save(name, quality=87, optimize=True, progressive=True)
            result[field].append('/'+str(name))
    return result
