"""
CV Havuzu (Candidate Pool) API
Provides endpoints for uploading CVs to a general pool, parsing them with
Gemini on upload, and matching pool candidates against a job posting.
"""

from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from middleware.auth import verify_token
from services.gemini_service import gemini_service
from config import settings
from models.schemas import (
    CVPoolUploadResponse,
    CVPoolCandidateResponse,
    CVPoolMatchRequest,
    CVPoolMatchResponse,
    CVPoolMatchResult,
)
from models.database import get_db, CVPool
from typing import Dict, List
from datetime import datetime
import logging
import uuid
import io

from minio import Minio
from minio.error import S3Error

router = APIRouter()
logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx"}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


def _get_minio_client() -> Minio:
    """Return a MinIO client using the internal (container-reachable) URL.
    On Windows with Docker Desktop, host.docker.internal also resolves from
    the host machine, so presigned URLs generated with this client are
    browser-accessible without any host substitution.
    """
    url = settings.minio_url.replace("http://", "").replace("https://", "")
    secure = settings.minio_url.startswith("https://")
    return Minio(
        url,
        access_key=settings.minio_access_key,
        secret_key=settings.minio_secret_key,
        secure=secure,
    )


def _ensure_bucket(client: Minio, bucket: str) -> None:
    """Create bucket if it does not exist."""
    try:
        if not client.bucket_exists(bucket):
            client.make_bucket(bucket)
            logger.info(f"Created MinIO bucket: {bucket}")
    except S3Error as e:
        logger.warning(f"Could not ensure bucket '{bucket}': {e}")


def _format_candidate(row: CVPool) -> CVPoolCandidateResponse:
    return CVPoolCandidateResponse(
        id=row.id,
        full_name=row.full_name,
        email=row.email,
        phone=row.phone,
        experience_years=row.experience_years,
        work_domain=row.work_domain,
        education=row.education,
        skills=row.skills,
        summary=row.summary,
        cv_file_name=row.cv_file_name,
        cv_url=row.cv_url,
        created_at=row.created_at.isoformat() if row.created_at else None,
    )


# ─────────────────────────────────────────────────────────
# POST /cv-pool/upload
# ─────────────────────────────────────────────────────────
@router.post(
    "/cv-pool/upload",
    response_model=CVPoolUploadResponse,
    summary="CV Havuzuna CV Yükle",
    description="""
    CV dosyasını havuza yükler.
    1. Dosyayı MinIO'ya kaydeder  
    2. Gemini ile aday profilini çıkarır (ad, email, telefon, deneyim, alan, okul, yetenekler, özet)  
    3. Profili veritabanına kaydeder  
    **Desteklenen formatlar:** PDF, DOC, DOCX (maks 10 MB)
    """,
)
async def upload_cv_to_pool(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
    file: UploadFile = File(..., description="CV dosyası (PDF/DOC/DOCX)"),
) -> CVPoolUploadResponse:
    user_id = token.get("sub")
    user_email = token.get("email")
    company_id = token.get("https://koberp.com/companyId", "default")

    # --- Validation ---
    if not file.filename:
        raise HTTPException(status_code=400, detail="Dosya adı eksik")

    ext = "." + file.filename.rsplit(".", 1)[-1].lower() if "." in file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Geçersiz dosya formatı. Desteklenen: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    file_bytes = await file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(status_code=400, detail="Dosya boyutu 10 MB'ı geçemez")

    # --- Upload to MinIO ---
    object_name = f"{company_id}/{settings.cv_pool_prefix}/{uuid.uuid4()}{ext}"
    try:
        client = _get_minio_client()
        _ensure_bucket(client, settings.minio_bucket_name)
        client.put_object(
            settings.minio_bucket_name,
            object_name,
            io.BytesIO(file_bytes),
            length=len(file_bytes),
            content_type=file.content_type or "application/octet-stream",
        )
        # Presigned URL — host.docker.internal resolves on Windows host too
        cv_url = client.presigned_get_object(
            settings.minio_bucket_name, object_name, expires=__import__("datetime").timedelta(days=7)
        )
        logger.info(f"CV uploaded to MinIO: {object_name}")
    except Exception as e:
        logger.error(f"MinIO upload failed: {e}")
        raise HTTPException(status_code=500, detail=f"Dosya yüklenemedi: {str(e)}")

    # --- Extract profile with Gemini ---
    try:
        profile = await gemini_service.extract_cv_profile(file_bytes, file.filename)
    except Exception as e:
        logger.error(f"Profile extraction failed: {e}")
        profile = {}

    # --- Save to DB ---
    candidate = CVPool(
        user_id=user_id,
        user_email=user_email,
        full_name=profile.get("full_name"),
        email=profile.get("email"),
        phone=profile.get("phone"),
        experience_years=profile.get("experience_years", 0),
        work_domain=profile.get("work_domain"),
        education=profile.get("education"),
        skills=profile.get("skills"),
        summary=profile.get("summary"),
        company_id=company_id,
        cv_file_name=file.filename,
        minio_object_name=object_name,
        cv_url=cv_url,
        status="active",
    )
    db.add(candidate)
    await db.commit()
    await db.refresh(candidate)
    logger.info(f"Candidate saved to pool with ID: {candidate.id}")

    return CVPoolUploadResponse(
        id=candidate.id,
        full_name=candidate.full_name,
        email=candidate.email,
        phone=candidate.phone,
        experience_years=candidate.experience_years,
        work_domain=candidate.work_domain,
        education=candidate.education,
        skills=candidate.skills,
        summary=candidate.summary,
        cv_file_name=candidate.cv_file_name,
        cv_url=candidate.cv_url,
        created_at=candidate.created_at.isoformat() if candidate.created_at else None,
    )


