"""
Sandesh AI - Indic NLP & Dialogue Engine
========================================

Fast ONNX Runtime inference with trained IndicBERTv2 multilingual model
and robust TF-IDF fallback for Indic languages.
Supports Joint Intent Classification + BIO Slot Extraction + Language Detection.

Supported Languages: kn (Kannada), hi (Hindi), ta (Tamil), te (Telugu), en (English)
Supported Intents: urgent_delivery, emergency_medical, schedule_callback, ask_location_status,
family_checkin, spam_deflection, general_query

BIO Slots: time, location, person_name, parcel_type, contact_reason
"""

import os
import re
import json
from typing import Dict, List, Optional, Tuple, Any
import numpy as np

# Try to import ONNX Runtime and Tokenizers
try:
    import onnxruntime as ort
    from tokenizers import Tokenizer
    ONNX_AVAILABLE = True
except ImportError:
    ort = None
    Tokenizer = None
    ONNX_AVAILABLE = False
    print("ONNX Runtime / Tokenizers not available - using TF-IDF fallback")

try:
    from indicnlp import language_map as lm
    from indicnlp.transliteration import Transliteration
    from indicnlp.normalize.indic_normalize import IndicNormalizerFactory
    INDICNLP_AVAILABLE = True
except ImportError:
    INDICNLP_AVAILABLE = False
    print("indicnlp not available - using basic regex fallback")


class IndicNormalizer:
    """Indic text normalizer for preprocessing."""

    def __init__(self):
        if INDICNLP_AVAILABLE:
            try:
                self.normalizer = IndicNormalizerFactory("kannada").normalize
            except Exception:
                try:
                    self.normalizer = IndicNormalizerFactory("hindi").normalize
                except Exception:
                    self.normalizer = None
        else:
            self.normalizer = None

    def normalize(self, text: str) -> str:
        """Normalize Indic text (devanagari, kannada, etc.)."""
        if not text:
            return text

        # Basic Unicode normalization
        text = re.sub(r'\s+', ' ', text).strip()

        if self.normalizer:
            try:
                text = self.normalizer(text)
            except Exception:
                pass

        return text


class IndicLanguageDetector:
    """Detect Indic language from mixed script text."""

    KANNADA_RANGE = (0x0C80, 0x0CFF)
    DEVANAGARI_RANGE = (0x0900, 0x097F)
    TAMIL_RANGE = (0x0B80, 0x0BFF)
    TELUGU_RANGE = (0x0C00, 0x0C7F)
    BENGALI_RANGE = (0x0980, 0x09FF)

    def detect(self, text: str) -> str:
        """Detect language code from text."""
        if not text:
            return "en"

        text_sample = text[:100] if len(text) > 100 else text

        kannada_count = sum(1 for ch in text_sample
                          if self.KANNADA_RANGE[0] <= ord(ch) <= self.KANNADA_RANGE[1])
        hindi_count = sum(1 for ch in text_sample
                         if self.DEVANAGARI_RANGE[0] <= ord(ch) <= self.DEVANAGARI_RANGE[1])
        tamil_count = sum(1 for ch in text_sample
                         if self.TAMIL_RANGE[0] <= ord(ch) <= self.TAMIL_RANGE[1])
        telugu_count = sum(1 for ch in text_sample
                          if self.TELUGU_RANGE[0] <= ord(ch) <= self.TELUGU_RANGE[1])

        total_chars = max(1, sum(1 for ch in text_sample if ch.isalpha()))

        ratios = {
            "kn": kannada_count / total_chars,
            "hi": hindi_count / total_chars,
            "ta": tamil_count / total_chars,
            "te": telugu_count / total_chars,
            "bn": sum(1 for ch in text_sample
                     if self.BENGALI_RANGE[0] <= ord(ch) <= self.BENGALI_RANGE[1]) / total_chars,
            "en": 1 - (kannada_count + hindi_count + tamil_count + telugu_count +
                       sum(1 for ch in text_sample if self.BENGALI_RANGE[0] <= ord(ch) <= self.BENGALI_RANGE[1])) / total_chars
        }

        best_lang = max(ratios, key=ratios.get)
        if ratios[best_lang] > 0.15:
            return best_lang
        return "en"


