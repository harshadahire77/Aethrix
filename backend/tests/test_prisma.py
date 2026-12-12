import wave

import pytest

from app.services.voice.prisma import (
    FRAME_SIZE,
    audio_frames,
    read_pcm_audio,
)


def test_audio_frame_size():
    audio = b"\x01" * 2500

    frames = list(audio_frames(audio))

    assert len(frames) == 3

    assert all(len(frame) == FRAME_SIZE for frame in frames)


def test_last_frame_padding():
    audio = b"\x01" * 1100

    frames = list(audio_frames(audio))

    assert frames[-1][:76] == b"\x01" * 76

    assert frames[-1][76:] == b"\x00" * 948


def test_empty_audio_frames():
    assert list(audio_frames(b"")) == []


def test_valid_wav(tmp_path):
    path = tmp_path / "sample.wav"

    pcm = b"\x00" * 32000

    with wave.open(str(path), "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(16000)
        audio.writeframes(pcm)

    assert read_pcm_audio(path) == pcm


def test_invalid_sample_rate(tmp_path):
    path = tmp_path / "invalid.wav"

    with wave.open(str(path), "wb") as audio:
        audio.setnchannels(1)
        audio.setsampwidth(2)
        audio.setframerate(8000)
        audio.writeframes(b"\x00" * 16000)

    with pytest.raises(ValueError):
        read_pcm_audio(path)


def test_missing_audio(tmp_path):
    with pytest.raises(FileNotFoundError):
        read_pcm_audio(tmp_path / "missing.wav")