# ─────────────────────────────────────────────────────────
# GET /cv-pool
# ─────────────────────────────────────────────────────────
@router.get(
    "/cv-pool",
    response_model=List[CVPoolCandidateResponse],
    summary="Aday Havuzunu Listele",
)
async def list_cv_pool(
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
) -> List[CVPoolCandidateResponse]:
    company_id = token.get("https://koberp.com/companyId", "default")
    result = await db.execute(
        select(CVPool)
        .where(CVPool.status == "active", CVPool.company_id == company_id)
        .order_by(CVPool.created_at.desc())
    )
    rows = result.scalars().all()
    return [_format_candidate(r) for r in rows]


# ─────────────────────────────────────────────────────────
# DELETE /cv-pool/{id}
# ─────────────────────────────────────────────────────────
@router.delete(
    "/cv-pool/{candidate_id}",
    summary="Adayı Havuzdan Kaldır",
)
async def delete_cv_from_pool(
    candidate_id: int,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
) -> Dict:
    result = await db.execute(select(CVPool).where(CVPool.id == candidate_id))
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Aday bulunamadı")

    # Delete from MinIO
    if candidate.minio_object_name:
        try:
            client = _get_minio_client()
            client.remove_object(settings.minio_bucket_name, candidate.minio_object_name)
            logger.info(f"Deleted MinIO object: {candidate.minio_object_name}")
        except Exception as e:
            logger.warning(f"MinIO delete failed (continuing): {e}")

    await db.delete(candidate)
    await db.commit()
    logger.info(f"Candidate {candidate_id} removed from pool")
    return {"message": "Aday havuzdan kaldırıldı", "id": candidate_id}


# ─────────────────────────────────────────────────────────
# GET /cv-pool/{id}/url  — fresh presigned download URL
# ─────────────────────────────────────────────────────────
@router.get(
    "/cv-pool/{candidate_id}/url",
    summary="CV İndirme/Görüntüleme URL'si Al",
)
async def get_cv_url(
    candidate_id: int,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
) -> Dict:
    company_id = token.get("https://koberp.com/companyId", "default")
    result = await db.execute(
        select(CVPool).where(CVPool.id == candidate_id, CVPool.company_id == company_id)
    )
    candidate = result.scalar_one_or_none()
    if not candidate:
        raise HTTPException(status_code=404, detail="Aday bulunamadı")

    if not candidate.minio_object_name:
        raise HTTPException(status_code=404, detail="CV dosyası bulunamadı")

    try:
        minio = _get_minio_client()
        import datetime as dt
        url = minio.presigned_get_object(
            settings.minio_bucket_name,
            candidate.minio_object_name,
            expires=dt.timedelta(hours=2),
        )
    except Exception as e:
        logger.error(f"Presign failed: {e}")
        raise HTTPException(status_code=500, detail=f"URL oluşturulamadı: {str(e)}")

    return {"url": url, "filename": candidate.cv_file_name}


# ─────────────────────────────────────────────────────────
# POST /cv-pool/match-job
# ─────────────────────────────────────────────────────────
@router.post(
    "/cv-pool/match-job",
    response_model=CVPoolMatchResponse,
    summary="İş İlanı için En Uygun Adayları Bul",
    description="""
    Aday havuzundaki tüm adayları bir iş ilanına göre sıralar.
    CVler tekrar okunan **değil** — yalnızca daha önce çıkarılmış metin profiller kullanılır.
    Bu sayede hızlı ve token-verimli bir eşleştirme yapılır.
    """,
)
async def match_pool_to_job(
    request: CVPoolMatchRequest,
    token: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
) -> CVPoolMatchResponse:
    # Load all active candidates for this company
    company_id = token.get("https://koberp.com/companyId", "default")
    result = await db.execute(
        select(CVPool).where(CVPool.status == "active", CVPool.company_id == company_id)
    )
    rows = result.scalars().all()

    if not rows:
        return CVPoolMatchResponse(
            job_title=request.job_title,
            total_candidates=0,
            results=[],
        )

    # Build lightweight candidate dicts (no CV bytes)
    candidates = [
        {
            "id": r.id,
            "full_name": r.full_name,
            "email": r.email,
            "phone": r.phone,
            "experience_years": r.experience_years,
            "work_domain": r.work_domain,
            "education": r.education,
            "skills": r.skills,
            "summary": r.summary,
            "cv_file_name": r.cv_file_name,
            "cv_url": r.cv_url,
        }
        for r in rows
    ]

    # Ask Gemini to rank
    match_scores = await gemini_service.match_candidates_to_job(
        candidates=candidates,
        job_title=request.job_title,
        job_description=request.job_description,
        job_requirements=request.job_requirements,
        limit=request.limit,
    )

    # Build response — merge Gemini scores back with candidate data
    candidate_map = {c["id"]: c for c in candidates}
    results: List[CVPoolMatchResult] = []
    for score_item in match_scores:
        cid = score_item.get("candidate_id")
        if cid not in candidate_map:
            continue
        cdata = candidate_map[cid]
        results.append(
            CVPoolMatchResult(
                candidate_id=cid,
                full_name=cdata.get("full_name"),
                email=cdata.get("email"),
                phone=cdata.get("phone"),
                experience_years=cdata.get("experience_years"),
                work_domain=cdata.get("work_domain"),
                education=cdata.get("education"),
                skills=cdata.get("skills"),
                summary=cdata.get("summary"),
                cv_file_name=cdata.get("cv_file_name"),
                cv_url=cdata.get("cv_url"),
                match_score=int(score_item.get("match_score", 0)),
                match_reasoning=score_item.get("match_reasoning"),
            )
        )

    return CVPoolMatchResponse(
        job_title=request.job_title,
        total_candidates=len(rows),
        results=results,
    )
