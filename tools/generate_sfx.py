# /// script
# requires-python = ">=3.12"
# dependencies = ["torch", "diffusers", "transformers", "accelerate", "soundfile", "torchsde", "sentencepiece", "pyyaml"]
#
# [[tool.uv.index]]
# name = "pytorch-cu128"
# url = "https://download.pytorch.org/whl/cu128"
# explicit = true
#
# [tool.uv.sources]
# torch = { index = "pytorch-cu128" }
# ///
import argparse
import csv
import datetime
import subprocess
from pathlib import Path

import soundfile
import torch
import yaml
from diffusers import StableAudioPipeline

MODEL = "stabilityai/stable-audio-open-1.0"
NEGATIVE_PROMPT = "music, melody, low quality, distorted, noise, reverb"
TRIM_AND_NORMALISE = (
    "silenceremove=start_periods=1:start_threshold=-50dB,"
    "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse,"
    "loudnorm=I=-20:TP=-3"
)


def generate(sound, pipeline, takes, output_dir, log):
    generator = torch.Generator("cuda").manual_seed(sound.get("seed", 0))
    result = pipeline(
        sound["prompt"],
        negative_prompt=sound.get("negative_prompt", NEGATIVE_PROMPT),
        num_inference_steps=100,
        audio_end_in_s=sound["seconds"],
        num_waveforms_per_prompt=takes,
        generator=generator,
    )
    sample_rate = pipeline.vae.sampling_rate
    sound_dir = output_dir / sound["id"]
    sound_dir.mkdir(parents=True, exist_ok=True)
    for index, waveform in enumerate(result.audios):
        raw = sound_dir / f"take_{index + 1}.wav"
        soundfile.write(raw, waveform.T.float().cpu().numpy(), sample_rate)
        final = raw.with_suffix(".m4a")
        subprocess.run(
            ["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", TRIM_AND_NORMALISE, "-ac", "1", "-c:a", "aac", "-b:a", "96k", final],
            check=True,
        )
        raw.unlink()
        log.writerow([final.relative_to(output_dir), MODEL, sound["prompt"], sound.get("seed", 0), datetime.date.today()])


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("sound_list", type=Path)
    parser.add_argument("output_dir", type=Path)
    parser.add_argument("--takes", type=int, default=4)
    parser.add_argument("--only", nargs="*")
    args = parser.parse_args()

    sounds = yaml.safe_load(args.sound_list.read_text())
    if args.only:
        sounds = [sound for sound in sounds if sound["id"] in args.only]

    pipeline = StableAudioPipeline.from_pretrained(MODEL, torch_dtype=torch.float16).to("cuda")
    args.output_dir.mkdir(parents=True, exist_ok=True)
    with open(args.output_dir / "takes.csv", "a", newline="") as log_file:
        log = csv.writer(log_file)
        for sound in sounds:
            if len(list((args.output_dir / sound["id"]).glob("take_*.m4a"))) >= args.takes:
                print(f"skipping {sound['id']}: takes exist", flush=True)
                continue
            print(f"generating {sound['id']}", flush=True)
            generate(sound, pipeline, args.takes, args.output_dir, log)
            torch.cuda.empty_cache()


if __name__ == "__main__":
    main()