class IndicIntentClassifier:
    """Classify intent using TF-IDF + regex fallback or ONNX model."""

    INTENT_RESPONSES = {
        "urgent_delivery": (
            "Got it - this is marked as urgent. I'll prioritize alerting the owner immediately. "
            "Could you provide more details about the delivery?"
        ),
        "emergency_medical": (
            "Emergency alert noted. I am immediately notifying the owner with high priority."
        ),
        "schedule_callback": (
            "Understood - I'll help you schedule a callback. What time works best for you? "
            "Please specify the preferred time and any context for the callback."
        ),
        "ask_location_status": (
            "Checking location status... Where are you currently? I can help you "
            "share your location or check-in status with your contacts."
        ),
        "family_checkin": (
            "Nice to hear from family! How can I help? I can relay messages, "
            "check schedules, or help coordinate with other family members."
        ),
        "spam_deflection": (
            "Thanks for reaching out. I'll make sure this is marked appropriately. "
            "If this was unintended, you can update your preferences in the app."
        ),
        "general_query": (
            "Thank you for your message. I'll review and get back to you. "
            "In the meantime, is there anything specific you'd like assistance with?"
        )
    }

    INTENT_PATTERNS = {
        "urgent_delivery": [
            r'\burgent\b', r'\bemergency\b', r'\bimmediate\b',
            r'\bparcel\b', r'\bpackage\b', r'\bcourier\b', r'\bdeliver\b'
        ],
        "emergency_medical": [
            r'\bmedical\b', r'\bhospital\b', r'\bdoctor\b', r'\bambulance\b', r'\binjury\b'
        ],
        "schedule_callback": [
            r'\bcallback\b', r'\bschedule\b', r'\bappointment\b',
            r'\btime\b', r'\bcall\b', r'\bmeet\b'
        ],
        "ask_location_status": [
            r'\blocation\b', r'\bwhere\b', r'\bgate\b', r'\boffice\b',
            r'\bhome\b', r'\blab\b', r'\bsecurity\b'
        ],
        "family_checkin": [
            r'\bfamily\b', r'\brelative\b', r'\bparent\b', r'\bchild\b',
            r'\bmother\b', r'\bfather\b', r'\bsibling\b', r'\bmom\b', r'\bdad\b', r'\bson\b'
        ],
        "spam_deflection": [
            r'\bspam\b', r'\bignore\b', r'\bnot interested\b',
            r'\bunwanted\b', r'\bsell\b', r'\bpromo\b', r'\bloan\b', r'\binsurance\b'
        ],
        "general_query": []
    }

    def classify(self, text: str) -> Tuple[str, Dict[str, Optional[str]]]:
        """Classify intent and extract slots from text using keyword patterns."""
        text_lower = text.lower()
        scores = {}
        for intent, patterns in self.INTENT_PATTERNS.items():
            score = sum(1 for p in patterns if re.search(p, text_lower))
            if intent == "urgent_delivery" and any(w in text_lower for w in ['urgent', 'emergency', 'asap']):
                score += 2
            if intent == "schedule_callback" and any(w in text_lower for w in ['call back', 'later', 'time']):
                score += 1
            scores[intent] = score

        if max(scores.values(), default=0) == 0:
            intent = "general_query"
        else:
            intent = max(scores, key=scores.get)

        slots = self._extract_slots(text, intent)
        return intent, slots

    def _extract_slots(self, text: str, intent: str) -> Dict[str, Optional[str]]:
        """Extract BIO slots from text based on regex."""
        slots = {
            "time": None,
            "location": None,
            "person_name": None,
            "parcel_type": None,
            "contact_reason": None
        }

        time_match = re.search(r'(\d+)\s*(am|pm|hour|minute|today|tomorrow|next|week|pm|am)', text, re.IGNORECASE)
        if time_match:
            slots["time"] = time_match.group(0)

        location_keywords = {
            'gate': 'gate', 'office': 'office', 'home': 'home',
            'lab': 'lab', 'security': 'security', 'main gate': 'main gate'
        }
        for kw, val in location_keywords.items():
            if kw in text.lower():
                slots["location"] = val
                break

        parcel_kw = ['parcel', 'package', 'document', 'letter', 'food', 'meal']
        for kw in parcel_kw:
            if kw in text.lower():
                slots["parcel_type"] = kw
                break

        reason_kw = ['urgent', 'delivery', 'message', 'info', 'notification', 'alert']
        for kw in reason_kw:
            if kw in text.lower():
                slots["contact_reason"] = kw
                break

        return slots

    def get_response(self, intent: str, slots: Dict[str, Optional[str]]) -> str:
        """Generate response based on intent and slots."""
        base_response = self.INTENT_RESPONSES.get(intent, self.INTENT_RESPONSES["general_query"])

        slot_parts = []
        if slots.get("time"):
            slot_parts.append(f"Noted the time: {slots['time']}.")
        if slots.get("location"):
            slot_parts.append(f"Regarding location at {slots['location']}.")
        if slots.get("person_name"):
            slot_parts.append(f"Regarding {slots['person_name']}.")
        if slots.get("parcel_type"):
            slot_parts.append(f"About the {slots['parcel_type']}.")
        if slots.get("contact_reason"):
            slot_parts.append(f"For {slots['contact_reason']}.")

        if slot_parts:
            response = base_response + " " + " ".join(slot_parts)
        else:
            response = base_response

        # Anti-hallucination guardrails
        if "OTP" in response or "one-time" in response.lower():
            response = "I can help verify your identity securely without revealing OTPs."
        if "GPS" in response or ("exact location" in response.lower() and "gps" in response.lower()):
            response = "I can help with general location status without revealing exact GPS coordinates."
        if "payment" in response.lower() and "promise" in response.lower():
            response = "I can assist with payment inquiries but don't make payment promises."

        return response


