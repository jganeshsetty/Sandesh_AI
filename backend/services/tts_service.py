from collections import OrderedDict
import os
import re
from typing import AsyncIterator, Literal, Tuple

import edge_tts
import httpx

SARVAM_STREAM_URL = "https://api.sarvam.ai/text-to-speech/stream"
SARVAM_TIMEOUT_SECONDS = 3.0
MAX_TTS_CHARS = 220
TTS_CACHE_MAX_ITEMS = 64
TTS_CACHE_MAX_BYTES = 300_000

# In-memory LRU cache: (text, lang_code, gender) -> (mp3_bytes, provider)
_TTS_LRU_CACHE: OrderedDict[Tuple[str, str, str], Tuple[bytes, Literal["sarvam", "edge-tts"]]] = OrderedDict()

SUPPORTED_SARVAM_LANGS = {
    "en-IN",
    "hi-IN",
    "kn-IN",
    "ta-IN",
    "te-IN",
    "gu-IN",
    "bn-IN",
    "ml-IN",
    "mr-IN",
    "pa-IN",
    "od-IN",
}

LANG_ALIAS_TO_BCP47 = {
    "en": "en-IN",
    "en-in": "en-IN",
    "english": "en-IN",
    "hi": "hi-IN",
    "hi-in": "hi-IN",
    "hindi": "hi-IN",
    "kn": "kn-IN",
    "kn-in": "kn-IN",
    "kannada": "kn-IN",
    "ta": "ta-IN",
    "ta-in": "ta-IN",
    "tamil": "ta-IN",
    "te": "te-IN",
    "te-in": "te-IN",
    "telugu": "te-IN",
    "gu": "gu-IN",
    "gu-in": "gu-IN",
    "gujarati": "gu-IN",
    "bn": "bn-IN",
    "bn-in": "bn-IN",
    "bengali": "bn-IN",
    "ml": "ml-IN",
    "ml-in": "ml-IN",
    "malayalam": "ml-IN",
    "mr": "mr-IN",
    "mr-in": "mr-IN",
    "marathi": "mr-IN",
    "pa": "pa-IN",
    "pa-in": "pa-IN",
    "punjabi": "pa-IN",
    "od": "od-IN",
    "or": "od-IN",
    "od-in": "od-IN",
    "or-in": "od-IN",
    "odia": "od-IN",
}

SARVAM_SPEAKERS = {
    "male": "shubh_enhi_companion",
    "female": "ishita_enhi_companion",
}

EDGE_TTS_VOICES = {
    "en-IN": {"male": "en-IN-PrabhatNeural", "female": "en-IN-NeerjaExpressiveNeural"},
    "hi-IN": {"male": "hi-IN-MadhurNeural", "female": "hi-IN-SwaraNeural"},
    "kn-IN": {"male": "kn-IN-GaganNeural", "female": "kn-IN-SapnaNeural"},
    "ta-IN": {"male": "ta-IN-ValluvarNeural", "female": "ta-IN-PallaviNeural"},
    "te-IN": {"male": "te-IN-MohanNeural", "female": "te-IN-ShrutiNeural"},
    "gu-IN": {"male": "gu-IN-NiranjanNeural", "female": "gu-IN-DhwaniNeural"},
    "bn-IN": {"male": "bn-IN-BashkarNeural", "female": "bn-IN-TanishaaNeural"},
    "ml-IN": {"male": "ml-IN-MidhunNeural", "female": "ml-IN-SobhanaNeural"},
    "mr-IN": {"male": "mr-IN-ManoharNeural", "female": "mr-IN-AarohiNeural"},
    "pa-IN": {"male": "pa-IN-OjasNeural", "female": "pa-IN-VaaniNeural"},
    "od-IN": {"male": "or-IN-SukantNeural", "female": "or-IN-SubhasiniNeural"},
}


def normalize_language_code(language: str | None) -> str:
    if not language:
        return "en-IN"
    trimmed = language.strip()
    if trimmed in SUPPORTED_SARVAM_LANGS:
        return trimmed
    return LANG_ALIAS_TO_BCP47.get(trimmed.lower(), "en-IN")


def normalize_gender(gender: str | None) -> Literal["male", "female"]:
    return "male" if (gender or "").strip().lower() == "male" else "female"


def clean_tts_text(text: str) -> str:
    cleaned = re.sub(r"^\[[A-Z]+\]\s*", "", text or "")
    cleaned = re.sub(r"[*_`#~|]+", "", cleaned)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    if len(cleaned) <= MAX_TTS_CHARS:
        return cleaned
    # Trim cleanly at sentence boundary to avoid burning Sarvam characters
    cutoff = cleaned[:MAX_TTS_CHARS]
    for sep in (". ", "! ", "? ", "। "):
        idx = cutoff.rfind(sep)
        if idx >= 40:
            return cutoff[: idx + 1].strip()
    space_idx = cutoff.rfind(" ")
    return (cutoff[:space_idx] if space_idx >= 40 else cutoff).strip()


