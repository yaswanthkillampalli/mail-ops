from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sentence_transformers import SentenceTransformer
from transformers import pipeline

from routes import dashboard, inbox, ml_triage, monitoring, replies, tickets
from services.ml_service import load_staff_cache, ml_models, staff_cache


@asynccontextmanager
async def lifespan(app: FastAPI):
    ml_models["classifier"] = pipeline(
        "zero-shot-classification",
        model="MoritzLaurer/deberta-v3-base-zeroshot-v2.0",
    )
    ml_models["embedder"] = SentenceTransformer("all-MiniLM-L6-v2")
    load_staff_cache()
    yield
    ml_models.clear()
    staff_cache["records"] = []
    staff_cache["embeddings"] = None


app = FastAPI(title="Support Email Triage ML Service", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(dashboard.router)
app.include_router(inbox.router)
app.include_router(replies.router)
app.include_router(tickets.router)
app.include_router(monitoring.router)
app.include_router(ml_triage.router)
