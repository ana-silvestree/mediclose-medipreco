"""Entrypoint FastAPI do MediClose (Medipreço — O Fechamento do Mês)."""
from __future__ import annotations

from pathlib import Path
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.api.routes import router
from app.config import PROJECT_ROOT

app = FastAPI(
    title="MediClose — Motor de Fechamento Auditável & CS",
    description=(
        "Motor determinístico modular de faturamento B2B sobre histórico bitemporal de eventos "
        "com inteligência numérica de Customer Success para a Medipreço."
    ),
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "http://localhost:8000", "http://127.0.0.1:8000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)

# Se o build do frontend existir em frontend/dist, serve diretamente pela API em modo produção/demo
FRONTEND_DIST = PROJECT_ROOT / "frontend" / "dist"
if FRONTEND_DIST.exists():
    app.mount("/", StaticFiles(directory=str(FRONTEND_DIST), html=True), name="frontend")