def _cache_get(key: Tuple[str, str, str]) -> Tuple[bytes, Literal["sarvam", "edge-tts"]] | None:
    hit = _TTS_LRU_CACHE.get(key)
    if hit is not None:
        _TTS_LRU_CACHE.move_to_end(key)
    return hit


def _cache_put(key: Tuple[str, str, str], audio_bytes: bytes, provider: Literal["sarvam", "edge-tts"]) -> None:
    if not audio_bytes or len(audio_bytes) > TTS_CACHE_MAX_BYTES:
        return
    _TTS_LRU_CACHE[key] = (audio_bytes, provider)
    _TTS_LRU_CACHE.move_to_end(key)
    while len(_TTS_LRU_CACHE) > TTS_CACHE_MAX_ITEMS:
        _TTS_LRU_CACHE.popitem(last=False)


async def _stream_edge_tts(text: str, lang_code: str, gender: Literal["male", "female"]) -> AsyncIterator[bytes]:
    voices = EDGE_TTS_VOICES.get(lang_code, EDGE_TTS_VOICES["en-IN"])
    voice_name = voices.get(gender, voices["female"])
    try:
        communicate = edge_tts.Communicate(text, voice_name)
        async for chunk in communicate.stream():
            if chunk.get("type") == "audio" and chunk.get("data"):
                yield chunk["data"]
    except Exception:
        fallback_voice = EDGE_TTS_VOICES["en-IN"][gender]
        if fallback_voice != voice_name:
            communicate = edge_tts.Communicate(text, fallback_voice)
            async for chunk in communicate.stream():
                if chunk.get("type") == "audio" and chunk.get("data"):
                    yield chunk["data"]


async def get_tts_stream(
    text: str,
    language: str | None = "en-IN",
    gender: str | None = "female",
) -> Tuple[AsyncIterator[bytes], Literal["sarvam", "edge-tts"]]:
    """
    Prepare an async MP3 byte stream using Sarvam AI (bulbul:v4-flash) as primary
    and edge-tts as a zero-cost automatic fallback.
    """
    clean_text = clean_tts_text(text)
    if not clean_text:
        raise ValueError("Text for TTS cannot be empty")

    lang_code = normalize_language_code(language)
    norm_gender = normalize_gender(gender)
    cache_key = (clean_text, lang_code, norm_gender)
    cached = _cache_get(cache_key)
    if cached is not None:
        cached_bytes, cached_provider = cached

        async def cached_generator() -> AsyncIterator[bytes]:
            yield cached_bytes

        return cached_generator(), cached_provider

    sarvam_key = os.getenv("SARVAM_API_KEY", "").strip()

    if sarvam_key:
        speaker_id = SARVAM_SPEAKERS[norm_gender]
        payload = {
            "text": clean_text,
            "target_language_code": lang_code,
            "speaker": speaker_id,
            "model": "bulbul:v4-flash",
            "output_audio_codec": "mp3",
            "speech_sample_rate": 22050,
            "enable_preprocessing": True,
        }
        headers = {
            "api-subscription-key": sarvam_key,
            "Content-Type": "application/json",
        }
        timeout = httpx.Timeout(connect=SARVAM_TIMEOUT_SECONDS, read=12.0, write=SARVAM_TIMEOUT_SECONDS, pool=SARVAM_TIMEOUT_SECONDS)
        client = httpx.AsyncClient(timeout=timeout)
        try:
            stream_ctx = client.stream("POST", SARVAM_STREAM_URL, json=payload, headers=headers)
            response = await stream_ctx.__aenter__()
            if response.status_code == 200:
                byte_iter = response.aiter_bytes(chunk_size=4096)
                first_chunk = b""
                async for chunk in byte_iter:
                    if chunk:
                        first_chunk = chunk
                        break
                if first_chunk:
                    async def sarvam_generator() -> AsyncIterator[bytes]:
                        collected = bytearray(first_chunk)
                        try:
                            yield first_chunk
                            async for rest in byte_iter:
                                if rest:
                                    if len(collected) <= TTS_CACHE_MAX_BYTES:
                                        collected.extend(rest)
                                    yield rest
                            _cache_put(cache_key, bytes(collected), "sarvam")
                        finally:
                            await stream_ctx.__aexit__(None, None, None)
                            await client.aclose()

                    return sarvam_generator(), "sarvam"

            await stream_ctx.__aexit__(None, None, None)
            await client.aclose()
        except Exception:
            try:
                await client.aclose()
            except Exception:
                pass

    async def edge_cached_generator() -> AsyncIterator[bytes]:
        collected = bytearray()
        async for chunk in _stream_edge_tts(clean_text, lang_code, norm_gender):
            if len(collected) <= TTS_CACHE_MAX_BYTES:
                collected.extend(chunk)
            yield chunk
        _cache_put(cache_key, bytes(collected), "edge-tts")

    return edge_cached_generator(), "edge-tts"
