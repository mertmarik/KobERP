from fastapi import APIRouter, UploadFile, File, Depends, HTTPException, Form
from sqlalchemy.ext.asyncio import AsyncSession
from middleware.auth import verify_token
from services.gemini_service import gemini_service
from models.schemas import ReceiptAnalysisResponse
from models.database import get_db, ReceiptAnalysis
from typing import Dict, Optional
from PIL import Image
from datetime import datetime
from decimal import Decimal
import io
import logging
import httpx
import time

router = APIRouter()
logger = logging.getLogger(__name__)

ALLOWED_EXTENSIONS = {'.jpg', '.jpeg', '.png', '.gif', '.bmp', '.tiff', '.tif'}
ALLOWED_MIME_TYPES = {'image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/tiff'}
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB


@router.post(
    "/analyze-receipt",
    response_model=ReceiptAnalysisResponse,
    summary="Fiş/Fatura AI Analizi (Masraf Yönetimi)",
    description="""
    Masraf yönetimi için fiş veya fatura görselini AI ile analiz eder.
    
    Çıkarılan bilgiler: tarih, tutar, KDV oranı/tutarı, vergi no, satıcı bilgisi,
    kategori (Yemek/Ulaşım/Konaklama/Yakıt/Ofis Malzemesi), muhasebe kodu.
    
    **Desteklenen Formatlar:** JPG, PNG, GIF, BMP, TIFF (max 10MB)
    """
)
async def analyze_receipt(
    token_payload: Dict = Depends(verify_token),
    db: AsyncSession = Depends(get_db),
    file: Optional[UploadFile] = File(None, description="Fiş/fatura görseli"),
    image_url: Optional[str] = Form(None, description="Fiş/fatura görsel URL'si")
) -> ReceiptAnalysisResponse:
    try:
        start_time = time.time()
        file_contents = None
        file_name = None

        if file is None and image_url is None:
            raise HTTPException(status_code=400, detail="Lütfen bir dosya yükleyin veya image_url gönderin")
        if file is not None and image_url is not None:
            raise HTTPException(status_code=400, detail="Hem dosya hem URL gönderilemez, birini seçin")

        # File upload
        if file is not None:
            if file.filename:
                ext = '.' + file.filename.rsplit('.', 1)[-1].lower()
                if ext not in ALLOWED_EXTENSIONS:
                    raise HTTPException(status_code=400, detail=f"Geçersiz dosya formatı. Desteklenen: {', '.join(ALLOWED_EXTENSIONS)}")
            if file.content_type not in ALLOWED_MIME_TYPES:
                raise HTTPException(status_code=400, detail=f"Geçersiz MIME tipi. Desteklenen: {', '.join(ALLOWED_MIME_TYPES)}")
            file_contents = await file.read()
            if len(file_contents) > MAX_FILE_SIZE:
                raise HTTPException(status_code=400, detail="Dosya boyutu 10MB'ı aşamaz")
            file_name = file.filename

        # URL download
        elif image_url is not None:
            try:
                async with httpx.AsyncClient(timeout=30.0, verify=False) as client:
                    response = await client.get(image_url)
                    response.raise_for_status()
                    file_contents = response.content
                    file_name = image_url.split('/')[-1].split('?')[0] if '/' in image_url else "receipt_from_url"
            except httpx.HTTPError as e:
                raise HTTPException(status_code=400, detail=f"URL'den görsel indirilemedi: {str(e)}")

        # Validate image
        try:
            img = Image.open(io.BytesIO(file_contents))
            img.verify()
        except Exception:
            raise HTTPException(status_code=400, detail="Geçersiz görsel dosyası")

        # Analyze with Gemini
        result = gemini_service.analyze_receipt(file_contents)
        processing_time = int((time.time() - start_time) * 1000)

        # Parse date
        parsed_date = None
        if result.get('tarih'):
            try:
                parsed_date = datetime.strptime(result['tarih'], '%d/%m/%Y').date()
            except (ValueError, TypeError):
                pass

        # Save to database
        analysis = ReceiptAnalysis(
            user_id=token_payload.get('sub', ''),
            user_email=token_payload.get('email', ''),
            tarih=parsed_date,
            tutar=Decimal(str(result.get('tutar', 0))) if result.get('tutar') else None,
            kdv_orani=result.get('kdv_orani'),
            kdv_tutari=Decimal(str(result.get('kdv_tutari', 0))) if result.get('kdv_tutari') else None,
            vergi_no=result.get('vergi_no'),
            satici_bilgisi=result.get('satici_bilgisi'),
            fis_no=result.get('fis_no'),
            kategori=result.get('kategori', 'DIGER'),
            muhasebe_kodu=result.get('muhasebe_kodu', '770'),
            para_birimi=result.get('para_birimi', 'TL'),
            confidence_score=result.get('confidence_score', 0),
            file_name=file_name,
            raw_response=result.get('raw_response'),
            status='success',
            model_used=gemini_service.model_name,
            processing_time_ms=processing_time
        )
        db.add(analysis)
        await db.flush()

        return ReceiptAnalysisResponse(
            id=analysis.id,
            tarih=result.get('tarih'),
            tutar=result.get('tutar'),
            kdv_orani=result.get('kdv_orani'),
            kdv_tutari=result.get('kdv_tutari'),
            vergi_no=result.get('vergi_no'),
            satici_bilgisi=result.get('satici_bilgisi'),
            fis_no=result.get('fis_no'),
            kategori=result.get('kategori'),
            muhasebe_kodu=result.get('muhasebe_kodu'),
            para_birimi=result.get('para_birimi'),
            confidence_score=result.get('confidence_score'),
            raw_response=result.get('raw_response')
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Receipt analysis failed: {str(e)}", exc_info=True)
        # Save error record
        try:
            error_record = ReceiptAnalysis(
                user_id=token_payload.get('sub', ''),
                user_email=token_payload.get('email', ''),
                file_name=file_name,
                status='error',
                error_message=str(e),
                model_used=gemini_service.model_name,
                processing_time_ms=int((time.time() - start_time) * 1000)
            )
            db.add(error_record)
            await db.flush()
        except Exception:
            pass
        raise HTTPException(status_code=500, detail=f"Fiş analizi başarısız: {str(e)}")
