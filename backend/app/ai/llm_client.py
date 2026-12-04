"""Cliente fino de LLM (Gemini / OpenAI) com fallback determinístico transparente."""
from __future__ import annotations

from typing import Optional
import httpx

from app.config import (
    GEMINI_API_KEY,
    GEMINI_MODEL,
    OPENAI_API_KEY,
    OPENAI_MODEL,
)


def generate_text_with_llm(
    system_prompt: str,
    user_prompt: str,
    temperature: float = 0.2,
    timeout_s: float = 20.0,
) -> tuple[Optional[str], str]:
    """
    Chama Gemini ou OpenAI apenas se a respectiva chave existir no .env.
    Caso contrário (ou em caso de erro de rede), retorna (None, "offline_deterministic")
    para que o sistema continue operando 100% com precisão determinística.
    """
    if GEMINI_API_KEY:
        url = (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{GEMINI_MODEL}:generateContent?key={GEMINI_API_KEY}"
        )
        payload = {
            "systemInstruction": {"parts": [{"text": system_prompt}]},
            "contents": [{"role": "user", "parts": [{"text": user_prompt}]}],
            "generationConfig": {"temperature": temperature, "maxOutputTokens": 1200},
        }
        try:
            with httpx.Client(timeout=timeout_s) as client:
                resp = client.post(url, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
                return text, f"llm:gemini/{GEMINI_MODEL}"
        except Exception:
            pass

    if OPENAI_API_KEY:
        url = "https://api.openai.com/v1/chat/completions"
        headers = {"Authorization": f"Bearer {OPENAI_API_KEY}", "Content-Type": "application/json"}
        payload = {
            "model": OPENAI_MODEL,
            "temperature": temperature,
            "messages": [
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": user_prompt},
            ],
        }
        try:
            with httpx.Client(timeout=timeout_s) as client:
                resp = client.post(url, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                text = data["choices"][0]["message"]["content"].strip()
                return text, f"llm:openai/{OPENAI_MODEL}"
        except Exception:
            pass

    return None, "offline_deterministic"
