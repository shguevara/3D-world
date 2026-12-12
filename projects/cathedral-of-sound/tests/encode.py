"""Encode the evidence from files produced by film.cjs, scores.cjs and acoustics.cjs."""
import sys
from pathlib import Path
from shutil import copyfile
from subprocess import run

output = Path(__file__).resolve().parents[1] / 'evidence'
output.mkdir(exist_ok=True)
stages = sys.argv[1:] or ['scores', 'walk', 'revelations', 'transformation', 'resonance']

def pcm(path, rate=44100):
    return ['-f', 's16le', '-ar', str(rate), '-ac', '2', '-i', str(path)]

def ffmpeg(options, filename):
    run(['ffmpeg', '-v', 'error', '-y', *options, '-movflags', '+faststart', str(output / filename)], check=True)

if 'scores' in stages:
    for i in range(5):
        ffmpeg([*pcm(f'work/score{i}.pcm', 32000), '-af', 'afade=t=out:st=179.5:d=0.5',
                '-c:a', 'aac', '-b:a', '144k'], f'score-{i+1}.m4a')
if 'walk' in stages:
    ffmpeg([*pcm('work/tour.pcm'), '-af', 'afade=t=out:st=42:d=2', '-c:a', 'aac', '-b:a', '168k'], 'walk.m4a')

for name, fps, clips, length in [('revelations', 16, range(5), 6), ('transformation', 12, [5], 20),
                                 ('resonance', 24, [6], 10)]:
    if name not in stages:
        continue
    args, filters, join = [], [], ''
    for n, i in enumerate(clips):
        folder = Path('work') / f'clip{i}'
        assert len(list(folder.glob('*.jpg'))) == fps * length
        args.extend(['-framerate', str(fps), '-i', str(folder / '%04d.jpg'), *pcm(folder / 'audio.pcm')])
        filters.append(f'[{n*2}:v]scale=out_range=tv,format=yuv420p,fade=in:d=0.25,fade=out:st={length-.25}:d=0.25[v{n}]')
        filters.append(f'[{n*2+1}:a]afade=in:d=0.35,afade=out:st={length-.45}:d=0.45[a{n}]')
        join += f'[v{n}][a{n}]'
    filters.append(join + f'concat=n={len(clips)}:v=1:a=1[video][sound]')
    args.extend(['-filter_complex_threads','1','-filter_complex', ';'.join(filters), '-map', '[video]', '-map', '[sound]',
                 '-c:v', 'libx264', '-preset', 'fast', '-threads', '2', '-crf', '20',
                 '-c:a','aac','-b:a','176k'])
    ffmpeg(args, name+'.mp4')
    if name == 'resonance':
        copyfile(Path('work/clip6/0031.jpg'), output / 'resonance.jpg')