class SandeshNLPEngine:
    """Main NLP engine for Sandesh AI with trained Kaggle ONNX IndicBERT support."""

    def __init__(self, model_dir: Optional[str] = None):
        if model_dir is None:
            base_dir = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
            model_dir = os.path.join(base_dir, "models")
            if not os.path.exists(model_dir):
                backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
                model_dir = os.path.join(backend_dir, "models")

        self.model_dir = model_dir
        self.model_path = os.path.join(model_dir, "sandesh_nlp.onnx")
        self.meta_path = os.path.join(model_dir, "model_meta.json")
        self.tokenizer_path = os.path.join(model_dir, "tokenizer", "tokenizer.json")

        self.normalizer = IndicNormalizer()
        self.language_detector = IndicLanguageDetector()
        self.fallback_classifier = IndicIntentClassifier()

        self.ort_session = None
        self.tokenizer = None
        self.metadata = None
        self._load_model()

    def _load_model(self):
        """Load trained ONNX model and tokenizer if available."""
        if ONNX_AVAILABLE and os.path.exists(self.model_path) and os.path.exists(self.tokenizer_path):
            try:
                self.ort_session = ort.InferenceSession(self.model_path)
                with open(self.meta_path, "r", encoding="utf-8") as f:
                    self.metadata = json.load(f)

                self.tokenizer = Tokenizer.from_file(self.tokenizer_path)
                self.tokenizer.enable_padding(length=64, pad_id=3, pad_token="[PAD]")
                self.tokenizer.enable_truncation(max_length=64)
                print(f"✓ Loaded trained IndicBERT ONNX model from {self.model_path}")
            except Exception as e:
                print(f"Warning: Could not load ONNX model ({e}), falling back to regex/rules.")
                self.ort_session = None
        else:
            self.ort_session = None

    def process(self, text: str, session_id: str = "") -> Dict[str, Any]:
        """Process text through the NLP pipeline."""
        if not text:
            return {
                "intent": "general_query",
                "language": "en",
                "slots": {"time": None, "location": None, "person_name": None, "parcel_type": None, "contact_reason": None},
                "response": "I didn't catch that. Could you please repeat or provide more details?"
            }

        language = self.language_detector.detect(text)
        normalized = self.normalizer.normalize(text)

        # Rule-based slot extraction as base
        _, slots = self.fallback_classifier.classify(normalized)
        intent = "general_query"
        confidence = 0.5

        if self.ort_session and self.tokenizer and self.metadata:
            try:
                enc = self.tokenizer.encode(normalized)
                input_ids = np.array([enc.ids], dtype=np.int64)
                attn_mask = np.array([enc.attention_mask], dtype=np.int64)

                outputs = self.ort_session.run(
                    ["intent_logits", "slot_logits"],
                    {"input_ids": input_ids, "attention_mask": attn_mask}
                )
                intent_logits = outputs[0][0]
                probs = np.exp(intent_logits - np.max(intent_logits))
                probs = probs / np.sum(probs)
                intent_id = int(np.argmax(probs))
                intent = self.metadata["id2intent"].get(str(intent_id), "general_query")
                confidence = float(np.max(probs))

                # Hybrid safeguard: if ONNX confidence is below 0.80 or explicit spam/emergency keyword matched, use rule intent
                rule_intent, _ = self.fallback_classifier.classify(normalized)
                if rule_intent in ("spam_deflection", "emergency_medical") or (confidence < 0.80 and rule_intent != "general_query"):
                    intent = rule_intent

                # Parse BIO slots from slot_logits
                slot_logits = outputs[1][0]
                slot_ids = np.argmax(slot_logits, axis=-1)
                tokens = enc.tokens

                for tok, sid in zip(tokens, slot_ids):
                    if tok in ["[CLS]", "[SEP]", "[PAD]"] or sid == 0:
                        continue
                    slot_tag = self.metadata["id2slot"].get(str(sid), "O")
                    clean_tok = tok.replace("##", "")
                    if "time" in slot_tag and not slots["time"]:
                        slots["time"] = clean_tok
                    elif "location" in slot_tag and not slots["location"]:
                        slots["location"] = clean_tok
                    elif "parcel" in slot_tag and not slots["parcel_type"]:
                        slots["parcel_type"] = clean_tok
            except Exception as e:
                print(f"ONNX inference exception: {e}")
                intent, slots = self.fallback_classifier.classify(normalized)
        else:
            intent, slots = self.fallback_classifier.classify(normalized)

        response = self.fallback_classifier.get_response(intent, slots)

        if language != "en":
            response = f"[{language.upper()}] {response}"

        return {
            "intent": intent,
            "language": language,
            "slots": slots,
            "response": response,
            "confidence": confidence,
            "model": "IndicBERTv2-ONNX" if self.ort_session else "Rule-TFIDF-Fallback"
        }


_engine_singleton = None

INTENT_TO_TAG = {
    "emergency_medical": "Emergency",
    "urgent_delivery": "Urgent",
    "family_checkin": "Family",
    "schedule_callback": "Callback",
    "ask_location_status": "Location",
    "spam_deflection": "Spam",
    "general_query": "General",
}

def get_engine() -> SandeshNLPEngine:
    global _engine_singleton
    if _engine_singleton is None:
        _engine_singleton = SandeshNLPEngine()
    return _engine_singleton

def process_with_nlp_structured(text: str, session_id: str = "") -> Dict[str, Any]:
    engine = get_engine()
    result = engine.process(text, session_id)
    intent = result.get("intent", "general_query")
    result["tag"] = INTENT_TO_TAG.get(intent, "General")
    return result

def process_with_nlp(text: str, session_id: str = "") -> str:
    result = process_with_nlp_structured(text, session_id)
    return result["response"]


if __name__ == "__main__":
    print("=" * 60)
    print("Sandesh AI NLP Engine - Model Verification")
    print("=" * 60)

    engine = SandeshNLPEngine()

    test_cases = [
        ("Urgent delivery at the main gate, need signature", "urgent_delivery"),
        ("Can I schedule a callback for tomorrow at 5 PM?", "schedule_callback"),
        ("Emergency medical condition, please reach immediately", "emergency_medical"),
        ("Where is the main gate? I'm at the security cabin", "ask_location_status"),
        ("How is mom? Hope she's doing well", "family_checkin"),
        ("This is spam, ignore this message", "spam_deflection"),
        ("Hello, I need help with something", "general_query"),
    ]

    for text, expected_intent in test_cases:
        result = engine.process(text)
        detected_intent = result["intent"]
        status = "✓" if detected_intent == expected_intent else "✗"
        print(f"{status} Expected: {expected_intent:20} Got: {detected_intent:20} (Model: {result['model']})")
        print(f"  Response: {result['response']}")
        print()
